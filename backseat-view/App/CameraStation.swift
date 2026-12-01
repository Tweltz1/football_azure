import AVFoundation
import CoreMotion
import CoreImage
import ImageIO
import Network
import SoundAnalysis
import UIKit
import Vision

/// Runs on the spare iPhone mounted in the back seat. Shares a small picture, the baby's
/// sound and a Quiet / Moving / Crying guess with the driver's phone.
/// With `home` it is the "baby phone" of the home monitor. With `audioOnly` (the default there) it's
/// microphone only and keeps listening with the screen locked (background audio mode); with the
/// camera on it also sends the picture, which pauses while the phone is locked (iOS rule) but the
/// sound keeps going.
@MainActor
final class CameraStation: ObservableObject {
    @Published private(set) var preview: UIImage?
    @Published private(set) var mood: BabyMood = .quiet
    /// Eyes as the camera sees them: "open", "closed", or nil when the face isn't visible.
    @Published private(set) var eyes: String?
    @Published private(set) var viewers = 0
    /// Names of the connected parent phones, for "Connected to Tyler's iPhone".
    @Published private(set) var viewerNames: [String] = []
    private var linkNames: [ObjectIdentifier: String] = [:]
    @Published private(set) var running = false
    @Published private(set) var problem: String?
    @Published private(set) var tooDark = false
    @Published private(set) var level: Float = 0
    /// A nearby phone tapped this one and is waiting for Allow / Don't Allow.
    @Published private(set) var request: (name: String, device: String)?
    private var requestLink: FramedConnection?

    let code: String
    let home: Bool
    private(set) var audioOnly: Bool
    private let rig = CaptureRig()
    private var listener: NWListener?
    private var links: [ObjectIdentifier: FramedConnection] = [:]
    private var paired: Set<ObjectIdentifier> = []
    private var lastCry = Date.distantPast
    private var lastMotion = Date.distantPast
    private var lastNoise = Date.distantPast
    private var motionStreak = 0
    private var ticker: Timer?
    /// Internet backup (home baby phone only): waits in its room and sends only while a parent
    /// phone away from home says it's listening.
    private var relay: InternetRelay?
    private var remoteListen = Date.distantPast
    private var lastRelayFrame = Date.distantPast
    private var lastRelayStatus = Date.distantPast
    /// A parent phone is listening over the internet right now.
    @Published private(set) var remoteViewer = false
    /// Soothing sound the parent started on this phone.
    @Published private(set) var music: Soothing?
    @Published private(set) var talking = false
    /// Night light (NightLightColor raw value) on this baby phone's screen, nil when off.
    @Published var nightLight: String?
    private var moodBefore: BabyMood = .quiet
    /// Breathing readout (home baby phone with night view on). nil = not measuring.
    @Published private(set) var breath: BreathReading?
    /// A breathing rhythm was seen since the baby last moved, so a gap in it means something.
    private var breathTracking = false
    private var lastBreathSeen = Date.distantPast
    private var musicUntil: Date?
    private var lastTalk = Date.distantPast
    /// The car's own screen (Tesla browser), when this phone is the camera and the hotspot.
    let carScreen: CarScreen

    /// Car without a screen: this phone is alone above the car seat and dings by itself.
    var solo = false
    /// One-phone CarPlay: this phone faces the baby AND is the phone connected to CarPlay, so it
    /// runs the baby card (Live Activity) itself. CarPlay shows that card on its Dashboard.
    var carPlayCard = false
    private var ownCard: CarCard?
    private var cardMood: BabyMood?
    private var cardEyes: String?
    @Published private(set) var cardProblem: String?
    /// What it last dinged for, shown on screen.
    @Published private(set) var lastDing: (title: String, at: Date)?
    private let ding = Ding()
    private var fussHits: [Date] = []
    private var lastDingAt: [String: Date] = [:]
    private var moveStart = Date.distantPast
    private var stillBefore: TimeInterval = 0
    private var wakeDinged = false

