import SwiftUI

/// The basement dresses up for the time of year. Every phone picks the same theme from today's date,
/// so the whole table sees the same room.
enum ThemeNight: String, CaseIterable {
    case regular, newYear, valentines, summer, halloween, friendsgiving, holidays

    /// Tonight's theme. App Store screenshots can force one with `-theme <name>`.
    static var tonight: ThemeNight {
        if let forced = UserDefaults.standard.string(forKey: "theme"), let theme = ThemeNight(rawValue: forced) { return theme }
        return on(Date())
    }

    static func on(_ date: Date, calendar: Calendar = .current) -> ThemeNight {
        let month = calendar.component(.month, from: date)
        let day = calendar.component(.day, from: date)
        switch (month, day) {
        case (1, ...6), (12, 27...): return .newYear
        case (2, ...14): return .valentines
        case (6, 15...), (7, _), (8, _): return .summer
        case (10, _): return .halloween
        case (11, 15...): return .friendsgiving
        case (12, _): return .holidays
        default: return .regular
        }
    }

    /// Shown on the home screen and in the room. Nil on a regular night.
    var title: String? {
        switch self {
        case .regular: return nil
        case .newYear: return "New Year's Night"
        case .valentines: return "Valentine's Night"
        case .summer: return "Summer Night"
        case .halloween: return "Halloween Night"
        case .friendsgiving: return "Friendsgiving Night"
        case .holidays: return "Holiday Night"
        }
    }

    var banner: String? {
        switch self {
        case .regular: return nil
        case .newYear: return "HAPPY NEW YEAR"
        case .valentines: return "BE MINE"
        case .summer: return "SUMMER NIGHTS"
        case .halloween: return "HAPPY HALLOWEEN"
        case .friendsgiving: return "FRIENDSGIVING"
        case .holidays: return "HAPPY HOLIDAYS"
        }
    }

    var symbol: String {
        switch self {
        case .regular: return "sparkles"
        case .newYear: return "party.popper.fill"
        case .valentines: return "heart.fill"
        case .summer: return "sun.max.fill"
        case .halloween: return "moon.haze.fill"
        case .friendsgiving: return "leaf.fill"
        case .holidays: return "snowflake"
        }
    }

    var lights: [UInt32] {
        switch self {
        case .regular: return [0xFF6B6B, 0xF5B84A, 0x3DDC97, 0x2F80ED, 0xFF8BD0]
        case .newYear: return [0xF5C542, 0xFFFFFF, 0xC9B6FF]
        case .valentines: return [0xFF4D6D, 0xFF8BD0, 0xFFFFFF]
        case .summer: return [0x3DDCF0, 0xF5C542, 0xFF8B5C]
        case .halloween: return [0xFF8A1F, 0x9B5CFF, 0x7CFF6B]
        case .friendsgiving: return [0xE07A2E, 0xC2412D, 0xF5B84A]
        case .holidays: return [0xE53935, 0x2EB872, 0xF5C542, 0xFFFFFF]
        }
    }

    var bannerColor: UInt32 {
        switch self {
        case .regular, .newYear: return 0x2B2350
        case .valentines: return 0xD6336C
        case .summer: return 0x1C9BB5
        case .halloween: return 0x1E1530
        case .friendsgiving: return 0x8A4B1F
        case .holidays: return 0x1F7A4A
        }
    }
}

extension RoomArt {
    /// Banner over the TV, a little something in the window and a prop by the door.
    static func themeDecor(_ ctx: GraphicsContext, theme: ThemeNight, time t: Double) {
        guard theme != .regular else { return }
        if let text = theme.banner {
            let rect = CGRect(x: 44, y: 96, width: 262, height: 44)
            var cord = Path()
            cord.move(to: CGPoint(x: rect.minX + 8, y: rect.minY)); cord.addLine(to: CGPoint(x: rect.minX + 20, y: 70))
            cord.move(to: CGPoint(x: rect.maxX - 8, y: rect.minY)); cord.addLine(to: CGPoint(x: rect.maxX - 20, y: 70))
            ctx.stroke(cord, with: .color(ink), lineWidth: 3)
            outlined(ctx, Path(roundedRect: rect, cornerRadius: 10), Color(hex: theme.bannerColor), width: 4)
            let label = ctx.resolve(Text(text).font(.system(size: 22, weight: .black)).foregroundColor(Color(hex: theme.lights[0])))
            ctx.draw(label, at: CGPoint(x: rect.midX, y: rect.midY))
        }
        windowDecor(ctx, theme: theme, time: t)
        floorProp(ctx, theme: theme)
    }

