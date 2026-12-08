import ActivityKit
import SwiftUI
import WidgetKit

// Draws the draft card. Look: the app's Draft Board style (near-black card, yellow = your action).
private let card = Color(red: 0.063, green: 0.063, blue: 0.078)
private let yellow = Color(red: 1.0, green: 0.84, blue: 0.04)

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
                .activityBackgroundTint(card)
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

    private var next: String {
        if state.done || state.isMe { return "" }
        if state.picksUntilMe < 0 { return "Your roster is full" }
        return state.picksUntilMe == 1 ? "You pick next" : "Your pick in \(state.picksUntilMe) picks"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(attrs.leagueName).font(.caption.weight(.semibold)).foregroundStyle(.white.opacity(0.6)).lineLimit(1)
                Spacer()
                Text(state.done ? "Final" : "Round \(state.round) · Pick \(state.pick) of \(state.total)")
                    .font(.caption.weight(.semibold)).foregroundStyle(.white.opacity(0.6))
            }
            HStack(alignment: .firstTextBaseline) {
                Text(headline(state)).font(.system(size: 22, weight: .heavy)).foregroundStyle(state.isMe ? yellow : .white)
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
