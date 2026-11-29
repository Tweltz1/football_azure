import SwiftUI

/// One person hanging out in the basement.
struct HangoutGuest: Equatable {
    var id: Int
    var look: Look
    var name: String
    var badge: String? = nil
    var dimmed = false
    var highlighted = false
}

/// Things to do in the basement.
enum Activity: CaseIterable {
    case games, pong, flip, couch

    var title: String {
        switch self {
        case .games: return "Video games"
        case .pong: return "Cup pong"
        case .flip: return "Cup flip"
        case .couch: return "Couch"
        }
    }

    var symbol: String {
        switch self {
        case .games: return "gamecontroller.fill"
        case .pong: return "circle.grid.cross.fill"
        case .flip: return "arrow.uturn.up"
        case .couch: return "sofa.fill"
        }
    }
}

/// Where everyone is and what they're doing. Positions are worked out from the time,
/// so the view can draw any frame without changing state. Your own character goes where you tap;
/// everyone else picks things to do on their own. Cup pong and cup flip races
/// are played out for real: turns, cups pulled, races won.
final class HangoutModel: ObservableObject {
    /// The room is drawn in a 1000 x 640 space.
    static let size = CGSize(width: 1000, height: 640)
    static let floorTop: CGFloat = 430
    static let door = CGPoint(x: 945, y: 440)

    struct Spot {
        /// What the spot is for, first one first.
        var uses: [Activity]
        var point: CGPoint
    }

    static let spots: [Spot] = [
        Spot(uses: [.games], point: CGPoint(x: 150, y: 560)),
        Spot(uses: [.games], point: CGPoint(x: 262, y: 590)),
        Spot(uses: [.couch], point: CGPoint(x: 440, y: 482)),
        Spot(uses: [.couch], point: CGPoint(x: 530, y: 482)),
        Spot(uses: [.couch], point: CGPoint(x: 620, y: 482)),
        Spot(uses: [.pong], point: CGPoint(x: 735, y: 590)),
        Spot(uses: [.pong], point: CGPoint(x: 958, y: 590)),
        Spot(uses: [.flip], point: CGPoint(x: 398, y: 622)),
        Spot(uses: [.flip], point: CGPoint(x: 682, y: 622)),
        Spot(uses: [.games], point: CGPoint(x: 78, y: 610)),
        Spot(uses: [.games], point: CGPoint(x: 190, y: 630)),
    ]
    /// Left end, right end.
    static let pongSpots = [5, 6]
    static let flipSpots = [7, 8]

    /// Tap areas for each activity, in room space, checked in this order.
    static let hotspotOrder: [Activity] = [.flip, .pong, .games, .couch]

    static func hotspot(_ activity: Activity) -> CGRect {
        switch activity {
        case .games: return CGRect(x: 20, y: 170, width: 276, height: 470)
        case .couch: return CGRect(x: 350, y: 330, width: 360, height: 165)
        case .flip: return CGRect(x: 420, y: 556, width: 240, height: 84)
        case .pong: return CGRect(x: 700, y: 440, width: 300, height: 200)
        }
    }

    struct Person {
        var guest: HangoutGuest
        var from: CGPoint
        var to: CGPoint
        var start: Double
        var duration: Double
        var spot: Int?
        var activity: Activity?
        var nextDecision: Double
        var actionStart: Double = -100
        let seed = Double.random(in: 0...10)

        func position(at t: Double) -> CGPoint {
            guard duration > 0, t < start + duration else { return to }
            let k = max(0, (t - start) / duration)
            return CGPoint(x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k)
        }

        func isWalking(at t: Double) -> Bool { t >= start && t < start + duration }
    }

    /// A ping pong ball: an arc to the cups, then either in or off the table.
    struct Ball {
        static let flight = 0.8
        static let roll = 0.6
        var from: CGPoint
        var to: CGPoint
        var start: Double
        var hit: Bool
        var bounce: CGPoint

