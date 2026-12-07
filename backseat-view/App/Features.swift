import AppIntents
import AVFoundation
import AVKit
import Photos
import SwiftUI
import UIKit
import UserNotifications

// MARK: Which monitor is running (so Siri can switch jobs cleanly)

/// The running monitor's stop, so a Siri / Shortcuts request can stop it before starting another job.
@MainActor
enum ActiveMonitor {
    static var stop: (() -> Void)?
}

/// Siri and Shortcuts ask for a job here; ContentView picks it up and opens that screen.
@MainActor
final class MonitorLauncher: ObservableObject {
    static let shared = MonitorLauncher()
    @Published var requested: String?
}

// MARK: Sleep log

/// Writes down when the baby falls asleep, wakes up and cries, from what the monitor sees and hears.
/// Kept on this phone only. A guess, not a medical record.
@MainActor
final class SleepLog: ObservableObject {
    static let shared = SleepLog()

    struct Entry: Codable, Identifiable, Hashable {
        var id = UUID()
        let time: Date
        /// "asleep", "awake", "crying" or "stopped" (the monitor was off from here).
        let state: String

        var title: String {
            switch state {
            case "asleep": return "Fell asleep"
            case "awake": return "Woke up"
            case "crying": return "Crying"
            default: return "Monitor off"
            }
        }

        var symbol: String {
            switch state {
            case "asleep": return "moon.zzz.fill"
            case "awake": return "sun.max.fill"
            case "crying": return "speaker.wave.3.fill"
            default: return "power"
            }
        }
    }

    struct Night: Identifiable {
        let id: Date
        let asleep: TimeInterval
        let firstAsleep: Date?
        let lastWake: Date?
        let wakes: Int
        let cries: Int

        var sleptText: String {
            let minutes = Int(asleep / 60)
            return minutes >= 60 ? "\(minutes / 60) h \(minutes % 60) min" : "\(minutes) min"
        }

        var line: String {
            var parts = ["Slept \(sleptText)"]
            if let firstAsleep, let lastWake {
                parts.append("\(firstAsleep.formatted(date: .omitted, time: .shortened)) to \(lastWake.formatted(date: .omitted, time: .shortened))")
            }
            parts.append(wakes == 1 ? "woke 1 time" : "woke \(wakes) times")
            if cries > 0 { parts.append(cries == 1 ? "cried 1 time" : "cried \(cries) times") }
            return parts.joined(separator: " · ")
        }
    }

    @Published private(set) var entries: [Entry] = []
    private(set) var current: String?
    private var pending: (state: String, since: Date)?
    private var lastActive = Date()
    private var lastNote = Date.distantPast

    private static var url: URL {
        FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("sleep-log.json")
    }

    private init() {
        if let data = try? Data(contentsOf: Self.url), let saved = try? JSONDecoder().decode([Entry].self, from: data) {
            entries = saved
        }
        current = entries.last?.state
        lastNote = UserDefaults.standard.object(forKey: "sleepLastNote") as? Date ?? .distantPast
        if UserDefaults.standard.bool(forKey: "demoData") { fillDemo() }
    }

    /// App Store screenshots (launch argument -demoData YES): a made-up night, and an example home picture.
    private func fillDemo() {
        let calendar = Calendar.current
        let today = calendar.startOfDay(for: Date())
        func at(_ dayOffset: Int, _ hour: Int, _ minute: Int) -> Date {
            calendar.date(byAdding: .minute, value: dayOffset * 1440 + hour * 60 + minute, to: today)!
        }
        var list: [Entry] = []
        for back in (0...4).reversed() {
            let d = -back
            list += [Entry(time: at(d - 1, 19, 40 + back), state: "asleep"),
                     Entry(time: at(d - 1, 23, 50 - back * 3), state: "crying"),
                     Entry(time: at(d, 0, 5 + back), state: "asleep"),
                     Entry(time: at(d, 6, 25 + back * 4), state: "awake")]
            if back % 2 == 0 {
                list += [Entry(time: at(d, 12, 40), state: "asleep"), Entry(time: at(d, 14, 5), state: "awake")]
            }
        }
        entries = list.filter { $0.time < Date() }.sorted { $0.time < $1.time }
        current = entries.last?.state
        if let image = UIImage(named: "ExampleCrib") { LastSnapshot.saveDemo(image) }
    }

