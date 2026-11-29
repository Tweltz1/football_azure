import SwiftUI

/// Setup advice for every way to use Stork View, opened from the start screen.
struct SetupGuide: View {
    @Environment(\.dismiss) private var dismiss
    /// Screenshot runs open a page straight away (launch argument -guideTopic tesla).
    @State private var path: [GuideTopic] = UserDefaults.standard.string(forKey: "guideTopic").flatMap(GuideTopic.init(name:)).map { [$0] } ?? []

    var body: some View {
        NavigationStack(path: $path) {
            List {
                Section("At home") {
                    NavigationLink { GuidePage(topic: .babyPhone) } label: { Label("Baby phone", systemImage: "ear.fill") }
                    NavigationLink { GuidePage(topic: .parentPhone) } label: { Label("Parent phone", systemImage: "headphones") }
                    NavigationLink { GuidePage(topic: .nightView) } label: { Label("Night views and breathing", systemImage: "moon.stars.fill") }
                }
                Section("In the car") {
                    NavigationLink { GuidePage(topic: .tesla) } label: { Label("Tesla screen", systemImage: "bolt.car.fill") }
                    NavigationLink { GuidePage(topic: .oneCarPlay) } label: { Label("CarPlay with one phone", systemImage: "iphone.rear.camera") }
                    NavigationLink { GuidePage(topic: .carPlay) } label: { Label("CarPlay with two devices", systemImage: "car.side.fill") }
                    NavigationLink { GuidePage(topic: .solo) } label: { Label("Car without a screen", systemImage: "bell.fill") }
                }
                Section("Any setup") {
                    NavigationLink { GuidePage(topic: .general) } label: { Label("Permissions, battery and tips", systemImage: "checklist") }
                    NavigationLink { GuidePage(topic: .trouble) } label: { Label("If something isn't working", systemImage: "wrench.and.screwdriver.fill") }
                }
                Section {
                    Text("Stork View is not a medical or safety device. Always follow safe sleep guidance and check on your baby in person. Never leave a child alone in a car.")
                        .font(.footnote).foregroundStyle(.secondary)
                }
            }
            .navigationDestination(for: GuideTopic.self) { GuidePage(topic: $0) }
            .navigationTitle("Setup guide")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
    }
}

struct GuidePage: View {
    typealias Topic = GuideTopic
    
    let topic: Topic