        func position(at t: Double) -> CGPoint? {
            let k = (t - start) / Self.flight
            guard k >= 0 else { return nil }
            if k <= 1 {
                return CGPoint(x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k - 110 * sin(.pi * k))
            }
            guard !hit else { return nil }
            let j = (t - start - Self.flight) / Self.roll
            guard j <= 1 else { return nil }
            return CGPoint(x: to.x + (bounce.x - to.x) * j, y: to.y + (bounce.y - to.y) * j - 50 * sin(.pi * j))
        }
    }

    struct Splash {
        var point: CGPoint
        var start: Double
    }

    enum FlipStage { case ready, flipping, landed }

    struct FlipLane {
        var stage: FlipStage = .ready
        var start = 0.0
        var success = false
    }

    static let flipTry = 0.9

    private(set) var people: [Int: Person] = [:]
    private(set) var balls: [Ball] = []
    private(set) var splashes: [Splash] = []
    var me: Int?
    /// Called when you win something in the basement.
    var onFeat: ((BasementFeat) -> Void)?

    /// Cups still standing at each end of the pong table, left end first.
    private(set) var pongCups = [[Bool]](repeating: [Bool](repeating: true, count: 6), count: 2)
    private(set) var pongWinner: Int?
    private var pongTurn = 0
    private var pongNext = 0.0

    private(set) var flipLanes = [FlipLane(), FlipLane()]
    private(set) var flipWinner: Int?
    private var flipRacing = false
    private var flipNext = 0.0

    private var lastCompany = 0.0
    private var matchEnd = 0.0
    private var later: [(Double, () -> Void)] = []

    static var now: Double { Date().timeIntervalSinceReferenceDate }

    private var timer: Timer?

    init() {
        timer = Timer.scheduledTimer(withTimeInterval: 0.15, repeats: true) { [weak self] _ in self?.tick() }
    }

    deinit { timer?.invalidate() }

    // MARK: Updates from the game

    func update(guests: [HangoutGuest], me: Int?) {
        self.me = me
        let now = Self.now
        let ids = Set(guests.map(\.id))
        for id in people.keys where !ids.contains(id) { leave(id) }
        people = people.filter { ids.contains($0.key) }
        for (index, guest) in guests.enumerated() {
            if var person = people[guest.id] {
                let wasDimmed = person.guest.dimmed
                person.guest = guest
                people[guest.id] = person
                if guest.dimmed && !wasDimmed {
                    leave(guest.id)
                    walk(guest.id, to: Self.door, now: now)
                }
            } else {
                let start = Self.startPoint(index)
                people[guest.id] = Person(guest: guest, from: start, to: start, start: now, duration: 0, spot: nil,
                                          nextDecision: now + Double.random(in: 0.3...2.5))
            }
        }
    }

    private static func startPoint(_ index: Int) -> CGPoint {
        let points: [CGPoint] = [CGPoint(x: 520, y: 575), CGPoint(x: 360, y: 545), CGPoint(x: 680, y: 545), CGPoint(x: 470, y: 600),
                                 CGPoint(x: 600, y: 600), CGPoint(x: 300, y: 520), CGPoint(x: 760, y: 520), CGPoint(x: 220, y: 615),
                                 CGPoint(x: 840, y: 610), CGPoint(x: 120, y: 500)]
        return points[index % points.count]
    }

    // MARK: Moving

    /// You tapped the room: go do that activity, or walk to that spot on the floor.
    func tap(_ point: CGPoint) {
        guard let me, people[me]?.guest.dimmed == false else { return }
        for activity in Self.hotspotOrder where Self.hotspot(activity).contains(point) {
            go(me, to: activity)
            return
        }
        if point.y >= Self.floorTop - 40 {
            leave(me)
            walk(me, to: CGPoint(x: min(max(point.x, 40), 960), y: min(max(point.y, 495), 625)), now: Self.now)
        }
    }

