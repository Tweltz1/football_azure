import AVFoundation
import SwiftUI

private let navy = Color(red: 0.06, green: 0.11, blue: 0.2)
private let mint = Color(red: 0.51, green: 0.87, blue: 0.73)
private let peach = Color(red: 1.0, green: 0.62, blue: 0.52)
private let sky = Color(red: 0.55, green: 0.72, blue: 1.0)
private let sun = Color(red: 1.0, green: 0.82, blue: 0.45)
/// Text-and-button color: mint is too pale on white, so light mode uses a deep teal.
private let accent = Color(UIColor { $0.userInterfaceStyle == .dark
    ? UIColor(red: 0.51, green: 0.87, blue: 0.73, alpha: 1)
    : UIColor(red: 0.0, green: 0.45, blue: 0.38, alpha: 1) })

/// Start menu: four modes. The app reopens in the last mode used; each mode has a back button.
struct ContentView: View {
    @AppStorage("mode") private var mode = ""
    /// Screenshot runs can open a tab with the launch argument -startTab 1.
    @State private var tab = UserDefaults.standard.integer(forKey: "startTab")
    @ObservedObject private var launcher = MonitorLauncher.shared

    var body: some View {
        TabView(selection: $tab) {
            Tab("Monitor", systemImage: "video.fill", value: 0) {
                NavigationStack {
                    switch mode {
                    case "camera": CameraScreen(tesla: false) { mode = "" }
                    case "tesla": CameraScreen(tesla: true) { mode = "" }
                    case "solo": CameraScreen(tesla: false, solo: true) { mode = "" }
                    case "carplayone": CameraScreen(tesla: false, carPlay: true) { mode = "" }
                    case "babyphone": BabyPhoneScreen { mode = "" }
                    case "listen": ListenScreen { mode = "" }
                    case "driver": DriverScreen { mode = "" }
                    default: StartScreen { mode = $0 }
                    }
                }
                .id(mode)
            }
            Tab("Sleep log", systemImage: "moon.zzz.fill", value: 1) { SleepTab() }
            Tab("Moments", systemImage: "photo.on.rectangle", value: 2) { MomentsTab() }
            Tab("More", systemImage: "ellipsis.circle.fill", value: 3) { MoreTab() }
        }
        .tint(accent)
        .task { WatchLink.shared.start() }
        .onReceive(launcher.$requested) { job in
            guard let job else { return }
            launcher.requested = nil
            tab = 0
            guard job != mode else { return }
            // Siri asked for another job: stop the one running, then open the new one.
            ActiveMonitor.stop?()
            ActiveMonitor.stop = nil
            mode = job
        }
    }
}

// MARK: Start menu

struct StartScreen: View {
    let pick: (String) -> Void
    @State private var showGuide = UserDefaults.standard.string(forKey: "guideTopic") != nil
    /// Screenshot runs open an example straight away (launch argument -exampleMode carplayone).
    @State private var example: ModeExample.Key? = UserDefaults.standard.string(forKey: "exampleMode").map { ModeExample.Key(mode: $0) }
    @State private var snap: LastSnapshot.Snap? = { _ = SleepLog.shared; return LastSnapshot.load() }()
    @AppStorage("babyName") private var babyName = ""

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                HStack(alignment: .center) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Hi there 👋").font(.title3.weight(.semibold)).foregroundStyle(.secondary)
                        Text("Stork View").font(.largeTitle.bold())
                    }
                    Spacer()
                    Button { showGuide = true } label: {
                        Image(systemName: "book.fill").font(.title3).padding(6)
                    }
                    .buttonStyle(.bordered)
                    .buttonBorderShape(.circle)
                    .accessibilityLabel("Setup guide")
                }
                .padding(.top, 8)

                SignInCard()

                BabyDashboardCard(name: babyName.isEmpty ? "Baby" : babyName, snap: snap) {
                    if let snap { pick(snap.mode) }
                }

                HStack(spacing: 10) {
                    QuickChip(title: "Setup guide", symbol: "book.fill", color: sky) { showGuide = true }
                    QuickChip(title: "See examples", symbol: "eye.fill", color: peach) { example = ModeExample.Key(mode: "carplayone") }
                }

                Text("What is this phone for?").font(.title2.bold()).padding(.top, 4)

                ModeGroup(title: "At home", symbol: "house.fill") {
                    TwoPhoneCard(detail: "One phone stays by the crib, the other is with you. Pick this phone's job:") {
                        ModeCard(symbol: "headphones", color: sky, title: "Two phones - Parent phone",
                                 detail: "Hear and see the baby. Get alerts for crying, fussing, and movement.",
                                 example: { example = .init(mode: "listen") }, boxed: false) { pick("listen") }
                        Divider().padding(.leading, 82)
                        ModeCard(symbol: "ear.fill", color: mint, title: "Two phones - Baby phone",
                                 detail: "Stays by the crib. Listens, and can show the baby on camera.",
                                 example: { example = .init(mode: "babyphone") }, boxed: false) { pick("babyphone") }
                    }
                    ModeCard(symbol: "applewatch", color: sun, title: "This phone + Apple Watch",
                             detail: "Leave this iPhone in the baby's room as the Baby phone. See, hear and feel crying alerts on your Apple Watch. No second phone needed.",
                             example: { example = .init(mode: "watch") }) { pick("babyphone") }
                }

                ModeGroup(title: "Car with a Tesla screen", symbol: "bolt.car.fill") {
                    ModeCard(symbol: "video.fill", color: peach, title: "Tesla camera",
                             detail: "This iPhone is the camera, facing the baby. The Tesla screen shows it. Only one phone needed.",
                             example: { example = .init(mode: "tesla") }) { pick("tesla") }
                }

                ModeGroup(title: "Car with Apple CarPlay", symbol: "car.side.fill") {
                    ModeCard(symbol: "iphone.rear.camera", color: mint, title: "One-phone CarPlay",
                             detail: "Your phone faces the baby and stays connected to CarPlay. A baby card with a fresh snapshot shows on the CarPlay Dashboard. Only one phone needed.",
                             example: { example = .init(mode: "carplayone") }) { pick("carplayone") }
                    TwoPhoneCard(detail: "Set up one phone up front and one facing the baby. Pick this phone's job:") {
                        ModeCard(symbol: "car.side.rear.open", color: sun, title: "Two phones - Parent phone",
                                 detail: "Your phone up front on CarPlay. Shows the baby on the CarPlay screen and plays them through the car speakers.",
                                 example: { example = .init(mode: "driver") }, boxed: false) { pick("driver") }
                        Divider().padding(.leading, 82)
                        ModeCard(symbol: "video.fill", color: peach, title: "Two phones - Car seat phone",
                                 detail: "A second iPhone or iPad facing the baby. Sends the picture and sound to the Parent phone.",
                                 example: { example = .init(mode: "camera") }, boxed: false) { pick("camera") }
                    }
                }

                ModeGroup(title: "Car without a screen", symbol: "car.fill") {
                    ModeCard(symbol: "bell.fill", color: mint, title: "Car-seat watcher",
                             detail: "One iPhone above the car seat. Plays a soft lullaby when the baby falls asleep and a ping when they wake up. No other phone or screen needed.",
                             example: { example = .init(mode: "solo") }) { pick("solo") }
                }

                PhoneNameCard()

                Text("Tip: put Stork View on both phones. Each one picks its job here. Once paired, they can swap jobs any time.")
                    .font(.footnote).foregroundStyle(.secondary)
                StudioCredit().padding(.top, 4)
            }
            .padding()
        }
        .navigationBarTitleDisplayMode(.inline)
        .sheet(isPresented: $showGuide) { SetupGuide() }
        .sheet(item: $example) { key in
            ModeExample(mode: key.mode) { chosen in example = nil; pick(chosen) }
        }
        .onAppear { snap = LastSnapshot.load() }
        .modifier(LovingPromptModifier())
        .modifier(AppUpdateModifier())
    }

    private struct ModeGroup<Content: View>: View {
        let title: String
        let symbol: String
        @ViewBuilder let content: Content

        var body: some View {
            VStack(alignment: .leading, spacing: 10) {
                Label(title, systemImage: symbol).font(.headline).foregroundStyle(.secondary)
                content
            }
        }
    }

    private struct QuickChip: View {
        let title: String
        let symbol: String
        let color: Color
        let action: () -> Void

        var body: some View {
            Button(action: action) {
                HStack(spacing: 10) {
                    Image(systemName: symbol).font(.subheadline.weight(.bold)).foregroundStyle(navy)
                        .frame(width: 32, height: 32)
                        .background(color, in: RoundedRectangle(cornerRadius: 10))
                    Text(title).font(.subheadline.weight(.semibold)).foregroundStyle(.primary)
                    Spacer(minLength: 0)
                }
                .padding(10)
                .frame(maxWidth: .infinity)
                .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 16))
            }
            .buttonStyle(.plain)
        }
    }
}

