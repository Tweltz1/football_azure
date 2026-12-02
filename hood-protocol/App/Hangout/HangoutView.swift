import SwiftUI

/// The bright cartoon basement, drawn like the Hood League art. Tap the room to move your
/// character, or tap the TV, couch, pool table or cornhole board to join in.
struct HangoutView: View {
    var guests: [HangoutGuest]
    var night: Double = 0
    /// Your guest id, or nil when you only watch (the home screen crew).
    var me: Int? = nil
    var showButtons = true
    /// Called for a basement win during a night. Return text to show instead of the usual cheer.
    var onWin: ((BasementFeat) -> String?)? = nil

    @StateObject private var model = HangoutModel()
    @State private var toast: String?

    var body: some View {
        VStack(spacing: 8) {
            TimelineView(.animation(minimumInterval: 1.0 / 30)) { timeline in
                let t = timeline.date.timeIntervalSinceReferenceDate
                Canvas { context, size in
                    let scale = size.width / HangoutModel.size.width
                    var ctx = context
                    ctx.scaleBy(x: scale, y: scale)
                    RoomArt.drawBack(ctx, night: night, time: t, gamers: model.gamers(at: t))
                    drawScene(ctx, time: t)
                }
            }
            .aspectRatio(HangoutModel.size.width / HangoutModel.size.height, contentMode: .fit)
            .overlay(alignment: .top) {
                if let toast {
                    Text(toast)
                        .font(.system(size: 13, weight: .heavy))
                        .padding(.horizontal, 12).padding(.vertical, 6)
                        .background(Theme.accent, in: Capsule())
                        .foregroundStyle(.white)
                        .padding(.top, 8)
                        .transition(.move(edge: .top).combined(with: .opacity))
                }
            }
            .clipShape(RoundedRectangle(cornerRadius: 18))
            .contentShape(Rectangle())
            .gesture(SpatialTapGesture().onEnded { value in tapped(value.location) })
            .background(GeometryReader { geo in Color.clear.preference(key: WidthKey.self, value: geo.size.width) })
            .onPreferenceChange(WidthKey.self) { width = $0 }

            if me != nil && showButtons {
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 6), count: 3), spacing: 6) {
                    ForEach(Activity.allCases, id: \.self) { activity in
                        Button {
                            if let me { model.go(me, to: activity) }
                        } label: {
                            VStack(spacing: 2) {
                                Image(systemName: activity.symbol).font(.system(size: 16, weight: .bold))
                                Text(activity.title).font(.system(size: 10, weight: .bold)).lineLimit(1).minimumScaleFactor(0.7)
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 7)
                            .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 10))
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
        .onAppear {
            model.update(guests: guests, me: me)
            model.onFeat = { feat in
                Task { @MainActor in
                    let unlocked = Account.shared.record(feat)
                    let perk = onWin?(feat)
                    show(unlocked.isEmpty ? (perk ?? feat.cheer) : "Unlocked: \(unlocked.joined(separator: ", "))!")
                }
            }
        }
        .onChange(of: guests) { _, new in model.update(guests: new, me: me) }
    }

    @State private var width: CGFloat = 1