    /// Called about once a second by whichever monitor is running and can see or hear the baby.
    /// `morning`: this phone may post the "Good morning" summary (the parent phone at home).
    func note(mood: BabyMood, eyes: String?, morning: Bool) {
        let now = Date()
        // The app was closed or the phone was off for a while: don't count that gap as sleep.
        if now.timeIntervalSince(lastNote) > 300, current != nil, current != "stopped" {
            add(Entry(time: lastNote == .distantPast ? now : lastNote, state: "stopped"), morning: false)
            pending = nil
        }
        if now.timeIntervalSince(lastNote) > 60 { UserDefaults.standard.set(now, forKey: "sleepLastNote") }
        lastNote = now
        guard mood != .offline else { return }
        if mood != .quiet || eyes == "open" { lastActive = now }

        let candidate: String
        let hold: TimeInterval
        switch mood {
        case .crying:
            candidate = "crying"; hold = 5
        case .moving, .noise, .fussing:
            candidate = "awake"; hold = 60
        default:
            if eyes == "open" {
                candidate = "awake"; hold = 60
            } else if eyes == "closed" {
                candidate = "asleep"; hold = 120
            } else {
                // No face in view (or sound only): quiet for 10 minutes counts as asleep.
                candidate = "asleep"; hold = 600
            }
        }
        if pending?.state != candidate {
            // For "asleep" by quiet, the sleep started when things went quiet.
            pending = (candidate, candidate == "asleep" && eyes == nil ? lastActive : now)
        }
        guard let pending, candidate != current, now.timeIntervalSince(pending.since) >= hold else { return }
        add(Entry(time: pending.since, state: candidate), morning: morning)
    }

    /// The monitor was stopped on purpose.
    func stopped() {
        guard current != nil, current != "stopped" else { return }
        add(Entry(time: Date(), state: "stopped"), morning: false)
        pending = nil
    }

    func clear() {
        entries = []
        current = nil
        pending = nil
        save()
    }

    private func add(_ entry: Entry, morning: Bool) {
        // Crying is a moment, not a state the baby stays in: after it, the baby counts as awake.
        entries.append(entry)
        current = entry.state == "crying" ? "awake" : entry.state
        let cutoff = Date().addingTimeInterval(-14 * 86_400)
        entries.removeAll { $0.time < cutoff }
        save()
        if morning, entry.state == "awake" || entry.state == "crying" { maybeGoodMorning(at: entry.time) }
    }

    /// Adds entries from a sign-in backup (App/Account.swift) that this phone doesn't have yet.
    func merge(_ restored: [Entry]) {
        let known = Set(entries.map(\.id))
        let added = restored.filter { !known.contains($0.id) }
        guard !added.isEmpty else { return }
        entries = (entries + added).sorted { $0.time < $1.time }
        save()
    }

    private func save() {
        StorkAccount.shared.backupSoon()
        let list = entries
        let file = Self.url
        DispatchQueue.global(qos: .utility).async {
            try? FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
            if let data = try? JSONEncoder().encode(list) { try? data.write(to: file, options: .atomic) }
        }
    }

    static var morningSummary: Bool {
        get { UserDefaults.standard.object(forKey: "morningSummary") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "morningSummary") }
    }

    /// The first wake-up between 5 AM and noon posts last night's summary, once a day.
    private func maybeGoodMorning(at time: Date) {
        let hour = Calendar.current.component(.hour, from: time)
        guard Self.morningSummary, (5..<12).contains(hour) else { return }
        let day = Calendar.current.startOfDay(for: time)
        if let last = UserDefaults.standard.object(forKey: "morningPosted") as? Date, last >= day { return }
        guard let night = night(endingOn: day), night.asleep >= 2 * 3600 else { return }
        UserDefaults.standard.set(day, forKey: "morningPosted")
        let content = UNMutableNotificationContent()
        content.title = "Good morning ☀️"
        content.body = "Last night: \(night.line)."
        content.threadIdentifier = "sleep-log"
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "morning-\(Int(day.timeIntervalSince1970))", content: content, trigger: nil))
    }

    /// The night that ends on the morning of `day`: 6 PM the evening before until noon.
    func night(endingOn day: Date) -> Night? {
        let calendar = Calendar.current
        let morning = calendar.startOfDay(for: day)
        guard let start = calendar.date(byAdding: .hour, value: -6, to: morning),
              let noon = calendar.date(byAdding: .hour, value: 12, to: morning) else { return nil }
        let end = min(noon, Date())
        guard end > start else { return nil }
        var state = entries.last(where: { $0.time < start })?.state
        if state == "crying" { state = "awake" }
        var t = start
        var asleep: TimeInterval = 0
        var firstAsleep: Date? = state == "asleep" ? start : nil
        var lastWake: Date?
        var wakeTimes: [Date] = []
        var cries = 0
        var lastAsleepStart: Date?
        for entry in entries where entry.time >= start && entry.time < end {
            if state == "asleep" { asleep += entry.time.timeIntervalSince(t) }
            switch entry.state {
            case "asleep":
                if firstAsleep == nil { firstAsleep = entry.time }
                lastAsleepStart = entry.time
                state = "asleep"
            case "awake", "crying":
                if entry.state == "crying" { cries += 1 }
                if state == "asleep" { wakeTimes.append(entry.time); lastWake = entry.time }
                state = "awake"
            default:
                state = "stopped"
            }
            t = entry.time
        }
        if state == "asleep" { asleep += end.timeIntervalSince(t) }
        guard asleep >= 30 * 60 else { return nil }
        // Wakings in the night: the ones the baby fell asleep again after.
        let wakes = wakeTimes.filter { wake in lastAsleepStart.map { wake < $0 } ?? false }.count
        return Night(id: morning, asleep: asleep, firstAsleep: firstAsleep, lastWake: lastWake, wakes: wakes, cries: cries)
    }

    /// The latest night with sleep in it (this morning's, or the one before).
    var lastNight: Night? {
        let today = Date()
        let hour = Calendar.current.component(.hour, from: today)
        let day = hour >= 18 ? Calendar.current.date(byAdding: .day, value: 1, to: today)! : today
        return night(endingOn: day) ?? night(endingOn: Calendar.current.date(byAdding: .day, value: -1, to: day)!)
    }

    var pastNights: [Night] {
        (0..<7).compactMap { back in
            Calendar.current.date(byAdding: .day, value: -back, to: Date()).flatMap { night(endingOn: $0) }
        }
    }
}