/// The big card at the top of the home screen: the baby's latest picture, like a camera app's home.
struct BabyDashboardCard: View {
    let name: String
    let snap: LastSnapshot.Snap?
    let open: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                Image(systemName: "figure.child").font(.title3.weight(.semibold)).foregroundStyle(navy)
                    .frame(width: 44, height: 44)
                    .background(mint, in: Circle())
                Text(name).font(.title3.bold())
                Spacer()
                if snap != nil { Image(systemName: "chevron.right").foregroundStyle(.secondary) }
            }
            ZStack(alignment: .bottom) {
                if let snap {
                    Color.black
                    Image(uiImage: snap.image).resizable().scaledToFill()
                        .frame(maxWidth: .infinity, maxHeight: .infinity).clipped()
                    LinearGradient(colors: [.clear, .black.opacity(0.7)], startPoint: .center, endPoint: .bottom)
                    HStack(alignment: .bottom) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text("\(name)'s camera").font(.headline).foregroundStyle(.white)
                            if snap.fresh {
                                Label(snap.mood.title, systemImage: snap.mood.symbol).font(.subheadline.bold()).foregroundStyle(mint)
                            } else {
                                Label("Last picture · tap to watch", systemImage: "play.circle.fill")
                                    .font(.subheadline.bold()).foregroundStyle(.white.opacity(0.9))
                            }
                        }
                        Spacer()
                        Text(snap.time.formatted(.dateTime.month(.abbreviated).day().hour().minute()))
                            .font(.caption.monospacedDigit()).foregroundStyle(.white.opacity(0.85))
                    }
                    .padding(12)
                } else {
                    LinearGradient(colors: [Color(white: 0.35), Color(white: 0.15)], startPoint: .top, endPoint: .bottom)
                    VStack(spacing: 8) {
                        Image(systemName: "video.fill").font(.system(size: 34)).foregroundStyle(.white.opacity(0.75))
                        Text("Your baby's picture shows here after you set up a camera below.")
                            .font(.subheadline).multilineTextAlignment(.center).foregroundStyle(.white.opacity(0.85))
                            .padding(.horizontal, 24)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
            .aspectRatio(4 / 3, contentMode: .fit)
            .clipShape(RoundedRectangle(cornerRadius: 18))
        }
        .padding(14)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 24))
        .contentShape(RoundedRectangle(cornerRadius: 24))
        .onTapGesture { if snap != nil { open() } }
        .accessibilityAddTraits(snap != nil ? .isButton : [])
    }
}

/// "See example": what a mode looks like, without setting anything up.
struct ModeExample: View {
    struct Key: Identifiable { let mode: String; var id: String { mode } }
    @State var mode: String
    let use: (String) -> Void
    @Environment(\.dismiss) private var dismiss

    private var info: (title: String, blurb: String, topic: GuideTopic) {
        switch mode {
        case "babyphone": return ("Baby phone", "This phone stays by the crib. Its screen can go dark while it listens and films.", .babyPhone)
        case "watch": return ("This phone + Apple Watch", "Leave this iPhone by the crib. Your Apple Watch shows the baby, lets you hear them, and taps your wrist when they cry.", .babyPhone)
        case "listen": return ("Parent phone", "Your phone shows the baby and lets you hear them. You get alerts for crying, fussing, and movement.", .parentPhone)
        case "tesla": return ("Tesla camera", "This iPhone faces the baby. The Tesla screen shows the picture and whether the baby is sleeping, moving, or crying.", .tesla)
        case "camera": return ("Car seat phone", "This phone faces the baby and sends to your Parent phone up front, which shows the baby card on CarPlay.", .carPlay)
        case "driver": return ("Parent phone (CarPlay)", "Your phone up front, on CarPlay. The Car seat phone faces the baby and sends to it.", .carPlay)
        case "solo": return ("Car-seat watcher", "One iPhone above the car seat that dings by itself.", .solo)
        default: return ("One-phone CarPlay", "Your phone faces the baby and shows this baby card on the CarPlay Dashboard.", .oneCarPlay)
        }
    }

    /// How many devices, and (for two-phone setups) the other phone's job, so every example reads the same way.
    private var devices: (count: String, other: (title: String, mode: String)?) {
        switch mode {
        case "babyphone": return ("2 phones", ("Parent phone", "listen"))
        case "watch": return ("iPhone + Apple Watch", nil)
        case "listen": return ("2 phones", ("Baby phone", "babyphone"))
        case "camera": return ("2 devices", ("Parent phone (CarPlay)", "driver"))
        case "driver": return ("2 devices", ("Car seat phone", "camera"))
        default: return ("1 phone", nil)
        }
    }

    /// What this phone does in this job.
    private var features: [(symbol: String, text: String)] {
        switch mode {
        case "babyphone": return [
            ("video.fill", "Camera view, or sound only (then you can lock it)"),
            ("moon.fill", "Dark screen keeps it watching with the screen black"),
            ("music.note", "Plays soothing sounds and a night light the parent phone turns on"),
            ("speaker.wave.2.fill", "Plays your voice when you talk from the parent phone"),
            ("applewatch", "Or skip the second phone and listen on your Apple Watch"),
        ]
        case "watch": return [
            ("iphone", "The iPhone listens by the crib, with the camera or sound only"),
            ("applewatch", "Open Stork View on the Watch to see the baby and how they're doing"),
            ("speaker.wave.2.fill", "Turn on Hear the baby to listen on the Watch"),
            ("bell.badge.fill", "Crying taps your wrist (lock the iPhone and use sound only)"),
        ]
        case "listen": return [
            ("video.fill", "Live picture and sound from the baby phone"),
            ("bell.badge.fill", "Alerts for crying, fussing, and movement, also when locked"),
            ("mic.fill", "Talk to the baby with the microphone button"),
            ("music.note", "Start soothing sounds or the night light on the baby phone"),
            ("slider.horizontal.3", "Volume and which alerts you get in Settings"),
        ]
        case "camera": return [
            ("video.fill", "Faces the baby from the back seat headrest"),
            ("waveform", "Hears crying and sees sleeping, moving and awake"),
            ("arrow.left.arrow.right", "Sends it all to the phone up front"),
        ]
        case "driver": return [
            ("rectangle.on.rectangle", "Baby card on the CarPlay Dashboard"),
            ("speaker.wave.2.fill", "The baby's sound through the car speakers"),
            ("bell.badge.fill", "A ding when the baby cries"),
            ("exclamationmark.triangle.fill", "Back seat reminder when you turn the car off"),
        ]
        case "tesla": return [
            ("video.fill", "Faces the baby from the back seat headrest"),
            ("display", "Live video on the Tesla screen when parked, a fresh photo every 5 s while driving"),
            ("moon.zzz.fill", "Shows sleeping, moving or crying in big words"),
        ]
        case "solo": return [
            ("video.fill", "Faces the baby from the back seat headrest"),
            ("music.note", "A soft lullaby chime when the baby falls asleep"),
            ("bell.fill", "A different ping when they wake up"),
            ("moon.fill", "Dark screen keeps it watching with the screen black"),
        ]
        default: return [
            ("video.fill", "Faces the baby from the back seat headrest, connected to CarPlay"),
            ("rectangle.on.rectangle", "Baby card on the CarPlay Dashboard"),
            ("bell.badge.fill", "A ding when the baby cries"),
        ]
        }
    }

    var body: some View {
        let i = info
        let d = devices
        NavigationStack {
            ScrollView {
                VStack(spacing: 18) {
                    Text(i.blurb).font(.body).foregroundStyle(.secondary).multilineTextAlignment(.center)
                    Label(d.count, systemImage: d.count == "1 phone" ? "iphone" : mode == "watch" ? "applewatch" : "iphone.gen3.circle")
                        .font(.subheadline.weight(.semibold)).foregroundStyle(accent)
                        .padding(.horizontal, 12).padding(.vertical, 6)
                        .background(accent.opacity(0.12), in: Capsule())
                    if mode == "watch" { WatchExampleArt() } else { GuideArt(topic: i.topic) }
                    VStack(alignment: .leading, spacing: 10) {
                        Text("What this phone does").font(.headline)
                        ForEach(features, id: \.text) { f in
                            Label { Text(f.text).font(.subheadline) } icon: { Image(systemName: f.symbol).foregroundStyle(accent) }
                        }
                        if let o = d.other {
                            Divider()
                            Button { withAnimation { mode = o.mode } } label: {
                                Label("The other phone: \(o.title)", systemImage: "arrow.right.circle.fill")
                                    .font(.subheadline.weight(.semibold))
                            }
                        }
                    }
                    .padding(16)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 18))
                    NavigationLink { GuidePage(topic: i.topic) } label: {
                        Label("Full setup steps", systemImage: "list.number").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.bordered)
                    Button { use(mode == "watch" ? "babyphone" : mode) } label: {
                        Text("Use this phone for it").font(.headline).frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    Text("Example picture. Yours shows your own baby.")
                        .font(.caption).foregroundStyle(.secondary)
                }
                .padding()
            }
            .navigationTitle(i.title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
    }
}

/// The newest baby picture any mode saw, kept on this phone only for the home screen card.
enum LastSnapshot {
    struct Snap {
        let image: UIImage
        let time: Date
        let mood: BabyMood
        let mode: String
        var fresh: Bool { Date().timeIntervalSince(time) < 120 }
    }

    nonisolated(unsafe) private static var lastSave = Date.distantPast

    private static var url: URL {
        FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("last-baby.jpg")
    }

    /// At most every 10 seconds, so it costs nothing while watching.
    static func save(_ image: UIImage, mood: BabyMood) {
        let now = Date()
        guard now.timeIntervalSince(lastSave) > 10 else { return }
        let mode = UserDefaults.standard.string(forKey: "mode") ?? ""
        guard !mode.isEmpty else { return }
        lastSave = now
        let file = url
        DispatchQueue.global(qos: .utility).async {
            guard let data = image.jpegData(compressionQuality: 0.7) else { return }
            try? FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
            try? data.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            let d = UserDefaults.standard
            d.set(now.timeIntervalSince1970, forKey: "lastSnapTime")
            d.set(mood.rawValue, forKey: "lastSnapMood")
            d.set(mode, forKey: "lastSnapMode")
        }
    }

