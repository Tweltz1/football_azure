import SwiftUI
import UIKit
import CoreImage
import RogueEngine

/// Guided first game: a coach card above the action panel that explains what's happening right now and what a
/// good move looks like. Only on a table started with "Guided first game" (Table.guided).
struct CoachCard: View {
    let view: PlayerView
    @State private var hidden = false

    var body: some View {
        if !hidden, let tip {
            VStack(alignment: .leading, spacing: 8) {
                Label("Coach", systemImage: "lightbulb.fill").font(.caption.bold()).foregroundStyle(Theme.warning)
                Text(tip).font(.callout).fixedSize(horizontal: false, vertical: true)
                Button("Hide tips for this game") { hidden = true }.font(.footnote)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding()
            .background(Theme.warning.opacity(0.14), in: RoundedRectangle(cornerRadius: 16))
            .overlay(RoundedRectangle(cornerRadius: 16).stroke(Theme.warning.opacity(0.5), lineWidth: 1))
        }
    }

    private var mine: Bool { view.isMyTurn }
    private var crew: Bool { view.myRole == .crew }

    private var tip: String? {
        switch view.phase {
        case .nominate:
            return mine
                ? "You're the \(Words.leader) this round. Pick someone you trust as your \(Words.wingman). Everyone votes on the pair next."
                : "Each round a new \(Words.leader) picks a \(Words.wingman). Watch who they pick: Crashers like to pick each other."
        case .vote:
            return "Vote Yeah if you trust this pair to pick a house rule, Nah if not. Every failed vote adds \(Words.drama), and at 3 the top rule passes on its own."
        case .commanderDiscard:
            return mine
                ? "You drew 3 house rules. Toss one; your \(Words.wingman) passes one of the other two. \(crew ? "As Crew, toss a Chaos rule if you can." : "As a Crasher, you can quietly keep Chaos in.")"
                : "The \(Words.leader) is looking at 3 house rules and tossing one. Remember what they say they saw."
        case .officerEnact:
            return mine
                ? "Pass one of these two rules. Everyone sees what passed, not what you were handed, so be ready to explain."
                : "The \(Words.wingman) is passing one rule. If Chaos passes, ask the \(Words.leader) and \(Words.wingman) what they were handed. Stories that don't match are a clue."
        case .abortResponse:
            return "A veto throws out both rules, but it adds \(Words.drama). Agree only if both rules look bad for your side."
        case let .power(power):
            return mine ? "Chaos unlocked a power: \(power.title). \(power.hint)" : "The \(Words.leader) got a power: \(power.title). Ask them what they learned."
        case .gameOver:
            return "That's a full night! Tap Leave to go back, then play vs bots or host your friends. The rules are in the book icon up top."
        }
    }
}

/// "Invite friends" for an online room: the share sheet with the code and a join link, and a QR code that a
/// friend's iPhone camera opens straight into this room.
struct InviteCard: View {
    let room: String

    static func link(_ room: String) -> URL { URL(string: "com.tweltz1.hoodprotocol://join?code=\(room)")! }

    private var message: String {
        "Join my Hood Protocol game! Room code \(room). Open Hood Protocol, tap Join online and type \(room), or tap: \(Self.link(room).absoluteString)"
    }

    var body: some View {
        VStack(spacing: 10) {
            ShareLink(item: message) {
                Label("Invite friends by text", systemImage: "message.fill").frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            if let qr = QRCode.image(Self.link(room).absoluteString) {
                Image(uiImage: qr)
                    .interpolation(.none)
                    .resizable()
                    .frame(width: 150, height: 150)
                    .padding(8)
                    .background(.white, in: RoundedRectangle(cornerRadius: 12))
                Text("Friends in the room can scan this with their iPhone camera.").font(.caption).foregroundStyle(.secondary)
            }
        }
    }
}

enum QRCode {
    static func image(_ text: String) -> UIImage? {
        guard let filter = CIFilter(name: "CIQRCodeGenerator") else { return nil }
        filter.setValue(Data(text.utf8), forKey: "inputMessage")
        filter.setValue("M", forKey: "inputCorrectionLevel")
        guard let output = filter.outputImage?.transformed(by: CGAffineTransform(scaleX: 8, y: 8)),
              let cg = CIContext().createCGImage(output, from: output.extent) else { return nil }
        return UIImage(cgImage: cg)
    }
}

/// "More from Weltzcraft": the other two Hood apps.
struct MoreFromWeltzcraft: View {
    private let apps: [(String, String, String)] = [
        ("Hood League", "Live fantasy football auction drafts", "https://hood-league.com/?football=1"),
        ("Weltzcraft Games", "Party games for a TV and your phones", "https://hood-league.com/hood-games"),
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("MORE FROM WELTZCRAFT").font(.caption.bold()).foregroundStyle(Theme.accentText)
            ForEach(apps, id: \.0) { app in
                Link(destination: URL(string: app.2)!) {
                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(app.0).bold()
                            Text(app.1).font(.caption).foregroundStyle(.secondary)
                        }
                        Spacer()
                        Image(systemName: "arrow.up.right.square")
                    }
                }
                .foregroundStyle(.primary)
            }
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.panel, in: RoundedRectangle(cornerRadius: 16))
    }
}