struct SleepTab: View {
    @ObservedObject private var log = SleepLog.shared

    var body: some View {
        NavigationStack {
            List {
                Section {
                    if let night = log.lastNight {
                        VStack(alignment: .leading, spacing: 8) {
                            Label(night.sleptText, systemImage: "moon.zzz.fill").font(.title.bold())
                            if let first = night.firstAsleep, let wake = night.lastWake {
                                Text("Asleep \(first.formatted(date: .omitted, time: .shortened)), up \(wake.formatted(date: .omitted, time: .shortened))")
                                    .font(.headline)
                            }
                            HStack(spacing: 18) {
                                Label(night.wakes == 1 ? "Woke 1 time" : "Woke \(night.wakes) times", systemImage: "sun.max")
                                Label(night.cries == 1 ? "Cried 1 time" : "Cried \(night.cries) times", systemImage: "speaker.wave.2")
                            }
                            .font(.subheadline).foregroundStyle(.secondary)
                        }
                        .padding(.vertical, 6)
                    } else {
                        Text("Leave Stork View running overnight on the Parent phone or Baby phone. In the morning, the night's sleep shows here.")
                            .foregroundStyle(.secondary)
                    }
                } header: { Text("Last night") }

                let recent = log.entries.filter { Date().timeIntervalSince($0.time) < 86_400 }.reversed()
                Section {
                    if recent.isEmpty {
                        Text("Nothing in the last 24 hours yet.").foregroundStyle(.secondary)
                    }
                    ForEach(Array(recent.prefix(80))) { entry in
                        HStack {
                            Label(entry.title, systemImage: entry.symbol)
                            Spacer()
                            Text(entry.time.formatted(date: .omitted, time: .shortened)).foregroundStyle(.secondary).monospacedDigit()
                        }
                    }
                } header: { Text("Last 24 hours") }

                let nights = log.pastNights
                if nights.count > 1 {
                    Section {
                        ForEach(nights) { night in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(night.id.formatted(.dateTime.weekday(.wide).month().day())).font(.headline)
                                Text(night.line).font(.subheadline).foregroundStyle(.secondary)
                            }
                        }
                    } header: { Text("Past week") }
                }

                Section {
                    Text("Stork View guesses sleep from the camera (eyes closed or open) and from quiet, movement and sound. With sound only, 10 quiet minutes counts as asleep. Kept on this phone only. Not a medical record.")
                        .font(.footnote).foregroundStyle(.secondary)
                }
            }
            .navigationTitle("Sleep log")
        }
    }
}

// MARK: Moments (saved photos and clips)

/// Photos and short clips of the baby, saved on this phone. Share or save them to Photos from here.
@MainActor
final class Moments: ObservableObject {
    static let shared = Moments()

    struct Item: Codable, Identifiable, Hashable {
        let id: String
        let time: Date
        /// "photo" or "clip".
        let kind: String
        let label: String
        let auto: Bool
    }

    @Published private(set) var items: [Item] = []
    @Published var toast: String?
    @Published private(set) var saving = false
    private var frames: [(Date, Data)] = []
    private var lastAuto = Date.distantPast