    /// Screenshot runs only: an example picture on the home card.
    static func saveDemo(_ image: UIImage) {
        guard let data = image.jpegData(compressionQuality: 0.8) else { return }
        try? FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? data.write(to: url, options: .atomic)
        let d = UserDefaults.standard
        d.set(Date().addingTimeInterval(-30).timeIntervalSince1970, forKey: "lastSnapTime")
        d.set(BabyMood.quiet.rawValue, forKey: "lastSnapMood")
        d.set("listen", forKey: "lastSnapMode")
        d.set("Ava", forKey: "babyName")
    }

    static func load() -> Snap? {
        let d = UserDefaults.standard
        let t = d.double(forKey: "lastSnapTime")
        guard t > 0, let mode = d.string(forKey: "lastSnapMode"),
              let data = try? Data(contentsOf: url), let image = UIImage(data: data) else { return nil }
        let mood = BabyMood(rawValue: d.string(forKey: "lastSnapMood") ?? "") ?? .quiet
        return Snap(image: image, time: Date(timeIntervalSince1970: t), mood: mood, mode: mode)
    }
}

/// "This phone's name": what the other phone sees in its nearby list and when it connects.
struct PhoneNameCard: View {
    @AppStorage("phoneName") private var phoneName = ""
    @AppStorage("babyName") private var babyName = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Label("This phone's name", systemImage: "iphone").font(.headline)
            TextField("Like Nursery or Tyler's iPhone", text: $phoneName)
                .textFieldStyle(.roundedBorder)
                .submitLabel(.done)
            Text("The other phone sees this name when it looks for nearby phones.")
                .font(.footnote).foregroundStyle(.secondary)
            Label("Baby's name", systemImage: "figure.child").font(.headline).padding(.top, 6)
            TextField("Shown on the home screen picture", text: $babyName)
                .textFieldStyle(.roundedBorder)
                .submitLabel(.done)
        }
        .padding(14)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 20))
    }
}

struct ModeCard: View {
    let symbol: String
    let color: Color
    let title: String
    let detail: String
    var example: (() -> Void)? = nil
    var boxed = true
    let action: () -> Void

    var body: some View {
        VStack(spacing: 0) {
            Button(action: action) {
                HStack(spacing: 14) {
                    Image(systemName: symbol)
                        .font(.title2.weight(.semibold))
                        .foregroundStyle(navy)
                        .frame(width: 54, height: 54)
                        .background(color, in: RoundedRectangle(cornerRadius: 16))
                    VStack(alignment: .leading, spacing: 3) {
                        Text(title).font(.headline).foregroundStyle(.primary)
                        Text(detail).font(.subheadline).foregroundStyle(.secondary).multilineTextAlignment(.leading)
                    }
                    Spacer(minLength: 0)
                    Image(systemName: "chevron.right").foregroundStyle(.tertiary)
                }
                .padding(14)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            if let example {
                Divider().padding(.leading, 82)
                Button(action: example) {
                    Label("See example", systemImage: "eye")
                        .font(.subheadline.weight(.semibold))
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.leading, 82).padding(.vertical, 10)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .foregroundStyle(accent)
            }
        }
        .background { if boxed { RoundedRectangle(cornerRadius: 20).fill(.thinMaterial) } }
    }
}

/// One box holding both jobs of a two-phone setup (each phone picks its own job).
struct TwoPhoneCard<Content: View>: View {
    let detail: String
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 8) {
                Image(systemName: "iphone.gen3").font(.subheadline.weight(.semibold))
                Image(systemName: "iphone.gen3").font(.subheadline.weight(.semibold)).padding(.leading, -6)
                Text("Two phones").font(.headline)
            }
            .foregroundStyle(accent)
            .padding(.horizontal, 14).padding(.top, 14)
            Text(detail).font(.subheadline).foregroundStyle(.secondary)
                .padding(.horizontal, 14).padding(.top, 4).padding(.bottom, 2)
            content
        }
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 20))
    }
}

/// Toolbar: "Menu" back button on the left, optional gear on the right.
private struct ModeToolbar: ViewModifier {
    let title: String
    let back: () -> Void
    var settings: (() -> Void)?

    func body(content: Content) -> some View {
        content
            .navigationTitle(title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button(action: back) { Label("Menu", systemImage: "chevron.left") }
                        .labelStyle(.titleAndIcon)
                }
                if let settings {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button(action: settings) { Image(systemName: "gearshape.fill") }
                            .accessibilityLabel("Settings")
                    }
                }
            }
    }
}

private extension View {
    func modeToolbar(_ title: String, back: @escaping () -> Void, settings: (() -> Void)? = nil) -> some View {
        modifier(ModeToolbar(title: title, back: back, settings: settings))
    }

    func card() -> some View {
        padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 18))
    }
}

/// Nearby phones to tap, AirDrop-style, on the phone that watches/listens.
struct NearbyList: View {
    let title: String
    let empty: String
    let items: [DriverStation.Nearby]
    let tap: (DriverStation.Nearby) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
            if items.isEmpty {
                HStack(spacing: 10) {
                    ProgressView()
                    Text(empty).font(.footnote).foregroundStyle(.secondary)
                }
            }
            ForEach(items) { item in
                Button { tap(item) } label: {
                    HStack(spacing: 12) {
                        Image(systemName: "iphone.radiowaves.left.and.right")
                            .font(.title2).foregroundStyle(accent)
                            .frame(width: 44, height: 44)
                            .background(mint.opacity(0.15), in: Circle())
                        VStack(alignment: .leading, spacing: 2) {
                            Text(item.name).font(.headline).foregroundStyle(.primary)
                            Text(item.saved ? "Ready, tap to connect" : "Tap to connect")
                                .font(.caption).foregroundStyle(.secondary)
                        }
                        Spacer()
                        Image(systemName: "chevron.right").foregroundStyle(.tertiary)
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
        }
        .card()
    }
}

/// Tells the sending phone's owner how to connect (no code to type any more).
struct TapHint: View {
    let name: String
    let hint: String

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: "dot.radiowaves.left.and.right").font(.title2).foregroundStyle(accent)
            VStack(alignment: .leading, spacing: 4) {
                Text("Shows up nearby as “\(name)”").font(.headline)
                Text(hint).font(.footnote).foregroundStyle(.secondary)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .card()
    }
}

extension View {
    /// "Parent phone wants to connect" Allow / Don't Allow, like AirDrop.
    func joinAlert(_ station: CameraStation) -> some View {
        alert(
            "\(station.request?.name ?? "A phone") wants to connect",
            isPresented: Binding(get: { station.request != nil }, set: { if !$0 { station.answer(false) } })
        ) {
            Button("Don't Allow", role: .cancel) { station.answer(false) }
            Button("Allow") { station.answer(true) }
        } message: {
            Text("It will see and hear this phone. You only need to allow it once.")
        }
    }
}

/// Big pairing code shown on the phone that is sending.
struct CodeCard: View {
    let code: String
    let hint: String

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Pairing code").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
            Text(code.map { String($0) }.joined(separator: " "))
                .font(.system(size: 44, weight: .heavy, design: .rounded)).monospacedDigit()
            Text(hint).font(.footnote).foregroundStyle(.secondary)
        }
        .card()
    }
}

/// Four-digit code entry on the phone that is receiving.
struct CodeEntry: View {
    let label: String
    @Binding var code: String

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(label).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
            TextField("4-digit code", text: $code)
                .keyboardType(.numberPad)
                .font(.title.monospacedDigit().weight(.bold))
                .multilineTextAlignment(.center)
                .padding(.vertical, 10)
                .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 14))
                .onChange(of: code) { _, value in
                    let digits = String(value.filter(\.isNumber).prefix(4))
                    if digits != value { code = digits }
                }
        }
    }
}

struct StatusPill: View {
    let text: String
    let good: Bool

    var body: some View {
        HStack(spacing: 6) {
            Circle().fill(good ? mint : Color.secondary).frame(width: 8, height: 8)
            Text(text).font(.subheadline.weight(.semibold))
        }
        .padding(.horizontal, 12).padding(.vertical, 6)
        .background(.thinMaterial, in: Capsule())
    }
}

struct BigButton: View {
    let title: String
    var symbol: String?
    var destructive = false
    let action: () -> Void

    var body: some View {
        Button(role: destructive ? .destructive : nil, action: action) {
            Label { Text(title) } icon: { if let symbol { Image(systemName: symbol) } }
                .font(.headline)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 6)
        }
        .buttonStyle(.borderedProminent)
        .tint(destructive ? .red.opacity(0.85) : mint)
        .foregroundStyle(destructive ? .white : navy)
        .controlSize(.large)
        .clipShape(RoundedRectangle(cornerRadius: 16))
    }
}

private struct DarkScreen: View {
    let text: String
    let wake: () -> Void

    var body: some View {
        Color.black.ignoresSafeArea()
            .overlay(Text(text).font(.footnote).foregroundStyle(.white.opacity(0.25)))
            .onTapGesture(perform: wake)
    }
}

// MARK: Home: the baby phone

struct BabyPhoneScreen: View {
    let back: () -> Void
    @StateObject private var station = CameraStation(home: true)
    @ObservedObject private var watch = WatchLink.shared
    @State private var darkScreen = false

