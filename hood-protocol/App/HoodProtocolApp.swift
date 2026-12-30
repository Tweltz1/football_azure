import SwiftUI
import RogueEngine

@main
struct HoodProtocolApp: App {
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            RootView()
                .preferredColorScheme(.dark)
        }
        .onChange(of: phase) { _, now in
            LovingPrompt.shared.phase(now)
        }
    }
}

struct RootView: View {
    @State private var table: Table?
    /// App Store screenshots only: CI launches the simulator with `-shot call|answer|role|game|looks|rewards|rules`.
    private let shot = UserDefaults.standard.string(forKey: "shot")
    @AppStorage("look") private var look = Look.starter().code
    @AppStorage("name") private var name = ""
    @AppStorage("fallbackName") private var fallbackName = Crew.names.randomElement() ?? "Guest"

    var body: some View {
        NavigationStack {
            if shot == "looks" {
                LookEditorView(code: $look)
            } else if shot == "rewards" {
                RewardsView(code: $look)
            } else if shot == "rules" {
                RulesView()
            } else if let table {
                TableView(table: table) {
                    table.leave()
                    self.table = nil
                }
            } else {
                HomeView { table = $0 }
                    .modifier(AppUpdateModifier())
                    .modifier(LovingPromptModifier())
            }
        }
        .tint(Theme.accent)
        .onAppear {
            if let shot, ["call", "answer", "game", "role"].contains(shot), table == nil {
                let made = HostTable(name: "You", look: look, mode: .solo, seats: 7)
                if shot == "game" { made.hasSeenRole = true }
                table = made
            }
        }
        .onOpenURL { url in
            // An invite (com.tweltz1.hoodprotocol://join?code=ABCD from a text or a QR code) joins that online room.
            if url.host == "join" {
                let code = RoomCode.clean(URLComponents(url: url, resolvingAgainstBaseURL: false)?
                    .queryItems?.first { $0.name == "code" }?.value ?? "")
                guard code.count == 4, table == nil, OnlineTransport.isAvailable else { return }
                let trimmed = name.trimmingCharacters(in: .whitespaces)
                let who = trimmed.isEmpty ? (Account.shared.suggestedName ?? fallbackName) : trimmed
                table = GuestTable.online(name: String(who.prefix(20)), look: look, room: code)
                return
            }
            // Links from sign-up confirmation and password emails.
            Task { try? await Account.shared.handle(url) }
        }
    }
}

/// Shows the lobby until the game starts, then the game.
struct TableView: View {
    @ObservedObject var table: Table
    let onLeave: () -> Void

    var body: some View {
        Group {
            if table.view != nil {
                GameView(table: table, onQuit: onLeave)
            } else {
                LobbyView(table: table, onLeave: onLeave)
            }
        }
        .alert("Game ended", isPresented: Binding(get: { table.ended != nil && table.view?.isOver != true }, set: { _ in })) {
            Button("Leave", action: onLeave)
        } message: {
            Text(table.ended ?? "")
        }
    }
}

/// Hood League's colors.
enum Theme {
    static let background = Color(hex: 0x0A0B0E)
    static let panel = Color(hex: 0x111318)
    static let panel2 = Color(hex: 0x1D212A)
    static let accent = Color(hex: 0x8B6CFF)
    static let accentText = Color(hex: 0xB4A2FF)
    static let secure = Color(hex: 0x3DDC97)
    static let breach = Color(hex: 0xFF6B6B)
    static let warning = Color(hex: 0xF5B84A)
    static let rogue = accent

    static func color(_ card: ProtocolCard) -> Color { card == .secure ? secure : breach }
    static func color(_ team: Team) -> Color { team == .crew ? secure : breach }
}

extension Color {
    init(hex: UInt32) {
        self.init(red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)
    }
}

/// The Hood League crew, used for bot names.
enum Crew {
    static let names = ["John", "Evan", "Bush", "Pat", "Michael", "Chrome", "Connor", "Ben", "Weltz", "Logan"]
    static var count: Int { names.count }
}