    static var autoClip: Bool {
        get { UserDefaults.standard.object(forKey: "autoClip") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "autoClip") }
    }

    static var folder: URL {
        FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Moments", isDirectory: true)
    }

    private static var index: URL { folder.appendingPathComponent("moments.json") }

    private init() {
        try? FileManager.default.createDirectory(at: Self.folder, withIntermediateDirectories: true)
        if let data = try? Data(contentsOf: Self.index), let saved = try? JSONDecoder().decode([Item].self, from: data) {
            items = saved
        }
    }

    func pictureURL(_ item: Item) -> URL { Self.folder.appendingPathComponent("\(item.id).jpg") }
    func videoURL(_ item: Item) -> URL { Self.folder.appendingPathComponent("\(item.id).mp4") }
    var hasPicture: Bool { !frames.isEmpty }

    /// Every picture the monitor gets; the last 20 seconds are kept for clips.
    func note(frame: Data) {
        let now = Date()
        frames.append((now, frame))
        if let first = frames.first, now.timeIntervalSince(first.0) > 21 {
            frames.removeAll { now.timeIntervalSince($0.0) > 20 }
        }
    }

    /// The monitor stopped: drop the kept pictures.
    func reset() { frames.removeAll() }

    func savePhoto(label: String = "Photo") {
        guard let last = frames.last, Date().timeIntervalSince(last.0) < 10 else { show("No picture to save yet"); return }
        let item = Item(id: UUID().uuidString, time: Date(), kind: "photo", label: label, auto: false)
        do {
            try last.1.write(to: pictureURL(item), options: .atomic)
            add(item)
            show("Photo saved to Moments")
        } catch {
            show("Couldn't save the photo")
        }
    }

    func saveClip(seconds: TimeInterval = 10, label: String = "Clip", auto: Bool = false) {
        let now = Date()
        let clip = frames.filter { now.timeIntervalSince($0.0) <= seconds }
        guard clip.count >= 3 else { if !auto { show("No pictures to save yet") }; return }
        let item = Item(id: UUID().uuidString, time: now, kind: "clip", label: label, auto: auto)
        let video = videoURL(item)
        let thumb = pictureURL(item)
        try? clip[clip.count / 2].1.write(to: thumb, options: .atomic)
        saving = true
        Task.detached(priority: .utility) {
            let ok = await ClipWriter.write(frames: clip, to: video)
            await MainActor.run {
                self.saving = false
                if ok {
                    self.add(item)
                    if !auto { self.show("Clip saved to Moments") }
                } else {
                    try? FileManager.default.removeItem(at: thumb)
                    if !auto { self.show("Couldn't save the clip") }
                }
            }
        }
    }

    /// The baby just started crying: save the 10 seconds before and after, at most every 10 minutes.
    func cryingStarted() {
        guard Self.autoClip, Date().timeIntervalSince(lastAuto) > 600 else { return }
        lastAuto = Date()
        DispatchQueue.main.asyncAfter(deadline: .now() + 9) {
            MainActor.assumeIsolated { self.saveClip(seconds: 19, label: "Crying", auto: true) }
        }
    }

    func delete(_ item: Item) {
        try? FileManager.default.removeItem(at: pictureURL(item))
        try? FileManager.default.removeItem(at: videoURL(item))
        items.removeAll { $0.id == item.id }
        saveIndex()
    }

    /// More > "Always save to Photos": photos and clips you save also go to the Photos app (and so to iCloud
    /// Photos if it's on). Automatic crying clips don't, so Photos doesn't fill up.
    static var alwaysToPhotos: Bool { UserDefaults.standard.bool(forKey: "momentsToPhotos") }

    func saveToPhotos(_ item: Item, quiet: Bool = false) {
        let clip = item.kind == "clip"
        let url = clip ? videoURL(item) : pictureURL(item)
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            guard status == .authorized || status == .limited else {
                Task { @MainActor in self.show("Allow Stork View to add to Photos in Settings") }
                return
            }
            PHPhotoLibrary.shared().performChanges({
                if clip { PHAssetCreationRequest.creationRequestForAssetFromVideo(atFileURL: url) }
                else { PHAssetCreationRequest.creationRequestForAssetFromImage(atFileURL: url) }
            }) { ok, _ in
                Task { @MainActor in if !quiet || !ok { self.show(ok ? "Saved to Photos" : "Couldn't save to Photos") } }
            }
        }
    }

    private func add(_ item: Item) {
        items.insert(item, at: 0)
        if Self.alwaysToPhotos && !item.auto { saveToPhotos(item, quiet: true) }
        // Keep the newest 40 automatic crying clips; photos and clips you saved stay until you delete them.
        let autos = items.filter(\.auto)
        if autos.count > 40 { autos.suffix(autos.count - 40).forEach(delete) }
        saveIndex()
    }

    private func saveIndex() {
        if let data = try? JSONEncoder().encode(items) { try? data.write(to: Self.index, options: .atomic) }
    }

    private func show(_ text: String) {
        toast = text
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) {
            MainActor.assumeIsolated { if self.toast == text { self.toast = nil } }
        }
    }
}