    var dingCry: Bool {
        // Off by default (Tyler 2026-12-01): a crying baby is loud enough on its own.
        get { UserDefaults.standard.object(forKey: "soloDingCry2") as? Bool ?? false }
        set { UserDefaults.standard.set(newValue, forKey: "soloDingCry2"); objectWillChange.send() }
    }
    var dingFuss: Bool {
        get { UserDefaults.standard.object(forKey: "soloDingFuss") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "soloDingFuss"); objectWillChange.send() }
    }
    var dingWake: Bool {
        get { UserDefaults.standard.object(forKey: "soloDingWake") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "soloDingWake"); objectWillChange.send() }
    }

    /// Soft lullaby notes when the baby falls asleep.
    var dingSleep: Bool {
        get { UserDefaults.standard.object(forKey: "soloDingSleep") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "soloDingSleep"); objectWillChange.send() }
    }
    private var lastSleepState: String?

    func testDing(_ tune: Ding.Tune = .ding) { ding.play(tune) }

    init(home: Bool = false) {
        self.home = home
        carScreen = CarScreen()
        audioOnly = home && !UserDefaults.standard.bool(forKey: "babyPhoneVideo")
        let defaults = UserDefaults.standard
        if let saved = defaults.string(forKey: "cameraCode"), saved.count == 4 {
            code = saved
        } else {
            code = String(format: "%04d", Int.random(in: 0...9999))
            defaults.set(code, forKey: "cameraCode")
        }
    }

    var rotation: Int {
        get { UserDefaults.standard.object(forKey: "cameraRotation") as? Int ?? 90 }
        set {
            UserDefaults.standard.set(newValue, forKey: "cameraRotation")
            rig.rotation = newValue
            objectWillChange.send()
        }
    }

    var useFrontCamera: Bool {
        get { UserDefaults.standard.bool(forKey: "cameraFront") }
        set {
            UserDefaults.standard.set(newValue, forKey: "cameraFront")
            // Night view (front Face ID camera) and LiDAR view (back) are tied to one side, so Flip
            // turns them off.
            if nightView || lidarView {
                UserDefaults.standard.set(false, forKey: "cameraNight")
                UserDefaults.standard.set(false, forKey: "cameraLidar")
                breath = nil
                breathTracking = false
            }
            objectWillChange.send()
            if running { try? restartVideo() }
        }
    }

    /// Flip button. From night view (which is always the front camera) it goes to the back camera.
    func flip() {
        useFrontCamera = nightView ? false : (lidarView ? true : !useFrontCamera)
    }

    /// Starts the camera again with the current Flip / night settings.
    func restartVideo() throws {
        rig.boost = lowLightBoost
        try rig.startVideo(front: useFrontCamera, night: nightView, lidar: lidarView)
    }

    /// Test switch: low-light boost. Longer exposure on the normal camera plus software brightening
    /// and noise smoothing. Works on any iPhone in a dim room (not pitch black); grainier picture.
    var lowLightBoost: Bool {
        get { UserDefaults.standard.bool(forKey: "cameraBoost") }
        set {
            UserDefaults.standard.set(newValue, forKey: "cameraBoost")
            objectWillChange.send()
            if running && !audioOnly { try? restartVideo() }
        }
    }

    /// Test switch: LiDAR night view. Pro iPhones' back depth sensor sees shapes in total darkness,
    /// shown like night view (gray, closer is brighter). Back camera only.
    static let lidarAvailable = AVCaptureDevice.default(.builtInLiDARDepthCamera, for: .video, position: .back) != nil

    var lidarView: Bool {
        get { Self.lidarAvailable && UserDefaults.standard.bool(forKey: "cameraLidar") }
        set {
            UserDefaults.standard.set(newValue, forKey: "cameraLidar")
            if newValue {
                UserDefaults.standard.set(false, forKey: "cameraNight")
                UserDefaults.standard.set(false, forKey: "cameraFront")
            }
            objectWillChange.send()
            breath = nil
            breathTracking = false
            if running && !audioOnly {
                do { try restartVideo() }
                catch { problem = "Back LiDAR night view couldn't start: \(error.localizedDescription)" }
            }
        }
    }

    /// Night view: the Face ID (TrueDepth) camera's depth picture, lit by its own infrared light,
    /// so it works in total darkness. Front camera only; shows shapes in gray, not a color photo.
    static let nightViewAvailable = AVCaptureDevice.default(.builtInTrueDepthCamera, for: .video, position: .front) != nil

    var nightView: Bool {
        get { Self.nightViewAvailable && UserDefaults.standard.bool(forKey: "cameraNight") }
        set {
            UserDefaults.standard.set(newValue, forKey: "cameraNight")
            if newValue { UserDefaults.standard.set(false, forKey: "cameraLidar") }
            objectWillChange.send()
            breath = nil
            breathTracking = false
            if running {
                do { try restartVideo() }
                catch { problem = "Front night view couldn't start: \(error.localizedDescription)" }
            }
        }
    }

    /// True while start() waits for permissions, so a second tap (or the screen's own auto-start)
    /// can't start the camera and microphone twice. Starting the microphone twice crashes the app.
    private var starting = false

    /// The live camera, for a smooth preview on this phone's screen (pictures sent out stay at 2-3 a second).
    var captureSession: AVCaptureSession { rig.session }

    func start() async {
        guard !running, !starting else { return }
        starting = true
        defer { starting = false }
        problem = nil
        if !audioOnly {
            guard await AVCaptureDevice.requestAccess(for: .video) else {
                problem = "Camera access is off. Turn it on in Settings > Stork View."
                return
            }
        }
        let micAllowed = await withCheckedContinuation { done in
            AVAudioApplication.requestRecordPermission { done.resume(returning: $0) }
        }
        if audioOnly && !micAllowed {
            problem = "Microphone access is off, so this phone can't listen. Turn it on in Settings > Stork View."
            return
        }
        rig.rotation = rotation
        rig.echoCancel = home
        carScreen.onCamera = { [weak self] command in self?.camera(command) }
        rig.onFrame = { [weak self] jpeg, motion, brightness in
            DispatchQueue.main.async { MainActor.assumeIsolated { self?.gotFrame(jpeg, motion: motion, brightness: brightness) } }
        }
        rig.onAudio = { [weak self] pcm, rms in
            DispatchQueue.main.async { MainActor.assumeIsolated { self?.gotAudio(pcm, rms: rms) } }
        }
        if home {
            let watcher = BreathWatcher()
            watcher.onReading = { [weak self] reading in
                DispatchQueue.main.async { MainActor.assumeIsolated { self?.gotBreath(reading) } }
            }
            rig.breathing = watcher
        }
        rig.onCry = { [weak self] score in
            DispatchQueue.main.async { MainActor.assumeIsolated {
                if score > 0.5 { self?.lastCry = Date() } else if score > 0.25 { self?.fussHits.append(Date()) }
            } }
        }
        do {
            if !audioOnly { try restartVideo() }
            if micAllowed { try rig.startAudio() } else { problem = "Microphone is off, so crying can't be heard. Turn it on in Settings > Stork View." }
        } catch {
            problem = audioOnly ? "The microphone couldn't start: \(error.localizedDescription)"
                                : "Camera couldn't start: \(error.localizedDescription)"
            return
        }
        UIDevice.current.isBatteryMonitoringEnabled = true
        // The baby phone may be locked (it keeps listening); the camera has to stay on screen.
        UIApplication.shared.isIdleTimerDisabled = !audioOnly
        running = true
        listen()
        if home && InternetRelay.available {
            let relay = InternetRelay(pass: .mine)
            relay.onPacket = { [weak self] type, payload in
                MainActor.assumeIsolated {
                    guard let self else { return }
                    switch type {
                    case .hello: self.remoteListen = Date()
                    case .talk: self.hearParent(InternetRelay.grow(payload))
                    case .control: self.apply(payload)
                    default: break
                    }
                }
            }
            relay.start()
            self.relay = relay
        }
        ticker = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated { self?.tick() }
        }
        ActiveMonitor.stop = { [weak self] in self?.stop() }
        lastSleepState = nil
        if carPlayCard { BackSeatReminder.shared.arm() }
        WatchLink.shared.start()
    }

    /// Home baby phone: switch the camera on or off (restarts the phone's side; the listening
    /// phone reconnects by itself).
    func setVideo(_ on: Bool) async {
        guard home else { return }
        UserDefaults.standard.set(on, forKey: "babyPhoneVideo")
        let wasRunning = running
        stop()
        audioOnly = !on
        preview = nil
        objectWillChange.send()
        if wasRunning { await start() }
    }

    func stop() {
        if running {
            SleepLog.shared.stopped()
            WatchLink.shared.status(mood: .offline, eyes: nil, place: home ? "Baby's room" : "Back seat", role: "camera")
        }
        Moments.shared.reset()
        if carPlayCard { BackSeatReminder.shared.disarm() }
        nightLight = nil
        ticker?.invalidate()
        ticker = nil
        listener?.cancel()
        listener = nil
        music = nil
        musicUntil = nil
        talking = false
        request = nil
        requestLink = nil
        relay?.stop()
        relay = nil
        remoteViewer = false
        links.values.forEach { $0.cancel() }
        links.removeAll()
        paired.removeAll()
        viewers = 0
        rig.stop()
        breath = nil
        breathTracking = false
        UIApplication.shared.isIdleTimerDisabled = false
        running = false
        carScreen.show(mood: .offline, paused: false, phoneSound: false)
        ownCard?.end()
        ownCard = nil
        cardMood = nil
    }

    /// One-phone CarPlay: refresh this phone's own baby card (picture every 4 s, mood changes at once).
    private func updateOwnCard() {
        if ownCard == nil { ownCard = CarCard(place: "Back seat") }
        let changed = mood != cardMood
        let startedCrying = changed && mood == .crying
        cardMood = mood
        let alert: CardAlert? = startedCrying ? (title: "Baby is crying", body: "Stork View hears crying in the back seat.") : nil
        let eyesChanged = eyes != cardEyes
        cardEyes = eyes
        cardProblem = ownCard?.update(mood: mood, picture: audioOnly ? nil : preview, paused: false, force: changed || eyesChanged, alert: alert, eyes: eyes)
    }

    // MARK: Network

    private func listen() {
        do {
            let listener = try NWListener(using: BVLink.parameters())
            var txt = NWTXTRecord()
            txt["id"] = Pairing.myID()
            txt["kind"] = home ? "baby" : "car"
            listener.service = NWListener.Service(name: Pairing.name(or: home ? "Baby Phone" : "Car seat phone"), type: BVLink.service, txtRecord: txt)
            listener.newConnectionHandler = { [weak self] connection in
                MainActor.assumeIsolated { self?.accept(connection) }
            }
            listener.stateUpdateHandler = { [weak self] state in
                MainActor.assumeIsolated {
                    guard let self, self.running else { return }
                    if case .failed = state {
                        self.listener?.cancel()
                        self.listener = nil
                        DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                            MainActor.assumeIsolated { if self.running && self.listener == nil { self.listen() } }
                        }
                    }
                }
            }
            listener.start(queue: .main)
            self.listener = listener
        } catch {
            problem = "Couldn't share the camera: \(error.localizedDescription)"
        }
    }

    private func accept(_ connection: NWConnection) {
        let link = FramedConnection(connection)
        let id = ObjectIdentifier(link)
        links[id] = link
        link.onPacket = { [weak self, weak link] type, payload in
            MainActor.assumeIsolated {
                guard let self, let link else { return }
                if type == .talk || type == .control || type == .clip {
                    guard self.paired.contains(id) else { return }
                    switch type {
                    case .talk: self.hearParent(payload)
                    case .clip: self.gotClip(payload)
                    default: self.apply(payload)
                    }
                    return
                }
                guard type == .hello else { return }
                if let join = try? JSONDecoder().decode(JoinRequest.self, from: payload) {
                    if let token = join.token, Pairing.allowed[join.device] == token {
                        self.welcome(link, answer: nil, name: join.name)
                    } else if self.request == nil {
                        // Ask on this phone, like AirDrop. No answer in a minute counts as no.
                        self.request = (name: join.name, device: join.device)
                        self.requestLink = link
                        DispatchQueue.main.asyncAfter(deadline: .now() + 60) {
                            MainActor.assumeIsolated { if self.requestLink === link { self.answer(false) } }
                        }
                    } else {
                        self.deny(link)
                    }
                } else if String(decoding: payload, as: UTF8.self) == self.code {
                    self.welcome(link, answer: nil)
                } else {
                    self.deny(link)
                }
            }
        }
        link.onState = { [weak self] state in
            MainActor.assumeIsolated {
                switch state {
                case .failed, .cancelled:
                    if let asking = self?.requestLink, ObjectIdentifier(asking) == id {
                        self?.request = nil
                        self?.requestLink = nil
                    }
                    self?.links[id] = nil
                    self?.paired.remove(id)
                    self?.linkNames[id] = nil
                    self?.viewers = self?.paired.count ?? 0
                    if let self { self.viewerNames = self.paired.compactMap { self.linkNames[$0] } }
                default: break
                }
            }
        }
        link.start()
    }

    // MARK: Talk back + soothing sounds (from the parent phone)

    private func hearParent(_ pcm: Data) {
        lastTalk = Date()
        talking = true
        rig.playTalk(pcm)
    }

    /// The parent's own recorded sound: keep it, and if it's playing, switch to the new one.
    private func gotClip(_ payload: Data) {
        guard payload.count >= 3_200, payload.count <= Soothing.mineMaxBytes + 4_096 else { return }
        if let old = try? Data(contentsOf: Soothing.mineURL), old == payload { return }
        try? payload.write(to: Soothing.mineURL, options: .atomic)
        rig.reloadMine()
    }

    private func apply(_ payload: Data) {
        guard let control = try? JSONDecoder().decode(ControlMessage.self, from: payload) else { return }
        if let command = control.camera { camera(command); return }
        if let light = control.light { nightLight = light == "off" ? nil : light; return }
        var sound = control.music.flatMap(Soothing.init(rawValue:))
        // Never shown as playing if this phone hasn't been sent the recording yet.
        if sound == .mine && !Soothing.hasMine { sound = nil }
        let volume = control.volume ?? 0.5
        if sound != music {
            rig.setMusic(sound, volume: volume)
            music = sound
        } else {
            rig.setMusicVolume(volume)
        }
        musicUntil = sound != nil ? control.minutes.map { Date().addingTimeInterval(Double($0) * 60) } : nil
    }

    /// Camera command from a parent phone, the driver's phone or the car screen.
    func camera(_ command: String) {
        guard running, !audioOnly else { return }
        switch command {
        case "flip": flip()
        case "night-on": if Self.nightViewAvailable && !nightView { nightView = true }
        case "night-off": if nightView { nightView = false }
        case "boost-on": if !lowLightBoost { lowLightBoost = true }
        case "boost-off": if lowLightBoost { lowLightBoost = false }
        case "lidar-on": if Self.lidarAvailable && !lidarView { lidarView = true }
        case "lidar-off": if lidarView { lidarView = false }
        default: break
        }
    }

    /// Stop the soothing sound from this phone.
    func stopMusic() {
        rig.setMusic(nil, volume: 0)
        music = nil
        musicUntil = nil
    }

    /// Allow / Don't Allow for the phone that tapped this one.
    func answer(_ allow: Bool) {
        guard let request, let link = requestLink else { return }
        self.request = nil
        requestLink = nil
        if allow {
            let token = Pairing.randomHex(16)
            Pairing.allowed[request.device] = token
            if home {
                // Remember the other phone both ways, so the two phones can swap jobs (this one
                // as the parent phone tomorrow) without asking again.
                var saved = Pairing.saved("baby")
                saved[request.device] = token
                Pairing.setSaved("baby", saved)
            }
            welcome(link, answer: JoinAnswer(id: Pairing.myID(), token: token), name: request.name)
        } else {
            deny(link)
        }
    }

    /// Forget every phone this one allowed (they'll have to ask again).
    func forgetPhones() {
        Pairing.allowed = [:]
        // The baby phone also remembered them for swapping jobs; forget that copy too.
        if home { Pairing.setSaved("baby", [:]) }
        links.values.forEach { $0.cancel() }
    }

    private func welcome(_ link: FramedConnection, answer: JoinAnswer?, name: String? = nil) {
        let id = ObjectIdentifier(link)
        paired.insert(id)
        if let name { linkNames[id] = name }
        viewers = paired.count
        viewerNames = paired.compactMap { linkNames[$0] }
        link.send(.welcome, answer.flatMap { try? JSONEncoder().encode($0) } ?? Data())
        // Hand the parent phone the internet backup's room + key (only ever over the local link).
        if home, InternetRelay.available, let pass = try? JSONEncoder().encode(InternetRelay.Pass.mine) {
            link.send(.relay, pass)
        }
    }

    private func deny(_ link: FramedConnection) {
        link.send(.denied)
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { link.cancel() }
    }

    private func broadcast(_ type: Packet, _ payload: Data) {
        for id in paired { links[id]?.send(type, payload) }
    }

    // MARK: Camera + microphone

    private func gotFrame(_ jpeg: Data, motion: Double, brightness: Double) {
        preview = UIImage(data: jpeg)
        if let preview { LastSnapshot.save(preview, mood: mood) }
        Moments.shared.note(frame: jpeg)
        WatchLink.shared.picture(jpeg)
        tooDark = brightness < 0.06
        // Two busy pictures in a row counts as movement; one alone is usually a passing shadow.
        // motion < 0: a between picture (faster pictures for the Tesla screen) with no movement check.
        if motion >= 0 {
            motionStreak = motion > 0.05 ? motionStreak + 1 : 0
            if motionStreak >= 2 {
                let now = Date()
                // A new stretch of movement: remember how long it was still before.
                if now.timeIntervalSince(lastMotion) > 10 {
                    stillBefore = lastMotion == .distantPast ? 0 : now.timeIntervalSince(lastMotion)
                    moveStart = now
                    wakeDinged = false
                }
                lastMotion = now
            }
        }
        broadcast(.frame, jpeg)
        if !home { carScreen.show(picture: jpeg) }
        if remoteViewer, Date().timeIntervalSince(lastRelayFrame) >= 4, let small = Self.small(jpeg) {
            lastRelayFrame = Date()
            relay?.send(.frame, small)
        }
    }

    /// A smaller, lower-quality picture for the internet backup (about 8-12 KB).
    private static func small(_ jpeg: Data) -> Data? {
        guard let image = UIImage(data: jpeg) else { return nil }
        let scale = 320 / max(image.size.width, image.size.height, 1)
        let size = CGSize(width: (image.size.width * scale).rounded(), height: (image.size.height * scale).rounded())
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: size, format: format).image { _ in
            image.draw(in: CGRect(origin: .zero, size: size))
        }.jpegData(compressionQuality: 0.45)
    }

    /// Car without a screen: ding on this phone for crying, fussing and waking up.
    private func checkDings(_ now: Date) {
        fussHits.removeAll { now.timeIntervalSince($0) > 20 }
        func dingOnce(_ kind: String, _ title: String, every: TimeInterval, times: Int, tune: Ding.Tune = .ding) {
            if let last = lastDingAt[kind], now.timeIntervalSince(last) < every { return }
            lastDingAt[kind] = now
            lastDing = (title, now)
            ding.play(tune, times: times)
        }
        // Fell asleep / woke up, from the sleep log's guess (eyes closed for 2 minutes, or 10 quiet minutes).
        let sleep = SleepLog.shared.current
        if sleep != lastSleepState {
            let before = lastSleepState
            lastSleepState = sleep
            if sleep == "asleep", before != nil, dingSleep {
                dingOnce("sleep", "Fell asleep", every: 120, times: 1, tune: .asleep)
                wakeDinged = false
                return
            }
            if sleep == "awake", before == "asleep", dingWake, !wakeDinged {
                wakeDinged = true
                dingOnce("wake", "Woke up", every: 60, times: 1, tune: .awake)
                return
            }
        }
        if mood == .crying {
            if dingCry { dingOnce("cry", "Crying", every: 30, times: 2) }
        } else if fussHits.count >= 3 {
            if dingFuss { dingOnce("fuss", "Fussing", every: 60, times: 1) }
        } else if !audioOnly, dingWake, !wakeDinged, stillBefore >= 180,
                  now.timeIntervalSince(lastMotion) < 2, now.timeIntervalSince(moveStart) >= 4 {
            // Moving for a few seconds after 3+ minutes of being still: probably waking up.
            wakeDinged = true
            dingOnce("wake", "Woke up", every: 60, times: 1, tune: .awake)
        }
    }

    /// Breathing readout is on: home baby phone, camera on, night view.
    var measuresBreathing: Bool { home && running && !audioOnly && (nightView || lidarView) }

    private func gotBreath(_ reading: BreathReading) {
        guard measuresBreathing else { breath = nil; return }
        breath = reading
        switch reading {
        case .breathing:
            breathTracking = true
            lastBreathSeen = Date()
        case .moving:
            breathTracking = false
        case .settling, .unclear:
            break
        }
        // Lost the rhythm for a long time (blanket, baby turned away): stop counting a gap.
        if breathTracking && Date().timeIntervalSince(lastBreathSeen) > 180 { breathTracking = false }
    }

    /// Seconds since the last breathing rhythm while the baby is still and quiet, for the parent
    /// phone's optional Beta alert. nil when there's nothing to count (moving, sound, not tracking).
    private var breathQuiet: Int? {
        guard measuresBreathing, breathTracking, breath == .unclear else { return nil }
        let now = Date()
        // Crying, noise or movement means the baby is active, not a breathing gap.
        guard now.timeIntervalSince(lastCry) > 10, now.timeIntervalSince(lastNoise) > 10,
              now.timeIntervalSince(lastMotion) > 10 else { return nil }
        return Int(now.timeIntervalSince(lastBreathSeen))
    }

    private func gotAudio(_ pcm: Data, rms: Float) {
        level = rms
        if rms > SoundGate.Sensitivity.medium.threshold { lastNoise = Date() }
        broadcast(.audio, pcm)
        WatchLink.shared.hear(pcm)
        // Over the internet, sound only goes while there's a noise (and 8 s after), at 8 kHz.
        if remoteViewer, Date().timeIntervalSince(lastNoise) < 8 {
            relay?.send(.audio, InternetRelay.shrink(pcm))
        }
        if !home { carScreen.hear(pcm) }
    }

    private func tick() {
        // The night views are drawn picture by picture (there's no live camera layer for them), so they
        // always run at about 7 a second to look smooth on this phone too. The normal camera sends about
        // 8 a second while another phone is watching over the direct link, 3 for a parked Tesla,
        // otherwise 2. The link skips pictures by itself when it can't keep up, so sound stays live.
        if nightView || lidarView {
            rig.frameInterval = 0.14
        } else if viewers > 0 {
            rig.frameInterval = 0.125
        } else {
            rig.frameInterval = carScreen.wantsFastPictures ? 0.33 : 0.5
        }
        let now = Date()
        if now.timeIntervalSince(lastCry) < 4 {
            mood = .crying
        } else if home && now.timeIntervalSince(lastNoise) < 6 {
            mood = .noise
        } else if now.timeIntervalSince(lastMotion) < 8 {
            mood = .moving
        } else {
            mood = .quiet
        }
        let seen = running && !audioOnly ? rig.eyesNow() : nil
        if seen != eyes { eyes = seen }
        // Crying clip on this phone only when nobody else is watching (the watching phone saves it).
        if mood == .crying && moodBefore != .crying && viewers == 0 && !remoteViewer && !audioOnly { Moments.shared.cryingStarted() }
        // Phone left in the room, Apple Watch on your wrist: a notification iOS shows on the Watch while
        // this iPhone is locked.
        if home && mood == .crying && moodBefore != .crying && UIApplication.shared.applicationState != .active {
            WatchLink.shared.wristAlert(title: "Baby is crying", body: "Stork View hears crying in the baby's room.")
        }
        moodBefore = mood
        if running {
            SleepLog.shared.note(mood: mood, eyes: eyes, morning: false)
            WatchLink.shared.status(mood: mood, eyes: eyes, place: home ? "Baby's room" : "Back seat", role: "camera")
        }
        if let musicUntil, now > musicUntil { stopMusic() }
        if solo { checkDings(now) }
        if carPlayCard && running { updateOwnCard() }
        if talking && now.timeIntervalSince(lastTalk) > 1.5 { talking = false }
        let status = StatusMessage(mood: mood, level: level, dark: tooDark, battery: UIDevice.current.batteryLevel,
                                   music: music?.rawValue, talking: talking,
                                   charging: [.charging, .full].contains(UIDevice.current.batteryState),
                                   hot: ProcessInfo.processInfo.thermalState.rawValue >= ProcessInfo.ThermalState.serious.rawValue,
                                   breath: measuresBreathing ? (breath?.code ?? "settling") : nil,
                                   breaths: measuresBreathing ? breath?.perMinute : nil,
                                   breathQuiet: breathQuiet,
                                   night: audioOnly ? nil : nightView,
                                   nightOK: !audioOnly && Self.nightViewAvailable,
                                   eyes: eyes,
                                   boost: audioOnly ? nil : lowLightBoost,
                                   lidar: audioOnly ? nil : lidarView,
                                   lidarOK: !audioOnly && Self.lidarAvailable,
                                   light: nightLight)
        if let data = try? JSONEncoder().encode(status) {
            broadcast(.status, data)
            remoteViewer = relay != nil && now.timeIntervalSince(remoteListen) < 15
            if remoteViewer, now.timeIntervalSince(lastRelayStatus) >= 2 {
                lastRelayStatus = now
                relay?.send(.status, data)
            }
        }
        if !home {
            carScreen.show(mood: mood, paused: false, phoneSound: false, eyes: eyes)
            carScreen.setCamera(night: nightView, nightOK: Self.nightViewAvailable)
        }
    }
}

