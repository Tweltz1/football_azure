import ActivityKit
import SwiftUI
import WidgetKit

// Draws the draft card. Look: the app's Draft Board style (near-black card, yellow = your action).
private let card = Color(red: 0.063, green: 0.063, blue: 0.078)
private let yellow = Color(red: 1.0, green: 0.84, blue: 0.04)

// Team pack card styles: a flat background, a color for the big line when it isn't your turn, and a small picture
// in the corner. Your turn stays yellow on every style.
private struct CardStyle {
    let back: Color
    let title: Color
    let symbol: String?
    let symbolColor: Color

    static func of(_ name: String?) -> CardStyle {
        switch name {
        case "fire": return CardStyle(back: Color(red: 0.290, green: 0.063, blue: 0.035), title: Color(red: 1.0, green: 0.72, blue: 0.42), symbol: "flame.fill", symbolColor: Color(red: 1.0, green: 0.42, blue: 0.10))
        case "ice": return CardStyle(back: Color(red: 0.043, green: 0.180, blue: 0.290), title: Color(red: 0.75, green: 0.91, blue: 1.0), symbol: "snowflake", symbolColor: Color(red: 0.55, green: 0.82, blue: 1.0))
        case "party": return CardStyle(back: Color(red: 0.200, green: 0.075, blue: 0.330), title: Color(red: 1.0, green: 0.70, blue: 0.90), symbol: "party.popper.fill", symbolColor: Color(red: 0.36, green: 0.89, blue: 0.65))
        default: return CardStyle(back: card, title: .white, symbol: nil, symbolColor: .clear)
        }
    }
}

@main
struct DraftCardBundle: WidgetBundle {
    var body: some Widget {
        if #available(iOS 16.2, *) { DraftLiveActivity() }
    }
}

@available(iOS 16.2, *)
struct DraftLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DraftActivityAttributes.self) { context in
            DraftCardView(attrs: context.attributes, state: context.state)
                .activityBackgroundTint(CardStyle.of(context.state.style).back)
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text("Pick \(context.state.pick)").font(.headline).foregroundStyle(.white)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    ClockText(state: context.state).font(.headline.monospacedDigit())
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(headline(context.state)).font(.subheadline.weight(.semibold))
                        .foregroundStyle(context.state.isMe ? yellow : .white).lineLimit(1)
                }
            } compactLeading: {
                Text(context.state.isMe ? "You" : "#\(context.state.pick)").font(.caption.weight(.bold))
                    .foregroundStyle(context.state.isMe ? yellow : .white)
            } compactTrailing: {
                ClockText(state: context.state).font(.caption.monospacedDigit()).frame(maxWidth: 44)
            } minimal: {
                Text(context.state.isMe ? "Up" : "\(max(0, context.state.picksUntilMe))")
                    .font(.caption2.weight(.bold)).foregroundStyle(context.state.isMe ? yellow : .white)
            }
        }
    }
}

@available(iOS 16.1, *)
private func headline(_ s: DraftActivityAttributes.ContentState) -> String {
    if s.done { return "The draft is done" }
    if s.isMe { return "You're on the clock" }
    return "\(s.onClock) is on the clock"
}

@available(iOS 16.1, *)
struct ClockText: View {
    let state: DraftActivityAttributes.ContentState
    var body: some View {
        if state.done {
            Text("Done")
        } else if state.paused {
            Text("Paused").foregroundStyle(.secondary)
        } else if let end = state.endsAt, end > Date().timeIntervalSince1970 {
            Text(timerInterval: Date()...Date(timeIntervalSince1970: end), countsDown: true)
                .foregroundStyle(state.isMe ? yellow : .white)
        } else {
            Text("R\(state.round)").foregroundStyle(.secondary)
        }
    }
}

@available(iOS 16.1, *)
struct DraftCardView: View {
    let attrs: DraftActivityAttributes
    let state: DraftActivityAttributes.ContentState

    private var style: CardStyle { CardStyle.of(state.style) }

    private var next: String {
        if state.done || state.isMe { return "" }
        if state.picksUntilMe < 0 { return "Your roster is full" }
        return state.picksUntilMe == 1 ? "You pick next" : "Your pick in \(state.picksUntilMe) picks"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 5) {
                if let symbol = style.symbol { Image(systemName: symbol).font(.caption.weight(.bold)).foregroundStyle(style.symbolColor) }
                Text(attrs.leagueName).font(.caption.weight(.semibold)).foregroundStyle(.white.opacity(0.6)).lineLimit(1)
                Spacer()
                Text(state.done ? "Final" : "Round \(state.round) · Pick \(state.pick) of \(state.total)")
                    .font(.caption.weight(.semibold)).foregroundStyle(.white.opacity(0.6))
            }
            HStack(alignment: .firstTextBaseline) {
                Text(headline(state)).font(.system(size: 22, weight: .heavy)).foregroundStyle(state.isMe ? yellow : style.title)
                    .lineLimit(1).minimumScaleFactor(0.7)
                Spacer()
                ClockText(state: state).font(.system(size: 22, weight: .bold).monospacedDigit())
            }
            if !next.isEmpty { Text(next).font(.subheadline.weight(.semibold)).foregroundStyle(.white) }
            if !state.lastPick.isEmpty {
                Text("Last pick: \(state.lastPick)").font(.footnote).foregroundStyle(.white.opacity(0.65)).lineLimit(1)
            }
        }
        .padding(16)
    }
}