/// Turns the monitor's pictures into a short MP4 (picture only, no sound).
enum ClipWriter {
    static func write(frames: [(Date, Data)], to url: URL) async -> Bool {
        let images = frames.compactMap { frame -> (Date, CGImage)? in
            guard let image = UIImage(data: frame.1)?.cgImage else { return nil }
            return (frame.0, image)
        }
        guard let first = images.first, let lastFrame = images.last else { return false }
        let width = max(2, first.1.width / 2 * 2)
        let height = max(2, first.1.height / 2 * 2)
        try? FileManager.default.removeItem(at: url)
        guard let writer = try? AVAssetWriter(outputURL: url, fileType: .mp4) else { return false }
        let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
            AVVideoCodecKey: AVVideoCodecType.h264,
            AVVideoWidthKey: width,
            AVVideoHeightKey: height,
        ])
        input.expectsMediaDataInRealTime = false
        let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: nil)
        guard writer.canAdd(input) else { return false }
        writer.add(input)
        guard writer.startWriting() else { return false }
        writer.startSession(atSourceTime: .zero)
        let start = first.0
        var last = CMTime.invalid
        for (date, image) in images {
            var time = CMTime(seconds: date.timeIntervalSince(start), preferredTimescale: 600)
            if last.isValid && CMTimeCompare(time, last) <= 0 { time = CMTimeAdd(last, CMTime(value: 1, timescale: 600)) }
            var waited = 0
            while !input.isReadyForMoreMediaData && waited < 400 {
                try? await Task.sleep(nanoseconds: 5_000_000)
                waited += 1
            }
            guard let buffer = pixelBuffer(image, width: width, height: height) else { continue }
            if adaptor.append(buffer, withPresentationTime: time) { last = time }
        }
        input.markAsFinished()
        if last.isValid { writer.endSession(atSourceTime: CMTimeAdd(last, CMTime(value: 1, timescale: 4))) }
        _ = lastFrame
        await writer.finishWriting()
        return writer.status == .completed
    }

    private static func pixelBuffer(_ image: CGImage, width: Int, height: Int) -> CVPixelBuffer? {
        var buffer: CVPixelBuffer?
        let attributes = [kCVPixelBufferCGImageCompatibilityKey: true, kCVPixelBufferCGBitmapContextCompatibilityKey: true] as CFDictionary
        guard CVPixelBufferCreate(kCFAllocatorDefault, width, height, kCVPixelFormatType_32ARGB, attributes, &buffer) == kCVReturnSuccess,
              let buffer else { return nil }
        CVPixelBufferLockBaseAddress(buffer, [])
        defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
        guard let context = CGContext(data: CVPixelBufferGetBaseAddress(buffer), width: width, height: height, bitsPerComponent: 8,
                                      bytesPerRow: CVPixelBufferGetBytesPerRow(buffer), space: CGColorSpaceCreateDeviceRGB(),
                                      bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue) else { return nil }
        context.setFillColor(UIColor.black.cgColor)
        context.fill(CGRect(x: 0, y: 0, width: width, height: height))
        // Keep the shape if a later picture has a different size (after Flip or Rotate).
        let scale = min(CGFloat(width) / CGFloat(image.width), CGFloat(height) / CGFloat(image.height))
        let w = CGFloat(image.width) * scale, h = CGFloat(image.height) * scale
        context.draw(image, in: CGRect(x: (CGFloat(width) - w) / 2, y: (CGFloat(height) - h) / 2, width: w, height: h))
        return buffer
    }
}

/// "Save photo" and "Save clip" under the baby's picture.
struct MomentButtons: View {
    @ObservedObject private var moments = Moments.shared

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 10) {
                Button { moments.savePhoto() } label: {
                    Label("Save photo", systemImage: "camera.fill").frame(maxWidth: .infinity)
                }
                Button { moments.saveClip() } label: {
                    Label(moments.saving ? "Saving…" : "Save clip", systemImage: "film").frame(maxWidth: .infinity)
                }
                .disabled(moments.saving)
            }
            .buttonStyle(.bordered)
            .font(.subheadline.weight(.semibold))
            Text(moments.toast ?? "A clip is the last 10 seconds. Find them in the Moments tab.")
                .font(.caption).foregroundStyle(moments.toast == nil ? Color.secondary : Color.accentColor)
        }
    }
}

struct MomentsTab: View {
    @ObservedObject private var moments = Moments.shared
    @AppStorage("autoClip") private var autoClip = true

    var body: some View {
        NavigationStack {
            ScrollView {
                if moments.items.isEmpty {
                    ContentUnavailableView {
                        Label("No moments yet", systemImage: "photo.on.rectangle.angled")
                    } description: {
                        Text("While you watch the baby, tap Save photo or Save clip under the picture. \(autoClip ? "Stork View also saves a short clip when the baby starts crying." : "")")
                    }
                    .padding(.top, 60)
                } else {
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 104), spacing: 6)], spacing: 6) {
                        ForEach(moments.items) { item in
                            NavigationLink(value: item) {
                                ZStack(alignment: .bottomLeading) {
                                    Color.black
                                    if let image = UIImage(contentsOfFile: moments.pictureURL(item).path) {
                                        Image(uiImage: image).resizable().scaledToFill()
                                    }
                                    HStack(spacing: 4) {
                                        if item.kind == "clip" { Image(systemName: "play.fill") }
                                        Text(item.auto ? item.label : item.time.formatted(date: .omitted, time: .shortened))
                                    }
                                    .font(.caption2.weight(.bold)).foregroundStyle(.white)
                                    .padding(5).background(.black.opacity(0.5), in: Capsule()).padding(5)
                                }
                                .aspectRatio(1, contentMode: .fill)
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                            }
                        }
                    }
                    .padding()
                }
            }
            .navigationTitle("Moments")
            .navigationDestination(for: Moments.Item.self) { MomentDetail(item: $0) }
        }
    }
}

struct MomentDetail: View {
    let item: Moments.Item
    @Environment(\.dismiss) private var dismiss
    @State private var player: AVPlayer?
    @State private var askDelete = false

