import SwiftUI
import RogueEngine

/// The rules card: open it from the home screen or in the middle of a night.
struct RulesView: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                card("Teams", "person.3.fill") {
                    line("Crew", "Most of the room. Win by passing 5 Chill house rules, or by kicking out the Snitch.", Theme.secure)
                    line("Crashers", "A few players. Win by passing 5 Chaos rules, or by getting the Snitch made Wingman once 3 Chaos rules are down.", Theme.breach)
                    line("The Snitch", "One of the Crashers. Plays it cool so the Crew trusts them.", Theme.rogue)
                }
                card("The Secret Call", "phone.fill") {
                    Text("Every phone rings when the game starts. Answer it and hold it to your ear, and a voice tells only you which side you're on. In a loud room, tap Read it instead.")
                }
                card("Lights out", "moon.fill") {
                    Text("At the start everyone closes their eyes. The Crashers open theirs and see each other, and the Snitch puts a thumb up so the Crashers know who it is. The Snitch keeps their eyes closed, so they don't know the Crashers, except at a 5 or 6 player table where they get to look too.")
                }
                card("The deck", "rectangle.stack.fill") {
                    Text("16 house rules: 6 Chill and 10 Chaos. When fewer than 3 are left, the tossed ones get shuffled back in.")
                }
                card("Each round", "arrow.triangle.2.circlepath") {
                    step(1, "The Host picks a Wingman. The last Wingman can't be picked again (and at 6+ players, neither can the last Host).")
                    step(2, "Everyone votes yes or no. More than half have to say yes.")
                    step(3, "If it passes, the Host draws 3 rules, secretly tosses 1, and hands 2 to the Wingman, who passes 1 face up.")
                    step(4, "Hosting moves to the next person around the room.")
                }
                card("Drama", "flame.fill") {
                    Text("Every vote that fails adds drama. At 3, the parents come downstairs and the top rule passes on its own, with no power.")
                }
                card("Chaos powers", "bolt.fill") {
                    power(2, .sensorSweep)
                    power(3, .scan)
                    power(4, .airlock)
                    Text("The 5th Chaos rule wrecks game night and the Crashers win.").font(.footnote).foregroundStyle(.secondary)
                }
                card("Read their texts", "iphone") {
                    Text("The Host picks whose phone to peek at. Only the Host sees if that person is Crew or a Crasher (it doesn't say if they're the Snitch). Everyone else just sees whose texts got read, so the Host can tell the truth or lie. Nobody gets their texts read twice.")
                }
                card("Veto", "hand.raised.fill") {
                    Text("After 4 Chaos rules, the Wingman can ask to toss both rules. If the Host agrees, nothing passes and drama goes up by 1.")
                }
                card("Crew specialties", "star.fill") {
                    Text("A few Crew members start with a secret once-a-night move: 1 at 5 or 6 players, 2 at 7 or 8, 3 at 9 or 10. Crashers never get one, so using it is a way to prove yourself.")
                    ForEach(Ability.allCases, id: \.self) { ability($0) }
                }
                card("Basement perks", "trophy.fill") {
                    Text("Win at cornhole between rounds and you earn a Hype Man vote. Win at pool and you earn a Roommate peek. Anyone can earn one perk a night, Crashers too, and everyone sees who did.")
                }
                card("Notebook and reactions", "note.text") {
                    Text("Tap someone in your notebook to mark them trusted, unsure or sus. Only you see it. Reactions pop up over your character for everyone.")
                }
                card("Bots", "cpu") {
                    Text("Short on friends? Empty seats are filled by bots from the Hood crew.")
                }
            }
            .padding()
        }
        .background(Theme.background)
        .navigationTitle("How to play")
    }

    private func card<Content: View>(_ title: String, _ symbol: String, @ViewBuilder _ content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Label(title, systemImage: symbol).font(.headline).foregroundStyle(Theme.accent)
            content().font(.subheadline)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(Theme.panel, in: RoundedRectangle(cornerRadius: 16))
    }

    private func line(_ title: String, _ text: String, _ color: Color) -> some View {
        (Text(title + ": ").bold().foregroundColor(color) + Text(text))
    }

    private func step(_ number: Int, _ text: String) -> some View {
        HStack(alignment: .top, spacing: 8) {
            Text("\(number)").font(.subheadline.weight(.black)).foregroundStyle(Theme.accent).frame(width: 16)
            Text(text)
        }
    }

    private func ability(_ ability: Ability) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: ability.symbol).foregroundStyle(Theme.secure).frame(width: 22)
            VStack(alignment: .leading, spacing: 2) {
                Text(ability.title).bold()
                Text(ability.hint).foregroundStyle(.secondary)
            }
        }
    }

    private func power(_ busted: Int, _ power: Power) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Text(busted == 2 ? "2nd" : busted == 3 ? "3rd" : "\(busted)th").font(.subheadline.weight(.black)).foregroundStyle(Theme.breach).frame(width: 34, alignment: .leading)
            Image(systemName: power.symbol).frame(width: 22)
            VStack(alignment: .leading, spacing: 2) {
                Text(power.title).bold()
                Text(power.hint).foregroundStyle(.secondary)
            }
        }
    }
}