/// Camera + microphone capture. Works off the main thread; reports through callbacks.
final class CaptureRig: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate, AVCaptureDepthDataOutputDelegate {
    var onFrame: ((Data, Double, Double) -> Void)?
    var onAudio: ((Data, Float) -> Void)?
    var onCry: ((Double) -> Void)?
    var rotation = 90

    let session = AVCaptureSession()
    private let videoQueue = DispatchQueue(label: "backseat.video")
    private let soundQueue = DispatchQueue(label: "backseat.sound")
    /// Night and LiDAR views turn depth maps into pictures here, so the camera queue never waits on it.
    private let depthQueue = DispatchQueue(label: "backseat.depth", qos: .userInitiated)
    private var depthBusy = false
    private var frontCamera = false
    /// Car bumps: the phone's own motion sensor. While the phone itself is shaking, picture changes
    /// aren't counted as the baby moving.
    private let motionSensor = CMMotionManager()
    private var lastShake = 0.0

    private func watchShakes() {
        guard motionSensor.isDeviceMotionAvailable, !motionSensor.isDeviceMotionActive else { return }
        motionSensor.deviceMotionUpdateInterval = 1.0 / 20
        let queue = OperationQueue()
        queue.underlyingQueue = videoQueue
        queue.maxConcurrentOperationCount = 1
        motionSensor.startDeviceMotionUpdates(to: queue) { [weak self] motion, _ in
            guard let self, let motion else { return }
            let a = motion.userAcceleration, r = motion.rotationRate
            let jolt = (a.x * a.x + a.y * a.y + a.z * a.z).squareRoot()
            let turn = (r.x * r.x + r.y * r.y + r.z * r.z).squareRoot()
            if jolt > 0.12 || turn > 0.5 { self.lastShake = CACurrentMediaTime() }
        }
    }
    private let ci = CIContext(options: [.cacheIntermediates: false])
    private let engine = AVAudioEngine()
    /// Home baby phone: Apple's echo cancelling, so its own lullaby and the parent's voice
    /// don't count as the baby making noise.
    var echoCancel = false
    private let talkPlayer = AVAudioPlayerNode()
    private let musicPlayer = AVAudioPlayerNode()
    private var musicCache: [Soothing: AVAudioPCMBuffer] = [:]
    private let cryListener = CryListener()
    private var analyzer: SNAudioStreamAnalyzer?
    private var lastFrameTime = 0.0
    private var lastTinyTime = 0.0
    /// Seconds between pictures (0.5 normally; shorter while a parked Tesla screen is watching).
    var frameInterval = 0.5
    private var nightMode = false
    /// Low-light boost (normal camera only): brighten + smooth each picture.
    var boost = false
    /// Home baby phone in night view: the breathing readout (nil = off).
    var breathing: BreathWatcher?
    private var lastBreathTime = 0.0
    private var lastTiny: [Double] = []
    // Apple's built-in face and body detectors, about once a second on the normal camera.
    private var lastLookTime = 0.0
    private let eyeLock = NSLock()
    private var eyeRatios: [Double] = []
    private var eyeState: String?
    private var eyeSeenTime = 0.0
    /// Where the baby is in the picture (0...1, origin top-left), and when it was last found.
    private var babyBox: CGRect?
    private var babyBoxTime = 0.0

