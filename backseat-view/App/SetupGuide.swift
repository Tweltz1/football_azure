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
                     "Connect the phone to CarPlay. The baby card shows on the CarPlay Dashboard with a fresh picture every few seconds and Quiet / Moving / Crying.",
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
                    ["CarPlay doesn't allow live video from apps, so it shows snapshots and Quiet / Moving / Crying.",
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
                Placement(items: [("iphone", "Baby phone on a shelf"), ("bed.double.fill", "Crib")], gaps: ["1 to 2 m"])
                PhoneMock(title: "Baby phone", rows: [.picture, .pill("Connected to Parent's iPhone"), .button("Dark screen"),
                                                       .toggle("Camera", true), .toggle("Front night view + breathing", false)])
            case .parentPhone:
                Placement(items: [("iphone", "Baby phone"), ("wifi", "Same Wi-Fi"), ("iphone", "Your phone")], gaps: ["", ""])
                PhoneMock(title: "Parent phone", rows: [.text("Nearby baby phones"), .listItem("Baby Phone", "Tap to connect"),
                                                         .text("Then tap Allow on the baby phone")])
            case .nightView:
                Placement(items: [("iphone", "Screen side facing down at the baby"), ("figure.child", "Baby's chest in view")], gaps: ["0.5 to 1.5 m"])
                PhoneMock(title: "Baby phone", rows: [.picture, .breath("Breathing motion: about 34 a minute"),
                                                       .toggle("Front night view + breathing", true)])
            case .tesla:
                Placement(items: [("iphone", "iPhone on the headrest"), ("figure.child", "Baby"), ("bolt.car.fill", "Tesla screen")], gaps: ["faces", "internet"])
                TeslaScreenMock()
                PhoneMock(title: "Tesla camera", rows: [.toggle("Show on a Tesla screen", true), .text("1  Go to weltzcraft.com/storkview/car"),
                                                         .code("482 913"), .text("3  Tap Allow   4  Tap to start")])
            case .oneCarPlay:
                Placement(items: [("iphone.rear.camera", "Your phone on the headrest"), ("figure.child", "Baby"), ("display", "CarPlay screen")], gaps: ["faces", "wireless or cable"])
                CarPlayScreenMock(mood: .quiet)
            case .carPlay:
                Placement(items: [("iphone", "Car seat phone on the headrest"), ("iphone", "Car parent phone"), ("display", "CarPlay screen")], gaps: ["direct", "wireless or cable"])
                CarPlayScreenMock(mood: .moving)
            case .solo:
                Placement(items: [("iphone", "iPhone above the car seat"), ("figure.child", "Baby"), ("bell.fill", "Ding")], gaps: ["faces", ""])
                PhoneMock(title: "Car-seat watcher", rows: [.text("Ding on this phone when the baby is…"), .toggle("Crying (double ding)", true),
                                                             .toggle("Fussing", true), .toggle("Waking up (camera)", true), .button("Test the ding")])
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
                    RoundedRectangle(cornerRadius: 10).fill(Color(white: 0.15)).frame(height: 70)
                        .overlay(Image(systemName: "figure.child").font(.title).foregroundStyle(.gray))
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

/// A drawn stand-in for the baby picture.
struct BabyPictureMock: View {
    var body: some View {
        ZStack {
            LinearGradient(colors: [Color(white: 0.42), Color(white: 0.18)], startPoint: .top, endPoint: .bottom)
            Ellipse().fill(Color(white: 0.55)).frame(width: 120, height: 60).offset(y: 34).blur(radius: 6)
            Image(systemName: "figure.child").font(.system(size: 40, weight: .regular)).foregroundStyle(Color(white: 0.82))
        }
    }
}

/// The CarPlay baby card as it really looks: picture fills the card, mood on top.
struct BabyCardMock: View {
    let mood: BabyMood

    private var color: Color {
        switch mood {
        case .crying: return .red
        case .fussing, .moving: return .yellow
        case .noise: return .orange
        default: return Color(red: 0.51, green: 0.87, blue: 0.73)
        }
    }

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            BabyPictureMock()
            LinearGradient(colors: [.clear, .black.opacity(0.75)], startPoint: .center, endPoint: .bottom)
            Label(mood.title, systemImage: mood.symbol)
                .font(.headline.weight(.bold)).foregroundStyle(color)
                .shadow(color: .black.opacity(0.8), radius: 3)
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
                ZStack {
                    RoundedRectangle(cornerRadius: 12).fill(Color(red: 0.78, green: 0.88, blue: 0.74))
                    Path { p in p.move(to: CGPoint(x: 20, y: 60)); p.addLine(to: CGPoint(x: 140, y: 30)); p.addLine(to: CGPoint(x: 260, y: 50)) }
                        .stroke(Color.blue, lineWidth: 4)
                    Image(systemName: "location.north.circle.fill").font(.title3).foregroundStyle(.blue)
                }
                .frame(height: 70)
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
                .frame(height: 96)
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
        .frame(maxWidth: 320)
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
            .frame(height: 150)
            .clipShape(RoundedRectangle(cornerRadius: 14))
            Text("Parked: live video. Driving: a fresh photo every 5 seconds.")
                .font(.caption2).foregroundStyle(.secondary)
        }
        .frame(maxWidth: 320)
    }
}
