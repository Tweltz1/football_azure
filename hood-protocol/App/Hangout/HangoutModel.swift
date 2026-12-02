import SwiftUI

/// One person hanging out in the basement.
struct HangoutGuest: Equatable {
    var id: Int
    var look: Look
    var name: String
    var badge: String? = nil
    var dimmed = false
    var highlighted = false
    /// A quick reaction to pop up beside the name for a moment.
    var reaction: String? = nil
}

/// Things to do in the basement.
enum Activity: CaseIterable {
    case games, pong, flip, couch

    var title: String {
        switch self {
        case .games: return "Video games"
        case .pong: return "Cornhole"
        case .flip: return "Pool"
        case .couch: return "Couch"
        }
    }

    var symbol: String {
        switch self {
        case .games: return "gamecontroller.fill"
        case .pong: return "target"
        case .flip: return "circle.circle.fill"
        case .couch: return "sofa.fill"
        }
    }
}

/// Where everyone is and what they're doing. Positions are worked out from the time,
/// so the view can draw any frame without changing state. Your own character goes where you tap;
/// everyone else picks things to do on their own. Cornhole and pool
/// are played out for real: turns, bags in the hole, balls sunk, games won.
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
        Spot(uses: [.pong], point: CGPoint(x: 754, y: 548)),
        Spot(uses: [.pong], point: CGPoint(x: 934, y: 548)),
        Spot(uses: [.flip], point: CGPoint(x: 398, y: 622)),
        Spot(uses: [.flip], point: CGPoint(x: 682, y: 622)),
        Spot(uses: [.games], point: CGPoint(x: 78, y: 610)),
        Spot(uses: [.games], point: CGPoint(x: 190, y: 630)),
    ]
    /// Left end, right end.
    /// Cornhole: left end, right end. (Internally still "pong" so saved stats keep their names.)
    static let pongSpots = [5, 6]
    /// Pool: left end, right end. (Internally still "flip".)
    static let flipSpots = [7, 8]

    /// Tap areas for each activity, in room space, checked in this order.
    static let hotspotOrder: [Activity] = [.flip, .pong, .games, .couch]

    static func hotspot(_ activity: Activity) -> CGRect {
        switch activity {
        case .games: return CGRect(x: 20, y: 170, width: 276, height: 470)
        case .couch: return CGRect(x: 350, y: 330, width: 360, height: 165)
        case .flip: return CGRect(x: 420, y: 540, width: 240, height: 100)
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

    /// A bean bag in the air: an arc to the board, then it either drops in the hole or slides to a stop.
    struct Ball {
        static let flight = 0.8
        static let roll = 0.3
        var from: CGPoint
        var to: CGPoint
        var start: Double
        var hit: Bool
        var bounce: CGPoint
        var side: Int

        func position(at t: Double) -> CGPoint? {
            let k = (t - start) / Self.flight
            guard k >= 0 else { return nil }
            if k <= 1 {
                return CGPoint(x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k - 110 * sin(.pi * k))
            }
            guard !hit else { return nil }
            let j = (t - start - Self.flight) / Self.roll
            guard j <= 1 else { return nil }
            return CGPoint(x: to.x + (bounce.x - to.x) * j, y: to.y + (bounce.y - to.y) * j)
        }
    }

    /// A bag that has landed and is lying on the board or the floor.
    struct Bag {
        var point: CGPoint
        var side: Int
    }

    struct Splash {
        var point: CGPoint
        var start: Double
    }

    /// One pool ball: where it is, or where it's rolling to.
    struct PoolBall {
        /// 0 or 1 for each player's balls, -1 for the cue ball.
        var owner: Int
        var from: CGPoint
        var to: CGPoint
        var start = 0.0
        var duration = 0.0
        var sinks = false

        func position(at t: Double) -> CGPoint {
            guard duration > 0, t < start + duration else { return to }
            guard t > start else { return from }
            let k = HangoutModel.smooth((t - start) / duration)
            return CGPoint(x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k)
        }

        func gone(at t: Double) -> Bool { sinks && t >= start + duration }
    }

    static let cueLength = 0.9
    static let bagsToWin = 5
    static let poolRack: [(Int, CGPoint)] = [(0, CGPoint(x: 586, y: 576)), (1, CGPoint(x: 598, y: 570)), (0, CGPoint(x: 598, y: 582)),
                                              (1, CGPoint(x: 610, y: 564)), (0, CGPoint(x: 610, y: 576)), (1, CGPoint(x: 610, y: 588))]
    static let cueSpot = CGPoint(x: 486, y: 576)
    static let pockets = [CGPoint(x: 446, y: 561), CGPoint(x: 540, y: 559), CGPoint(x: 634, y: 561),
                          CGPoint(x: 446, y: 593), CGPoint(x: 540, y: 595), CGPoint(x: 634, y: 593)]

    static func freshRack() -> [PoolBall] {
        [PoolBall(owner: -1, from: cueSpot, to: cueSpot)] + poolRack.map { PoolBall(owner: $0.0, from: $0.1, to: $0.1) }
    }

    private(set) var people: [Int: Person] = [:]
    private(set) var balls: [Ball] = []
    private(set) var splashes: [Splash] = []
    var me: Int?
    /// Called when you win something in the basement.
    var onFeat: ((BasementFeat) -> Void)?

    /// Cornhole: bags in the hole for each side (left end first), and bags lying around.
    private(set) var holeScores = [0, 0]
    private(set) var bags: [Bag] = []
    private(set) var pongWinner: Int?
    private var pongTurn = 0
    private var pongNext = 0.0

    /// Pool: the balls on the table, whose turn it is, and who won the last rack.
    private(set) var poolBalls = HangoutModel.freshRack()
    private(set) var flipWinner: Int?
    private(set) var flipWonAt = -100.0
    private var poolTurn = 0
    private var poolNext = 0.0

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

    /// Whether someone is standing at this end of the pool table (their cue is in their hands).
    func poolPlayerAt(_ lane: Int, _ now: Double) -> Bool { occupant(Self.flipSpots[lane], now) != nil }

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

    // MARK: Cornhole

    private func tickPong(_ now: Double) {
        guard occupant(Self.pongSpots[0], now) != nil, occupant(Self.pongSpots[1], now) != nil,
              pongWinner == nil, now >= pongNext else { return }
        shoot(side: pongTurn, now: now)
    }

    private func shoot(side: Int, now: Double) {
        guard let shooter = occupant(Self.pongSpots[side], now) else { return }
        people[shooter]?.actionStart = now
        let from = Self.spots[Self.pongSpots[side]].point
        let scale = Self.scale(at: from.y)
        let dir: CGFloat = side == 0 ? 1 : -1
        let hand = CGPoint(x: from.x + dir * 50 * scale, y: from.y - 210 * scale)
        let target = 1 - side
        let roll = Double.random(in: 0...1)
        let hit = roll < 0.35
        let onBoard = roll < 0.8
        let to: CGPoint
        if hit {
            to = RoomArt.cornholeHole(target)
        } else if onBoard {
            to = RoomArt.cornholeBoardPoint(target, CGFloat.random(in: 0.1...0.9), CGFloat.random(in: 0.15...0.85))
        } else {
            to = CGPoint(x: RoomArt.cornholeHole(target).x + dir * CGFloat.random(in: 30...44), y: CGFloat.random(in: 576...604))
        }
        let bounce = hit ? to : CGPoint(x: to.x + dir * CGFloat.random(in: 4...12), y: to.y + 2)
        balls.append(Ball(from: hand, to: to, start: now + 0.3, hit: hit, bounce: bounce, side: side))
        pongTurn = 1 - side
        pongNext = now + (hit ? 3.4 : 2.4)
        if hit {
            after(0.3 + Ball.flight) { [weak self] in
                self?.splashes.append(Splash(point: to, start: Self.now))
                self?.scoreBag(side: side)
            }
        } else {
            after(0.3 + Ball.flight + Ball.roll) { [weak self] in self?.bags.append(Bag(point: bounce, side: side)) }
        }
    }

    /// A bag dropped in the hole. First to five wins the game.
    private func scoreBag(side: Int) {
        let now = Self.now
        holeScores[side] += 1
        if holeScores[side] >= Self.bagsToWin {
            pongWinner = side
            if let winner = occupant(Self.pongSpots[side], now), winner == me { onFeat?(.pongWin) }
            after(5) { [weak self] in self?.rerack() }
        }
    }

    private func rerack() {
        holeScores = [0, 0]
        bags = []
        pongWinner = nil
        pongNext = Self.now + 1.5
    }

    // MARK: Pool

    private func tickFlip(_ now: Double) {
        guard occupant(Self.flipSpots[0], now) != nil, occupant(Self.flipSpots[1], now) != nil,
              flipWinner == nil, now >= poolNext else { return }
        takeShot(lane: poolTurn, now: now)
    }

    private func takeShot(lane: Int, now: Double) {
        guard let shooter = occupant(Self.flipSpots[lane], now) else { return }
        let mine = poolBalls.indices.filter { poolBalls[$0].owner == lane && !poolBalls[$0].sinks }
        guard let target = mine.randomElement(), let cue = poolBalls.firstIndex(where: { $0.owner == -1 }) else { return }
        people[shooter]?.actionStart = now
        let strike = now + 0.55 * Self.cueLength
        // The cue ball rolls up to the target and stops just short of it
        let cueFrom = poolBalls[cue].position(at: strike)
        let aim = poolBalls[target].position(at: strike)
        let stop = CGPoint(x: aim.x + (cueFrom.x - aim.x) * 0.12, y: aim.y + (cueFrom.y - aim.y) * 0.12)
        poolBalls[cue] = PoolBall(owner: -1, from: cueFrom, to: stop, start: strike, duration: 0.35)
        let sinks = Double.random(in: 0...1) < 0.45
        let end: CGPoint
        if sinks {
            end = Self.pockets.min { hypot($0.x - aim.x, $0.y - aim.y) < hypot($1.x - aim.x, $1.y - aim.y) } ?? Self.pockets[0]
        } else {
            end = CGPoint(x: min(max(aim.x + CGFloat.random(in: -50...50), 456), 624), y: min(max(aim.y + CGFloat.random(in: -10...10), 566), 588))
        }
        poolBalls[target] = PoolBall(owner: lane, from: aim, to: end, start: strike + 0.35, duration: 0.6, sinks: sinks)
        poolTurn = 1 - lane
        poolNext = now + 3
        guard sinks else { return }
        after(0.55 * Self.cueLength + 1) { [weak self] in self?.sunk(lane: lane) }
    }

    /// A ball went down. Sink all three of yours to win the rack.
    private func sunk(lane: Int) {
        let now = Self.now
        poolBalls.removeAll { $0.gone(at: now) }
        guard flipWinner == nil, !poolBalls.contains(where: { $0.owner == lane }) else { return }
        flipWinner = lane
        flipWonAt = now
        if let winner = occupant(Self.flipSpots[lane], now), winner == me { onFeat?(.flipWin) }
        after(5) { [weak self] in
            self?.poolBalls = HangoutModel.freshRack()
            self?.flipWinner = nil
            self?.poolNext = Self.now + 1.5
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

    /// Someone to play with when you walk up to cornhole or the pool table alone.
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
        if Self.flipSpots.contains(spot) && flipWinner == nil && Self.flipSpots.allSatisfy({ occupant($0, now) != nil }) { return true }
        if Self.pongSpots.contains(spot) && pongWinner == nil && Self.pongSpots.allSatisfy({ occupant($0, now) != nil }) { return true }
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
                if flipWinner == lane && t - flipWonAt < 2.8 { return .cheer(t + person.seed) }
                let k = (t - person.actionStart) / Self.cueLength
                return k >= 0 && k <= 1 ? .cue(k, lane == 0 ? 1 : -1) : .holdCue(lane == 0 ? 1 : -1)
            }
        }
        if person.guest.highlighted {
            let k = (t + person.seed).truncatingRemainder(dividingBy: 4)
            if k < 1 { return .wave(k) }
        }
        return .stand
    }
}