    func go(_ id: Int, to activity: Activity) {
        guard let person = people[id], !person.guest.dimmed else { return }
        if person.activity == activity, person.spot != nil {
            // Already there: tapping again means do it now.
            if id == me { goAgain(id, activity) }
            return
        }
        let taken = Set(people.filter { $0.key != id }.compactMap { $0.value.spot })
        let free = Self.spots.indices.filter { Self.spots[$0].uses.contains(activity) && !taken.contains($0) }
        guard let index = free.first(where: { Self.spots[$0].uses.first == activity }) ?? free.first else { return }
        leave(id)
        people[id]?.spot = index
        people[id]?.activity = activity
        walk(id, to: Self.spots[index].point, now: Self.now)
    }

    private func goAgain(_ id: Int, _ activity: Activity) {}

    /// Stops whatever this person was doing.
    private func leave(_ id: Int) {
        people[id]?.spot = nil
        people[id]?.activity = nil
    }

    private func walk(_ id: Int, to target: CGPoint, now: Double) {
        guard var person = people[id] else { return }
        let here = person.position(at: now)
        let distance = hypot(target.x - here.x, target.y - here.y)
        person.from = here
        person.to = target
        person.start = now
        person.duration = Double(distance / 150)
        person.nextDecision = now + person.duration + Double.random(in: 4...9)
        people[id] = person
    }

    private func after(_ delay: Double, _ action: @escaping () -> Void) {
        later.append((Self.now + delay, action))
    }

    /// Whoever has arrived at a spot.
    private func occupant(_ spot: Int, _ now: Double) -> Int? {
        people.first { $0.value.spot == spot && !$0.value.guest.dimmed && !$0.value.isWalking(at: now) }?.key
    }

    // MARK: The clock

    func tick() {
        let now = Self.now
        let due = later.filter { $0.0 <= now }
        later.removeAll { $0.0 <= now }
        due.forEach { $0.1() }
        balls.removeAll { now - $0.start > 2 }
        splashes.removeAll { now - $0.start > 0.6 }
        tickPong(now)
        tickFlip(now)
        tickGames(now)
        bringCompany(now)
        decide(now)
    }

    // MARK: Cup pong

    private func tickPong(_ now: Double) {
        guard occupant(Self.pongSpots[0], now) != nil, occupant(Self.pongSpots[1], now) != nil,
              pongWinner == nil, now >= pongNext else { return }
        shoot(side: pongTurn, now: now)
    }

    private func shoot(side: Int, now: Double) {
        let target = 1 - side
        let open = pongCups[target].indices.filter { pongCups[target][$0] }
        guard let cup = open.randomElement(), let shooter = occupant(Self.pongSpots[side], now) else { return }
        people[shooter]?.actionStart = now
        let from = Self.spots[Self.pongSpots[side]].point
        let scale = Self.scale(at: from.y)
        let dir: CGFloat = side == 0 ? 1 : -1
        let hand = CGPoint(x: from.x + dir * 50 * scale, y: from.y - 210 * scale)
        let cupPoint = RoomArt.pongCup(side: target, index: cup)
        let hit = Double.random(in: 0...1) < 0.42
        let to = hit ? CGPoint(x: cupPoint.x, y: cupPoint.y - 15)
                     : CGPoint(x: cupPoint.x + CGFloat.random(in: -18...18), y: cupPoint.y - 20)
        let bounce = CGPoint(x: to.x + dir * CGFloat.random(in: 70...120), y: 640)
        balls.append(Ball(from: hand, to: to, start: now + 0.3, hit: hit, bounce: bounce))
        pongTurn = target
        pongNext = now + (hit ? 4 : 2.4)
        guard hit else { return }
        after(0.3 + Ball.flight) { [weak self] in self?.splashes.append(Splash(point: to, start: Self.now)) }
        after(1.7) { [weak self] in self?.pullCup(side: target, index: cup) }
    }