    var body: some View {
        let moments = Moments.shared
        VStack(spacing: 16) {
            if item.kind == "clip" {
                VideoPlayer(player: player).aspectRatio(4 / 3, contentMode: .fit)
                    .onAppear {
                        let p = AVPlayer(url: moments.videoURL(item))
                        player = p
                        p.play()
                    }
            } else if let image = UIImage(contentsOfFile: moments.pictureURL(item).path) {
                Image(uiImage: image).resizable().scaledToFit().clipShape(RoundedRectangle(cornerRadius: 16))
            }
            Text("\(item.label) · \(item.time.formatted(date: .abbreviated, time: .shortened))")
                .font(.subheadline).foregroundStyle(.secondary)
            Button { moments.saveToPhotos(item) } label: {
                Label("Save to Photos", systemImage: "photo.on.rectangle.angled").frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            ShareLink(item: item.kind == "clip" ? moments.videoURL(item) : moments.pictureURL(item)) {
                Label("Share", systemImage: "square.and.arrow.up").frame(maxWidth: .infinity)
            }
            .buttonStyle(.bordered)
            if let toast = moments.toast {
                Text(toast).font(.footnote).foregroundStyle(.secondary)
            }
            Button("Delete", role: .destructive) { askDelete = true }
            Spacer()
        }
        .padding()
        .navigationTitle(item.kind == "clip" ? "Clip" : "Photo")
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("Delete this \(item.kind == "clip" ? "clip" : "photo")?", isPresented: $askDelete, titleVisibility: .visible) {
            Button("Delete", role: .destructive) { moments.delete(item); dismiss() }
        }
    }
}

// MARK: Check the back seat

/// Reminds the driver to take the baby out when CarPlay disconnects (car turned off) or the
/// Tesla screen goes away. Only while a car mode is running in Stork View.
@MainActor
final class BackSeatReminder {
    static let shared = BackSeatReminder()
    private var observer: NSObjectProtocol?

    static var enabled: Bool {
        get { UserDefaults.standard.object(forKey: "backSeatReminder") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "backSeatReminder") }
    }

    func arm() {
        guard observer == nil else { return }
        Task { _ = await BabyNotifier.ask() }
        observer = NotificationCenter.default.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main) { note in
            guard let before = note.userInfo?[AVAudioSessionRouteChangePreviousRouteKey] as? AVAudioSessionRouteDescription else { return }
            let wasCar = before.outputs.contains { $0.portType == .carAudio }
            let isCar = AVAudioSession.sharedInstance().currentRoute.outputs.contains { $0.portType == .carAudio }
            if wasCar && !isCar {
                MainActor.assumeIsolated { BackSeatReminder.shared.remind(why: "CarPlay just disconnected.") }
            }
        }
    }

    func disarm() {
        if let observer { NotificationCenter.default.removeObserver(observer) }
        observer = nil
    }

    func remind(why: String) {
        guard Self.enabled else { return }
        let content = UNMutableNotificationContent()
        content.title = "Check the back seat 👶"
        content.body = "\(why) Make sure the baby is out of the car."
        content.sound = .default
        content.interruptionLevel = .timeSensitive
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "backseat-\(Int(Date().timeIntervalSince1970))", content: content, trigger: nil))
    }
}

// MARK: Night light

enum NightLightColor: String, CaseIterable, Identifiable {
    case amber, red, pink, blue

    var id: String { rawValue }
    var title: String {
        switch self {
        case .amber: return "Warm"
        case .red: return "Red"
        case .pink: return "Pink"
        case .blue: return "Blue"
        }
    }
    var color: Color {
        switch self {
        case .amber: return Color(red: 1.0, green: 0.62, blue: 0.25)
        case .red: return Color(red: 0.85, green: 0.16, blue: 0.1)
        case .pink: return Color(red: 1.0, green: 0.55, blue: 0.68)
        case .blue: return Color(red: 0.4, green: 0.55, blue: 1.0)
        }
    }
}

/// The baby phone's screen as a soft night light. Tap for controls.
struct NightLightOverlay: View {
    let color: NightLightColor
    let pick: (NightLightColor?) -> Void
    @AppStorage("nightLightLevel") private var level = 0.5
    @State private var controls = false
    @State private var oldBrightness: CGFloat?

    var body: some View {
        ZStack(alignment: .bottom) {
            Color.black.ignoresSafeArea()
            color.color.opacity(0.25 + 0.75 * level).ignoresSafeArea()
                .onTapGesture { controls.toggle() }
            if controls {
                VStack(spacing: 14) {
                    HStack(spacing: 18) {
                        ForEach(NightLightColor.allCases) { c in
                            Button { pick(c) } label: {
                                Circle().fill(c.color).frame(width: 44, height: 44)
                                    .overlay(Circle().stroke(.white, lineWidth: c == color ? 3 : 0))
                            }
                            .accessibilityLabel(c.title)
                        }
                    }
                    HStack {
                        Image(systemName: "sun.min")
                        Slider(value: $level, in: 0...1)
                        Image(systemName: "sun.max.fill")
                    }
                    Button("Turn off night light") { pick(nil) }
                        .buttonStyle(.borderedProminent).tint(.black.opacity(0.6))
                    Text("Stork View keeps listening while the light is on.").font(.caption)
                }
                .foregroundStyle(.white)
                .padding(20)
                .background(.black.opacity(0.55), in: RoundedRectangle(cornerRadius: 24))
                .padding()
            }
        }
        .onAppear {
            oldBrightness = UIScreen.main.brightness
            UIScreen.main.brightness = 0.35
        }
        .onDisappear { if let oldBrightness { UIScreen.main.brightness = oldBrightness } }
    }
}