    /// Who's listening: parent phones, and the Apple Watch (which is enough on its own).
    private var listeners: (text: String, good: Bool) {
        let phones = station.viewers == 0 ? nil
            : !station.viewerNames.isEmpty ? "Connected to \(station.viewerNames.joined(separator: " and "))"
            : station.viewers == 1 ? "Parent phone connected" : "\(station.viewers) parent phones connected"
        switch (phones, watch.watchOpen) {
        case let (phones?, true): return (phones + " and your Apple Watch", true)
        case let (phones?, false): return (phones, true)
        case (nil, true): return ("Your Apple Watch is listening", true)
        case (nil, false): return (watch.watchReady ? "Waiting for a parent phone or your Apple Watch" : "Waiting for the parent phone", false)
        }
    }

    var body: some View {
        ZStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if station.audioOnly {
                        SoundPanel(mood: station.running ? station.mood : nil,
                                   level: station.running ? station.level : 0,
                                   caption: station.running ? "Listening for the baby" : "Tap Start to begin")
                    } else {
                        LiveCameraPanel(station: station, placeholder: "Tap Start to begin")
                    }
                    StatusPill(text: listeners.text, good: listeners.good)
                    WatchHint()
                    DoNotDisturbTip()
                    if let problem = station.problem { Text(problem).font(.footnote).foregroundStyle(.orange) }
                    if station.talking {
                        Label("The parent phone is talking", systemImage: "mic.fill")
                            .font(.subheadline.weight(.semibold)).foregroundStyle(accent)
                    }
                    if let music = station.music {
                        HStack {
                            Label("Playing \(music.title)", systemImage: music.symbol).font(.subheadline.weight(.semibold))
                            Spacer()
                            Button("Stop") { station.stopMusic() }.buttonStyle(.bordered)
                        }
                        .card()
                    }
                    if !station.audioOnly && station.tooDark && station.running && !station.nightView && !station.lidarView && !station.lowLightBoost {
                        Text(CameraStation.nightViewAvailable
                             ? "It's too dark for the camera. Turn on a night view below, or rely on sound alerts."
                             : "It's too dark for the camera. Sound alerts still work. A small night light helps.")
                            .font(.footnote).foregroundStyle(.orange)
                    }
                    if station.measuresBreathing {
                        BreathRow(code: station.breath?.code, perMinute: station.breath?.perMinute)
                    }

                    if station.running {
                        BigButton(title: "Dark screen", symbol: "moon.fill") { darkScreen = true }
                        Button { station.nightLight = NightLightColor.amber.rawValue } label: {
                            Label("Night light", systemImage: "lightbulb.fill").font(.headline).frame(maxWidth: .infinity).padding(.vertical, 4)
                        }
                        .buttonStyle(.bordered)
                        .controlSize(.large)
                        if !station.audioOnly { MomentButtons().card() }
                    } else {
                        BigButton(title: "Start", symbol: "play.fill") { Task { await station.start() } }
                    }

                    TapHint(name: Pairing.name(or: "Baby Phone"), hint: "On the parent phone, pick Parent phone and tap \(Pairing.name(or: "Baby Phone")). Then tap Allow here. Only once, and after that the two phones can also swap jobs.")

                    VStack(alignment: .leading, spacing: 12) {
                        Toggle(isOn: Binding(get: { !station.audioOnly }, set: { on in Task { await station.setVideo(on) } })) {
                            Label("Camera", systemImage: "video.fill")
                        }
                        if !station.audioOnly && station.running {
                            HStack {
                                Button { station.rotation = (station.rotation + 90) % 360 } label: { Label("Rotate", systemImage: "rotate.right") }
                                Spacer()
                                Button { station.flip() } label: { Label("Flip", systemImage: "arrow.triangle.2.circlepath.camera") }
                            }
                            .font(.subheadline.weight(.semibold))
                        }
                        Text(station.audioOnly
                             ? "Sound only. You can lock this phone and it keeps listening."
                             : "With the camera on, keep this phone open and use Dark screen. If it locks, the picture pauses but sound keeps going.")
                            .font(.caption).foregroundStyle(.secondary)
                        if !station.audioOnly && CameraStation.nightViewAvailable {
                            Divider()
                            Toggle(isOn: Binding(get: { station.nightView }, set: { station.nightView = $0 })) {
                                Label("Front night view + breathing", systemImage: "moon.stars.fill")
                            }
                            Text("Uses the Face ID camera's own infrared light, so it sees in total darkness (gray shapes, closer is brighter). Point the screen side at the baby, about 0.5 to 1.5 m (2 to 5 ft) away. When the baby is still, it also shows about how many breaths a minute it sees. Not a medical device.")
                                .font(.caption).foregroundStyle(.secondary)
                        }
                        if !station.audioOnly {
                            Divider()
                            NightTestSwitches(station: station)
                        }
                    }
                    .card()

                    DisclosureGroup("Tips") {
                        VStack(alignment: .leading, spacing: 6) {
                            Text("• Put this phone near the crib, out of the baby's reach, and plug it in.")
                            Text("• Both phones need the same Wi-Fi, or to be close enough for AirDrop.")
                            Text("• Don't swipe Stork View closed.")
                            Button("Forget connected phones", role: .destructive) { station.forgetPhones() }
                                .font(.footnote).padding(.top, 4)
                        }
                        .font(.footnote).foregroundStyle(.secondary)
                        .padding(.top, 6)
                    }
                    .card()

                    if station.running {
                        Button("Stop", role: .destructive) { station.stop() }
                            .frame(maxWidth: .infinity)
                    }
                }
                .padding()
            }
            if darkScreen {
                DarkScreen(text: station.audioOnly ? "Listening. Tap to wake." : "Camera and sound on. Tap to wake.") { darkScreen = false }
            }
            if let light = station.nightLight.flatMap(NightLightColor.init(rawValue:)) {
                NightLightOverlay(color: light) { station.nightLight = $0?.rawValue }
            }
        }
        .statusBarHidden(darkScreen || station.nightLight != nil)
        .toolbar(darkScreen || station.nightLight != nil ? .hidden : .visible, for: .navigationBar)
        .toolbar(darkScreen || station.nightLight != nil ? .hidden : .visible, for: .tabBar)
        .modeToolbar("Baby phone", back: { station.stop(); back() })
        .joinAlert(station)
        .task { await station.start() }
    }
}

// MARK: Home: the parent phone

struct ListenScreen: View {
    let back: () -> Void
    @StateObject private var station = DriverStation(home: true)
    @State private var showSettings = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                if station.connected, station.picture != nil {
                    PicturePanel(image: station.picture, mood: station.mood, placeholder: "", eyes: station.eyes)
                } else {
                    SoundPanel(mood: station.running ? station.mood : nil, level: nil,
                               caption: !station.running ? (station.hasSaved ? "Start the baby phone, then tap Listen" : "Start the baby phone, then tap its name below")
                               : !station.connected ? station.status
                               : station.hearing ? "You're hearing the baby's room" : "Quiet. Sound comes on when there's a noise.")
                }

                if station.running && station.connected && station.picture != nil {
                    MomentButtons().card()
                }
                if station.running && !station.otherCameras.isEmpty {
                    RoomSwitcher(others: station.otherCameras) { station.switchTo($0.id) }
                }

                if station.running {
                    StatusPill(text: station.connected ? (station.hearing ? "Hearing the baby" : "Connected · quiet") + (station.route?.label.map { " · \($0)" } ?? "") : "Connecting…",
                               good: station.connected)
                    if station.picturePaused {
                        Text("The picture paused, but you can still hear the baby. Open Stork View on the baby phone and use Dark screen instead of locking it.")
                            .font(.footnote).foregroundStyle(.orange)
                    }
                    if station.connected && station.cameraTooDark && station.picture != nil {
                        Text("It's dark in the baby's room, so the picture is hard to see.").font(.footnote).foregroundStyle(.orange)
                    }
                    if station.connected && station.cameraBattery >= 0 && station.cameraBattery <= 1 {
                        Label("Camera battery \(Int((station.cameraBattery * 100).rounded()))%", systemImage: station.cameraBattery < 0.2 ? "battery.25" : "battery.75")
                            .font(.footnote.monospacedDigit())
                    }
                    if station.connected && station.cameraBattery >= 0 && station.cameraBattery < 0.2 {
                        Text("The baby phone's battery is low. Plug it in.").font(.footnote).foregroundStyle(.orange)
                    }
                    if let problem = station.cardProblem { Text(problem).font(.footnote).foregroundStyle(.orange) }
                    if station.notificationsOff {
                        Text("Notifications are off, so you'll only get the Lock Screen card chime. Turn them on in Settings > Notifications > Stork View.")
                            .font(.footnote).foregroundStyle(.orange)
                    }

                    if station.connected, let code = station.babyBreath {
                        BreathRow(code: code, perMinute: station.babyBreaths)
                    }
                    if station.connected {
                        LiveSoundRow(level: station.soundLevel, last: station.lastSound, overInternet: station.route == .internet)
                        TalkAndSoothe(station: station)
                    }

                    VStack(alignment: .leading, spacing: 10) {
                        HStack {
                            Image(systemName: "speaker.fill").foregroundStyle(.secondary)
                            Slider(value: Binding(get: { Double(station.volume) }, set: { station.volume = Float($0) }), in: 0...1)
                            Image(systemName: "speaker.wave.3.fill").foregroundStyle(.secondary)
                        }
                        Picker("Hear the baby", selection: Binding(get: { station.soundMode }, set: { station.soundMode = $0 })) {
                            ForEach(DriverStation.SoundMode.allCases, id: \.self) { Text($0.short).tag($0) }
                        }
                        .pickerStyle(.segmented)
                    }
                    .card()

                    if station.connected && station.cameraNight != nil {
                        CameraRemote(station: station, nightLabel: "Front night view + breathing")
                    }
                    HStack {
                        if station.picture != nil {
                            Button { station.turns += 1 } label: { Label("Rotate", systemImage: "rotate.right") }
                                .buttonStyle(.bordered)
                        }
                        Spacer()
                        Button("Stop", role: .destructive) { station.stop(); station.look() }.buttonStyle(.bordered).tint(.red)
                    }
                } else {
                    if let problem = station.problem { Text(problem).font(.footnote).foregroundStyle(.orange) }
                    if station.hasSaved {
                        BigButton(title: "Listen", symbol: "headphones") { station.start() }
                    }
                    NearbyList(title: "Nearby baby phones",
                               empty: "Looking… Open Stork View on the baby phone and pick Baby phone.",
                               items: station.nearby) { station.start(target: $0.id) }
                    Text("Lock this phone any time. A Baby's room card stays on your Lock Screen, and alerts come through.")
                        .font(.caption).foregroundStyle(.secondary)
                    if InternetRelay.available {
                        Label(station.awayReady ? "Ready to listen away from home too, over cellular or any Wi-Fi."
                                                : "Connect once at home, then you can listen away from home too.",
                              systemImage: "globe")
                            .font(.caption).foregroundStyle(.secondary)
                    }
                }
            }
            .padding()
        }
        .scrollDismissesKeyboard(.interactively)
        .routeBanner(station.routeNotice)
        .modeToolbar("Parent phone", back: { station.stop(); back() }, settings: { showSettings = true })
        .onAppear { station.look() }
        .sheet(isPresented: $showSettings) { ListenSettings(station: station) }
    }
}

