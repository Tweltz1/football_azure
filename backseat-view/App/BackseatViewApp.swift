import SwiftUI

@main
struct BackseatViewApp: App {
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            ContentView()
        }
        .onChange(of: phase) { _, now in
            LovingPrompt.shared.phase(now)
            // Settings changes reach the sign-in backup when the app is put away (Account.swift).
            if now == .background { StorkAccount.shared.backupSoon(after: 0) }
            // One-time "Bedtime tonight?" reminder the evening after the first open (Bedtime.swift).
            if now == .background { BedtimeReminder.scheduleIfNeeded() }
            if now == .active { BedtimeReminder.cancelIfUsingNow() }
        }
    }
}
