import SwiftUI
import UIKit
import AVFoundation
import AudioToolbox
import RogueEngine

/// The Secret Call: at the start of a game every phone rings, and a voice in your ear tells only you which side
/// you're on. The voice is the iPhone's own, plays from the earpiece (or headphones), and only talks while the
/// phone is at your ear, so it never comes out of the loudspeaker. Nothing is recorded or sent anywhere.
@MainActor
final class SecretCall: NSObject, ObservableObject {
    enum State {
        case ringing
        /// Answered, waiting for the phone to be held to the ear.
        case holdToEar
        case talking
        case done
        /// This phone can't play it privately, so the role is shown on screen instead.
        case unavailable
    }

    @Published private(set) var state = State.ringing

    private let voice = AVSpeechSynthesizer()
    private var ringer: AVAudioPlayer?
    private var buzz: Task<Void, Never>?
    private var talk: Task<Void, Never>?
    private var watchers: [NSObjectProtocol] = []

    override init() {
        super.init()
        voice.delegate = self
    }

    // MARK: Ringing

    func ring() {
        guard state == .ringing, buzz == nil else { return }
        // Ambient follows the silent switch, so a silenced phone only buzzes.
        try? AVAudioSession.sharedInstance().setCategory(.ambient)
        ringer = try? AVAudioPlayer(data: Self.ringTone)
        ringer?.numberOfLoops = 9
        ringer?.play()
        buzz = Task {
            for _ in 0..<10 {
                AudioServicesPlaySystemSound(kSystemSoundID_Vibrate)
                try? await Task.sleep(for: .seconds(3))
                if Task.isCancelled { return }
            }
        }
    }

    private func stopRinging() {
        buzz?.cancel()
        ringer?.stop()
        ringer = nil
    }

    // MARK: The call

    func answer(_ words: String) {
        guard state == .ringing else { return }
        stopRinging()
        let session = AVAudioSession.sharedInstance()
        do {
            // Play and record is the only category that uses the earpiece. The microphone is never read.
            try session.setCategory(.playAndRecord, mode: .default)
            try session.setActive(true)
        } catch {
            state = .unavailable
            return
        }
        UIDevice.current.isProximityMonitoringEnabled = true
        guard isPrivate, onHeadphones || UIDevice.current.isProximityMonitoringEnabled else {
            hangUp()
            state = .unavailable
            return
        }
        state = .holdToEar
        let center = NotificationCenter.default
        for name in [UIDevice.proximityStateDidChangeNotification, AVAudioSession.routeChangeNotification] {
            watchers.append(center.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
                Task { @MainActor in self?.listen(words) }
            })
        }
        listen(words)
    }

    func again(_ words: String) {
        guard state == .done else { return }
        state = .holdToEar
        listen(words)
    }

    /// Talks while the phone is at the ear and stops the moment it isn't.
    private func listen(_ words: String) {
        guard state == .holdToEar || state == .talking else { return }
        let hearing = isPrivate && (onHeadphones || UIDevice.current.proximityState)
        if hearing, state == .holdToEar {
            state = .talking
            talk = Task {
                try? await Task.sleep(for: .seconds(0.8))
                if Task.isCancelled { return }
                let line = AVSpeechUtterance(string: words)
                line.rate = 0.46
                line.pitchMultiplier = 0.8
                voice.speak(line)
            }
        } else if !hearing, state == .talking {
            // Starts over when the phone comes back to the ear, so nothing is missed.
            state = .holdToEar
            talk?.cancel()
            voice.stopSpeaking(at: .immediate)
        }
    }

    func hangUp() {
        stopRinging()
        talk?.cancel()
        voice.stopSpeaking(at: .immediate)
        watchers.forEach(NotificationCenter.default.removeObserver)
        watchers = []
        UIDevice.current.isProximityMonitoringEnabled = false
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    private var outputs: [AVAudioSession.Port] {
        AVAudioSession.sharedInstance().currentRoute.outputs.map(\.portType)
    }

    /// Wired only: a Bluetooth speaker looks just like earbuds to the app, so Bluetooth isn't used.
    private var onHeadphones: Bool { !outputs.isEmpty && outputs.allSatisfy { $0 == .headphones } }

    /// The sound goes to the earpiece or a wired headset, never a loudspeaker or a car.
    private var isPrivate: Bool { !outputs.isEmpty && outputs.allSatisfy { $0 == .builtInReceiver || $0 == .headphones } }

    // MARK: Ring sound

    /// A plain two-tone phone ring: one second on, two seconds off, made here so there's no sound file to ship.
    private static let ringTone: Data = {
        let rate = 22_050
        var samples = [Int16](repeating: 0, count: rate * 3)
        for i in 0..<rate {
            let t = Double(i) / Double(rate)
            let edge = min(1, min(t, 1 - t) * 50)
            let pulse = 0.6 + 0.4 * sin(2 * .pi * 20 * t)
            let tone = sin(2 * .pi * 440 * t) + sin(2 * .pi * 480 * t)
            samples[i] = Int16(tone * pulse * edge * 0.3 * Double(Int16.max))
        }
        var wav = Data()
        func text(_ s: String) { wav.append(contentsOf: s.utf8) }
        func number<T: FixedWidthInteger>(_ n: T) { withUnsafeBytes(of: n.littleEndian) { wav.append(contentsOf: $0) } }
        let size = UInt32(samples.count * 2)
        text("RIFF"); number(36 + size); text("WAVEfmt ")
        number(UInt32(16)); number(UInt16(1)); number(UInt16(1))
        number(UInt32(rate)); number(UInt32(rate * 2)); number(UInt16(2)); number(UInt16(16))
        text("data"); number(size)
        samples.forEach { number($0) }
        return wav
    }()
}