struct ListenSettings: View {
    @ObservedObject var station: DriverStation
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Picker("Hear the baby", selection: Binding(get: { station.soundMode }, set: { station.soundMode = $0 })) {
                        ForEach(DriverStation.SoundMode.allCases, id: \.self) { Text($0.title).tag($0) }
                    }
                    Picker("Pick up", selection: Binding(get: { station.sensitivity }, set: { station.sensitivity = $0 })) {
                        ForEach(SoundGate.Sensitivity.allCases, id: \.self) { Text($0.title).tag($0) }
                    }
                } header: { Text("Sound") } footer: {
                    Text("\"Baby sounds only\" stays silent until the phone recognizes the baby (crying, whimpering, babbling, laughing), so TV, talking, fans, echo and the soothing sound stay quiet. \"Any noise\" plays any sound louder than the room's hum. Both keep the first moment and play live for a few seconds after.")
                }
                Section {
                    Toggle("Crying", isOn: Binding(get: { station.cryAlerts }, set: { station.cryAlerts = $0 }))
                    Toggle("Fussing", isOn: Binding(get: { station.fussAlerts }, set: { station.fussAlerts = $0 }))
                    Toggle("Moving (camera on)", isOn: Binding(get: { station.motionAlerts }, set: { station.motionAlerts = $0 }))
                    Toggle("Any sound", isOn: Binding(get: { station.noiseAlerts }, set: { station.noiseAlerts = $0 }))
                } header: { Text("Notify me when the baby is…") } footer: {
                    Text("Fussing means little sounds that keep coming back, not one bump. You always get a notification if the baby phone disconnects.")
                }
                Section {
                    Toggle(isOn: Binding(get: { station.breathAlerts }, set: { station.breathAlerts = $0 })) {
                        HStack(spacing: 6) {
                            Text("No breathing movement")
                            Text("BETA").font(.caption2.weight(.bold)).padding(.horizontal, 6).padding(.vertical, 2)
                                .background(.orange.opacity(0.2), in: Capsule()).foregroundStyle(.orange)
                        }
                    }
                } header: { Text("Breathing alert (Beta)") } footer: {
                    Text("Off unless you turn it on. Needs the baby phone's camera with Front night view + breathing (or Back LiDAR night view) on. If the baby is still and quiet and Stork View stops seeing the breathing rhythm for about \(DriverStation.breathAlertSeconds) seconds, you get a \"Check on the baby\" notification, about half a minute after the change.\n\nThis is an experiment, not a medical or safety device, and it is not an apnea or SIDS monitor. It can miss real problems and it will sometimes go off when the baby is fine (blankets, a turned head, a bumped phone, the baby out of view). Never rely on it. Follow safe sleep guidance and check on your baby in person.")
                }
                if InternetRelay.available {
                    Section {
                        Label(station.awayReady ? "Ready" : "Connect once at home first", systemImage: "globe")
                        if station.hasSaved {
                            Button("Forget saved baby phones", role: .destructive) { station.forgetSaved() }
                        }
                    } header: { Text("Away from home") } footer: {
                        Text("Home Wi-Fi comes first, then phone to phone. If neither works (you're out), Stork View connects over the internet. It's encrypted on the phones, the picture is smaller, and sound only comes when there's a noise, to save data.")
                    }
                }
                Section {
                    Text("Not a medical or safety device. Check on your baby in person.")
                        .font(.footnote).foregroundStyle(.secondary)
                }
            }
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
    }
}

/// Flip and Night view for the camera phone, from the phone that's watching.
/// Night test switches on the camera phone itself: low-light boost and (Pro iPhones) LiDAR view.
struct NightTestSwitches: View {
    @ObservedObject var station: CameraStation

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Try other night options").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
            Toggle(isOn: Binding(get: { station.lowLightBoost }, set: { station.lowLightBoost = $0 })) {
                Label("Low-light boost night mode", systemImage: "sun.max.fill").font(.subheadline.weight(.semibold))
            }
            Text("Brightens the normal camera in a dim room (a night-light helps). Grainier, and not for pitch black.")
                .font(.caption).foregroundStyle(.secondary)
            if CameraStation.lidarAvailable {
                Toggle(isOn: Binding(get: { station.lidarView }, set: { station.lidarView = $0 })) {
                    Label("Back LiDAR night view (Pro only)", systemImage: "dot.radiowaves.forward").font(.subheadline.weight(.semibold))
                }
                Text("Uses the back LiDAR sensor, so it sees shapes in total darkness (gray, closer is brighter). Point the back of the phone at the baby.")
                    .font(.caption).foregroundStyle(.secondary)
            } else {
                Text("Back LiDAR night view needs an iPhone Pro (12 Pro or newer). This phone doesn't have the sensor.")
                    .font(.caption).foregroundStyle(.secondary)
            }
        }
    }
}

/// Baby phone reminder: Do Not Disturb keeps calls, texts and alerts from buzzing or ringing by the
/// crib, and stops a phone call from taking over the microphone and pausing the monitor.
struct DoNotDisturbTip: View {
    @AppStorage("dndTipHidden") private var hidden = false

    var body: some View {
        if !hidden {
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Label("Turn on Do Not Disturb", systemImage: "moon.fill").font(.subheadline.weight(.semibold))
                    Spacer()
                    Button("Got it") { hidden = true }.font(.caption.weight(.semibold))
                }
                Text("On this phone, swipe down from the top-right corner, tap Focus, then Do Not Disturb. That stops calls, texts and alerts from buzzing or ringing by the crib, and stops a phone call from pausing the monitor. Stork View keeps listening.")
                    .font(.caption).foregroundStyle(.secondary)
            }
            .card()
        }
    }
}

struct CameraRemote: View {
    @ObservedObject var station: DriverStation
    let nightLabel: String

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Button { station.cameraCommand("flip") } label: {
                Label("Flip the other phone's camera", systemImage: "arrow.triangle.2.circlepath.camera")
            }
            .font(.subheadline.weight(.semibold))
            if station.cameraNightOK {
                Toggle(isOn: Binding(get: { station.cameraNight == true },
                                     set: { station.cameraCommand($0 ? "night-on" : "night-off") })) {
                    Label(nightLabel, systemImage: "moon.stars.fill").font(.subheadline.weight(.semibold))
                }
                Text("Front night view uses the other phone's Face ID camera and its own infrared light, so point its screen side at the baby. Flip switches the night views off.")
                    .font(.caption).foregroundStyle(.secondary)
            }
            if station.cameraBoost != nil {
                Toggle(isOn: Binding(get: { station.cameraBoost == true },
                                     set: { station.cameraCommand($0 ? "boost-on" : "boost-off") })) {
                    Label("Low-light boost night mode", systemImage: "sun.max.fill").font(.subheadline.weight(.semibold))
                }
            }
            if station.cameraLidarOK {
                Toggle(isOn: Binding(get: { station.cameraLidar == true },
                                     set: { station.cameraCommand($0 ? "lidar-on" : "lidar-off") })) {
                    Label("Back LiDAR night view (Pro only)", systemImage: "dot.radiowaves.forward").font(.subheadline.weight(.semibold))
                }
            }
        }
        .card()
    }
}

/// Breathing readout line (night view at home). An estimate, never a medical number.
struct BreathRow: View {
    let code: String?
    let perMinute: Int?