    /// The cup that got hit comes off the table.
    private func pullCup(side: Int, index: Int) {
        let now = Self.now
        pongCups[side][index] = false
        if !pongCups[side].contains(true) {
            pongWinner = 1 - side
            if let winner = occupant(Self.pongSpots[1 - side], now), winner == me { onFeat?(.pongWin) }
            after(5) { [weak self] in self?.rerack() }
        }
    }

    private func rerack() {
        pongCups = [[Bool]](repeating: [Bool](repeating: true, count: 6), count: 2)
        pongWinner = nil
        pongNext = Self.now + 1.5
    }

    // MARK: Cup flip

    private func tickFlip(_ now: Double) {
        let players = Self.flipSpots.map { occupant($0, now) }
        if !flipRacing {
            guard players.contains(where: { $0 != nil }), now >= flipNext else { return }
            flipRacing = true
            flipWinner = nil
            for lane in 0..<2 {
                flipLanes[lane] = players[lane] == nil ? FlipLane(stage: .ready, start: now)
                    : FlipLane(stage: .flipping, start: now, success: Double.random(in: 0...1) < 0.3)
            }
            return
        }
        for lane in 0..<2 {
            var current = flipLanes[lane]
            if players[lane] == nil && current.stage != .landed { current.stage = .ready }
            switch current.stage {
            case .flipping where now - current.start >= Self.flipTry:
                if current.success {
                    current.stage = .landed
                    current.start = now
                    if flipWinner == nil && players[1 - lane] != nil {
                        flipWinner = lane
                        if players[lane] == me { onFeat?(.flipWin) }
                    }
                } else {
                    current.start = now
                    current.success = Double.random(in: 0...1) < 0.35
                }
            default:
                break
            }
            flipLanes[lane] = current
        }
        let stillGoing = flipLanes.contains { $0.stage == .flipping }
        if flipWinner != nil || !stillGoing {
            flipRacing = false
            flipNext = now + 3.2
            after(3) { [weak self] in
                guard let self, !self.flipRacing else { return }
                self.flipLanes = [FlipLane(), FlipLane()]
                self.flipWinner = nil
            }
        }
    }

    /// The cup on the table for one side of cup flip.
    func flipCup(lane: Int, at t: Double) -> (angle: Double, lift: CGFloat, full: Bool)? {
        let state = flipLanes[lane]
        let elapsed = t - state.start
        switch state.stage {
        case .ready:
            return (0, 0, false)
        case .landed:
            return (180, 0, false)
        case .flipping:
            let k = elapsed / Self.flipTry
            guard k > 0.35 else { return (0, 0, false) }
            if state.success {
                let e = min(1, (k - 0.35) / 0.4)
                return (180 * e, 46 * CGFloat(sin(.pi * e)), false)
            }
            let e = min(1, (k - 0.35) / 0.45)
            return (130 * sin(.pi * e), 34 * CGFloat(sin(.pi * e)), false)
        }
    }

    static func smooth(_ x: Double) -> Double { x * x * (3 - 2 * x) }

    /// A video game match ends every so often while people are playing; someone on the couch wins it.
    private func tickGames(_ now: Double) {
        let playing = people.filter { $0.value.activity == .games && $0.value.spot != nil && !$0.value.isWalking(at: now) }.map(\.key)
        guard !playing.isEmpty else { matchEnd = now + 30; return }
        guard now >= matchEnd else { return }
        matchEnd = now + Double.random(in: 25...40)
        // Playing alone means playing the computer
        let winner = playing.count == 1 ? (Bool.random() ? playing[0] : nil) : playing.randomElement()
        if let winner {
            gameWinner = (winner, now)
            if winner == me { onFeat?(.gameWin) }
        }
    }

    /// Who won the last video game match, and when, for a little celebration.
    private(set) var gameWinner: (id: Int, time: Double)?

