import AVFoundation
import SwiftUI
import WatchConnectivity
import WatchKit

@main
struct StorkWatchApp: App {
    @StateObject private var model = WatchModel()

    var body: some Scene {
        WindowGroup {
            WatchHome(model: model)
        }
    }
}

/// What the iPhone (Baby phone or Parent phone) last said about the baby.
@MainActor
final class WatchModel: NSObject, ObservableObject {
    @Published var title = "Not connected"
    @Published var symbol = "iphone.slash"
    @Published var alarm = false
    @Published var calm = false
    @Published var offline = true
    @Published var place = ""
    @Published var role = ""
    @Published var updated: Date?
    @Published var picture: UIImage?
    @Published var phoneNearby = false
    @Published var soundOn = false {
        didSet {
            send(["sound": soundOn])
            soundOn ? speaker.start() : speaker.stop()
        }
    }
    private let speaker = WatchSpeaker()
    private var lastBuzz = Date.distantPast

    private let demo = UserDefaults.standard.bool(forKey: "demo")

    override init() {
        super.init()
        if demo {
            title = "Sleeping"; symbol = "moon.zzz.fill"; calm = true; offline = false
            place = "Nursery"; updated = Date().addingTimeInterval(-120)
            picture = UIImage(named: "ExampleCrib"); phoneNearby = true
            return
        }
        if WCSession.isSupported() {
            WCSession.default.delegate = self
            WCSession.default.activate()
        }
    }

    func send(_ message: [String: Any]) {
        guard WCSession.default.activationState == .activated, WCSession.default.isReachable else { return }
        WCSession.default.sendMessage(message, replyHandler: nil, errorHandler: nil)
    }

    func apply(_ info: [String: Any]) {
        let wasAlarm = alarm
        title = info["title"] as? String ?? title
        symbol = info["symbol"] as? String ?? symbol
        alarm = info["alarm"] as? Bool ?? false
        calm = info["calm"] as? Bool ?? false
        offline = info["offline"] as? Bool ?? false
        place = info["place"] as? String ?? ""
        role = info["role"] as? String ?? ""
        if let time = info["time"] as? Double { updated = Date(timeIntervalSince1970: time) }
        if offline { picture = nil }
        // Tap the wrist when crying or fussing starts, and again every 15 seconds while it goes on.
        if alarm && (!wasAlarm || Date().timeIntervalSince(lastBuzz) > 15) {
            lastBuzz = Date()
            WKInterfaceDevice.current().play(.notification)
        }
    }

    func reachability(_ reachable: Bool) {
        if demo { return }
        phoneNearby = reachable
        if reachable && soundOn { send(["sound": true]) }
        if reachable { send(["hello": true]) }
    }

    func data(_ data: Data) {
        guard let kind = data.first else { return }
        let body = data.dropFirst()
        if kind == UInt8(ascii: "P") {
            picture = UIImage(data: Data(body))
        } else if kind == UInt8(ascii: "A"), soundOn {
            speaker.play(Data(body))
        }
    }
}

extension WatchModel: WCSessionDelegate {
    nonisolated func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        let context = session.receivedApplicationContext["status"] as? [String: Any]
        let reachable = session.isReachable
        DispatchQueue.main.async {
            MainActor.assumeIsolated {
                if let context { self.apply(context) }
                self.reachability(reachable)
            }
        }
    }

    nonisolated func sessionReachabilityDidChange(_ session: WCSession) {
        let reachable = session.isReachable
        DispatchQueue.main.async { MainActor.assumeIsolated { self.reachability(reachable) } }
    }

    nonisolated func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        guard let status = applicationContext["status"] as? [String: Any] else { return }
        nonisolated(unsafe) let info = status
        DispatchQueue.main.async { MainActor.assumeIsolated { self.apply(info) } }
    }

    nonisolated func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        guard let status = message["status"] as? [String: Any] else { return }
        nonisolated(unsafe) let info = status
        DispatchQueue.main.async { MainActor.assumeIsolated { self.apply(info) } }
    }

    nonisolated func session(_ session: WCSession, didReceiveMessageData messageData: Data) {
        DispatchQueue.main.async { MainActor.assumeIsolated { self.data(messageData) } }
    }
}

/// Plays the baby's 8 kHz sound on the Watch speaker (or AirPods) while the app is open.
final class WatchSpeaker {
    private let engine = AVAudioEngine()
    private let player = AVAudioPlayerNode()
    private let format = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: 8_000, channels: 1, interleaved: false)!
    private var running = false

    init() {
        engine.attach(player)
        engine.connect(player, to: engine.mainMixerNode, format: format)
    }

    func start() {
        guard !running else { return }
        do {
            try AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
            try AVAudioSession.sharedInstance().setActive(true)
            try engine.start()
            player.play()
            running = true
        } catch {
            running = false
        }
    }

    func stop() {
        guard running else { return }
        player.stop()
        engine.stop()
        try? AVAudioSession.sharedInstance().setActive(false)
        running = false
    }

    func play(_ pcm: Data) {
        guard running else { return }
        let samples = pcm.withUnsafeBytes { Array($0.bindMemory(to: Int16.self)) }
        guard !samples.isEmpty, let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(samples.count)) else { return }
        buffer.frameLength = AVAudioFrameCount(samples.count)
        let out = buffer.floatChannelData![0]
        for (i, s) in samples.enumerated() { out[i] = Float(s) / 32_768 }
        player.scheduleBuffer(buffer, completionHandler: nil)
    }
}

struct WatchHome: View {
    @ObservedObject var model: WatchModel

    private var color: Color {
        model.offline ? .gray : model.alarm ? .orange : model.calm ? Color(red: 0.51, green: 0.87, blue: 0.73) : .yellow
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 8) {
                if let picture = model.picture, !model.offline {
                    Image(uiImage: picture).resizable().scaledToFill()
                        .frame(maxWidth: .infinity, maxHeight: 110)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                }
                Label(model.title, systemImage: model.symbol)
                    .font(.title3.bold())
                    .foregroundStyle(color)
                    .lineLimit(1).minimumScaleFactor(0.6)
                if let updated = model.updated, !model.offline {
                    Text("\(model.place.isEmpty ? "Updated" : model.place) · \(updated, style: .relative) ago")
                        .font(.caption2).foregroundStyle(.secondary)
                }
                if model.phoneNearby && !model.offline {
                    Toggle(isOn: $model.soundOn) { Label("Hear the baby", systemImage: "speaker.wave.2.fill") }
                } else {
                    Text(model.phoneNearby
                         ? "Open Stork View on your iPhone. Pick Baby phone to leave it in the baby's room, or Parent phone."
                         : "Your iPhone isn't close by. The Watch needs to be near it, or on the same Wi-Fi.")
                        .font(.footnote).foregroundStyle(.secondary).multilineTextAlignment(.center)
                }
                Text("Not a medical or safety device.").font(.system(size: 10)).foregroundStyle(.secondary)
            }
        }
        .navigationTitle("Stork View")
    }
}
