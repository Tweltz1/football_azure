import ActivityKit
import Foundation

// The Lock Screen / Dynamic Island draft card for a live playoff draft. Shared by the app (starts it) and the
// DraftCard widget extension (draws it). The server sends the same ContentState in Apple push updates
// (supabase/functions/_shared/playoff.ts liveCardState), so the field names must match there.
@available(iOS 16.1, *)
struct DraftActivityAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var onClock: String       // team on the clock
        var isMe: Bool            // that's you
        var pick: Int             // overall pick number, 1-based
        var total: Int
        var round: Int
        var picksUntilMe: Int     // 0 = you're up, -1 = no picks left
        var endsAt: Double?       // pick clock end, Unix seconds (nil = no clock or paused)
        var lastPick: String      // "Josh Allen to Bushwood Ballers"
        var paused: Bool
        var done: Bool
        var style: String?        // team pack look: fire | ice | party (nil = the regular card)
    }
    var leagueId: String
    var leagueName: String
    var myTeam: String
}