    private var content: (title: String, need: String, steps: [String], tips: [String]) {
        switch topic {
        case .babyPhone:
            return ("Baby phone",
                    "A spare iPhone with Stork View, and a charger near the crib.",
                    ["Open Stork View and pick Baby phone. Allow the microphone (and the camera if you want the picture).",
                     "Place it 1 to 2 m (3 to 6 ft) from the crib, out of the baby's reach. Never put it in the crib or hang its cable near the crib.",
                     "Plug it in. With the camera on it uses more battery.",
                     "Turn on Do Not Disturb on the baby phone (Control Center > Focus > Do Not Disturb), so calls, texts and alerts don't buzz or ring by the crib or pause the monitor.",
                     "For the picture, aim it at the whole crib from a little above, for example on a shelf or dresser.",
                     "Pair the parent phone once (see Parent phone). After that the phones find each other by themselves.",
                     "With the camera on, tap Dark screen instead of locking. Sound only? You can lock it."],
                    ["Sound only uses the least battery and keeps going with the phone locked.",
                     "Keep it away from fans and white noise machines, which can hide small sounds.",
                     "Don't swipe Stork View closed."])
        case .parentPhone:
            return ("Parent phone",
                    "Your own iPhone with Stork View.",
                    ["Start the baby phone first.",
                     "On your phone pick Parent phone and tap the baby phone's name.",
                     "Tap Allow on the baby phone. Only the first time.",
                     "Allow notifications so crying and fussing alerts come through.",
                     "Use the gear for alert choices: crying, fussing, moving, any sound, and the Beta breathing alert.",
                     "Lock your phone any time. The Baby's room card stays on your Lock Screen."],
                    ["Both phones on the same Wi-Fi works best. Close by, they can also connect phone to phone.",
                     "After connecting once at home, you can listen away from home over the internet.",
                     "Turn your volume up and the ringer switch on."])
        case .nightView:
            return ("Night views and breathing",
                    "An iPhone with Face ID (iPhone X or newer) as the baby phone or camera.",
                    ["Turn on the camera, then pick a night view. Front night view (Front night view + breathing on the baby phone) works in total darkness with the Face ID camera's infrared light.",
                     "Front night view uses the Face ID camera, so point the screen side at the baby. Low-light boost night mode brightens the normal camera in a dim room. Back LiDAR night view (Pro only) uses the back sensor in total darkness.",
                     "Best distance: 0.5 to 1.5 m (about 2 to 5 ft), looking down at the baby's chest from above or at an angle.",
                     "Keep blankets thin and the chest or tummy in view. The breathing number shows only when the baby is still.",
                     "The breathing readout and its alert work at home only, never in a moving car."],
                    ["It works in total darkness; no night light needed.",
                     "Shows a gray shape picture (closer is brighter), not a color photo.",
                     "The breathing number is an estimate, not a medical reading. The breathing alert is Beta, off by default, and can be wrong both ways."])
        case .tesla:
            return ("Tesla screen",
                    "One iPhone with cell data or Wi-Fi, a headrest mount and a charging cable.",
                    ["Pick Tesla camera on the iPhone.",
                     "Mount it on the back of a front headrest, facing the baby, and plug it in. Make sure the mount is tight so it can't fly loose.",
                     "In the Tesla, open the browser and go to weltzcraft.com/storkview/car.",
                     "Type the 6-digit code the iPhone shows and tap Connect, then tap Allow on the iPhone.",
                     "Tap \"Tap to start\" on the Tesla and bookmark the page. Next time it connects by itself.",
                     "Tap Dark screen on the iPhone."],
                    ["Parked: live picture. Driving: Tesla stops video, so it shows a still photo every 5 seconds.",
                     "Flip and Front night view buttons show on the Tesla while parked.",
                     "Uses the iPhone's data: about 150 MB an hour while parked, much less while driving."])
        case .oneCarPlay:
            return ("CarPlay with one phone",
                    "One iPhone, a mount facing the car seat, and CarPlay (wireless, or a cable long enough to reach the mount).",
                    ["Open Stork View and pick One-phone CarPlay. Allow the camera and microphone.",
                     "Mount the phone on a front headrest facing the baby and plug it in.",
                     "Connect the phone to CarPlay. The baby card shows on the CarPlay Dashboard with a fresh picture every few seconds and Sleeping / Moving / Crying written across it.",
                     "Use Rotate and Flip under the picture until the baby is the right way up. The card turns the same way.",
                     "Tap Dark screen on the phone. Don't lock it or swipe Stork View closed."],
                    ["No baby card? Turn on Settings > Stork View > Live Activities, and in CarPlay settings allow Stork View on the Dashboard.",
                     "CarPlay picks the card's size. The picture fills the whole card.",
                     "CarPlay doesn't allow live video from apps, so it shows snapshots.",
                     "If the baby starts crying, you also get an alert on the CarPlay screen."])
        case .carPlay:
            return ("CarPlay with two devices",
                    "Two devices: a second iPhone or iPad as the Car seat phone, and your phone connected to CarPlay as the Car parent phone.",
                    ["On the second iPhone or iPad pick Car seat phone. Mount it on a front headrest facing the baby and plug it in.",
                     "On your phone pick Car parent phone and tap the camera's name. Tap Allow on the camera (first time only).",
                     "Connect the driver's phone to CarPlay. The baby card with a snapshot every few seconds shows on the CarPlay Dashboard and Lock Screen.",
                     "Tap Dark screen on the camera phone."],
                    ["CarPlay doesn't allow live video from apps, so it shows snapshots with Sleeping / Moving / Crying written across them.",
                     "No car to test with? Apple's free CarPlay Simulator app for Mac (in Xcode's Additional Tools) shows the same Dashboard with your iPhone plugged into the Mac.",
                     "The phones connect directly, like AirDrop, so no Wi-Fi or cell signal is needed."])
        case .solo:
            return ("Car without a screen",
                    "One iPhone and a mount above or facing the car seat.",
                    ["Pick Car-seat watcher.",
                     "Mount it securely where it sees the baby, and plug it in.",
                     "Choose which dings you want: crying, fussing, waking up. Tap Test the ding.",
                     "Turn the phone's volume up so you can hear it from the front seat."],
                    ["Crying and fussing come from sound, so they work while driving.",
                     "Waking up uses the camera and can be fooled by bumpy roads.",
                     "Breathing isn't checked in a car; road shake is far bigger than a baby's breathing.",
                     "The baby may hear the ding too."])
        case .general:
            return ("Permissions, battery and tips",
                    "A few minutes the first time.",
                    ["Allow Microphone, Camera, Local Network and Notifications when Stork View asks. If you said no, turn them on in Settings > Stork View.",
                     "Keep the camera or baby phone plugged in. You get a warning if its battery gets low or it gets hot.",
                     "Name each phone on the start screen so they're easy to tell apart.",
                     "Once two phones are paired, they can swap jobs any time."],
                    ["Keep Stork View open on the camera phone and use Dark screen.",
                     "If iOS closes the app, the parent phone tells you the monitor stopped."])
        case .trouble:
            return ("If something isn't working",
                    "Quick fixes to try first.",
                    ["Phones won't find each other: open Stork View on both, check both are on the same Wi-Fi or close together, and that Local Network is allowed in Settings > Stork View.",
                     "No sound: turn up the volume on the listening phone and check the baby phone's microphone permission.",
                     "Picture paused: the camera phone was locked. Open Stork View on it and use Dark screen instead.",
                     "Tesla says iPhone not connected: keep Stork View open on the iPhone with Show on a Tesla screen on, and check it has data.",
                     "Too dark: turn on a night view, or rely on sound alerts.",
                     "Still stuck: on the baby phone use Tips > Forget connected phones, then pair again."],
                    [])
        }
    }