extension SecretCall: AVSpeechSynthesizerDelegate {
    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        Task { @MainActor in
            if state == .talking { state = .done }
        }
    }
}

/// Ring, answer, listen. The screen says the same thing for every role, so a glance gives nothing away.
struct SecretCallView: View {
    let role: Role
    /// Heard it: go straight to lights out.
    let onHeard: () -> Void
    /// Show the role on screen instead.
    let onRead: () -> Void

    @StateObject private var call = SecretCall()
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var shake = false

    var body: some View {
        VStack(spacing: 18) {
            Image(systemName: call.state == .ringing ? "phone.fill" : "ear.fill")
                .font(.system(size: 54))
                .foregroundStyle(Theme.secure)
                .rotationEffect(.degrees(shake ? 9 : -9))
                .animation(call.state == .ringing && !reduceMotion ? .easeInOut(duration: 0.12).repeatForever() : .default, value: shake)
                .frame(height: 80)
                .accessibilityHidden(true)
            Text(title).font(.title.weight(.bold)).multilineTextAlignment(.center)
            Text(detail).multilineTextAlignment(.center).foregroundStyle(.secondary)
            switch call.state {
            case .ringing:
                Button { call.answer(role.callWords) } label: { Label("Answer", systemImage: "phone.fill").frame(maxWidth: 220) }
                    .buttonStyle(.borderedProminent).controlSize(.large).tint(Theme.secure).foregroundStyle(.black)
            case .done:
                Button("Hang up", action: onHeard).buttonStyle(.borderedProminent).controlSize(.large)
                Button("Hear it again") { call.again(role.callWords) }
            case .holdToEar, .talking, .unavailable:
                EmptyView()
            }
            Button("Read it instead", action: onRead).padding(.top, 8)
        }
        .padding(.horizontal, 24)
        .onAppear {
            shake = !reduceMotion
            call.ring()
            // Simulator check only (`-shot answer`): picks up by itself.
            if UserDefaults.standard.string(forKey: "shot") == "answer" { call.answer(role.callWords) }
        }
        .onDisappear { call.hangUp() }
    }

    private var title: String {
        switch call.state {
        case .ringing: return "You're getting a call"
        case .holdToEar, .talking: return "Hold the phone to your ear"
        case .done: return "Keep a straight face"
        case .unavailable: return "The call can't go through"
        }
    }

    private var detail: String {
        switch call.state {
        case .ringing: return "Answer to find out which side you're on. Only you will hear it."
        case .holdToEar, .talking: return "It only talks while it's at your ear."
        case .done: return "Hang up when you're ready for lights out."
        case .unavailable: return "This phone can't play it just for you right now. Read it on the screen, and make sure nobody's looking."
        }
    }
}