// MARK: Switch between baby phones

struct RoomSwitcher: View {
    let others: [DriverStation.Nearby]
    let pick: (DriverStation.Nearby) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Other cameras nearby").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
            ScrollView(.horizontal, showsIndicators: false) {
                HStack {
                    ForEach(others) { other in
                        Button { pick(other) } label: {
                            Label(other.name, systemImage: "arrow.left.arrow.right")
                        }
                        .buttonStyle(.bordered)
                    }
                }
            }
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 18))
    }
}

// MARK: More tab

struct MoreTab: View {
    @AppStorage("backSeatReminder") private var backSeat = true
    @AppStorage("autoClip") private var autoClip = true
    @AppStorage("morningSummary") private var morning = true
    @AppStorage("autoSoothe") private var autoSoothe = false
    @AppStorage("autoSootheSound") private var autoSootheSound = Soothing.lullaby.rawValue
    @AppStorage("autoSootheMinutes") private var autoSootheMinutes = 10
    @AppStorage("autoSootheFussing") private var autoSootheFussing = true
    @AppStorage("watchWristAlerts") private var wristAlerts = true
    @AppStorage("momentsToPhotos") private var toPhotos = false
    @State private var showGuide = false
    @State private var askClear = false

    var body: some View {
        NavigationStack {
            ScrollViewReader { scroller in
            Form {
                Section {
                    Toggle("Auto-soothe when the baby fusses or cries", isOn: $autoSoothe)
                    if autoSoothe {
                        Picker("Start on", selection: $autoSootheFussing) {
                            Text("Fussing or crying").tag(true)
                            Text("Crying only").tag(false)
                        }
                        Picker("Sound", selection: $autoSootheSound) {
                            ForEach(Soothing.allCases.filter { $0 != .mine || Soothing.hasMine }) { Text($0.title).tag($0.rawValue) }
                        }
                        Picker("Play for", selection: $autoSootheMinutes) {
                            Text("5 min").tag(5)
                            Text("10 min").tag(10)
                            Text("20 min").tag(20)
                        }
                    }
                } header: { Text("At home") } footer: {
                    Text("When the Parent phone hears fussing or crying (your choice above) and nothing is playing, the baby phone starts this sound by itself (at most once every 5 minutes). You can stop it from the Parent phone.")
                }
                Section {
                    Toggle("Check the back seat reminder", isOn: $backSeat)
                } header: { Text("In the car") } footer: {
                    Text("When CarPlay disconnects (or the Tesla screen goes away) while Stork View is running in a car mode, your phone reminds you to take the baby out. A reminder only; always check the back seat.")
                }
                Section {
                    Toggle("Save a clip when crying starts", isOn: $autoClip)
                    Toggle("Always save moments to Photos", isOn: $toPhotos)
                    Toggle("Good morning sleep summary", isOn: $morning)
                    Button("Clear sleep log", role: .destructive) { askClear = true }
                } header: { Text("Moments and sleep log") } footer: {
                    Text("Clips and photos stay on this phone. Turn on Always save to Photos to keep the ones you save in your Photos app too (and iCloud Photos, if it's on). Automatic crying clips stay in Moments. The sleep log stays on this phone unless you sign in below to back it up.")
                }
                Section {
                    Text("Say \"Hey Siri, start the baby monitor in Stork View\", \"Hey Siri, listen to the baby in Stork View\" or \"Hey Siri, watch the back seat in Stork View\". You can also add them to the Action button or a Shortcut.")
                        .font(.subheadline)
                    ShortcutsLink()
                } header: { Text("Siri and Shortcuts") }
                Section {
                    Text("On the Baby phone, tap Night light to make its screen a soft glow. From the Parent phone, turn it on or off under Soothing sounds.")
                        .font(.subheadline)
                } header: { Text("Night light") }
                Section {
                    Text("Open Stork View on your Apple Watch to see the baby, how they're doing, and hear them. It works two ways: leave your iPhone in the baby's room as the Baby phone and the Watch listens to it, or use your iPhone as the Parent phone and the Watch shows the same thing.")
                        .font(.subheadline)
                    Toggle("Crying alerts on the Watch from the Baby phone", isOn: $wristAlerts)
                    Text("When your iPhone is the Baby phone and it's locked, a crying alert shows on your Watch. If the Watch is off your wrist, the alert plays on the iPhone in the baby's room instead.")
                        .font(.footnote).foregroundStyle(.secondary)
                } header: { Text("Apple Watch") }
                AccountSection().id("account")
                Section {
                    Button { showGuide = true } label: { Label("Setup guide", systemImage: "book.fill") }
                    Link(destination: URL(string: "https://weltzcraft.com/storkview/privacy")!) { Label("Privacy policy", systemImage: "hand.raised.fill") }
                    Link(destination: URL(string: "mailto:hello@weltzcraft.com")!) { Label("Contact us", systemImage: "envelope.fill") }
                } header: { Text("Help") } footer: {
                    Text("Stork View is not a medical or safety device. Check on your baby in person, and never leave a child alone in a car.")
                }
                Section { StudioCredit() }
            }
            .onAppear {
                // Screenshot runs can open the More tab at the Account section with -moreScroll account.
                if let spot = UserDefaults.standard.string(forKey: "moreScroll") {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { scroller.scrollTo(spot, anchor: .top) }
                }
            }
            }
            .navigationTitle("More")
            .sheet(isPresented: $showGuide) { SetupGuide() }
            .confirmationDialog("Clear the whole sleep log?", isPresented: $askClear, titleVisibility: .visible) {
                Button("Clear sleep log", role: .destructive) { SleepLog.shared.clear() }
            }
        }
    }
}