    var body: some View {
        let c = content
        List {
            Section {
                GuideArt(topic: topic)
                    .listRowInsets(EdgeInsets(top: 12, leading: 12, bottom: 12, trailing: 12))
            }
            Section("You need") { Text(c.need) }
            Section("Steps") {
                ForEach(Array(c.steps.enumerated()), id: \.offset) { i, step in
                    HStack(alignment: .top, spacing: 10) {
                        Text("\(i + 1)").font(.subheadline.bold()).frame(width: 22, height: 22)
                            .background(Color.accentColor.opacity(0.18), in: Circle())
                        Text(step)
                    }
                }
            }
            if !c.tips.isEmpty {
                Section("Good to know") {
                    ForEach(c.tips, id: \.self) { Text($0).foregroundStyle(.secondary) }
                }
            }
        }
        .navigationTitle(c.title)
        .navigationBarTitleDisplayMode(.inline)
    }
}

enum GuideTopic: String, Hashable, CaseIterable {
    case babyPhone, parentPhone, nightView, tesla, oneCarPlay, carPlay, solo, general, trouble
    init?(name: String) { self.init(rawValue: name) }
}

/// Pictures for the setup guide: where things go, and what the screen looks like.
struct GuideArt: View {
    let topic: GuideTopic

    var body: some View {
        VStack(spacing: 16) {
            switch topic {
            case .babyPhone:
                PhoneFrame {
                    ExampleScreen(title: "Baby phone", style: .night, mood: "Quiet",
                                  status: "Connected to Parent's iPhone", button: "Dark screen")
                }
                Placement(items: [("iphone", "Baby phone on a shelf"), ("bed.double.fill", "Crib")], gaps: ["1 to 2 m"])
            case .parentPhone:
                PhoneFrame {
                    ExampleScreen(title: "Parent phone", style: .night, mood: "Quiet",
                                  status: "Connected to Baby Phone", sound: true,
                                  banner: ("Baby is fussing", "Stork View hears fussing in the nursery."))
                }
                Placement(items: [("iphone", "Baby phone by the crib"), ("wifi", "Same Wi-Fi, or away from home"), ("iphone", "Your phone")], gaps: ["", ""])
            case .nightView:
                Placement(items: [("iphone", "Screen side facing down at the baby"), ("figure.child", "Baby's chest in view")], gaps: ["0.5 to 1.5 m"])
                PhoneMock(title: "Baby phone", rows: [.picture, .breath("Breathing motion: about 34 a minute"),
                                                       .toggle("Front night view + breathing", true)])
            case .tesla:
                TeslaScreenMock()
                CarScene(screen: "Tesla screen shows the baby", link: "over the internet")
                PhoneMock(title: "Tesla camera", rows: [.toggle("Show on a Tesla screen", true), .text("1  Go to weltzcraft.com/storkview/car"),
                                                         .code("482 913"), .text("3  Tap Allow   4  Tap to start")])
            case .oneCarPlay:
                CarPlayScreenMock(mood: .quiet)
                CarScene(screen: "CarPlay screen shows the baby card", link: "wireless or cable")
            case .carPlay:
                CarPlayScreenMock(mood: .moving)
                CarScene(screen: "CarPlay screen shows the baby card", link: "wireless or cable", phone: "Car seat phone on the front headrest, facing the baby", parentPhone: true)
            case .solo:
                PhoneFrame {
                    ExampleScreen(title: "Car-seat watcher", style: .car, mood: "Moving",
                                  status: "Watching and listening", button: "Dark screen",
                                  banner: ("Ding! Baby is waking up", "This phone dings by itself."))
                }
                CarScene(screen: nil, link: "", phone: "iPhone on the front headrest, facing the baby. It dings by itself.")
            case .general:
                Placement(items: [("mic.fill", "Microphone"), ("video.fill", "Camera"), ("bell.badge.fill", "Notifications"), ("bolt.fill", "Plug in")], gaps: ["", "", ""])
            case .trouble:
                Placement(items: [("arrow.clockwise", "Open both apps"), ("wifi", "Same Wi-Fi"), ("checkmark.circle.fill", "Allow")], gaps: ["", ""])
            }
        }
        .frame(maxWidth: .infinity)
    }
}

/// A row of pictures with labels, joined by arrows (and an optional distance).
private struct Placement: View {
    let items: [(String, String)]
    let gaps: [String]

