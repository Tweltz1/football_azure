import ActivityKit
import SwiftUI
import UIKit
import WidgetKit

private let cardBackground = Color(red: 0.06, green: 0.11, blue: 0.2)
private let mint = Color(red: 0.51, green: 0.87, blue: 0.73)

private func moodColor(_ mood: BabyMood) -> Color {
    switch mood {
    case .quiet: return mint
    case .moving, .noise: return .yellow
    case .crying, .fussing: return .orange
    case .offline: return .gray
    }
}

/// The baby card: CarPlay Dashboard (small family), Lock Screen (medium) and Dynamic Island.
struct BabyLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: BabyActivityAttributes.self) { context in
            BabyCardView(state: context.state, place: context.attributes.seatName)
                .activityBackgroundTint(cardBackground)
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    BabyThumb(data: context.state.thumb, size: 56)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    MoodLabel(mood: context.state.mood, eyes: context.state.eyes, big: true)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text("\(context.attributes.seatName) · updated \(context.state.updated, style: .relative) ago")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            } compactLeading: {
                Image(systemName: context.state.mood.symbol(eyes: context.state.eyes)).foregroundStyle(moodColor(context.state.mood))
            } compactTrailing: {
                Text(context.state.mood.title(eyes: context.state.eyes)).font(.caption2).foregroundStyle(moodColor(context.state.mood))
            } minimal: {
                Image(systemName: context.state.mood.symbol).foregroundStyle(moodColor(context.state.mood))
            }
        }
        .supplementalActivityFamilies([.small])
    }
}

struct BabyCardView: View {
    @Environment(\.activityFamily) private var family
    let state: BabyActivityAttributes.ContentState
    let place: String

    var body: some View {
        if family == .small {
            // CarPlay Dashboard and Apple Watch: CarPlay picks the card's size, so the picture fills
            // the whole card and the mood is written across it in see-through letters.
            ZStack(alignment: .bottomLeading) {
                if let data = state.thumb, let image = UIImage(data: data) {
                    Image(uiImage: image).resizable().scaledToFill()
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .clipped()
                } else {
                    Color.white.opacity(0.06)
                    Image(systemName: "figure.child").font(.system(size: 30)).foregroundStyle(mint)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
                // See-through lettering right on the picture, so the baby stays visible behind it.
                Text(state.mood.cardWord(eyes: state.eyes))
                    .font(.system(size: 26, weight: .heavy, design: .rounded))
                    .foregroundStyle(state.mood == .crying ? Color.red.opacity(0.85) : Color.white.opacity(0.65))
                    .shadow(color: .black.opacity(0.45), radius: 2)
                    .lineLimit(1).minimumScaleFactor(0.5)
                    .padding(.horizontal, 10).padding(.bottom, 6)
            }
        } else {
            // Lock Screen: big picture, what the baby is doing, and for how long.
            HStack(spacing: 14) {
                BabyThumb(data: state.thumb, size: 104, paused: state.paused == true)
                VStack(alignment: .leading, spacing: 4) {
                    Text(place.uppercased()).font(.caption2.weight(.heavy)).foregroundStyle(.white.opacity(0.7))
                    Label(state.mood.title(eyes: state.eyes), systemImage: state.mood.symbol(eyes: state.eyes))
                        .font(.title2.weight(.bold))
                        .foregroundStyle(moodColor(state.mood))
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                    if let since = state.since {
                        HStack(spacing: 4) {
                            Text("for")
                            Text(timerInterval: since...Date.distantFuture, countsDown: false)
                                .monospacedDigit()
                        }
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(.white)
                    }
                    Group {
                        if state.paused == true {
                            Text("Picture paused. Sound still on.")
                        } else if state.thumb != nil {
                            Text("Picture from \(state.updated, style: .relative) ago")
                        } else {
                            Text("Updated \(state.updated, style: .relative) ago")
                        }
                    }
                    .font(.caption2).foregroundStyle(.white.opacity(0.6))
                }
                Spacer(minLength: 0)
            }
            .padding(14)
        }
    }
}

struct MoodLabel: View {
    let mood: BabyMood
    var eyes: String?
    let big: Bool

    var body: some View {
        Label(mood.title(eyes: eyes), systemImage: mood.symbol(eyes: eyes))
            .font(big ? .headline : .caption)
            .foregroundStyle(moodColor(mood))
            .lineLimit(1)
    }
}

struct BabyThumb: View {
    let data: Data?
    let size: CGFloat
    var paused = false

    var body: some View {
        Group {
            if let data, let image = UIImage(data: data) {
                Image(uiImage: image).resizable().scaledToFill()
            } else {
                Image(systemName: paused ? "video.slash.fill" : "figure.child").font(.system(size: size * 0.45)).foregroundStyle(mint)
            }
        }
        .frame(width: size, height: size)
        .background(Color.white.opacity(0.08))
        .clipShape(RoundedRectangle(cornerRadius: size * 0.22))
    }
}

@main
struct BackseatWidgets: WidgetBundle {
    var body: some Widget {
        BabyLiveActivity()
    }
}