    /// "open" / "closed" if the baby's eyes were seen in the last 6 seconds, else nil.
    func eyesNow() -> String? {
        eyeLock.lock(); defer { eyeLock.unlock() }
        return CACurrentMediaTime() - eyeSeenTime < 6 ? eyeState : nil
    }

    /// Height / width of an eye's outline: about 0.3 or more open, 0.15 or less closed.
    private static func openness(_ eye: VNFaceLandmarkRegion2D?) -> Double? {
        guard let points = eye?.normalizedPoints, points.count >= 4 else { return nil }
        let xs = points.map { Double($0.x) }, ys = points.map { Double($0.y) }
        let width = xs.max()! - xs.min()!, height = ys.max()! - ys.min()!
        return width > 0.001 ? height / width : nil
    }

    /// Finds the baby's face (eyes open or closed) and body (so only the baby's movement counts).
    private func look(at image: CIImage, now: CFTimeInterval) {
        let faces = VNDetectFaceLandmarksRequest()
        let bodies = VNDetectHumanRectanglesRequest()
        bodies.upperBodyOnly = false
        try? VNImageRequestHandler(ciImage: image, options: [:]).perform([faces, bodies])
        let face = faces.results?.max { $0.boundingBox.width < $1.boundingBox.width }
        if let face, let marks = face.landmarks {
            // The eye outlines are in the face box's own coordinates, so undo the box's shape.
            let shape = Double(face.boundingBox.height / max(face.boundingBox.width, 0.001))
                * Double(image.extent.height / max(image.extent.width, 1))
            let both = [Self.openness(marks.leftEye), Self.openness(marks.rightEye)].compactMap { $0 }.map { $0 * shape }
            if !both.isEmpty {
                eyeLock.lock()
                eyeRatios.append(both.reduce(0, +) / Double(both.count))
                if eyeRatios.count > 5 { eyeRatios.removeFirst() }
                let middle = eyeRatios.sorted()[eyeRatios.count / 2]
                // Stays as it was in between, so it doesn't flicker on a half-open eye.
                if middle < 0.17 { eyeState = "closed" } else if middle > 0.24 { eyeState = "open" }
                if eyeState != nil { eyeSeenTime = now }
                eyeLock.unlock()
            }
        }
        // Vision's boxes have their origin at the bottom-left; the movement grid's is the top-left.
        var box = bodies.results?.max { $0.boundingBox.width * $0.boundingBox.height < $1.boundingBox.width * $1.boundingBox.height }?.boundingBox
        if box == nil, let face {
            let f = face.boundingBox
            box = f.insetBy(dx: -f.width * 1.2, dy: -f.height * 1.5)
        }
        if let box {
            babyBox = CGRect(x: box.minX, y: 1 - box.maxY, width: box.width, height: box.height)
                .intersection(CGRect(x: 0, y: 0, width: 1, height: 1))
            babyBoxTime = now
        }
    }
    private var interruptionObserver: NSObjectProtocol?
    private var configObserver: NSObjectProtocol?
    private var watchdog: Timer?
    private var usingVoice = false
    private var micRestarts = 0
    private let tapLock = NSLock()
    private var lastTap = 0.0
    private var currentMusic: Soothing?
    private var musicVolume: Float = 0.5