    var body: some View {
        HStack(alignment: .top, spacing: 4) {
            ForEach(Array(items.enumerated()), id: \.offset) { i, item in
                VStack(spacing: 6) {
                    Image(systemName: item.0)
                        .font(.system(size: 34))
                        .foregroundStyle(Color.accentColor)
                        .frame(height: 44)
                    Text(item.1).font(.caption2).multilineTextAlignment(.center).foregroundStyle(.secondary)
                }
                .frame(maxWidth: .infinity)
                if i < gaps.count {
                    VStack(spacing: 2) {
                        Image(systemName: "arrow.left.and.right").foregroundStyle(.secondary)
                        Text(gaps[i]).font(.caption2.bold()).foregroundStyle(.secondary).fixedSize()
                    }
                    .padding(.top, 14)
                }
            }
        }
        .padding(12)
        .background(Color.accentColor.opacity(0.08), in: RoundedRectangle(cornerRadius: 14))
    }
}

/// A small drawing of the screen you'll see, with its main buttons.
private struct PhoneMock: View {
    enum Row {
        case picture, pill(String), button(String), toggle(String, Bool), text(String), code(String)
        case listItem(String, String), breath(String), card(BabyMood)
    }
    let title: String
    let rows: [Row]

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.caption.bold()).frame(maxWidth: .infinity)
            ForEach(Array(rows.enumerated()), id: \.offset) { _, row in
                switch row {
                case .picture:
                    BabyPictureMock(style: .night).frame(height: 90).clipShape(RoundedRectangle(cornerRadius: 10))
                case .pill(let text):
                    Label(text, systemImage: "circle.fill").font(.caption2).foregroundStyle(.green)
                case .button(let text):
                    Text(text).font(.caption.bold()).frame(maxWidth: .infinity).padding(6)
                        .background(Color.accentColor.opacity(0.3), in: Capsule())
                case .toggle(let text, let on):
                    HStack {
                        Text(text).font(.caption)
                        Spacer()
                        Capsule().fill(on ? Color.green : Color.gray.opacity(0.4)).frame(width: 30, height: 18)
                            .overlay(Circle().fill(.white).padding(2), alignment: on ? .trailing : .leading)
                    }
                case .text(let text):
                    Text(text).font(.caption2).foregroundStyle(.secondary)
                case .code(let code):
                    Text(code).font(.system(size: 22, weight: .heavy, design: .rounded)).frame(maxWidth: .infinity)
                case .listItem(let name, let detail):
                    HStack {
                        Image(systemName: "iphone")
                        VStack(alignment: .leading) { Text(name).font(.caption.bold()); Text(detail).font(.caption2).foregroundStyle(.secondary) }
                        Spacer()
                        Image(systemName: "hand.tap.fill").foregroundStyle(Color.accentColor)
                    }
                    .padding(6).background(Color.gray.opacity(0.12), in: RoundedRectangle(cornerRadius: 8))
                case .breath(let text):
                    Label(text, systemImage: "lungs.fill").font(.caption.bold()).foregroundStyle(.green)
                case .card(let mood):
                    BabyCardMock(mood: mood).frame(height: 90)
                }
            }
        }
        .padding(12)
        .frame(maxWidth: 260)
        .background(RoundedRectangle(cornerRadius: 22).fill(Color(.secondarySystemBackground)))
        .overlay(RoundedRectangle(cornerRadius: 22).stroke(Color.gray.opacity(0.5), lineWidth: 3))
    }
}

// MARK: Drawings of the car screens (no real photos: a drawn baby stands in for the picture)

/// A drawn baby picture for the examples: night-vision crib view or daytime car seat view.
struct BabyPictureMock: View {
    enum Style { case night, car }
    var style: Style = .car

