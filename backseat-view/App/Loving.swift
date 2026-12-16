import SwiftUI
import UIKit

/// "Loving Stork View?" pop-up: after about 10 minutes of total use, the next time the start screen shows
/// after opening the app, it asks once with Leave a review (opens the App Store review page) or Close.
/// Close asks one more time 60 days later; a review or a second Close ends it. Never shown while monitoring
/// (only on the start screen) or in screenshot runs.
@MainActor
final class LovingPrompt: ObservableObject {
    static let shared = LovingPrompt()

    private static let reviewURL = URL(string: "https://apps.apple.com/app/id6823795258?action=write-review")!
    private static let needSeconds: TimeInterval = 10 * 60
    private static let againSeconds: TimeInterval = 60 * 24 * 60 * 60
    private static let maxAsks = 2

    private let defaults = UserDefaults.standard
    private var since: Date? = Date()
    /// Set when the app comes to the front; the start screen checks it once.
    private var checkPending = true

    /// Called from the app's scene phase changes.
    func phase(_ phase: ScenePhase) {
        switch phase {
        case .active:
            if since == nil {
                since = Date()
                checkPending = true
            }
        case .background:
            if let since {
                let used = Date().timeIntervalSince(since)
                if used > 0 && used < 12 * 60 * 60 {
                    defaults.set(defaults.double(forKey: "lovingUseSeconds") + used, forKey: "lovingUseSeconds")
                }
            }
            since = nil
        default:
            break
        }
    }

    /// True when the start screen should show the pop-up now (records the ask).
    func takeAsk(now: Date = Date()) -> Bool {
        guard checkPending else { return false }
        checkPending = false
        let screenshotRun = defaults.bool(forKey: "demoData") || defaults.string(forKey: "exampleMode") != nil
            || defaults.string(forKey: "guideTopic") != nil
        if screenshotRun { return false }
        var used = defaults.double(forKey: "lovingUseSeconds")
        if let since { used += now.timeIntervalSince(since) }
        let asks = defaults.integer(forKey: "lovingAsks")
        let lastAt = defaults.double(forKey: "lovingLastAt")
        guard Self.shouldAsk(used: used, asks: asks, lastAt: lastAt, done: defaults.bool(forKey: "lovingDone"), now: now.timeIntervalSince1970) else { return false }
        defaults.set(asks + 1, forKey: "lovingAsks")
        defaults.set(now.timeIntervalSince1970, forKey: "lovingLastAt")
        if asks + 1 >= Self.maxAsks { defaults.set(true, forKey: "lovingDone") }
        return true
    }

    static func shouldAsk(used: TimeInterval, asks: Int, lastAt: TimeInterval, done: Bool, now: TimeInterval) -> Bool {
        if done || asks >= maxAsks || used < needSeconds { return false }
        if asks > 0 && now - lastAt < againSeconds { return false }
        return true
    }

    func review() {
        defaults.set(true, forKey: "lovingDone")
        UIApplication.shared.open(Self.reviewURL)
    }
}

/// Shows the pop-up on the start screen. Waits a moment so it never lands on top of the opening animation.
struct LovingPromptModifier: ViewModifier {
    @State private var show = false
    @Environment(\.scenePhase) private var phase

    func body(content: Content) -> some View {
        content
            .task(id: phase) {
                guard phase == .active else { return }
                try? await Task.sleep(for: .seconds(2.5))
                if !Task.isCancelled && LovingPrompt.shared.takeAsk() { show = true }
            }
            .alert("Loving Stork View?", isPresented: $show) {
                Button("Leave a review") { LovingPrompt.shared.review() }
                Button("Close", role: .cancel) {}
            } message: {
                Text("We're Weltzcraft Studios, a brand-new little studio, and a quick review really helps other parents find Stork View.")
            }
    }
}