// MARK: Siri and Shortcuts

enum StorkJob: String, AppEnum {
    case babyphone, listen, driver, camera, carplayone, tesla, solo

    static var typeDisplayRepresentation: TypeDisplayRepresentation { "Stork View job" }
    static var caseDisplayRepresentations: [StorkJob: DisplayRepresentation] {
        [
            .babyphone: "Baby phone",
            .listen: "Parent phone",
            .driver: "Car parent phone",
            .camera: "Car seat phone",
            .carplayone: "One-phone CarPlay",
            .tesla: "Tesla camera",
            .solo: "Car-seat watcher",
        ]
    }
}

struct StartJobIntent: AppIntent {
    static var title: LocalizedStringResource { "Start Stork View" }
    static var description: IntentDescription { "Opens Stork View and starts this phone's job." }
    static var openAppWhenRun: Bool { true }

    @Parameter(title: "Job") var job: StorkJob

    init() {}
    init(job: StorkJob) { self.job = job }

    @MainActor
    func perform() async throws -> some IntentResult {
        MonitorLauncher.shared.requested = job.rawValue
        return .result()
    }
}

struct StartBabyPhoneIntent: AppIntent {
    static var title: LocalizedStringResource { "Start the baby phone" }
    static var openAppWhenRun: Bool { true }
    @MainActor func perform() async throws -> some IntentResult {
        MonitorLauncher.shared.requested = StorkJob.babyphone.rawValue
        return .result()
    }
}

struct StartParentPhoneIntent: AppIntent {
    static var title: LocalizedStringResource { "Listen to the baby" }
    static var openAppWhenRun: Bool { true }
    @MainActor func perform() async throws -> some IntentResult {
        MonitorLauncher.shared.requested = StorkJob.listen.rawValue
        return .result()
    }
}

struct WatchBackSeatIntent: AppIntent {
    static var title: LocalizedStringResource { "Watch the back seat" }
    static var openAppWhenRun: Bool { true }
    @MainActor func perform() async throws -> some IntentResult {
        MonitorLauncher.shared.requested = StorkJob.driver.rawValue
        return .result()
    }
}

struct StorkShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: StartBabyPhoneIntent(),
                    phrases: ["Start the baby monitor in \(.applicationName)", "Start the baby phone in \(.applicationName)"],
                    shortTitle: "Baby phone", systemImageName: "ear.fill")
        AppShortcut(intent: StartParentPhoneIntent(),
                    phrases: ["Listen to the baby in \(.applicationName)", "Start the parent phone in \(.applicationName)"],
                    shortTitle: "Listen to the baby", systemImageName: "headphones")
        AppShortcut(intent: WatchBackSeatIntent(),
                    phrases: ["Watch the back seat in \(.applicationName)", "Show the baby in \(.applicationName)"],
                    shortTitle: "Watch the back seat", systemImageName: "car.side.fill")
        AppShortcut(intent: StartJobIntent(),
                    phrases: ["Start \(\.$job) in \(.applicationName)"],
                    shortTitle: "Start a job", systemImageName: "play.fill")
    }
}

/// Baby phone: how to listen on the Apple Watch (shown when a Watch with Stork View is paired).
struct WatchHint: View {
    @ObservedObject private var watch = WatchLink.shared

    var body: some View {
        if watch.watchReady {
            VStack(alignment: .leading, spacing: 6) {
                Label(watch.watchOpen ? "Your Apple Watch is watching" : "Listen on your Apple Watch", systemImage: "applewatch")
                    .font(.subheadline.weight(.semibold))
                Text("Open Stork View on your Watch to see and hear the baby. For crying alerts on your wrist, use sound only and lock this phone. Keep Do Not Disturb off on this phone, or the Watch stays quiet too.")
                    .font(.caption).foregroundStyle(.secondary)
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 18))
        }
    }
}