    var body: some View {
        GeometryReader { g in
            let w = g.size.width, h = g.size.height, u = min(w, h)
            let night = style == .night
            let skin = night ? Color(white: 0.84) : Color(red: 0.98, green: 0.84, blue: 0.74)
            let suit = night ? Color(white: 0.68) : Color(red: 0.72, green: 0.86, blue: 0.95)
            let hat = night ? Color(white: 0.56) : Color(red: 0.99, green: 0.93, blue: 0.72)
            let line = Color.black.opacity(0.55)
            ZStack {
                if night {
                    RadialGradient(colors: [Color(white: 0.42), Color(white: 0.1)], center: .center, startRadius: 0, endRadius: max(w, h) * 0.7)
                    Ellipse().stroke(Color.white.opacity(0.3), style: StrokeStyle(lineWidth: u * 0.06, dash: [2, 2]))
                        .frame(width: w * 0.9, height: h * 0.92)
                    Ellipse().fill(Color.white.opacity(0.17)).frame(width: w * 0.78, height: h * 0.78)
                } else {
                    LinearGradient(colors: [Color(red: 0.78, green: 0.74, blue: 0.68), Color(red: 0.5, green: 0.47, blue: 0.44)], startPoint: .top, endPoint: .bottom)
                    RoundedRectangle(cornerRadius: u * 0.22).fill(Color(white: 0.2)).frame(width: u * 0.9, height: h * 0.96)
                    RoundedRectangle(cornerRadius: u * 0.18).fill(Color(white: 0.36)).frame(width: u * 0.72, height: h * 0.84)
                }
                // The baby
                ZStack {
                    Capsule().fill(suit).frame(width: u * 0.12, height: u * 0.28).rotationEffect(.degrees(32)).offset(x: -u * 0.2, y: u * 0.1)
                    Capsule().fill(suit).frame(width: u * 0.12, height: u * 0.28).rotationEffect(.degrees(-32)).offset(x: u * 0.2, y: u * 0.1)
                    Circle().fill(skin).frame(width: u * 0.1, height: u * 0.1).offset(x: -u * 0.27, y: u * 0.0)
                    Circle().fill(skin).frame(width: u * 0.1, height: u * 0.1).offset(x: u * 0.27, y: u * 0.0)
                    Capsule().fill(suit).frame(width: u * 0.36, height: u * 0.52).offset(y: u * 0.2)
                    if !night {
                        // Harness straps and chest clip
                        Capsule().fill(Color(white: 0.15)).frame(width: u * 0.035, height: u * 0.36).rotationEffect(.degrees(-12)).offset(x: -u * 0.08, y: u * 0.14)
                        Capsule().fill(Color(white: 0.15)).frame(width: u * 0.035, height: u * 0.36).rotationEffect(.degrees(12)).offset(x: u * 0.08, y: u * 0.14)
                        RoundedRectangle(cornerRadius: u * 0.015).fill(Color(white: 0.1)).frame(width: u * 0.2, height: u * 0.05).offset(y: u * 0.1)
                    }
                    Circle().fill(skin).frame(width: u * 0.34, height: u * 0.34).offset(y: -u * 0.2)
                    Circle().trim(from: 0.56, to: 0.94).fill(hat).frame(width: u * 0.36, height: u * 0.36).offset(y: -u * 0.2)
                    // Closed eyes, nose, mouth, cheeks
                    Circle().trim(from: 0.05, to: 0.45).stroke(line, style: StrokeStyle(lineWidth: u * 0.014, lineCap: .round))
                        .frame(width: u * 0.06, height: u * 0.06).offset(x: -u * 0.07, y: -u * 0.2)
                    Circle().trim(from: 0.05, to: 0.45).stroke(line, style: StrokeStyle(lineWidth: u * 0.014, lineCap: .round))
                        .frame(width: u * 0.06, height: u * 0.06).offset(x: u * 0.07, y: -u * 0.2)
                    Ellipse().fill(line.opacity(0.7)).frame(width: u * 0.035, height: u * 0.022).offset(y: -u * 0.105)
                    if !night {
                        Circle().fill(Color.pink.opacity(0.35)).frame(width: u * 0.06, height: u * 0.06).offset(x: -u * 0.11, y: -u * 0.13)
                        Circle().fill(Color.pink.opacity(0.35)).frame(width: u * 0.06, height: u * 0.06).offset(x: u * 0.11, y: -u * 0.13)
                    }
                }
                .rotationEffect(.degrees(night ? -14 : 0))
                .offset(y: u * 0.02)
                if night {
                    RadialGradient(colors: [.clear, .black.opacity(0.55)], center: .center, startRadius: u * 0.4, endRadius: max(w, h) * 0.75)
                } else {
                    LinearGradient(colors: [Color.white.opacity(0.3), .clear], startPoint: .topLeading, endPoint: .center)
                }
            }
            .frame(width: w, height: h)
            .clipped()
        }
    }
}

/// An iPhone drawn around an example screen.
struct PhoneFrame<Content: View>: View {
    @ViewBuilder let content: Content

    var body: some View {
        content
            .frame(width: 216, height: 400)
            .background(Color(red: 0.06, green: 0.11, blue: 0.2))
            .clipShape(RoundedRectangle(cornerRadius: 30))
            .overlay(alignment: .top) { Capsule().fill(.black).frame(width: 64, height: 18).padding(.top, 8) }
            .padding(7)
            .background(Color.black, in: RoundedRectangle(cornerRadius: 36))
            .overlay(RoundedRectangle(cornerRadius: 36).stroke(Color.gray.opacity(0.6), lineWidth: 2))
            .shadow(color: .black.opacity(0.25), radius: 10, y: 6)
    }
}

/// What a Stork View screen looks like while it's working: the baby's picture, the mood, the status.
struct ExampleScreen: View {
    let title: String
    let style: BabyPictureMock.Style
    let mood: String
    let status: String
    var sound = false
    var button: String?
    var banner: (String, String)?