    /// How many people are sitting down to play on the TV.
    func gamers(at t: Double) -> Int {
        people.values.filter { $0.activity == .games && $0.spot != nil && !$0.isWalking(at: t) && !$0.guest.dimmed }.count
    }

    // MARK: Everyone else

    /// Someone to play with when you walk up to the pong table or cup flip alone.
    private func bringCompany(_ now: Double) {
        guard let me, now - lastCompany > 4, let mine = people[me], let spot = mine.spot, !mine.isWalking(at: now) else { return }
        let group: [Int]
        switch mine.activity {
        case .pong?: group = Self.pongSpots
        case .flip?: group = Self.flipSpots
        default: return
        }
        guard group.contains(spot), !people.contains(where: { $0.key != me && $0.value.spot.map(group.contains) == true }) else { return }
        let free = people.filter { $0.key != me && !$0.value.guest.dimmed && !busy($0.key, now) }.map(\.key)
        guard let friend = free.randomElement(), let activity = mine.activity else { return }
        lastCompany = now
        go(friend, to: activity)
    }

    /// In the middle of a game or a turn, so they stay put.
    private func busy(_ id: Int, _ now: Double) -> Bool {
        guard let spot = people[id]?.spot else { return false }
        if Self.flipSpots.contains(spot) && flipRacing { return true }
        if Self.pongSpots.contains(spot) && pongWinner == nil && pongCups.allSatisfy({ $0.contains(true) })
            && Self.pongSpots.allSatisfy({ occupant($0, now) != nil }) { return true }
        return false
    }

    private func decide(_ now: Double) {
        for (id, person) in people where id != me && !person.guest.dimmed {
            guard now > person.nextDecision, !person.isWalking(at: now), !busy(id, now) else { continue }
            people[id]?.nextDecision = now + 3
            if person.spot != nil && Double.random(in: 0...1) < 0.5 {
                people[id]?.nextDecision = now + Double.random(in: 5...10)
                continue
            }
            if Double.random(in: 0...1) < 0.75, let activity = Activity.allCases.randomElement() {
                go(id, to: activity)
            } else {
                leave(id)
                walk(id, to: CGPoint(x: CGFloat.random(in: 60...940), y: CGFloat.random(in: 505...620)), now: now)
            }
        }
    }

    /// People get bigger as they come toward the front of the room.
    static func scale(at y: CGFloat) -> CGFloat {
        0.5 + (y - floorTop) / (size.height - floorTop) * 0.26
    }

    func pose(for person: Person, at t: Double) -> CartoonPerson.Pose {
        if person.isWalking(at: t) { return .walk((t - person.start) * 9) }
        let id = person.guest.id
        if let spot = person.spot, let activity = person.activity {
            switch activity {
            case .games:
                if let won = gameWinner, won.id == id, t - won.time < 2.5 { return .cheer(t + person.seed) }
                return .game
            case .couch:
                return .sit
            case .pong:
                let side = Self.pongSpots.firstIndex(of: spot) ?? 0
                if pongWinner == side { return .cheer(t + person.seed) }
                let k = (t - person.actionStart) / 0.8
                return k >= 0 && k <= 1 ? .pongThrow(k, side == 0 ? 1 : -1) : .stand
            case .flip:
                let lane = Self.flipSpots.firstIndex(of: spot) ?? 0
                let state = flipLanes[lane]
                let elapsed = t - state.start
                switch state.stage {
                case .flipping where elapsed < Self.flipTry: return .flick(elapsed / Self.flipTry, lane == 0 ? 1 : -1)
                case .landed where flipWinner == lane && elapsed < 2.8: return .cheer(t + person.seed)
                default: return .stand
                }
            }
        }
        if person.guest.highlighted {
            let k = (t + person.seed).truncatingRemainder(dividingBy: 4)
            if k < 1 { return .wave(k) }
        }
        return .stand
    }
}
