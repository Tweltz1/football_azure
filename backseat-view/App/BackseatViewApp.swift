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
        }
    }
}