    var body: some View {
        ZStack(alignment: .top) {
            VStack(alignment: .leading, spacing: 10) {
                Text(title).font(.caption.bold()).foregroundStyle(.white).frame(maxWidth: .infinity).padding(.top, 34)
                BabyPictureMock(style: style)
                    .frame(height: 170)
                    .clipShape(RoundedRectangle(cornerRadius: 16))
                    .overlay(alignment: .topLeading) {
                        Text(mood).font(.caption2.bold()).foregroundStyle(.white)
                            .padding(.horizontal, 8).padding(.vertical, 4)
                            .background(.black.opacity(0.55), in: Capsule()).padding(8)
                    }
                Label(status, systemImage: "circle.fill").font(.caption2.bold()).foregroundStyle(.green)
                if sound {
                    HStack(alignment: .center, spacing: 3) {
                        Image(systemName: "speaker.wave.2.fill").font(.caption2).foregroundStyle(.white.opacity(0.8))
                        ForEach(Array([6, 10, 16, 9, 5, 12, 18, 8, 4, 7, 13, 6, 4, 9].enumerated()), id: \.offset) { _, bar in
                            Capsule().fill(Color(red: 0.51, green: 0.87, blue: 0.73)).frame(width: 4, height: CGFloat(bar))
                        }
                        Spacer()
                    }
                    .frame(height: 20)
                    HStack(spacing: 8) {
                        ForEach(["mic.fill", "music.note", "moon.stars.fill"], id: \.self) { symbol in
                            Image(systemName: symbol).font(.caption).foregroundStyle(.white)
                                .frame(maxWidth: .infinity).padding(.vertical, 8)
                                .background(Color.white.opacity(0.12), in: RoundedRectangle(cornerRadius: 10))
                        }
                    }
                }
                if let button {
                    Text(button).font(.caption.bold()).foregroundStyle(Color(red: 0.06, green: 0.11, blue: 0.2))
                        .frame(maxWidth: .infinity).padding(.vertical, 9)
                        .background(Color(red: 0.51, green: 0.87, blue: 0.73), in: Capsule())
                }
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 12)
            if let banner {
                HStack(spacing: 8) {
                    Image(systemName: "bell.badge.fill").foregroundStyle(.red)
                    VStack(alignment: .leading, spacing: 1) {
                        Text(banner.0).font(.caption2.bold())
                        Text(banner.1).font(.system(size: 9)).foregroundStyle(.secondary).lineLimit(1)
                    }
                    Spacer(minLength: 0)
                }
                .padding(8)
                .background(Color(.systemBackground), in: RoundedRectangle(cornerRadius: 14))
                .shadow(color: .black.opacity(0.3), radius: 5, y: 2)
                .padding(.horizontal, 8).padding(.top, 30)
            }
        }
    }
}

/// The CarPlay baby card as it really looks: picture fills the card, mood on top.
struct BabyCardMock: View {
    let mood: BabyMood

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            BabyPictureMock()
            Text(mood.cardWord)
                .font(.system(size: 24, weight: .heavy, design: .rounded))
                .foregroundStyle(mood == .crying ? Color.red.opacity(0.85) : Color.white.opacity(0.65))
                .shadow(color: .black.opacity(0.45), radius: 2)
                .padding(.horizontal, 10).padding(.bottom, 6)
        }
        .clipShape(RoundedRectangle(cornerRadius: 14))
    }
}

/// The CarPlay Dashboard: map on top, the baby card beside another card, the dock at the bottom.
struct CarPlayScreenMock: View {
    let mood: BabyMood

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("CarPlay Dashboard").font(.caption.bold()).frame(maxWidth: .infinity)
            VStack(spacing: 6) {
                MapMock().frame(height: 92).clipShape(RoundedRectangle(cornerRadius: 12))
                HStack(spacing: 6) {
                    BabyCardMock(mood: mood)
                    VStack(alignment: .leading, spacing: 2) {
                        Label("Home", systemImage: "house.fill").font(.caption.bold())
                        Text("11 min").font(.caption2).foregroundStyle(.secondary)
                    }
                    .padding(8)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                    .background(Color(white: 0.92), in: RoundedRectangle(cornerRadius: 14))
                    .foregroundStyle(.black)
                }
                .frame(height: 124)
                HStack(spacing: 14) {
                    Image(systemName: "square.grid.3x3.fill")
                    Image(systemName: "map.fill").foregroundStyle(.blue)
                    Image(systemName: "music.note").foregroundStyle(.green)
                    Image(systemName: "phone.fill").foregroundStyle(.green)
                    Spacer()
                }
                .font(.caption).padding(8)
                .background(Color(white: 0.9), in: Capsule())
                .foregroundStyle(.black)
            }
            .padding(8)
            .background(Color.black, in: RoundedRectangle(cornerRadius: 16))
            Text("CarPlay picks the card's size. The picture fills it and updates every few seconds.")
                .font(.caption2).foregroundStyle(.secondary)
        }
        .frame(maxWidth: 380)
    }
}

