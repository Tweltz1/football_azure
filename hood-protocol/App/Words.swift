import RogueEngine

/// The basement game night story told on top of the engine's rules. Every name the player reads lives here.
enum Words {
    static let goodTeam = "Crew"
    static let badTeam = "Crashers"
    static let leader = "Host"
    static let wingman = "Wingman"
    static let rules = "house rules"
    static let drama = "Drama"
    static let tagline = "Game night in the basement. Somebody here is a Crasher."

    static func card(_ card: ProtocolCard) -> String { card == .secure ? "Chill" : "Chaos" }
    static func team(_ team: Team) -> String { team == .crew ? goodTeam : badTeam }
}

extension Role {
    var title: String {
        switch self {
        case .crew: return "Crew"
        case .saboteur: return "Crasher"
        case .rogueAI: return "The Snitch"
        }
    }

    var goal: String {
        switch self {
        case .crew: return "Pass 5 Chill rules or kick out the Snitch. Trust carefully."
        case .saboteur: return "Pass 5 Chaos rules, or get the Snitch made Wingman after 3 Chaos rules."
        case .rogueAI: return "Stay low-key. Get made Wingman after 3 Chaos rules and the party's over."
        }
    }
}

extension Power {
    var title: String {
        switch self {
        case .scan: return "Read their texts"
        case .sensorSweep: return "Check the group chat"
        case .emergencyCommand: return "Grab the remote"
        case .airlock: return "Kick them out"
        }
    }

    var hint: String {
        switch self {
        case .scan: return "Pick someone and peek at their phone. Only you see if they're Crew or a Crasher."
        case .sensorSweep: return "See the next 3 house rules."
        case .emergencyCommand: return "Pick who hosts next."
        case .airlock: return "Send someone home. If it's the Snitch, the Crew wins."
        }
    }

    var symbol: String {
        switch self {
        case .scan: return "iphone"
        case .sensorSweep: return "bubble.left.and.bubble.right"
        case .emergencyCommand: return "tv"
        case .airlock: return "door.left.hand.open"
        }
    }
}

extension WinReason {
    var text: String {
        switch self {
        case .secureProtocols: return "Five Chill rules passed. Party saved."
        case .breachProtocols: return "Five Chaos rules passed. Game night got wrecked."
        case .rogueAirlocked: return "The Snitch got kicked out."
        case .rogueElected: return "The Snitch became Wingman."
        }
    }
}

extension Ability {
    var title: String {
        switch self {
        case .doubleVote: return "Hype Man"
        case .cancelVote: return "DJ"
        case .peek: return "Roommate"
        }
    }

    var hint: String {
        switch self {
        case .doubleVote: return "Once a night, before you vote, make your vote count twice."
        case .cancelVote: return "Once a night, cut the music during a vote. The pick is called off with no Drama."
        case .peek: return "Once a night, sneak a look at the next house rule in the pile."
        }
    }

    var symbol: String {
        switch self {
        case .doubleVote: return "megaphone.fill"
        case .cancelVote: return "headphones"
        case .peek: return "eye.fill"
        }
    }

    /// What everyone reads when someone uses it.
    func used(by name: String) -> String {
        switch self {
        case .doubleVote: return "\(name) hyped up their vote. It counts twice."
        case .cancelVote: return "\(name) cut the music. The vote is off."
        case .peek: return "\(name) snuck a look at the next house rule."
        }
    }
}

extension Reaction {
    var emoji: String {
        switch self {
        case .agree: return "👍"
        case .hmm: return "🤔"
        case .sus: return "👀"
        case .lol: return "😂"
        case .yikes: return "😬"
        case .trustMe: return "🙏"
        }
    }
}