    private var text: String {
        switch code {
        case "breathing": return perMinute.map { "Breathing motion: about \($0) a minute" } ?? "Breathing motion seen"
        case "moving": return "Moving, so breathing isn't measured"
        case "unclear": return "Can't see a breathing rhythm right now"
        default: return "Measuring breathing… keep the baby in view"
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Label {
                Text(text)
            } icon: {
                Image(systemName: code == "breathing" ? "lungs.fill" : "lungs")
                    .foregroundStyle(code == "breathing" ? Color.green : Color.secondary)
            }
            .font(.subheadline.weight(.semibold))
            Text("Estimate from the night view, not a medical device.")
                .font(.caption).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .card()
    }
}

/// Big status panel for the sound-only monitor, with an optional live loudness bar.
struct SoundPanel: View {
    let mood: BabyMood?
    let level: Float?
    let caption: String

    var body: some View {
        VStack(spacing: 14) {
            Image(systemName: mood?.symbol ?? "ear")
                .font(.system(size: 56))
                .foregroundStyle(mood == .crying || mood == .fussing ? .orange : mood == .noise || mood == .moving ? .yellow : mint)
            if let mood { Text(mood.title).font(.title.bold()).foregroundStyle(.white) }
            Text(caption).font(.callout).foregroundStyle(.white.opacity(0.8)).multilineTextAlignment(.center)
            if let level {
                GeometryReader { box in
                    ZStack(alignment: .leading) {
                        Capsule().fill(.white.opacity(0.12))
                        Capsule().fill(mint).frame(width: box.size.width * CGFloat(min(1, level * 8)))
                    }
                }
                .frame(height: 8)
                .animation(.linear(duration: 0.1), value: level)
                .accessibilityLabel("Sound level")
            }
        }
        .padding(24)
        .frame(maxWidth: .infinity, minHeight: 240)
        .background(navy, in: RoundedRectangle(cornerRadius: 22))
    }
}

// MARK: Car: car seat phone (camera)

struct CameraScreen: View {
    /// Tesla: the car's own screen watches. Otherwise (CarPlay) the driver's phone does.
    let tesla: Bool
    /// Car without a screen: this phone works alone and dings.
    var solo = false
    /// One-phone CarPlay: this phone is the camera and the CarPlay phone, and shows its own baby card.
    var carPlay = false
    let back: () -> Void
    @StateObject private var station = CameraStation()
    @State private var darkScreen = false

    var body: some View {
        ZStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    LiveCameraPanel(station: station)
                    if station.running {
                        HStack {
                            Button { station.rotation = (station.rotation + 90) % 360 } label: { Label("Rotate", systemImage: "rotate.right") }
                            Spacer()
                            Button { station.flip() } label: { Label("Flip", systemImage: "arrow.triangle.2.circlepath.camera") }
                        }
                        .font(.subheadline.weight(.semibold))
                        .card()
                        MomentButtons().card()
                    }
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Set up").font(.headline)
                        StepRow(number: 1, text: "Mount this phone on the back seat headrest, camera facing the baby (for a forward-facing seat, use the back of a front headrest). Plug it in.")
                        StepRow(number: 2, text: "Check the picture above. Use Rotate if it's sideways, Flip to switch cameras.")
                        if carPlay {
                            StepRow(number: 3, text: "Keep this phone connected to CarPlay: wireless CarPlay, or a USB cable long enough to reach the headrest. The baby card shows on the CarPlay Dashboard (swipe to the screen with the widgets and cards). If it's missing: turn on Settings > Stork View > Live Activities, and check Live Activities are allowed in Settings > General > CarPlay > your car.")
                        } else if solo {
                            StepRow(number: 3, text: "Pick the dings you want below. They play from this phone, so turn its volume up. The baby may hear them too.")
                        } else if tesla {
                            StepRow(number: 3, text: "Follow the Tesla steps below.")
                        } else {
                            StepRow(number: 3, text: "On the driver's phone, open Stork View, under Car with Apple CarPlay pick Two phones - Parent phone, and tap \(Pairing.name(or: "Car seat phone")). Tap Allow here (only the first time).")
                        }
                        StepRow(number: 4, text: "Tap Dark screen to turn this screen black. The camera keeps going.")
                    }
                    .font(.footnote)
                    .card()
                    if tesla {
                        CarScreenCard(screen: station.carScreen)
                    }
                    if solo {
                        SoloDingCard(station: station)
                    }
                    if let problem = station.problem { Text(problem).font(.footnote).foregroundStyle(.orange) }
                    if carPlay, let problem = station.cardProblem { Text(problem).font(.footnote).foregroundStyle(.orange) }
                    if carPlay {
                        Text("The card's picture refreshes about every 4 seconds and says what the baby is doing: Sleeping, Awake, Moving or Crying. Crying also makes the card chime. Apple doesn't let baby-camera apps put their own icon or video on the CarPlay screen, so the Dashboard card is how it shows.")
                            .font(.caption).foregroundStyle(.secondary)
                    }
                    if station.tooDark && station.running && !station.nightView && !station.lidarView && !station.lowLightBoost {
                        Text(CameraStation.nightViewAvailable
                             ? "It's too dark to see much. Turn on a night view below, or rely on sound and crying alerts."
                             : "It's too dark to see much. Sound and crying alerts still work.")
                            .font(.footnote).foregroundStyle(.orange)
                    }
                    if station.running {
                        BigButton(title: "Dark screen", symbol: "moon.fill") { darkScreen = true }
                        if CameraStation.nightViewAvailable {
                            VStack(alignment: .leading, spacing: 6) {
                                Toggle(isOn: Binding(get: { station.nightView }, set: { station.nightView = $0 })) {
                                    Label("Front night view", systemImage: "moon.stars.fill").font(.subheadline.weight(.semibold))
                                }
                                Text("Uses the Face ID camera's own infrared light, so it works in total darkness. Shows a gray shape view (closer is brighter), not a color photo. Uses the front camera: point the screen side at the baby, about 0.5 to 1.5 m (2 to 5 ft) away.")
                                    .font(.caption).foregroundStyle(.secondary)
                            }
                            .card()
                        }
                        NightTestSwitches(station: station).card()
                    } else {
                        BigButton(title: "Start Camera", symbol: "video.fill") { Task { await station.start() } }
                    }
                    if !tesla && !solo && !carPlay {
                        StatusPill(text: station.viewers == 0 ? "Waiting for the driver's phone" : "Connected to the driver's phone",
                                   good: station.viewers > 0)
                        TapHint(name: Pairing.name(or: "Car seat phone"), hint: "On the driver's phone, under Car with Apple CarPlay, pick Two phones - Parent phone and tap \(Pairing.name(or: "Car seat phone")). Then tap Allow here. Only once.")
                    }
                    Text("Keep Stork View open on this phone and plug it in. Mount it securely so it can't fly loose.")
                        .font(.caption).foregroundStyle(.secondary)
                    if station.running {
                        Button("Stop Camera", role: .destructive) { station.stop() }.frame(maxWidth: .infinity)
                    }
                }
                .padding()
            }
            if darkScreen {
                DarkScreen(text: "Camera is on. Tap to wake.") { darkScreen = false }
            }
        }
        .statusBarHidden(darkScreen)
        .toolbar(darkScreen ? .hidden : .visible, for: .navigationBar)
        .toolbar(darkScreen ? .hidden : .visible, for: .tabBar)
        .modeToolbar(carPlay ? "One-phone CarPlay" : solo ? "Car-seat watcher" : tesla ? "Tesla camera" : "Car seat phone", back: { station.stop(); back() })
        .joinAlert(station)
        .task { station.solo = solo; station.carPlayCard = carPlay; await station.start() }
    }
}

/// Car without a screen: which dings this phone plays by itself.
struct SoloDingCard: View {
    @ObservedObject var station: CameraStation

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Label("Chime on this phone when the baby…", systemImage: "bell.fill").font(.headline)
            Toggle("Falls asleep (soft lullaby)", isOn: Binding(get: { station.dingSleep }, set: { station.dingSleep = $0 }))
            Toggle("Wakes up (bright ping)", isOn: Binding(get: { station.dingWake }, set: { station.dingWake = $0 }))
            Toggle("Fusses (ding)", isOn: Binding(get: { station.dingFuss }, set: { station.dingFuss = $0 }))
            Toggle("Cries (double ding)", isOn: Binding(get: { station.dingCry }, set: { station.dingCry = $0 }))
            if let last = station.lastDing {
                Text("Last ding: \(last.title) at \(last.at.formatted(date: .omitted, time: .shortened))")
                    .font(.subheadline.weight(.semibold))
            }
            HStack {
                Text("Hear them:").font(.subheadline)
                Button("Asleep") { station.testDing(.asleep) }
                Button("Awake") { station.testDing(.awake) }
                Button("Ding") { station.testDing(.ding) }
            }
            .buttonStyle(.bordered)
            Text("Asleep means eyes closed for about 2 minutes (or 10 quiet minutes if the face isn't in view). Awake means eyes open, or moving for a while after being still; bumpy roads can fool it. Fussing and crying come from sound. Breathing isn't checked in the car because road shake is far bigger than a baby's breathing. Not a safety device.")
                .font(.caption).foregroundStyle(.secondary)
        }
        .card()
    }
}

// MARK: Car: driver's phone

