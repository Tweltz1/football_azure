import Foundation
import UIKit
import UserNotifications
import WatchConnectivity

/// Sends the baby's status, a small picture and (when the Watch asks) the sound to the Apple Watch
/// paired with this iPhone. Works when this iPhone is the Baby phone (left in the baby's room) or the
/// Parent phone. The Watch app shows it and taps your wrist on crying.
@MainActor
final class WatchLink: NSObject, ObservableObject {
    static let shared = WatchLink()

    /// A paired Apple Watch with Stork View on it.
    @Published private(set) var watchReady = false
    /// The Watch app is open right now and can get live updates.
    @Published private(set) var watchOpen = false
    /// The Watch asked for the sound.
    private var wantsSound = false
    private var lastStatus = Date.distantPast
    private var lastContext = Date.distantPast
    private var lastPicture = Date.distantPast
    private var lastTitle = ""
    private var sound = Data()
    private var lastWristAlert = Date.distantPast

    /// Ding the Watch from the Baby phone with a notification (shows on the Watch when this
    /// iPhone is locked and the Watch is on your wrist).
    static var wristAlerts: Bool {
        get { UserDefaults.standard.object(forKey: "watchWristAlerts") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "watchWristAlerts") }
    }

    func start() {
        guard WCSession.isSupported() else { return }
        let session = WCSession.default
        if session.delegate == nil { session.delegate = self }
        if session.activationState != .activated { session.activate() } else { refresh(session) }
    }

    private func refresh(_ session: WCSession) {
        watchReady = session.isPaired && session.isWatchAppInstalled
        watchOpen = session.isReachable
        if !watchOpen { wantsSound = false }
    }

    /// About once a second from the running monitor.
    func status(mood: BabyMood, eyes: String?, place: String, role: String) {
        guard WCSession.isSupported(), WCSession.default.activationState == .activated, watchReady else { return }
        let now = Date()
        let title = mood.title(eyes: eyes)
        let changed = title != lastTitle
        lastTitle = title
        let info: [String: Any] = [
            "title": title,
            "symbol": mood.symbol(eyes: eyes),
            "alarm": mood == .crying || mood == .fussing,
            "calm": mood == .quiet,
            "offline": mood == .offline,
            "place": place,
            "role": role,
            "time": now.timeIntervalSince1970,
        ]
        let session = WCSession.default
        if session.isReachable {
            guard changed || now.timeIntervalSince(lastStatus) >= 1 else { return }
            lastStatus = now
            session.sendMessage(["status": info], replyHandler: nil, errorHandler: nil)
        } else if changed || now.timeIntervalSince(lastContext) >= 30 {
            // The Watch app is closed: leave the latest status for when it opens.
            lastContext = now
            try? session.updateApplicationContext(["status": info])
        }
    }

    /// The baby's picture, about every 2 seconds while the Watch app is open.
    func picture(_ jpeg: Data) {
        guard watchOpen, Date().timeIntervalSince(lastPicture) >= 2 else { return }
        lastPicture = Date()
        DispatchQueue.global(qos: .utility).async {
            guard let image = UIImage(data: jpeg) else { return }
            let scale = 200 / max(image.size.width, image.size.height, 1)
            let size = CGSize(width: (image.size.width * scale).rounded(), height: (image.size.height * scale).rounded())
            let format = UIGraphicsImageRendererFormat()
            format.scale = 1
            guard let small = UIGraphicsImageRenderer(size: size, format: format).image(actions: { _ in
                image.draw(in: CGRect(origin: .zero, size: size))
            }).jpegData(compressionQuality: 0.5) else { return }
            var data = Data("P".utf8)
            data.append(small)
            WCSession.default.sendMessageData(data, replyHandler: nil, errorHandler: nil)
        }
    }

    /// 16 kHz 16-bit sound from the baby; sent at 8 kHz in half-second pieces while the Watch wants it.
    func hear(_ pcm: Data) {
        guard watchOpen, wantsSound else { sound.removeAll(); return }
        sound.append(InternetRelay.shrink(pcm))
        if sound.count >= 8_000 {
            var data = Data("A".utf8)
            data.append(sound)
            sound.removeAll(keepingCapacity: true)
            WCSession.default.sendMessageData(data, replyHandler: nil, errorHandler: nil)
        }
    }

    /// Baby phone only: a notification that iOS shows on the Watch while this iPhone is locked.
    func wristAlert(title: String, body: String) {
        guard watchReady, Self.wristAlerts, Date().timeIntervalSince(lastWristAlert) > 60 else { return }
        lastWristAlert = Date()
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default
        content.threadIdentifier = "baby-monitor"
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "wrist-\(Int(Date().timeIntervalSince1970))", content: content, trigger: nil))
    }
}

extension WatchLink: WCSessionDelegate {
    nonisolated func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        DispatchQueue.main.async { MainActor.assumeIsolated { self.refresh(session) } }
    }

    nonisolated func sessionDidBecomeInactive(_ session: WCSession) {}

    nonisolated func sessionDidDeactivate(_ session: WCSession) {
        session.activate()
    }

    nonisolated func sessionWatchStateDidChange(_ session: WCSession) {
        DispatchQueue.main.async { MainActor.assumeIsolated { self.refresh(session) } }
    }

    nonisolated func sessionReachabilityDidChange(_ session: WCSession) {
        DispatchQueue.main.async { MainActor.assumeIsolated { self.refresh(session) } }
    }

    nonisolated func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        let wants = message["sound"] as? Bool
        DispatchQueue.main.async {
            MainActor.assumeIsolated {
                if let wants { self.wantsSound = wants }
                self.lastTitle = ""
            }
        }
    }
}