    private func show(_ text: String) {
        withAnimation(.spring(duration: 0.3)) { toast = text }
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 2_500_000_000)
            if toast == text { withAnimation { toast = nil } }
        }
    }

    private func tapped(_ location: CGPoint) {
        let scale = width / HangoutModel.size.width
        guard scale > 0 else { return }
        model.tap(CGPoint(x: location.x / scale, y: location.y / scale))
    }

    private func drawScene(_ ctx: GraphicsContext, time t: Double) {
        // Furniture and people are drawn back to front by where they touch the floor.
        enum Item { case person(HangoutModel.Person), furniture(CGFloat, (GraphicsContext) -> Void) }
        var items: [(CGFloat, Item)] = []
        for person in model.people.values {
            items.append((person.position(at: t).y + 0.5, .person(person)))
        }
        for (y, draw) in RoomArt.furniture(model, time: t) {
            items.append((y, .furniture(y, draw)))
        }
        items.sort { $0.0 < $1.0 }
        for (_, item) in items {
            switch item {
            case let .furniture(_, draw):
                draw(ctx)
            case let .person(person):
                drawPerson(ctx, person, time: t)
            }
        }

        // Bean bags in the air, and a little puff of sawdust when one drops in the hole
        for ball in model.balls {
            guard let point = ball.position(at: t) else { continue }
            RoomArt.bag(ctx, at: point, side: ball.side)
        }
        for splash in model.splashes {
            let k = (t - splash.start) / 0.6
            guard k >= 0, k <= 1 else { continue }
            for i in 0..<5 {
                let dx = (Double(i) - 2) * 7 * k
                let dy = -26 * sin(.pi * min(1, k * 1.3)) - Double(i % 2) * 6
                ctx.fill(Path(ellipseIn: CGRect(x: splash.point.x + dx - 2.5, y: splash.point.y + dy - 2.5, width: 5, height: 5)),
                         with: .color(Color(hex: 0xE2C08E).opacity(1 - k)))
            }
        }
    }

    private func drawPerson(_ ctx: GraphicsContext, _ person: HangoutModel.Person, time t: Double) {
        let point = person.position(at: t)
        let scale = HangoutModel.scale(at: point.y)
        let atDoor = person.guest.dimmed && !person.isWalking(at: t)
        let pose = model.pose(for: person, at: t)
        if person.guest.highlighted && !person.guest.dimmed {
            let ring = CGRect(x: point.x - 62 * scale, y: point.y - 14 * scale, width: 124 * scale, height: 28 * scale)
            ctx.stroke(Path(ellipseIn: ring), with: .color(Theme.accent.opacity(0.6 + 0.4 * sin(t * 5))), lineWidth: 5)
        }
        let raised: CGFloat
        switch pose {
        case .cheer: raised = 40
        case .sit: raised = 30
        default: raised = 0
        }
        if person.guest.id == model.me {
            var marker = Path()
            let top = point.y - 300 * scale - (person.guest.badge == nil ? 0 : 26) - raised * scale
            marker.move(to: CGPoint(x: point.x - 10, y: top - 14))
            marker.addLine(to: CGPoint(x: point.x + 10, y: top - 14))
            marker.addLine(to: CGPoint(x: point.x, y: top))
            marker.closeSubpath()
            ctx.fill(marker, with: .color(Theme.warning))
        }
        CartoonPerson.draw(ctx, look: person.guest.look, at: point, scale: scale,
                           pose: pose, time: t, seed: person.seed, dimmed: person.guest.dimmed)
        if !atDoor {
            label(ctx, person.guest, at: CGPoint(x: point.x, y: point.y - 272 * scale - raised * scale))
        }
    }

    private func label(_ ctx: GraphicsContext, _ guest: HangoutGuest, at point: CGPoint) {
        let name = ctx.resolve(Text(guest.id == model.me ? "You" : guest.name).font(.system(size: 17, weight: .heavy)).foregroundColor(.white))
        let size = name.measure(in: CGSize(width: 300, height: 40))
        let rect = CGRect(x: point.x - size.width / 2 - 8, y: point.y - size.height / 2 - 2, width: size.width + 16, height: size.height + 4)
        ctx.fill(Path(roundedRect: rect, cornerRadius: rect.height / 2), with: .color(.black.opacity(0.55)))
        ctx.draw(name, at: point)
        if let badge = guest.badge {
            let text = ctx.resolve(Text(badge.uppercased()).font(.system(size: 14, weight: .black)).foregroundColor(.white))
            let badgeSize = text.measure(in: CGSize(width: 300, height: 40))
            let center = CGPoint(x: point.x, y: rect.minY - badgeSize.height / 2 - 6)
            let pill = CGRect(x: center.x - badgeSize.width / 2 - 8, y: center.y - badgeSize.height / 2 - 2,
                              width: badgeSize.width + 16, height: badgeSize.height + 4)
            ctx.fill(Path(roundedRect: pill, cornerRadius: pill.height / 2), with: .color(Theme.accent))
            ctx.draw(text, at: center)
        }
        if let reaction = guest.reaction {
            let bubble = CGRect(x: rect.maxX + 2, y: rect.midY - 44, width: 46, height: 42)
            ctx.fill(Path(roundedRect: bubble, cornerRadius: 14), with: .color(.white))
            var tail = Path()
            tail.move(to: CGPoint(x: bubble.minX + 6, y: bubble.maxY - 8))
            tail.addLine(to: CGPoint(x: bubble.minX - 4, y: bubble.maxY + 6))
            tail.addLine(to: CGPoint(x: bubble.minX + 18, y: bubble.maxY - 2))
            ctx.fill(tail, with: .color(.white))
            ctx.draw(ctx.resolve(Text(reaction).font(.system(size: 26))), at: CGPoint(x: bubble.midX, y: bubble.midY))
        }
    }
}

private struct WidthKey: PreferenceKey {
    static var defaultValue: CGFloat = 1
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = nextValue() }
}

private extension BasementFeat {
    var cheer: String {
        switch self {
        case .pongWin: return "You won cornhole!"
        case .gameWin: return "You won the match!"
        case .flipWin: return "You won at pool!"
        }
    }
}