    private static func windowDecor(_ ctx: GraphicsContext, theme: ThemeNight, time t: Double) {
        let frame = CGRect(x: 380, y: 66, width: 330, height: 210)
        var inside = ctx
        inside.clip(to: Path(roundedRect: frame, cornerRadius: 8))
        for i in 0..<14 {
            let seed = Double(i) * 37.3
            let x = frame.minX + (seed * 7.1).truncatingRemainder(dividingBy: frame.width)
            let speed = 18 + (seed * 1.3).truncatingRemainder(dividingBy: 14)
            let y = frame.minY + (t * speed + seed * 9).truncatingRemainder(dividingBy: frame.height + 20) - 10
            let sway = 6 * sin(t * 1.4 + seed)
            switch theme {
            case .holidays:
                inside.fill(Path(ellipseIn: CGRect(x: x + sway - 3, y: y - 3, width: 6, height: 6)), with: .color(.white.opacity(0.9)))
            case .friendsgiving:
                let color = Color(hex: theme.lights[i % theme.lights.count])
                inside.fill(Path(ellipseIn: CGRect(x: x + sway - 6, y: y - 3, width: 12, height: 7)), with: .color(color))
            case .valentines:
                inside.draw(Text("♥").font(.system(size: 14, weight: .bold)).foregroundColor(Color(hex: 0xFF8BD0)),
                            at: CGPoint(x: x + sway, y: frame.maxY + frame.minY - y))
            case .halloween where i < 4:
                let bx = frame.minX + (t * (30 + Double(i) * 8) + seed * 5).truncatingRemainder(dividingBy: frame.width + 40) - 20
                let by = frame.minY + 40 + Double(i) * 26 + 8 * sin(t * 3 + seed)
                let flap = 6 * sin(t * 14 + seed)
                var bat = Path()
                bat.move(to: CGPoint(x: bx - 14, y: by - flap))
                bat.addQuadCurve(to: CGPoint(x: bx, y: by), control: CGPoint(x: bx - 7, y: by + 6))
                bat.addQuadCurve(to: CGPoint(x: bx + 14, y: by - flap), control: CGPoint(x: bx + 7, y: by + 6))
                inside.stroke(bat, with: .color(Color(hex: 0x1E1530)), lineWidth: 4)
            case .newYear where i < 3:
                let phase = (t * 0.5 + Double(i) * 0.33).truncatingRemainder(dividingBy: 1)
                let center = CGPoint(x: frame.minX + 60 + Double(i) * 105, y: frame.minY + 50 + Double(i % 2) * 40)
                for k in 0..<10 {
                    let a = Double(k) / 10 * 2 * .pi
                    let r = 34 * phase
                    let dot = CGRect(x: center.x + r * cos(a) - 2.5, y: center.y + r * sin(a) - 2.5, width: 5, height: 5)
                    inside.fill(Path(ellipseIn: dot), with: .color(Color(hex: theme.lights[k % theme.lights.count]).opacity(1 - phase)))
                }
            default:
                break
            }
        }
    }

    private static func floorProp(_ ctx: GraphicsContext, theme: ThemeNight) {
        // On the floor by the door
        let base = CGPoint(x: 940, y: 482)
        switch theme {
        case .halloween:
            outlined(ctx, Path(ellipseIn: CGRect(x: base.x - 26, y: base.y - 38, width: 52, height: 40)), Color(hex: 0xFF8A1F))
            outlined(ctx, Path(roundedRect: CGRect(x: base.x - 3, y: base.y - 46, width: 6, height: 10), cornerRadius: 2), Color(hex: 0x3DAA5C), width: 2)
            var face = Path()
            face.move(to: CGPoint(x: base.x - 12, y: base.y - 24)); face.addLine(to: CGPoint(x: base.x - 6, y: base.y - 30)); face.addLine(to: CGPoint(x: base.x - 2, y: base.y - 24))
            face.move(to: CGPoint(x: base.x + 2, y: base.y - 24)); face.addLine(to: CGPoint(x: base.x + 6, y: base.y - 30)); face.addLine(to: CGPoint(x: base.x + 12, y: base.y - 24))
            face.move(to: CGPoint(x: base.x - 12, y: base.y - 14)); face.addQuadCurve(to: CGPoint(x: base.x + 12, y: base.y - 14), control: CGPoint(x: base.x, y: base.y - 6))
            ctx.stroke(face, with: .color(ink), lineWidth: 3)
        case .holidays, .friendsgiving:
            let color = Color(hex: theme == .holidays ? 0xE53935 : 0xE07A2E)
            outlined(ctx, Path(roundedRect: CGRect(x: base.x - 24, y: base.y - 40, width: 48, height: 40), cornerRadius: 4), color)
            ctx.fill(Path(CGRect(x: base.x - 4, y: base.y - 40, width: 8, height: 40)), with: .color(Color(hex: 0xF5C542)))
            ctx.fill(Path(CGRect(x: base.x - 24, y: base.y - 24, width: 48, height: 8)), with: .color(Color(hex: 0xF5C542)))
        case .valentines, .newYear, .summer:
            let color = Color(hex: theme.lights[0])
            var string = Path()
            string.move(to: CGPoint(x: base.x, y: base.y)); string.addQuadCurve(to: CGPoint(x: base.x + 4, y: base.y - 60), control: CGPoint(x: base.x + 12, y: base.y - 30))
            ctx.stroke(string, with: .color(ink), lineWidth: 2)
            outlined(ctx, Path(ellipseIn: CGRect(x: base.x - 18, y: base.y - 104, width: 44, height: 50)), color)
            ctx.fill(Path(ellipseIn: CGRect(x: base.x - 6, y: base.y - 94, width: 10, height: 14)), with: .color(.white.opacity(0.6)))
        case .regular:
            break
        }
    }
}