struct DriverScreen: View {
    let back: () -> Void
    @StateObject private var station = DriverStation()
    @AppStorage("pairCode") private var pairCode = ""
    @State private var showSettings = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                PicturePanel(image: station.connected ? station.picture : nil,
                             mood: station.running ? station.mood : nil,
                             placeholder: station.running ? station.status : (station.hasSaved ? "Open Stork View on the Car seat phone, then tap Watch" : "Open Stork View on the Car seat phone, then tap its name below"))
                if station.running && station.connected && station.picture != nil {
                    MomentButtons().card()
                }
                if station.running && !station.otherCameras.isEmpty {
                    RoomSwitcher(others: station.otherCameras) { station.switchTo($0.id) }
                }
                if station.running {
                    StatusPill(text: station.connected ? (station.route?.label.map { "Connected · \($0)" } ?? "Connected") : station.status, good: station.connected)
                    if station.cameraTooDark && station.connected {
                        Text("It's dark back there, so the picture is hard to see. You can still hear the baby.").font(.footnote).foregroundStyle(.orange)
                    }
                    if station.connected && station.cameraBattery >= 0 && station.cameraBattery <= 1 {
                        Label("Camera battery \(Int((station.cameraBattery * 100).rounded()))%", systemImage: station.cameraBattery < 0.2 ? "battery.25" : "battery.75")
                            .font(.footnote.monospacedDigit())
                    }
                    if station.connected && station.cameraBattery >= 0 && station.cameraBattery < 0.2 {
                        Text("The camera phone's battery is low. Plug it in.").font(.footnote).foregroundStyle(.orange)
                    }
                    if let problem = station.cardProblem { Text(problem).font(.footnote).foregroundStyle(.orange) }
                    HStack {
                        Image(systemName: "speaker.fill").foregroundStyle(.secondary)
                        Slider(value: Binding(get: { Double(station.volume) }, set: { station.volume = Float($0) }), in: 0...1)
                        Image(systemName: "speaker.wave.3.fill").foregroundStyle(.secondary)
                    }
                    .card()
                    if station.connected && station.cameraNight != nil {
                        CameraRemote(station: station, nightLabel: "Front night view")
                    }
                    HStack {
                        Button { station.turns += 1 } label: { Label("Rotate", systemImage: "rotate.right") }
                            .buttonStyle(.bordered)
                        Spacer()
                        Button("Stop", role: .destructive) { station.stop(); station.look() }.buttonStyle(.bordered).tint(.red)
                    }
                } else {
                    if let problem = station.problem { Text(problem).font(.footnote).foregroundStyle(.orange) }
                    if station.hasSaved {
                        BigButton(title: "Watch", symbol: "eye.fill") { station.start(code: pairCode) }
                    }
                    NearbyList(title: "Nearby car seat phones",
                               empty: "Looking… On the other iPhone or iPad, open Stork View and pick Car seat phone.",
                               items: station.nearby) { station.start(code: pairCode, target: $0.id) }
                }
                CarScreenCard(screen: station.carScreen)
                Text("Glance only, like a mirror. Not a medical or safety device. Never leave a child alone in a car.")
                    .font(.caption).foregroundStyle(.secondary)
            }
            .padding()
        }
        .scrollDismissesKeyboard(.interactively)
        .routeBanner(station.routeNotice)
        .modeToolbar("Car parent phone", back: { station.stop(); back() }, settings: { showSettings = true })
        .onAppear { station.look() }
        .sheet(isPresented: $showSettings) { DriverSettings(station: station) }
    }
}

/// A numbered step: a small filled circle with the number, then the text.
struct StepRow: View {
    let number: Int
    let text: String

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 10) {
            Text("\(number)")
                .font(.caption.weight(.heavy))
                .foregroundStyle(.white)
                .frame(width: 24, height: 24)
                .background(accent, in: Circle())
            Text(text)
        }
    }
}

/// "Show on the car's screen": for a Tesla (or any car with a web browser). See CarScreen.
struct CarScreenCard: View {
    @ObservedObject var screen: CarScreen

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Toggle(isOn: Binding(get: { screen.wanted }, set: { screen.wanted = $0; screen.objectWillChange.send() })) {
                Label("Show on a Tesla screen", systemImage: "car.fill").font(.headline)
            }
            if !screen.on && screen.problem == nil {
                Text("Turn this on to see the baby on your Tesla's screen. No cables or hotspot needed.")
                    .foregroundStyle(.secondary)
            }
            if screen.on {
                if screen.carWatching {
                    StatusPill(text: "The car screen is showing the back seat", good: true)
                } else {
                    StatusPill(text: screen.connected ? "Ready for the car screen" : "Connecting to the internet...", good: screen.connected)
                }
                StepRow(number: 1, text: "In the Tesla, tap the browser and go to:")
                Text("weltzcraft.com/storkview/car")
                    .font(.title3.weight(.bold))
                    .textSelection(.enabled)
                    .padding(.leading, 36)
                StepRow(number: 2, text: "Type this code on the Tesla and tap Connect:")
                Text("\(screen.code.prefix(3)) \(screen.code.suffix(3))")
                    .font(.system(size: 40, weight: .heavy, design: .rounded)).monospacedDigit()
                    .padding(.leading, 36)
                StepRow(number: 3, text: "Tap Allow when this phone asks.")
                StepRow(number: 4, text: "Tap \"Tap to start\" on the Tesla. Done! Bookmark the page; next time it connects by itself while this switch is on.")
                Text("Live picture while parked. While driving, Tesla stops video, so the screen shows a still photo every 5 seconds and big words like Sleeping, Moving or Crying. Uses this phone's data: about 150 MB an hour while parked, much less while driving. Encrypted on the phone.")
                    .foregroundStyle(.secondary)
                if let problem = screen.problem { Text(problem).foregroundStyle(.orange) }
                Button("Disconnect all car screens", role: .destructive) { screen.forgetAll() }
                    .font(.footnote.weight(.semibold))
            } else if let problem = screen.problem {
                Text(problem).foregroundStyle(.orange)
            }
        }
        .font(.footnote)
        .card()
        .alert("Allow this car screen?", isPresented: Binding(get: { screen.asking }, set: { if !$0 { screen.deny() } })) {
            Button("Allow") { screen.allow() }
            Button("Don't Allow", role: .cancel) { screen.deny() }
        } message: {
            Text("A screen typed your code \(screen.code.prefix(3)) \(screen.code.suffix(3)). Only tap Allow if it's your car. It will then see the back seat.")
        }
        .onAppear { if screen.wanted { screen.start() } }
        .onDisappear { screen.stop() }
        .onChange(of: screen.carWatching) { was, now in
            // The Tesla page stopped (car turned off, usually): remind about the baby if it stays gone.
            guard was, !now else { return }
            DispatchQueue.main.asyncAfter(deadline: .now() + 45) {
                MainActor.assumeIsolated {
                    if screen.on && !screen.carWatching { BackSeatReminder.shared.remind(why: "The Tesla screen disconnected.") }
                }
            }
        }
    }
}

struct DriverSettings: View {
    @ObservedObject var station: DriverStation
    @Environment(\.dismiss) private var dismiss
    @AppStorage("pairCode") private var miniCode = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("In the car") {
                    Toggle("Show the picture on the car screen", isOn: Binding(get: { station.showPictureInCar }, set: { station.showPictureInCar = $0 }))
                    Toggle("Chime when the baby cries", isOn: Binding(get: { station.cryAlerts }, set: { station.cryAlerts = $0 }))
                }
                Section {
                    Text("1. On this phone: Settings > Personal Hotspot. Turn on Allow Others to Join and Maximize Compatibility.")
                    Text("2. Once, on a computer with Chrome or Edge: open weltzcraft.com/backseatview/camera, plug the camera in by USB and click Install. Type this phone's hotspot name and password when asked.")
                    Text("3. In the car: switch the camera on, keep your hotspot on, and tap Connect to the mini camera below.")
                    Link("Open the setup page", destination: URL(string: "https://weltzcraft.com/backseatview/camera/")!)
                    if !station.running {
                        Button("Connect to the mini camera") { dismiss(); station.start(code: miniCode) }
                    }
                } header: { Text("Mini camera (DIY, optional)") } footer: {
                    Text("Only if you built the small rechargeable camera. Most people use a second iPhone or iPad as the Car seat phone instead.")
                }
                Section {
                    Text("With iOS 26, a Stork View card appears on your CarPlay Dashboard while you're watching. It shows a picture that refreshes every few seconds and says what the baby is doing: Sleeping, Awake, Moving or Crying.")
                    Text("Don't see it? Turn on Settings > Stork View > Live Activities, and check Live Activities are allowed in Settings > General > CarPlay > your car.")
                        .foregroundStyle(.secondary)
                } header: { Text("Car screen") }
            }
            .font(.subheadline)
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
    }
}

/// Camera phone's own preview: the live camera (smooth) for the normal camera, the 2-3 pictures a
/// second for the night views (they're drawn from depth, not the live camera).
struct LiveCameraPanel: View {
    @ObservedObject var station: CameraStation
    var placeholder = "Tap Start Camera"

    var body: some View {
        if station.running && !station.nightView && !station.lidarView {
            ZStack(alignment: .topLeading) {
                RoundedRectangle(cornerRadius: 22).fill(navy)
                LiveCameraView(session: station.captureSession, rotation: station.rotation)
                    .clipShape(RoundedRectangle(cornerRadius: 22))
                Label(station.mood.title(eyes: station.eyes), systemImage: station.mood.symbol(eyes: station.eyes))
                    .font(.subheadline.weight(.bold))
                    .padding(.horizontal, 10).padding(.vertical, 6)
                    .background(.black.opacity(0.55), in: Capsule())
                    .foregroundStyle(.white)
                    .padding(10)
            }
            .frame(height: 320)
            .accessibilityLabel("Live camera")
        } else {
            PicturePanel(image: station.preview, mood: station.running ? station.mood : nil, placeholder: placeholder)
        }
    }
}