/// The Tesla screen: driving view on the left, weltzcraft.com/storkview/car on the right.
struct TeslaScreenMock: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Tesla screen").font(.caption.bold()).frame(maxWidth: .infinity)
            HStack(spacing: 0) {
                VStack(alignment: .leading) {
                    Text("45").font(.title2.bold()).foregroundStyle(.white)
                    Spacer()
                    Image(systemName: "car.fill").font(.title2).foregroundStyle(.gray).frame(maxWidth: .infinity)
                    Spacer()
                }
                .padding(8)
                .frame(maxWidth: .infinity)
                .background(Color(white: 0.12))
                VStack(spacing: 6) {
                    Text("weltzcraft.com/storkview/car").font(.system(size: 8)).lineLimit(1)
                        .padding(3).frame(maxWidth: .infinity).background(Color(white: 0.25), in: Capsule())
                        .foregroundStyle(.white)
                    BabyPictureMock().clipShape(RoundedRectangle(cornerRadius: 8))
                    Label("Quiet", systemImage: "moon.zzz.fill").font(.headline.bold()).foregroundStyle(.white)
                }
                .padding(6)
                .frame(maxWidth: .infinity)
                .background(Color(red: 0.1, green: 0.25, blue: 0.7))
            }
            .frame(height: 190)
            .clipShape(RoundedRectangle(cornerRadius: 14))
            Text("Parked: live video. Driving: a fresh photo every 5 seconds.")
                .font(.caption2).foregroundStyle(.secondary)
        }
        .frame(maxWidth: 380)
    }
}