    /// Changes the camera on the video queue, so it can never overlap a start or stop that's still
    /// running there (that overlap crashes AVFoundation, e.g. tapping Flip right after starting).
    func startVideo(front: Bool, night: Bool = false, lidar: Bool = false) throws {
        try videoQueue.sync { try configureVideo(front: front, night: night, lidar: lidar) }
    }

    private func configureVideo(front: Bool, night: Bool, lidar: Bool) throws {
        frontCamera = front && !night && !lidar
        watchShakes()
        session.beginConfiguration()
        session.sessionPreset = .vga640x480
        session.automaticallyConfiguresApplicationAudioSession = false
        session.inputs.forEach { session.removeInput($0) }
        session.outputs.forEach { session.removeOutput($0) }
        let device: AVCaptureDevice?
        if lidar {
            device = AVCaptureDevice.default(.builtInLiDARDepthCamera, for: .video, position: .back)
        } else if night {
            device = AVCaptureDevice.default(.builtInTrueDepthCamera, for: .video, position: .front)
        } else {
            device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: front ? .front : .back)
        }
        guard let device else {
            session.commitConfiguration()
            throw NSError(domain: "BackseatView", code: 1, userInfo: [NSLocalizedDescriptionKey: lidar ? "This iPhone has no LiDAR sensor" : night ? "This iPhone has no Face ID camera" : "No camera found"])
        }
        if !night && !lidar, (try? device.lockForConfiguration()) != nil {
            if device.isLowLightBoostSupported { device.automaticallyEnablesLowLightBoostWhenAvailable = true }
            device.unlockForConfiguration()
        }
        let input = try AVCaptureDeviceInput(device: device)
        if session.canAddInput(input) { session.addInput(input) }
        if lidar {
            // The LiDAR camera only gives depth on some formats: pick the smallest one that does.
            let withDepth = device.formats.filter { !$0.supportedDepthDataFormats.isEmpty }
            let pick = withDepth.filter { CMVideoFormatDescriptionGetDimensions($0.formatDescription).width >= 640 }
                .min { CMVideoFormatDescriptionGetDimensions($0.formatDescription).width < CMVideoFormatDescriptionGetDimensions($1.formatDescription).width }
                ?? withDepth.first
            if let pick, (try? device.lockForConfiguration()) != nil {
                session.sessionPreset = .inputPriority
                device.activeFormat = pick
                device.unlockForConfiguration()
            }
        } else if boost && !night, (try? device.lockForConfiguration()) != nil {
            // Let auto exposure keep the shutter open up to 1/5 s (pictures go out at 2-3 a second anyway).
            if device.activeFormat.videoSupportedFrameRateRanges.contains(where: { $0.minFrameRate <= 5 }) {
                device.activeVideoMaxFrameDuration = CMTime(value: 1, timescale: 5)
            }
            device.unlockForConfiguration()
        }
        nightMode = night || lidar
        // A video output is always attached (depth needs a running video stream); in night view its
        // color frames are ignored and the pictures come from the depth map instead.
        let output = AVCaptureVideoDataOutput()
        output.alwaysDiscardsLateVideoFrames = true
        output.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA]
        output.setSampleBufferDelegate(self, queue: videoQueue)
        if session.canAddOutput(output) { session.addOutput(output) }
        if night || lidar {
            let depth = AVCaptureDepthDataOutput()
            depth.isFilteringEnabled = true // fills small holes so the picture is smoother
            depth.alwaysDiscardsLateDepthData = true
            if session.canAddOutput(depth) { session.addOutput(depth) }
            depth.setDelegate(self, callbackQueue: videoQueue)
            depth.connection(with: .depthData)?.isEnabled = true
            // About 320 wide: the sensor's real detail, at a quarter of the work of 640 (the bigger maps are
            // upscaled and made the picture lag and freeze). Falls back to the smallest float format.
            let floats = device.activeFormat.supportedDepthDataFormats
                .filter { [kCVPixelFormatType_DepthFloat32, kCVPixelFormatType_DisparityFloat32]
                    .contains(CMFormatDescriptionGetMediaSubType($0.formatDescription)) }
            let width = { (f: AVCaptureDevice.Format) in CMVideoFormatDescriptionGetDimensions(f.formatDescription).width }
            let pick = floats.filter { width($0) <= 360 }.max { width($0) < width($1) } ?? floats.min { width($0) < width($1) }
            if (try? device.lockForConfiguration()) != nil {
                if let pick { device.activeDepthDataFormat = pick }
                // Depth arrives with every video frame; 15 a second is plenty for 7 pictures and the breathing.
                if device.activeFormat.videoSupportedFrameRateRanges.contains(where: { $0.minFrameRate <= 15 && $0.maxFrameRate >= 15 }) {
                    device.activeVideoMinFrameDuration = CMTime(value: 1, timescale: 15)
                    device.activeVideoMaxFrameDuration = CMTime(value: 1, timescale: 15)
                }
                device.unlockForConfiguration()
            }
        }
        session.commitConfiguration()
        if !session.isRunning { session.startRunning() }
    }

    /// Night view: turns the depth map into a gray picture, near = bright, far = dark (about 0.3 to 2.5 m).
    func depthDataOutput(_ output: AVCaptureDepthDataOutput, didOutput depthData: AVDepthData,
                         timestamp: CMTime, connection: AVCaptureConnection) {
        let now = CACurrentMediaTime()
        let pictureDue = now - lastFrameTime >= frameInterval - 0.02
        let breathDue = breathing != nil && now - lastBreathTime >= 0.09
        // The last map is still being worked on: skip this one instead of queueing up (that was the freeze).
        guard (pictureDue || breathDue), !depthBusy else { return }
        depthBusy = true
        if pictureDue { lastFrameTime = now }
        if breathDue { lastBreathTime = now }
        let breathing = breathDue ? self.breathing : nil
        depthQueue.async { [weak self] in
            guard let self else { return }
            let picture = self.depthWork(depthData, now: now, picture: pictureDue, breathing: breathing)
            self.videoQueue.async {
                self.depthBusy = false
                if let picture { self.process(picture, now: now, night: true) }
            }
        }
    }

    private func depthWork(_ depthData: AVDepthData, now: CFTimeInterval, picture pictureDue: Bool, breathing: BreathWatcher?) -> CIImage? {
        let map = depthData.converting(toDepthDataType: kCVPixelFormatType_DisparityFloat32).depthDataMap
        CVPixelBufferLockBaseAddress(map, .readOnly)
        let width = CVPixelBufferGetWidth(map), height = CVPixelBufferGetHeight(map)
        let rowBytes = CVPixelBufferGetBytesPerRow(map)
        guard let base = CVPixelBufferGetBaseAddress(map), width > 0, height > 0 else {
            CVPixelBufferUnlockBaseAddress(map, .readOnly)
            return nil
        }
        // Distance in meters per pixel (0 = no reading).
        let count = width * height
        var z = [Float](repeating: 0, count: count)
        for y in 0..<height {
            let row = base.advanced(by: y * rowBytes).assumingMemoryBound(to: Float32.self)
            for x in 0..<width {
                let d = row[x]
                if d.isFinite, d > 0.2 { z[y * width + x] = 1 / d }
            }
        }
        CVPixelBufferUnlockBaseAddress(map, .readOnly)
        if let breathing { breathing.add(z, width: width, height: height, now: now) }
        guard pictureDue else { return nil }
        let gray = Self.nightPicture(z, width: width, height: height)
        guard let provider = CGDataProvider(data: Data(gray) as CFData),
              let cg = CGImage(width: width, height: height, bitsPerComponent: 8, bitsPerPixel: 8, bytesPerRow: width,
                               space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGBitmapInfo(rawValue: 0),
                               provider: provider, decode: nil, shouldInterpolate: true, intent: .defaultIntent) else { return nil }
        return CIImage(cgImage: cg)
    }

    /// Night view picture from distances: the contrast is fitted to the nearest ~50 cm (the baby, not
    /// the car behind), and relief shading lit from the upper left brings out eyes, nose and mouth.
    static func nightPicture(_ z: [Float], width: Int, height: Int) -> [UInt8] {
        let count = width * height
        var gray = [UInt8](repeating: 0, count: count)
        // Nearest thing in view (3rd percentile, so a few stray dots don't count).
        var sample = [Float]()
        sample.reserveCapacity(count / 16)
        var i = 0
        while i < count { if z[i] > 0 { sample.append(z[i]) }; i += 16 }
        guard sample.count > 20 else { return gray }
        sample.sort()
        let near = sample[sample.count * 3 / 100]
        let span: Float = 0.5

        // Light 3x3 smoothing so sensor noise doesn't look like texture.
        var smooth = z
        for y in 1..<(height - 1) {
            for x in 1..<(width - 1) {
                let c = y * width + x
                guard z[c] > 0 else { continue }
                var sum: Float = 0, n: Float = 0
                for dy in -1...1 {
                    for dx in -1...1 {
                        let v = z[c + dy * width + dx]
                        if v > 0, abs(v - z[c]) < 0.05 { sum += v; n += 1 }
                    }
                }
                smooth[c] = sum / n
            }
        }

        // Shading: surface tilt from neighbouring distances, lit from the upper left and front.
        let light: (Float, Float, Float) = (-0.45, -0.55, 0.7)
        let pixelAngle: Float = 1.0 / Float(width) // about 57 degrees across the picture
        let relief: Float = 2.5 // exaggerate small bumps (eyes, mouth)
        for y in 1..<(height - 1) {
            for x in 1..<(width - 1) {
                let c = y * width + x
                let d = smooth[c]
                guard d > 0 else { continue }
                let l = smooth[c - 1], r = smooth[c + 1], u = smooth[c - width], b = smooth[c + width]
                let step = d * pixelAngle * 2
                let gx = (l > 0 && r > 0) ? (r - l) / step * relief : 0
                let gy = (u > 0 && b > 0) ? (b - u) / step * relief : 0
                let norm = (gx * gx + gy * gy + 1).squareRoot()
                let shade = max(0, (-gx * light.0 - gy * light.1 + light.2) / norm)
                let closeness = min(max(1 - (d - near) / span, 0), 1)
                // Things far behind the baby fade to dark so the face stands out.
                let value = closeness * (0.25 + 0.75 * shade)
                gray[c] = UInt8(min(255, 20 + 235 * value))
            }
        }
        return gray
    }

    func startAudio() throws {
        let audio = AVAudioSession.sharedInstance()
        try audio.setCategory(.playAndRecord, mode: .default, options: [.mixWithOthers, .defaultToSpeaker])
        try audio.setActive(true)
        do {
            try startEngine(voice: echoCancel)
        } catch where echoCancel {
            // Echo cancelling wouldn't start on this phone: plain microphone instead.
            try startEngine(voice: false)
        }
        // A phone call or alarm stops the microphone; start it again when it's over.
        if interruptionObserver == nil {
            interruptionObserver = NotificationCenter.default.addObserver(
                forName: AVAudioSession.interruptionNotification, object: nil, queue: .main
            ) { [weak self] note in
                guard let self,
                      let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
                      AVAudioSession.InterruptionType(rawValue: raw) == .ended else { return }
                try? AVAudioSession.sharedInstance().setActive(true)
                self.restart()
            }
        }
        // iOS stops the engine when the audio setup changes (speaker, headphones, echo cancelling
        // settling in). Without this the microphone, talk-back and soothing sounds all go silent.
        if configObserver == nil {
            configObserver = NotificationCenter.default.addObserver(
                forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main
            ) { [weak self] _ in self?.restart() }
        }
        // Watchdog: if the microphone stops delivering sound, restart it, and if that doesn't
        // help, drop echo cancelling (some phones go silent with it on).
        watchdog?.invalidate()
        watchdog = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in self?.checkMic() }
    }

    /// Builds the microphone tap and starts the engine, with or without Apple's echo cancelling.
    private func startEngine(voice: Bool) throws {
        engine.stop()
        let input = engine.inputNode
        input.removeTap(onBus: 0)
        if input.isVoiceProcessingEnabled != voice { try input.setVoiceProcessingEnabled(voice) }
        if voice { input.isVoiceProcessingAGCEnabled = false }
        usingVoice = voice
        if !engine.attachedNodes.contains(talkPlayer) {
            engine.attach(talkPlayer)
            engine.attach(musicPlayer)
        }
        engine.disconnectNodeOutput(talkPlayer)
        engine.disconnectNodeOutput(musicPlayer)
        engine.connect(talkPlayer, to: engine.mainMixerNode, format: BabySpeaker.format)
        engine.connect(musicPlayer, to: engine.mainMixerNode, format: BabySpeaker.format)
        engine.mainMixerNode.outputVolume = 1
        let inFormat = input.outputFormat(forBus: 0)
        guard inFormat.sampleRate > 0, inFormat.channelCount > 0 else {
            throw NSError(domain: "BackseatView", code: 2, userInfo: [NSLocalizedDescriptionKey: "No microphone found"])
        }

        // Apple's built-in sound classifier knows "baby_crying" and "crying_sobbing".
        analyzer?.removeAllRequests()
        let analyzer = SNAudioStreamAnalyzer(format: inFormat)
        let request = try SNClassifySoundRequest(classifierIdentifier: .version1)
        cryListener.onScore = { [weak self] score in self?.onCry?(score) }
        try analyzer.add(request, withObserver: cryListener)
        self.analyzer = analyzer

        guard let outFormat = AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: 16_000, channels: 1, interleaved: true),
              let converter = AVAudioConverter(from: inFormat, to: outFormat) else { return }
        let soundQueue = self.soundQueue
        input.installTap(onBus: 0, bufferSize: 4096, format: inFormat) { [weak self] buffer, when in
            guard let self else { return }
            self.tapLock.lock(); self.lastTap = CACurrentMediaTime(); self.tapLock.unlock()
            soundQueue.async { analyzer.analyze(buffer, atAudioFramePosition: when.sampleTime) }

            var rms: Float = 0
            if let samples = buffer.floatChannelData?[0], buffer.frameLength > 0 {
                var sum: Float = 0
                for i in 0..<Int(buffer.frameLength) { sum += samples[i] * samples[i] }
                rms = (sum / Float(buffer.frameLength)).squareRoot()
            }

            let capacity = AVAudioFrameCount(Double(buffer.frameLength) * 16_000 / inFormat.sampleRate) + 64
            guard let out = AVAudioPCMBuffer(pcmFormat: outFormat, frameCapacity: capacity) else { return }
            var fed = false
            var error: NSError?
            converter.convert(to: out, error: &error) { _, status in
                if fed {
                    status.pointee = .noDataNow
                    return nil
                }
                fed = true
                status.pointee = .haveData
                return buffer
            }
            guard error == nil, out.frameLength > 0, let channel = out.int16ChannelData?[0] else { return }
            let pcm = Data(bytes: channel, count: Int(out.frameLength) * 2)
            self.onAudio?(pcm, rms)
        }
        engine.prepare()
        try engine.start()
        tapLock.lock(); lastTap = CACurrentMediaTime(); tapLock.unlock()
        // Echo cancelling can steer sound to the quiet earpiece: use the loudspeaker.
        if voice { try? AVAudioSession.sharedInstance().overrideOutputAudioPort(.speaker) }
        resumeMusic()
    }

    /// Starts the engine again after iOS stopped it, and picks the soothing sound back up.
    private func restart() {
        guard watchdog != nil || interruptionObserver != nil else { return }
        if usingVoice { try? AVAudioSession.sharedInstance().overrideOutputAudioPort(.speaker) }
        guard !engine.isRunning else { return }
        engine.prepare()
        if (try? engine.start()) == nil {
            try? startEngine(voice: usingVoice)
            return
        }
        resumeMusic()
    }

    private func checkMic() {
        tapLock.lock(); let quiet = CACurrentMediaTime() - lastTap; tapLock.unlock()
        guard quiet > 3 else { micRestarts = 0; return }
        micRestarts += 1
        if micRestarts >= 2 && usingVoice {
            // Restarting didn't bring the microphone back: turn echo cancelling off.
            try? startEngine(voice: false)
        } else {
            try? startEngine(voice: usingVoice)
        }
    }

    private func resumeMusic() {
        guard let currentMusic, let buffer = musicCache[currentMusic], engine.isRunning else { return }
        musicPlayer.stop()
        musicPlayer.volume = musicVolume
        musicPlayer.scheduleBuffer(buffer, at: nil, options: .loops)
        musicPlayer.play()
    }

    func stop() {
        let running = self.session
        videoQueue.async { if running.isRunning { running.stopRunning() } }
        if let interruptionObserver { NotificationCenter.default.removeObserver(interruptionObserver) }
        interruptionObserver = nil
        if let configObserver { NotificationCenter.default.removeObserver(configObserver) }
        configObserver = nil
        watchdog?.invalidate()
        watchdog = nil
        currentMusic = nil
        engine.inputNode.removeTap(onBus: 0)
        talkPlayer.stop()
        musicPlayer.stop()
        engine.stop()
        analyzer?.removeAllRequests()
        analyzer = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    /// Plays the parent's voice (16 kHz mono 16-bit) through this phone's speaker.
    func playTalk(_ pcm: Data) {
        if !engine.isRunning { restart() }
        guard engine.isRunning, let buffer = BabySpeaker.decode(pcm) else { return }
        talkPlayer.volume = 1
        talkPlayer.scheduleBuffer(buffer)
        if !talkPlayer.isPlaying { talkPlayer.play() }
    }

    /// Starts (or with nil stops) a soothing sound, looping.
    func setMusic(_ sound: Soothing?, volume: Float) {
        musicPlayer.stop()
        currentMusic = sound
        musicVolume = volume
        guard let sound else { return }
        if musicCache[sound] == nil { musicCache[sound] = sound.makeBuffer() }
        if !engine.isRunning { restart() }
        guard engine.isRunning, let buffer = musicCache[sound] else { return }
        musicPlayer.volume = volume
        musicPlayer.scheduleBuffer(buffer, at: nil, options: .loops)
        musicPlayer.play()
    }

    /// A new recording arrived: forget the old one and restart it if it's playing.
    func reloadMine() {
        musicCache[.mine] = nil
        if currentMusic == .mine { setMusic(.mine, volume: musicVolume) }
    }

    func setMusicVolume(_ volume: Float) { musicVolume = volume; musicPlayer.volume = volume }

    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {
        guard !nightMode else { return }
        let now = CACurrentMediaTime()
        guard now - lastFrameTime >= frameInterval - 0.02, let pixels = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        lastFrameTime = now
        // Turn the camera's pictures the same way the on-screen live preview is turned, so what's sent
        // (car card, other phone) always matches what this phone shows, front or back camera.
        let angle = CGFloat(rotation)
        if connection.videoRotationAngle != angle, connection.isVideoRotationAngleSupported(angle) {
            connection.videoRotationAngle = angle
            return // this picture was taken before the turn
        }
        // Only trust the connection's turn when the picture really came out that way: a sideways turn must
        // give a portrait picture. (Some cameras ignore it, and then the car screen got the picture sideways.)
        let portrait = CVPixelBufferGetHeight(pixels) > CVPixelBufferGetWidth(pixels)
        let turned = connection.videoRotationAngle == angle && (rotation % 180 == 0 || portrait)
        process(CIImage(cvPixelBuffer: pixels), now: now, night: false, alreadyTurned: turned)
    }

    /// Turns one camera (or night view) picture into the shared JPEG + movement + brightness check.
    private func process(_ source: CIImage, now: CFTimeInterval, night: Bool, alreadyTurned: Bool = false) {
        let orientation: CGImagePropertyOrientation
        // The front camera's raw pictures lie the other way round from the back camera's.
        switch alreadyTurned ? 0 : rotation {
        case 90: orientation = frontCamera && !night ? .left : .right
        case 180: orientation = .down
        case 270: orientation = frontCamera && !night ? .right : .left
        default: orientation = .up
        }
        var image = source.oriented(orientation)
        image = image.transformed(by: CGAffineTransform(translationX: -image.extent.minX, y: -image.extent.minY))
        let width = image.extent.width, height = image.extent.height
        guard width > 0, height > 0 else { return }

        // 32x24 brightness grid for movement and darkness checks.
        let tiny = image.transformed(by: CGAffineTransform(scaleX: 32 / width, y: 24 / height))
        var rgba = [UInt8](repeating: 0, count: 32 * 24 * 4)
        ci.render(tiny, toBitmap: &rgba, rowBytes: 32 * 4, bounds: CGRect(x: 0, y: 0, width: 32, height: 24),
                  format: .RGBA8, colorSpace: CGColorSpaceCreateDeviceRGB())
        var luma = [Double]()
        luma.reserveCapacity(32 * 24)
        for i in stride(from: 0, to: rgba.count, by: 4) {
            luma.append((0.3 * Double(rgba[i]) + 0.59 * Double(rgba[i + 1]) + 0.11 * Double(rgba[i + 2])) / 255)
        }
        // Night view lights the scene itself, so it's never "too dark".
        let mean = luma.reduce(0, +) / Double(luma.count)
        let brightness = night ? 1 : mean

        var shown = image
        if boost && !night {
            // Brighten toward a normal level (up to 3.5 stops), smooth the grain, lift the shadows.
            let ev = min(3.5, max(0, log2(0.42 / max(mean, 0.01))))
            shown = shown.applyingFilter("CINoiseReduction", parameters: ["inputNoiseLevel": 0.02 + 0.01 * ev, "inputSharpness": 0.4])
            shown = shown.applyingFilter("CIExposureAdjust", parameters: [kCIInputEVKey: ev])
            shown = shown.applyingFilter("CIGammaAdjust", parameters: ["inputPower": 0.85])
            shown = shown.cropped(to: image.extent)
        }
        if !night, now - lastLookTime >= 1 {
            lastLookTime = now
            look(at: image.transformed(by: CGAffineTransform(scaleX: 640 / max(width, height), y: 640 / max(width, height))), now: now)
        }
        let scale = 480 / max(width, height)
        let quality = CIImageRepresentationOption(rawValue: kCGImageDestinationLossyCompressionQuality as String)
        guard let jpeg = ci.jpegRepresentation(of: shown.transformed(by: CGAffineTransform(scaleX: scale, y: scale)),
                                               colorSpace: CGColorSpaceCreateDeviceRGB(),
                                               options: [quality: 0.55]) else { return }
        // Movement is always measured over about half a second, however often pictures are taken.
        guard now - lastTinyTime >= 0.45 else {
            onFrame?(jpeg, -1, brightness)
            return
        }
        lastTinyTime = now
        var motion = 0.0
        if lastTiny.count == luma.count {
            // Remove the overall brightness change first so streetlights and tunnels
            // don't count as the baby moving.
            let lastMean = lastTiny.reduce(0, +) / Double(lastTiny.count)
            // Only the squares where the baby was found count (if it was found in the last 5 seconds),
            // so a swaying toy or the view out of the window isn't the baby moving.
            let box = !night && now - babyBoxTime < 5 ? babyBox : nil
            var diff = 0.0, counted = 0, outside = 0.0, outsideCount = 0
            for i in 0..<luma.count {
                let change = abs((luma[i] - mean) - (lastTiny[i] - lastMean))
                if let box {
                    let x = (Double(i % 32) + 0.5) / 32, y = (Double(i / 32) + 0.5) / 24
                    if !box.contains(CGPoint(x: x, y: y)) { outside += change; outsideCount += 1; continue }
                }
                diff += change
                counted += 1
            }
            if counted < 24 {
                // Too small a box to trust: use the whole picture.
                diff = 0
                for i in 0..<luma.count { diff += abs((luma[i] - mean) - (lastTiny[i] - lastMean)) }
                counted = luma.count
            }
            motion = diff / Double(counted)
            // A bump moves the whole picture (the seat and the car behind the baby too), and the phone's
            // motion sensor feels it: neither counts as the baby moving.
            let shaking = now - lastShake < 0.8
            let wholePicture = outsideCount > 24 && outside / Double(outsideCount) >= motion * 0.8 && motion > 0.03
            if shaking || wholePicture { motion = 0 }
        }
        lastTiny = luma
        onFrame?(jpeg, motion, brightness)
    }
}

/// Receives the sound classifier's results and reports the crying confidence (0...1).
final class CryListener: NSObject, SNResultsObserving {
    var onScore: ((Double) -> Void)?
    /// How sure the classifier is that this is the baby at all (crying, whimpering, laughing, babbling).
    var onBaby: ((Double) -> Void)?
    /// Baby sounds Apple's built-in classifier knows. Any it doesn't know just score 0.
    static let babyLabels = ["baby_crying", "crying_sobbing", "baby_laughter", "whimpering", "babbling", "giggling", "screaming"]

    func request(_ request: SNRequest, didProduce result: SNResult) {
        guard let result = result as? SNClassificationResult else { return }
        let baby = result.classification(forIdentifier: "baby_crying")?.confidence ?? 0
        let sobbing = result.classification(forIdentifier: "crying_sobbing")?.confidence ?? 0
        onScore?(max(baby, sobbing))
        if let onBaby {
            onBaby(Self.babyLabels.map { result.classification(forIdentifier: $0)?.confidence ?? 0 }.max() ?? 0)
        }
    }
}