struct LiveCameraView: UIViewRepresentable {
    let session: AVCaptureSession
    let rotation: Int

    final class PreviewView: UIView {
        override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }
        var preview: AVCaptureVideoPreviewLayer { layer as! AVCaptureVideoPreviewLayer }
        var rotation = 90

        /// The camera's connection is replaced on Flip, so the turn is put back on each layout.
        func applyRotation() {
            guard let connection = preview.connection else { return }
            let angle = CGFloat(rotation)
            if connection.isVideoRotationAngleSupported(angle) { connection.videoRotationAngle = angle }
        }

        override func layoutSubviews() {
            super.layoutSubviews()
            applyRotation()
        }
    }

    func makeUIView(context: Context) -> PreviewView {
        let view = PreviewView()
        view.preview.session = session
        view.preview.videoGravity = .resizeAspect
        view.backgroundColor = .clear
        return view
    }

    func updateUIView(_ view: PreviewView, context: Context) {
        view.rotation = rotation
        view.applyRotation()
        view.setNeedsLayout()
    }
}

struct PicturePanel: View {
    let image: UIImage?
    let mood: BabyMood?
    let placeholder: String
    var eyes: String?

    var body: some View {
        ZStack(alignment: .topLeading) {
            RoundedRectangle(cornerRadius: 22).fill(navy)
            if let image {
                Image(uiImage: image).resizable().scaledToFit()
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .clipShape(RoundedRectangle(cornerRadius: 22))
            } else {
                VStack(spacing: 12) {
                    Image(systemName: "figure.child").font(.system(size: 60)).foregroundStyle(mint)
                    Text(placeholder).font(.callout).foregroundStyle(.white.opacity(0.8))
                        .multilineTextAlignment(.center).padding(.horizontal)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            if let mood {
                Label(mood.title(eyes: eyes), systemImage: mood.symbol(eyes: eyes))
                    .font(.subheadline.weight(.bold))
                    .padding(.horizontal, 10).padding(.vertical, 6)
                    .background(.black.opacity(0.55), in: Capsule())
                    .foregroundStyle(.white)
                    .padding(10)
            }
        }
        .frame(height: 320)
        .accessibilityLabel("Baby picture")
    }
}

/// "© <year> Weltzcraft Studios" copyright line; the name links to the studio site.
struct StudioCredit: View {
    var body: some View {
        HStack(spacing: 4) {
            Text("© \(String(Calendar.current.component(.year, from: Date())))")
            Link(destination: URL(string: "https://weltzcraft.com")!) {
                Text("Weltzcraft Studios").fontWeight(.semibold)
            }
        }
        .font(.caption2)
        .foregroundStyle(.secondary)
        .tint(.secondary)
        .frame(maxWidth: .infinity)
    }
}

/// Small pop-up at the top that says how the phones are connected now (Wi-Fi or phone to phone).
struct RouteBanner: ViewModifier {
    let text: String?

    func body(content: Content) -> some View {
        content.overlay(alignment: .top) {
            if let text {
                Label(text, systemImage: text.contains("phone to phone") ? "iphone.radiowaves.left.and.right" : "wifi")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                    .background(navy.opacity(0.95), in: Capsule())
                    .shadow(radius: 6)
                    .padding(.top, 8)
                    .padding(.horizontal, 16)
                    .transition(.move(edge: .top).combined(with: .opacity))
                    .accessibilityAddTraits(.isStaticText)
            }
        }
        .animation(.spring(duration: 0.35), value: text)
    }
}

extension View {
    func routeBanner(_ text: String?) -> some View { modifier(RouteBanner(text: text)) }
}

/// "Is it frozen?" answer for the parent: a blinking Live dot and a level meter fed by the sound coming in.
struct LiveSoundRow: View {
    let level: Float
    let last: Date?
    let overInternet: Bool

    var body: some View {
        TimelineView(.periodic(from: .now, by: 0.5)) { context in
            let age = last.map { context.date.timeIntervalSince($0) } ?? .infinity
            let live = age < 4
            let blink = Int(context.date.timeIntervalSince1970 * 2) % 2 == 0
            HStack(spacing: 10) {
                Circle()
                    .fill(live ? Color.green : Color.orange)
                    .frame(width: 10, height: 10)
                    .opacity(live && !blink ? 0.4 : 1)
                VStack(alignment: .leading, spacing: 2) {
                    Text(live ? "Live · sound coming in" : age.isFinite ? "No sound for \(Int(age)) s" : "Waiting for sound")
                        .font(.subheadline.weight(.semibold))
                    if overInternet {
                        Text("Over the internet: updates every 2 s, sound plays on noise")
                            .font(.caption2).foregroundStyle(.secondary)
                    }
                }
                Spacer()
                HStack(alignment: .bottom, spacing: 3) {
                    ForEach(0..<6, id: \.self) { bar in
                        let lit = live && Float(bar) < min(6, level * 120)
                        RoundedRectangle(cornerRadius: 2)
                            .fill(lit ? accent : Color.secondary.opacity(0.25))
                            .frame(width: 5, height: CGFloat(6 + bar * 3))
                    }
                }
                .accessibilityHidden(true)
            }
            .card()
            .accessibilityElement(children: .combine)
        }
    }
}

/// Parent phone: talk to the baby and start soothing sounds on the baby phone.
struct TalkAndSoothe: View {
    @ObservedObject var station: DriverStation
    @AppStorage("sootheMinutes") private var minutes = 30
    @AppStorage("sootheVolume") private var volume = 0.5
    @AppStorage("autoSoothe") private var autoSoothe = false

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Button { station.toggleTalk() } label: {
                Label(station.talking ? "Stop talking" : "Talk to the baby", systemImage: station.talking ? "mic.slash.fill" : "mic.fill")
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 6)
            }
            .buttonStyle(.borderedProminent)
            .tint(station.talking ? .red : accent)
            .controlSize(.large)
            if station.talking {
                Text("The baby phone is playing your voice. The room sound pauses while you talk.")
                    .font(.caption).foregroundStyle(.secondary)
            }
            if let problem = station.micProblem { Text(problem).font(.caption).foregroundStyle(.orange) }

            Text("Soothing sounds on the baby phone").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8)], spacing: 8) {
                ForEach(Soothing.allCases.filter { $0 != .mine || station.hasRecording }) { sound in
                    let on = station.babyMusic == sound
                    Button {
                        station.soothe(on ? nil : sound, minutes: minutes == 0 ? nil : minutes, volume: Float(volume))
                    } label: {
                        VStack(spacing: 4) {
                            Image(systemName: on ? "stop.fill" : sound.symbol).font(.title3)
                            Text(sound.title).font(.caption.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.8)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 8)
                    }
                    .buttonStyle(.bordered)
                    .tint(on ? accent : .primary)
                }
            }
            Button { station.toggleRecord() } label: {
                if let since = station.recordingSince {
                    TimelineView(.periodic(from: since, by: 1)) { context in
                        Label("Stop and save (\(max(0, 30 - Int(context.date.timeIntervalSince(since)))) s left)", systemImage: "stop.circle.fill")
                            .frame(maxWidth: .infinity)
                    }
                } else {
                    Label(station.hasRecording ? "Record a new sound" : "Record your own sound", systemImage: "record.circle")
                        .frame(maxWidth: .infinity)
                }
            }
            .buttonStyle(.bordered)
            .tint(station.recordingSince != nil ? .red : accent)
            if station.recordingSince != nil {
                Text("Shush, hum or sing. It plays over and over on the baby phone as \"My recording\".")
                    .font(.caption).foregroundStyle(.secondary)
            }
            Picker("Turn off after", selection: $minutes) {
                Text("15 min").tag(15)
                Text("30 min").tag(30)
                Text("1 hr").tag(60)
                Text("Keep on").tag(0)
            }
            .pickerStyle(.segmented)
            HStack {
                Image(systemName: "speaker.fill").foregroundStyle(.secondary)
                Slider(value: $volume, in: 0.1...1, onEditingChanged: { editing in
                    if !editing, let sound = station.babyMusic {
                        station.soothe(sound, minutes: minutes == 0 ? nil : minutes, volume: Float(volume))
                    }
                })
                Image(systemName: "speaker.wave.3.fill").foregroundStyle(.secondary)
            }
            if let sound = station.babyMusic {
                Text("Playing \(sound.title) on the baby phone. Tap it again to stop.")
                    .font(.caption).foregroundStyle(.secondary)
            }
            if autoSoothe {
                Label("Auto-soothe is on: fussing or crying starts a sound by itself (change it in More).", systemImage: "wand.and.stars")
                    .font(.caption).foregroundStyle(.secondary)
            }
            Divider()
            Picker(selection: Binding(get: { station.babyLight ?? "off" }, set: { station.setNightLight($0 == "off" ? nil : $0) })) {
                Text("Off").tag("off")
                ForEach(NightLightColor.allCases) { Text($0.title).tag($0.rawValue) }
            } label: {
                Label("Night light on the baby phone", systemImage: "lightbulb.fill").font(.subheadline.weight(.semibold))
            }
            .pickerStyle(.menu)
        }
        .card()
    }
}