/// A small map like the one on the CarPlay Dashboard: streets, a river, the route and the car.
struct MapMock: View {
    var body: some View {
        GeometryReader { g in
            let w = g.size.width, h = g.size.height
            let pt: (CGFloat, CGFloat) -> CGPoint = { x, y in CGPoint(x: x * w, y: y * h) }
            ZStack {
                Color(red: 0.93, green: 0.94, blue: 0.9)
                // Park and river
                RoundedRectangle(cornerRadius: 8).fill(Color(red: 0.76, green: 0.88, blue: 0.72))
                    .frame(width: w * 0.26, height: h * 0.5).position(pt(0.2, 0.3))
                Path { p in
                    p.move(to: pt(0.55, -0.1))
                    p.addCurve(to: pt(1.05, 0.75), control1: pt(0.62, 0.45), control2: pt(0.9, 0.35))
                }
                .stroke(Color(red: 0.62, green: 0.8, blue: 0.95), lineWidth: h * 0.16)
                // Streets
                Path { p in
                    for y in [0.22, 0.58, 0.9] as [CGFloat] { p.move(to: pt(0, y)); p.addLine(to: pt(1, y + 0.06)) }
                    for x in [0.12, 0.38, 0.66, 0.88] as [CGFloat] { p.move(to: pt(x, 0)); p.addLine(to: pt(x - 0.05, 1)) }
                }
                .stroke(Color.white, lineWidth: 3)
                // Highway
                Path { p in
                    p.move(to: pt(-0.05, 0.95))
                    p.addCurve(to: pt(1.05, 0.1), control1: pt(0.35, 0.8), control2: pt(0.6, 0.3))
                }
                .stroke(Color(red: 1.0, green: 0.85, blue: 0.5), lineWidth: 5)
                // Route
                Path { p in
                    p.move(to: pt(0.36, 0.78))
                    p.addLine(to: pt(0.35, 0.6))
                    p.addLine(to: pt(0.64, 0.62))
                    p.addLine(to: pt(0.66, 0.26))
                    p.addLine(to: pt(0.82, 0.27))
                }
                .stroke(Color.blue, style: StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
                Image(systemName: "location.north.circle.fill").font(.callout)
                    .foregroundStyle(.white, .blue).position(pt(0.36, 0.78))
                Image(systemName: "mappin.circle.fill").font(.callout)
                    .foregroundStyle(.white, .red).position(pt(0.82, 0.24))
            }
        }
    }
}

/// Side view of the car showing where everything goes: baby in the back, the phone on the front
/// headrest between the baby and the screen, and the car's screen up front.
struct CarScene: View {
    /// What the car's screen does (nil: no screen in this setup).
    let screen: String?
    let link: String
    var phone = "Phone on the front headrest, facing the baby"
    var parentPhone = false

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            GeometryReader { g in
                let w = g.size.width, h = g.size.height
                let pt: (CGFloat, CGFloat) -> CGPoint = { x, y in CGPoint(x: x * w, y: y * h) }
                ZStack {
                    // Car body (front of the car is on the left)
                    Path { p in
                        p.move(to: pt(0.03, 0.74))
                        p.addLine(to: pt(0.03, 0.56))
                        p.addQuadCurve(to: pt(0.24, 0.42), control: pt(0.05, 0.45))
                        p.addLine(to: pt(0.36, 0.12))
                        p.addLine(to: pt(0.76, 0.1))
                        p.addQuadCurve(to: pt(0.96, 0.46), control: pt(0.92, 0.12))
                        p.addLine(to: pt(0.97, 0.74))
                        p.closeSubpath()
                    }
                    .fill(Color.accentColor.opacity(0.14))
                    // Cabin (windows)
                    Path { p in
                        p.move(to: pt(0.27, 0.44))
                        p.addLine(to: pt(0.375, 0.17))
                        p.addLine(to: pt(0.75, 0.15))
                        p.addQuadCurve(to: pt(0.9, 0.46), control: pt(0.87, 0.17))
                        p.addLine(to: pt(0.9, 0.7))
                        p.addLine(to: pt(0.27, 0.7))
                        p.closeSubpath()
                    }
                    .fill(Color(.systemBackground).opacity(0.85))
                    // Wheels
                    ForEach([0.2, 0.8] as [CGFloat], id: \.self) { x in
                        Circle().fill(Color(white: 0.2)).frame(width: w * 0.15, height: w * 0.15).position(pt(x, 0.78))
                        Circle().fill(Color(white: 0.7)).frame(width: w * 0.06, height: w * 0.06).position(pt(x, 0.78))
                    }
                    // Dashboard and the car's screen
                    Path { p in
                        p.move(to: pt(0.27, 0.7)); p.addLine(to: pt(0.27, 0.46)); p.addLine(to: pt(0.33, 0.46))
                        p.addLine(to: pt(0.35, 0.7)); p.closeSubpath()
                    }
                    .fill(Color.gray.opacity(0.45))
                    if screen != nil {
                        RoundedRectangle(cornerRadius: 3).fill(Color.blue)
                            .frame(width: w * 0.022, height: h * 0.2)
                            .rotationEffect(.degrees(12)).position(pt(0.355, 0.42))
                    }
                    if parentPhone {
                        RoundedRectangle(cornerRadius: 2).fill(Color.orange)
                            .frame(width: w * 0.014, height: h * 0.1)
                            .rotationEffect(.degrees(60)).position(pt(0.385, 0.6))
                    }
                    // Front seat: base, back, headrest
                    RoundedRectangle(cornerRadius: 4).fill(Color.gray.opacity(0.6))
                        .frame(width: w * 0.11, height: h * 0.07).position(pt(0.475, 0.66))
                    RoundedRectangle(cornerRadius: 5).fill(Color.gray.opacity(0.6))
                        .frame(width: w * 0.035, height: h * 0.34)
                        .rotationEffect(.degrees(8)).position(pt(0.53, 0.48))
                    RoundedRectangle(cornerRadius: 4).fill(Color.gray.opacity(0.6))
                        .frame(width: w * 0.035, height: h * 0.11).position(pt(0.515, 0.25))
                    // What the phone sees
                    Path { p in
                        p.move(to: pt(0.553, 0.27)); p.addLine(to: pt(0.74, 0.3)); p.addLine(to: pt(0.7, 0.62)); p.closeSubpath()
                    }
                    .fill(Color.yellow.opacity(0.28))
                    // Phone on the back of the headrest
                    RoundedRectangle(cornerRadius: 2).fill(Color.accentColor)
                        .frame(width: w * 0.016, height: h * 0.14).position(pt(0.545, 0.26))
                    // Rear-facing car seat with the baby, on the back seat
                    RoundedRectangle(cornerRadius: 4).fill(Color.gray.opacity(0.6))
                        .frame(width: w * 0.2, height: h * 0.07).position(pt(0.76, 0.67))
                    RoundedRectangle(cornerRadius: 5).fill(Color.gray.opacity(0.6))
                        .frame(width: w * 0.035, height: h * 0.36)
                        .rotationEffect(.degrees(12)).position(pt(0.865, 0.47))
                    Path { p in
                        p.move(to: pt(0.66, 0.6))
                        p.addQuadCurve(to: pt(0.8, 0.3), control: pt(0.83, 0.64))
                    }
                    .stroke(Color(red: 1.0, green: 0.62, blue: 0.52), style: StrokeStyle(lineWidth: w * 0.022, lineCap: .round))
                    Image(systemName: "figure.child").font(.system(size: h * 0.2))
                        .foregroundStyle(.primary).rotationEffect(.degrees(-20)).position(pt(0.725, 0.45))
                    // Number badges
                    Badge(n: 1).position(pt(0.74, 0.22))
                    Badge(n: 2).position(pt(0.56, 0.08))
                    if screen != nil { Badge(n: 3).position(pt(0.31, 0.3)) }
                    if parentPhone { Badge(n: 4).position(pt(0.43, 0.52)) }
                }
            }
            .aspectRatio(2.0, contentMode: .fit)
            VStack(alignment: .leading, spacing: 5) {
                Row(n: 1, text: "Baby in the car seat, in the back")
                Row(n: 2, text: phone)
                if let screen { Row(n: 3, text: link.isEmpty ? screen : "\(screen) (\(link))") }
                if parentPhone { Row(n: 4, text: "Car parent phone up front, connected to CarPlay") }
            }
        }
        .padding(12)
        .background(Color.accentColor.opacity(0.08), in: RoundedRectangle(cornerRadius: 14))
    }

    private struct Badge: View {
        let n: Int
        var body: some View {
            Text("\(n)").font(.caption2.bold()).foregroundStyle(.white)
                .frame(width: 18, height: 18).background(Color.accentColor, in: Circle())
        }
    }

    private struct Row: View {
        let n: Int
        let text: String
        var body: some View {
            HStack(alignment: .top, spacing: 8) {
                Badge(n: n)
                Text(text).font(.caption).foregroundStyle(.secondary)
            }
        }
    }
}
