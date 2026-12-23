import UIKit
import Capacitor
import AuthenticationServices
import CoreLocation
import Vision
import CoreML
import CryptoKit
import StoreKit
import UserNotifications
import DeviceCheck
import MapKit

// Registers the app's own native plugins with the web view.
class HoodViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        // Capacitor's bridge makes itself the notification delegate when it starts, which hid alerts while the app was
        // open and ignored alert taps. Take it back so PushRouter shows the banner and opens the right page.
        UNUserNotificationCenter.current().delegate = PushRouter.shared
        bridge?.registerPluginInstance(NearbyPlugin())
        bridge?.registerPluginInstance(AuthSessionPlugin())
        bridge?.registerPluginInstance(TripPlugin())
        bridge?.registerPluginInstance(ItemVisionPlugin())
        bridge?.registerPluginInstance(PhotoSafetyPlugin())
        bridge?.registerPluginInstance(DeviceTrustPlugin())
        bridge?.registerPluginInstance(StorePlugin())
        bridge?.registerPluginInstance(PushPlugin())
        bridge?.registerPluginInstance(ZoneMapPlugin())
    }
}

// Opens Google sign-in in Apple's sign-in sheet and hands the result back to the app
// (Google refuses sign-in inside app web views, and a plain Safari hand-off never comes back).
// Sign in with Apple uses Apple's own sheet (appleSignIn) and gives the page an identity token that
// Supabase checks against the app's bundle ID, so no web login or Apple client secret is involved.
// JS: frontend/src/native/authSession.js
@objc(AuthSessionPlugin)
public class AuthSessionPlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding,
    ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "AuthSessionPlugin"
    public let jsName = "AuthSession"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "appleSignIn", returnType: CAPPluginReturnPromise),
    ]
    private var session: ASWebAuthenticationSession?
    private var appleCall: CAPPluginCall?
    private var appleController: ASAuthorizationController?

    /// Apple's sign-in sheet. `nonce` is the SHA-256 (hex) of the raw nonce the page keeps for Supabase.
    @objc func appleSignIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.fullName, .email]
            if let nonce = call.getString("nonce"), !nonce.isEmpty { request.nonce = nonce }
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            self.appleCall = call
            self.appleController = controller
            controller.performRequests()
        }
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        defer { appleCall = nil; appleController = nil }
        guard let call = appleCall else { return }
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let data = cred.identityToken, let token = String(data: data, encoding: .utf8) else {
            call.reject("Apple didn't send a sign-in token.")
            return
        }
        let name = [cred.fullName?.givenName, cred.fullName?.familyName].compactMap { $0 }.joined(separator: " ")
        call.resolve(["identityToken": token, "fullName": name, "givenName": cred.fullName?.givenName ?? ""])
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        defer { appleCall = nil; appleController = nil }
        guard let call = appleCall else { return }
        if let error = error as? ASAuthorizationError, error.code == .canceled {
            call.reject("Sign-in was cancelled.", "CANCELLED")
        } else {
            call.reject(error.localizedDescription)
        }
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return bridge?.webView?.window ?? ASPresentationAnchor()
    }

    @objc func start(_ call: CAPPluginCall) {
        guard let address = call.getString("url"), let url = URL(string: address),
              let scheme = call.getString("scheme") else {
            call.reject("url and scheme are required")
            return
        }
        DispatchQueue.main.async {
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { [weak self] callbackURL, error in
                self?.session = nil
                if let callbackURL = callbackURL {
                    call.resolve(["url": callbackURL.absoluteString])
                } else if let error = error as? ASWebAuthenticationSessionError, error.code == .canceledLogin {
                    call.reject("Sign-in was cancelled.", "CANCELLED")
                } else {
                    call.reject(error?.localizedDescription ?? "Sign-in failed.")
                }
            }
            session.presentationContextProvider = self
            self.session = session
            if !session.start() {
                self.session = nil
                call.reject("Couldn't open sign-in.")
            }
        }
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        return bridge?.webView?.window ?? ASPresentationAnchor()
    }
}

// Curbsy "I'm on my way": keeps sending the phone's position to the server while someone drives over to
// pick something up, also with the screen locked or Maps in front (the web page is paused then).
// Uses "While Using the App" location only: a trip started in the app keeps going in the background,
// and iOS shows the blue location pill until it stops. The server decides when the claim ends and
// answers {"tracking": false}, which stops this.
// JS: frontend/src/junk/trip.js. Server: supabase/functions/_shared/junkClaims.ts
@objc(TripPlugin)
public class TripPlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {
    public let identifier = "TripPlugin"
    public let jsName = "Trip"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
    ]
    private var manager: CLLocationManager?
    private var url: URL?
    private var token = ""
    private var apiKey = ""
    private var minSeconds: TimeInterval = 45
    private var lastSent: Date?
    private var startedAt: Date?
    private var sending = false
    /** A claim lasts at most an hour on hold plus a 2.5 hour trip (junkClaims.ts HOLD_MAX_MIN, tripMinutes), so location stops by then no matter what. */
    private let maxTripSeconds: TimeInterval = 4 * 60 * 60

    @objc func start(_ call: CAPPluginCall) {
        guard let address = call.getString("url"), let url = URL(string: address),
              let token = call.getString("token"), !token.isEmpty else {
            call.reject("url and token are required")
            return
        }
        DispatchQueue.main.async {
            self.url = url
            self.token = token
            self.apiKey = call.getString("apiKey") ?? ""
            self.minSeconds = max(15, call.getDouble("minSeconds") ?? 45)
            self.lastSent = nil
            self.startedAt = Date()
            let manager = self.manager ?? CLLocationManager()
            manager.delegate = self
            manager.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
            manager.distanceFilter = 20
            manager.activityType = .otherNavigation
            manager.pausesLocationUpdatesAutomatically = false
            manager.allowsBackgroundLocationUpdates = true
            manager.showsBackgroundLocationIndicator = true
            self.manager = manager
            if manager.authorizationStatus == .notDetermined {
                manager.requestWhenInUseAuthorization()
            }
            manager.startUpdatingLocation()
            call.resolve()
        }
    }

    /** A fresh sign-in token (they last about an hour). */
    @objc func update(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let token = call.getString("token"), !token.isEmpty { self.token = token }
            call.resolve(["tracking": self.url != nil])
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.finish()
            call.resolve()
        }
    }

    private func finish() {
        manager?.stopUpdatingLocation()
        manager?.allowsBackgroundLocationUpdates = false
        url = nil
        startedAt = nil
    }

    public func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let location = locations.last, let url = url, !sending else { return }
        // Never keep tracking past the longest possible trip (for example the app was closed mid-trip).
        if let started = startedAt, Date().timeIntervalSince(started) > maxTripSeconds { finish(); return }
        if location.horizontalAccuracy < 0 || location.horizontalAccuracy > 500 { return }
        if let last = lastSent, Date().timeIntervalSince(last) < minSeconds { return }
        sending = true
        lastSent = Date()
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.timeoutInterval = 20
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        if !apiKey.isEmpty { request.setValue(apiKey, forHTTPHeaderField: "apikey") }
        request.httpBody = try? JSONSerialization.data(withJSONObject: [
            "lat": location.coordinate.latitude, "lng": location.coordinate.longitude,
        ])
        URLSession.shared.dataTask(with: request) { [weak self] data, response, _ in
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.sending = false
                let status = (response as? HTTPURLResponse)?.statusCode ?? 0
                // Signed out or the sign-in ran out while the app was in the background: the server can't use
                // these, so stop. Opening Curbsy again restarts the trip if it's still open (trip.js).
                if status == 401 || status == 403 { self.finish(); return }
                guard status == 200, let data = data,
                      let body = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
                self.notifyListeners("trip", data: body)
                if body["tracking"] as? Bool == false { self.finish() }
            }
        }.resume()
    }

    public func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        // Keeps trying; the server releases the claim if positions stop coming for too long.
    }
}

// Curbsy item detection on the phone (free, no limit, nothing leaves the phone), in two parts:
//  - Apple Vision's built-in classifier labels the whole photo ("chair", "trash_can", ...).
//  - A bundled object detector (YOLOv3-Tiny for Core ML, 80 common objects) finds each separate item and
//    where it is, so a photo of a curb pile can become several listings. The model file is downloaded by
//    the build (.github/workflows/junk-app.yml) and copied into public/models by add-local-plugins.js;
//    without it only the classifier runs.
// frontend/src/junk/appleLabels.js turns both into titles, categories and tags.
@objc(ItemVisionPlugin)
public class ItemVisionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ItemVisionPlugin"
    public let jsName = "ItemVision"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "classify", returnType: CAPPluginReturnPromise),
    ]

    override public func load() {
        ItemVisionPlugin.checkForNewerNamer()
    }

    private static let modelName = "YOLOv3Tiny"
    private static var detector: VNCoreMLModel?
    private static var detectorTried = false
    private static let lock = NSLock()

    /// Compiles the bundled model once (cached in Application Support) and keeps it loaded.
    private static func loadDetector() -> VNCoreMLModel? {
        lock.lock()
        defer { lock.unlock() }
        if detectorTried { return detector }
        detectorTried = true
        guard let source = Bundle.main.url(forResource: modelName, withExtension: "mlmodel", subdirectory: "public/models") else {
            return nil
        }
        do {
            let fm = FileManager.default
            let size = ((try? fm.attributesOfItem(atPath: source.path)[.size]) as? NSNumber)?.intValue ?? 0
            let dir = try fm.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            let compiled = dir.appendingPathComponent("\(modelName)-\(size).mlmodelc")
            if !fm.fileExists(atPath: compiled.path) {
                let temp = try MLModel.compileModel(at: source)
                try? fm.removeItem(at: compiled)
                try fm.moveItem(at: temp, to: compiled)
            }
            detector = try VNCoreMLModel(for: MLModel(contentsOf: compiled))
        } catch {
            detector = nil
        }
        return detector
    }

    // Our item namer (ml/item-namer): Apple's image feature print of a part of the photo (iOS 17+), times our
    // weights (namer.f32: float32, (dims + 1) x kinds, bias last), softmax. Labels come from namer-labels.json.
    private static var namerWeights: [Float] = []
    private static var namerKinds: [[String: Any]] = []
    private static var namerTried = false

    /// The namer the phone downloaded last (newer than the app's own copy), in Application Support.
    private static func downloadedNamerDir() -> URL? {
        guard let base = try? FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                                      appropriateFor: nil, create: true) else { return nil }
        return base.appendingPathComponent("item-namer", isDirectory: true)
    }

    /// Reads weights + labels and checks they fit together (one column per kind, Apple feature print + bias rows).
    private static func readNamer(_ wURL: URL, _ lURL: URL) -> ([Float], [[String: Any]])? {
        guard let blob = try? Data(contentsOf: wURL),
              let kinds = (try? JSONSerialization.jsonObject(with: Data(contentsOf: lURL))) as? [[String: Any]],
              !kinds.isEmpty, blob.count % (4 * kinds.count) == 0, blob.count / (4 * kinds.count) > 1 else { return nil }
        return (blob.withUnsafeBytes { Array($0.bindMemory(to: Float.self)) }, kinds)
    }

    private static func loadNamer() -> Bool {
        lock.lock()
        defer { lock.unlock() }
        if namerTried { return !namerKinds.isEmpty }
        namerTried = true
        // A newer namer downloaded by checkForNewerNamer() wins over the one built into the app.
        if let dir = downloadedNamerDir(),
           let got = readNamer(dir.appendingPathComponent("namer.f32"), dir.appendingPathComponent("namer-labels.json")) {
            (namerWeights, namerKinds) = got
            return true
        }
        guard let wURL = Bundle.main.url(forResource: "namer", withExtension: "f32", subdirectory: "public/models"),
              let lURL = Bundle.main.url(forResource: "namer-labels", withExtension: "json", subdirectory: "public/models"),
              let got = readNamer(wURL, lURL) else { return false }
        (namerWeights, namerKinds) = got
        return true
    }

    /// Where retrained namers are published (see .github/workflows/item-namer-promote.yml). Only versions that
    /// did at least as well as the one before get there.
    private static let namerFeed = "https://github.com/Tweltz1/football_azure/releases/download/item-namer-current/"
    private static var namerChecked = false

    private static func sha256(_ data: Data) -> String {
        SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
    }

    /// Once per launch, in the background: if a newer namer is published, download it, check its fingerprint
    /// and shape, and use it from the next launch on. Any failure keeps the current one.
    static func checkForNewerNamer() {
        lock.lock()
        if namerChecked { lock.unlock(); return }
        namerChecked = true
        lock.unlock()
        guard let feed = URL(string: namerFeed) else { return }
        let session = URLSession(configuration: .ephemeral)
        func get(_ name: String, _ done: @escaping (Data?) -> Void) {
            session.dataTask(with: feed.appendingPathComponent(name)) { data, response, _ in
                let ok = ((response as? HTTPURLResponse)?.statusCode ?? 0) == 200
                done(ok ? data : nil)
            }.resume()
        }
        get("manifest.json") { data in
            guard let data, let m = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
                  let wantW = m["namerSha256"] as? String, let wantL = m["labelsSha256"] as? String else { return }
            // The app's own copy is the published one: drop any older download and use the app's.
            let fm = FileManager.default
            if let u = Bundle.main.url(forResource: "namer", withExtension: "f32", subdirectory: "public/models"),
               let d = try? Data(contentsOf: u), sha256(d) == wantW {
                if let dir = downloadedNamerDir() { try? fm.removeItem(at: dir) }
                return
            }
            // Already downloaded?
            if let dir = downloadedNamerDir(), let d = try? Data(contentsOf: dir.appendingPathComponent("namer.f32")),
               sha256(d) == wantW { return }
            get("namer.f32") { w in
                guard let w, sha256(w) == wantW else { return }
                get("labels.json") { l in
                    guard let l, sha256(l) == wantL, let dir = downloadedNamerDir() else { return }
                    let tmp = dir.appendingPathComponent("incoming", isDirectory: true)
                    try? fm.removeItem(at: tmp)
                    guard (try? fm.createDirectory(at: tmp, withIntermediateDirectories: true)) != nil,
                          (try? w.write(to: tmp.appendingPathComponent("namer.f32"))) != nil,
                          (try? l.write(to: tmp.appendingPathComponent("namer-labels.json"))) != nil,
                          readNamer(tmp.appendingPathComponent("namer.f32"), tmp.appendingPathComponent("namer-labels.json")) != nil
                    else { return }
                    // Used from the next launch on (swapping the loaded one mid-scan isn't worth the risk).
                    lock.lock()
                    for f in ["namer.f32", "namer-labels.json"] {
                        try? fm.removeItem(at: dir.appendingPathComponent(f))
                        try? fm.moveItem(at: tmp.appendingPathComponent(f), to: dir.appendingPathComponent(f))
                    }
                    lock.unlock()
                }
            }
        }
    }

    /// The namer's best guesses for one part of the photo (Vision coordinates), or nil.
    private static func nameRegion(handler: VNImageRequestHandler, box: CGRect) -> [String: Any]? {
        guard #available(iOS 17.0, *), loadNamer() else { return nil }
        let request = VNGenerateImageFeaturePrintRequest()
        request.revision = VNGenerateImageFeaturePrintRequestRevision2
        request.imageCropAndScaleOption = .scaleFill
        // Same room around the thing as the training crops (10% each side).
        request.regionOfInterest = box.insetBy(dx: -box.width * 0.1, dy: -box.height * 0.1)
            .intersection(CGRect(x: 0, y: 0, width: 1, height: 1))
        guard (try? handler.perform([request])) != nil,
              let obs = request.results?.first, obs.elementType == .float else { return nil }
        var x: [Float] = obs.data.withUnsafeBytes { Array($0.bindMemory(to: Float.self)) }
        let kinds = namerKinds.count
        let dims = namerWeights.count / kinds - 1
        guard x.count == dims else { return nil }
        let norm = sqrt(x.reduce(0) { $0 + $1 * $1 }) + 1e-8
        for i in 0..<dims { x[i] /= norm }
        var scores = Array(namerWeights[(dims * kinds)..<((dims + 1) * kinds)])
        namerWeights.withUnsafeBufferPointer { w in
            for i in 0..<dims {
                let xi = x[i]
                if xi == 0 { continue }
                let row = i * kinds
                for k in 0..<kinds { scores[k] += xi * w[row + k] }
            }
        }
        let top = scores.max() ?? 0
        var probs = scores.map { exp($0 - top) }
        let sum = probs.reduce(0, +)
        probs = probs.map { $0 / sum }
        let best = probs.indices.sorted { probs[$0] > probs[$1] }.prefix(3)
        return [
            "guesses": best.map { k -> [String: Any] in
                var g = namerKinds[k]
                g["confidence"] = Double(probs[k])
                return g
            },
        ]
    }

    /// Boxes (Vision coordinates, origin bottom left) of the separate things Apple sees in the photo.
    private static func thingBoxes(handler: VNImageRequestHandler) -> [CGRect] {
        var boxes: [CGRect] = []
        if #available(iOS 17.0, *) {
            // Each foreground object gets its own number in a mask; the box around each number is one thing.
            let instances = VNGenerateForegroundInstanceMaskRequest()
            if (try? handler.perform([instances])) != nil, let obs = instances.results?.first {
                boxes += maskBoxes(obs.instanceMask)
            }
        }
        let saliency = VNGenerateObjectnessBasedSaliencyImageRequest()
        if (try? handler.perform([saliency])) != nil,
           let obs = saliency.results?.first as? VNSaliencyImageObservation {
            boxes += (obs.salientObjects ?? []).map { $0.boundingBox }
        }
        // Not tiny specks, not the whole scene, and each thing once.
        var kept: [CGRect] = []
        for box in boxes {
            let area = box.width * box.height
            if area < 0.004 || area > 0.6 { continue }
            if kept.contains(where: { overlap($0, box) > 0.6 }) { continue }
            kept.append(box)
            if kept.count >= 10 { break }
        }
        return kept
    }

    /// Intersection over union of two boxes.
    private static func overlap(_ a: CGRect, _ b: CGRect) -> CGFloat {
        let i = a.intersection(b)
        if i.isNull || i.isEmpty { return 0 }
        let inter = i.width * i.height
        return inter / (a.width * a.height + b.width * b.height - inter)
    }

    /// The box around each numbered object in an instance mask (one byte per pixel, 0 is background).
    private static func maskBoxes(_ mask: CVPixelBuffer) -> [CGRect] {
        CVPixelBufferLockBaseAddress(mask, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
        guard let base = CVPixelBufferGetBaseAddress(mask) else { return [] }
        let width = CVPixelBufferGetWidth(mask), height = CVPixelBufferGetHeight(mask)
        let rowBytes = CVPixelBufferGetBytesPerRow(mask)
        let pixels = base.assumingMemoryBound(to: UInt8.self)
        var minX = [Int](repeating: Int.max, count: 256), minY = minX
        var maxX = [Int](repeating: -1, count: 256), maxY = maxX
        for y in 0..<height {
            let row = pixels + y * rowBytes
            for x in 0..<width {
                let label = Int(row[x])
                if label == 0 { continue }
                if x < minX[label] { minX[label] = x }
                if x > maxX[label] { maxX[label] = x }
                if y < minY[label] { minY[label] = y }
                if y > maxY[label] { maxY[label] = y }
            }
        }
        var boxes: [CGRect] = []
        for label in 1..<256 where maxX[label] >= 0 {
            let w = CGFloat(width), h = CGFloat(height)
            // Mask rows run top to bottom; Vision boxes start at the bottom.
            boxes.append(CGRect(x: CGFloat(minX[label]) / w, y: 1 - CGFloat(maxY[label] + 1) / h,
                                width: CGFloat(maxX[label] - minX[label] + 1) / w, height: CGFloat(maxY[label] - minY[label] + 1) / h))
        }
        return boxes
    }

    /// Each separate thing: where it is (top left origin, 0 to 1) and Apple's labels for just that part.
    private static func regions(data: Data) -> [[String: Any]] {
        let handler = VNImageRequestHandler(data: data, options: [:])
        let boxes = thingBoxes(handler: handler)
        if boxes.isEmpty { return [] }
        let requests: [VNClassifyImageRequest] = boxes.map { box in
            let request = VNClassifyImageRequest()
            // A little room around the thing helps the classifier.
            let padded = box.insetBy(dx: -box.width * 0.08, dy: -box.height * 0.08)
                .intersection(CGRect(x: 0, y: 0, width: 1, height: 1))
            request.regionOfInterest = padded
            return request
        }
        guard (try? handler.perform(requests)) != nil else { return [] }
        return zip(boxes, requests).map { box, request in
            let labels = (request.results ?? [])
                .filter { $0.confidence >= 0.05 }
                .sorted { $0.confidence > $1.confidence }
                .prefix(12)
                .map { ["label": $0.identifier, "confidence": Double($0.confidence)] as [String: Any] }
            var region: [String: Any] = [
                "box": ["x": Double(box.minX), "y": Double(1 - box.maxY), "w": Double(box.width), "h": Double(box.height)],
                "labels": Array(labels),
            ]
            if let named = nameRegion(handler: handler, box: box) { region["namer"] = named }
            return region
        }
    }

    @objc func classify(_ call: CAPPluginCall) {
        guard let image = call.getString("image") else {
            call.reject("image is required")
            return
        }
        let base64 = image.components(separatedBy: ",").last ?? image
        guard let data = Data(base64Encoded: base64) else {
            call.reject("Couldn't read the photo")
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let classify = VNClassifyImageRequest()
            do {
                try VNImageRequestHandler(data: data, options: [:]).perform([classify])
            } catch {
                call.reject(error.localizedDescription)
                return
            }
            let labels = (classify.results ?? [])
                .filter { $0.confidence >= 0.03 }
                .sorted { $0.confidence > $1.confidence }
                .prefix(30)
                .map { ["label": $0.identifier, "confidence": Double($0.confidence)] as [String: Any] }

            // Separate items, if the detector is in this build. Its failure never loses the labels above.
            var objects: [[String: Any]] = []
            let model = ItemVisionPlugin.loadDetector()
            if let model = model {
                let detect = VNCoreMLRequest(model: model)
                detect.imageCropAndScaleOption = .scaleFill
                if (try? VNImageRequestHandler(data: data, options: [:]).perform([detect])) != nil {
                    // Boxes come back with the origin at the bottom left; flip to top left for the web page.
                    objects = ((detect.results as? [VNRecognizedObjectObservation]) ?? [])
                        .compactMap { obs -> [String: Any]? in
                            guard let top = obs.labels.first, top.confidence >= 0.25 else { return nil }
                            let b = obs.boundingBox
                            return [
                                "label": top.identifier,
                                "confidence": Double(top.confidence),
                                "box": ["x": Double(b.minX), "y": Double(1 - b.maxY), "w": Double(b.width), "h": Double(b.height)],
                            ]
                        }
                    if objects.count > 20 { objects = Array(objects.prefix(20)) }
                }
            }
            // Any separate thing, whatever it is (the detector above only knows 80 kinds): Apple finds where the
            // things are, then names each one from its own part of the photo.
            let regions = ItemVisionPlugin.regions(data: data)
            var result: [String: Any] = ["labels": Array(labels), "objects": objects, "regions": regions, "detector": model != nil]
            // The namer's guess for the whole photo (a photo of one thing).
            if let named = ItemVisionPlugin.nameRegion(handler: VNImageRequestHandler(data: data, options: [:]), box: CGRect(x: 0, y: 0, width: 1, height: 1)) {
                result["namer"] = named
            }
            call.resolve(result)
        }
    }
}

// Free on-phone photo check before a Curbsy photo is uploaded (App Store guideline 1.2): a small explicit-image
// model (NSFWDetector by LOVOO, BSD license, ios-junk-app/models/NSFW.mlmodel) plus Apple's own photo labels,
// so the web page can refuse weapons, drugs and explicit photos. Nothing leaves the phone.
// JS: frontend/src/junk/Safety.js
@objc(PhotoSafetyPlugin)
public class PhotoSafetyPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PhotoSafetyPlugin"
    public let jsName = "PhotoSafety"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "check", returnType: CAPPluginReturnPromise),
    ]

    private static let modelName = "NSFW"
    private static var model: VNCoreMLModel?
    private static var modelTried = false
    private static let lock = NSLock()

    /// Compiles the bundled model once (cached in Application Support) and keeps it loaded.
    private static func loadModel() -> VNCoreMLModel? {
        lock.lock()
        defer { lock.unlock() }
        if modelTried { return model }
        modelTried = true
        guard let source = Bundle.main.url(forResource: modelName, withExtension: "mlmodel", subdirectory: "public/models") else {
            return nil
        }
        do {
            let fm = FileManager.default
            let size = ((try? fm.attributesOfItem(atPath: source.path)[.size]) as? NSNumber)?.intValue ?? 0
            let dir = try fm.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            let compiled = dir.appendingPathComponent("\(modelName)-\(size).mlmodelc")
            if !fm.fileExists(atPath: compiled.path) {
                let temp = try MLModel.compileModel(at: source)
                try? fm.removeItem(at: compiled)
                try fm.moveItem(at: temp, to: compiled)
            }
            model = try VNCoreMLModel(for: MLModel(contentsOf: compiled))
        } catch {
            model = nil
        }
        return model
    }

    @objc func check(_ call: CAPPluginCall) {
        guard let image = call.getString("image") else {
            call.reject("image is required")
            return
        }
        let base64 = image.components(separatedBy: ",").last ?? image
        guard let data = Data(base64Encoded: base64) else {
            call.reject("Couldn't read the photo")
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            // Explicit-image score, 0 (fine) to 1 (explicit); -1 when the model isn't in this build.
            var nsfw: Double = -1
            if let model = PhotoSafetyPlugin.loadModel() {
                let request = VNCoreMLRequest(model: model)
                request.imageCropAndScaleOption = .centerCrop
                if (try? VNImageRequestHandler(data: data, options: [:]).perform([request])) != nil,
                   let results = request.results as? [VNClassificationObservation],
                   let hit = results.first(where: { $0.identifier == "NSFW" }) {
                    nsfw = Double(hit.confidence)
                }
            }
            let classify = VNClassifyImageRequest()
            try? VNImageRequestHandler(data: data, options: [:]).perform([classify])
            let labels = (classify.results ?? [])
                .filter { $0.confidence >= 0.3 }
                .sorted { $0.confidence > $1.confidence }
                .prefix(20)
                .map { ["label": $0.identifier, "confidence": Double($0.confidence)] as [String: Any] }
            call.resolve(["nsfw": nsfw, "labels": Array(labels)])
        }
    }
}

// A lasting id for this iPhone, kept in the keychain so it survives deleting and reinstalling the app. Curbsy
// sends it with each request so a banned person can't come back on the same phone with a new account.
// JS: frontend/src/junk/junkApi.js
@objc(DeviceTrustPlugin)
public class DeviceTrustPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DeviceTrustPlugin"
    public let jsName = "DeviceTrust"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "deviceId", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deviceCheckToken", returnType: CAPPluginReturnPromise),
    ]

    private static let service = "com.hoodleague.junk.device"
    private static let account = "device-id"

    private static func read() -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var out: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &out) == errSecSuccess, let data = out as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    private static func save(_ id: String) {
        let item: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
            kSecValueData as String: Data(id.utf8),
        ]
        SecItemAdd(item as CFDictionary, nil)
    }

    @objc func deviceId(_ call: CAPPluginCall) {
        if let existing = DeviceTrustPlugin.read() {
            call.resolve(["id": existing])
            return
        }
        let fresh = UUID().uuidString.lowercased()
        DeviceTrustPlugin.save(fresh)
        call.resolve(["id": DeviceTrustPlugin.read() ?? fresh])
    }

    // Apple DeviceCheck token: lets the server ask Apple whether this iPhone belongs to a banned account, even after
    // the phone is erased, and proves the request came from Curbsy on a real iPhone. Empty on the simulator.
    @objc func deviceCheckToken(_ call: CAPPluginCall) {
        guard DCDevice.current.isSupported else { call.resolve(["token": ""]); return }
        DCDevice.current.generateToken { data, _ in
            call.resolve(["token": data?.base64EncodedString() ?? ""])
        }
    }
}


// MARK: - Curbsy Plus and tips (StoreKit 2)
// JS: frontend/src/junk/store.js. Every purchase is tagged with the Curbsy account (appAccountToken), and the
// Apple-signed transaction (jws) goes to the server, which checks Apple's signature before unlocking anything.
@objc(StorePlugin)
public class StorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StorePlugin"
    public let jsName = "Store"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "products", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "entitlements", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "manage", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "redeemCode", returnType: CAPPluginReturnPromise),
    ]
    private var updates: Task<Void, Never>?

    override public func load() {
        // Renewals, Ask to Buy approvals and purchases made on another device arrive here.
        updates = Task.detached { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let t) = result { await t.finish() }
                self?.notifyListeners("transaction", data: ["jws": result.jwsRepresentation], retainUntilConsumed: true)
            }
        }
    }

    deinit { updates?.cancel() }

    @objc func products(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        func name(_ period: Product.SubscriptionPeriod) -> String {
            period.unit == .month ? (period.value == 1 ? "month" : "\(period.value) months")
                : period.unit == .year ? "year" : period.unit == .week ? "week" : "day"
        }
        Task {
            do {
                let list = try await Product.products(for: ids)
                var products: [[String: Any]] = []
                for p in list {
                    var out: [String: Any] = ["id": p.id, "title": p.displayName, "description": p.description, "price": p.displayPrice]
                    if let sub = p.subscription {
                        out["period"] = name(sub.subscriptionPeriod)
                        // Introductory offer (e.g. $2.99 first month), only when this Apple ID can still get it.
                        if let intro = sub.introductoryOffer, await sub.isEligibleForIntroOffer {
                            let mode = intro.paymentMode == .freeTrial ? "free" : intro.paymentMode == .payUpFront ? "upfront" : "payAsYouGo"
                            out["intro"] = ["price": intro.displayPrice, "period": name(intro.period), "periods": intro.periodCount, "mode": mode]
                        }
                    }
                    products.append(out)
                }
                call.resolve(["products": products])
            } catch {
                call.reject("The App Store isn't available right now.")
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let account = call.getString("account"), let token = UUID(uuidString: account) else {
            call.reject("Missing product or account.")
            return
        }
        Task {
            do {
                guard let product = try await Product.products(for: [id]).first else {
                    call.reject("That isn't available in the App Store yet.")
                    return
                }
                let result = try await product.purchase(options: [.appAccountToken(token)])
                switch result {
                case .success(let verification):
                    if case .verified(let t) = verification {
                        await t.finish()
                        call.resolve(["status": "purchased", "jws": verification.jwsRepresentation])
                    } else {
                        call.resolve(["status": "failed"])
                    }
                case .userCancelled:
                    call.resolve(["status": "cancelled"])
                case .pending:
                    call.resolve(["status": "pending"])
                @unknown default:
                    call.resolve(["status": "failed"])
                }
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    private static func current() async -> [String] {
        var out: [String] = []
        for await result in Transaction.currentEntitlements {
            if case .verified = result { out.append(result.jwsRepresentation) }
        }
        return out
    }

    @objc func entitlements(_ call: CAPPluginCall) {
        Task { call.resolve(["transactions": await StorePlugin.current()]) }
    }

    @objc func restore(_ call: CAPPluginCall) {
        Task {
            do { try await AppStore.sync() } catch { /* cancelled sign-in: still send what's on the phone */ }
            call.resolve(["transactions": await StorePlugin.current()])
        }
    }

    @objc func manage(_ call: CAPPluginCall) {
        Task { @MainActor in
            if let scene = UIApplication.shared.connectedScenes.first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene
                ?? UIApplication.shared.connectedScenes.first as? UIWindowScene {
                try? await AppStore.showManageSubscriptions(in: scene)
            }
            call.resolve()
        }
    }

    /// Apple's "Redeem code" sheet for promo (offer) codes made in App Store Connect. The redeemed
    /// subscription arrives through Transaction.updates like any other purchase.
    @objc func redeemCode(_ call: CAPPluginCall) {
        Task { @MainActor in
            if #available(iOS 16.0, *) {
                guard let scene = UIApplication.shared.connectedScenes.first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene
                    ?? UIApplication.shared.connectedScenes.first as? UIWindowScene else {
                    call.reject("Couldn't open the App Store sheet.")
                    return
                }
                do { try await AppStore.presentOfferCodeRedeemSheet(in: scene) } catch {
                    call.reject("The App Store isn't available right now.")
                    return
                }
            } else {
                SKPaymentQueue.default().presentCodeRedemptionSheet()
            }
            call.resolve()
        }
    }
}

// MARK: - Notifications (saved searches, messages, pickups, rain)
// AppDelegate hands the device token and notification taps to PushRouter, which passes them to PushPlugin.
final class PushRouter: NSObject, UNUserNotificationCenterDelegate {
    static let shared = PushRouter()
    var pendingPath: String?
    var onOpen: ((String) -> Void)?
    private var waiting: [(Result<String, Error>) -> Void] = []

    func waitForToken(_ done: @escaping (Result<String, Error>) -> Void) { waiting.append(done) }
    func gotToken(_ data: Data) {
        let token = data.map { String(format: "%02x", $0) }.joined()
        let list = waiting; waiting = []
        list.forEach { $0(.success(token)) }
    }
    func failed(_ error: Error) {
        let list = waiting; waiting = []
        list.forEach { $0(.failure(error)) }
    }

    /// The page the app is on now (set by PushPlugin).
    var currentPath: (() -> String?)?

    // Show alerts while the app is open too, except for the chat that's already on screen.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        let path = notification.request.content.userInfo["path"] as? String ?? ""
        DispatchQueue.main.async {
            let reading = path.hasPrefix("/junk/chat/") && path == self.currentPath?()
            completionHandler(reading ? [] : [.banner, .list, .sound])
        }
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        if let path = response.notification.request.content.userInfo["path"] as? String, path.hasPrefix("/junk") {
            if let open = onOpen { open(path) } else { pendingPath = path }
        }
        completionHandler()
    }
}

@objc(PushPlugin)
public class PushPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PushPlugin"
    public let jsName = "Push"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "register", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
    ]

    override public func load() {
        PushRouter.shared.currentPath = { [weak self] in self?.bridge?.webView?.url?.path }
        PushRouter.shared.onOpen = { [weak self] path in
            self?.notifyListeners("open", data: ["path": path], retainUntilConsumed: true)
        }
        if let path = PushRouter.shared.pendingPath {
            PushRouter.shared.pendingPath = nil
            notifyListeners("open", data: ["path": path], retainUntilConsumed: true)
        }
    }

    #if DEBUG
    private let sandbox = true
    #else
    private let sandbox = false
    #endif

    @objc func status(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            let s = settings.authorizationStatus
            call.resolve(["status": s == .authorized || s == .provisional ? "granted" : s == .denied ? "denied" : "ask"])
        }
    }

    /// Asks once for permission, then returns this phone's token for Apple's notification service.
    @objc func register(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            guard granted else {
                call.resolve(["granted": false])
                return
            }
            let sandbox = self.sandbox
            DispatchQueue.main.async {
                PushRouter.shared.waitForToken { result in
                    switch result {
                    case .success(let token): call.resolve(["granted": true, "token": token, "sandbox": sandbox])
                    case .failure(let error): call.reject("Notifications aren't set up for this build: \(error.localizedDescription)")
                    }
                }
                UIApplication.shared.registerForRemoteNotifications()
            }
        }
    }
}

// Curbsy Browse "Show items within": a small Apple Maps picture of the area being searched, with the chosen
// distance drawn as a circle around the person's own spot. Only they see it; nothing is sent anywhere.
// JS: frontend/src/junk/ZoneMap.js (browsers use map tiles there instead).
@objc(ZoneMapPlugin)
public class ZoneMapPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ZoneMapPlugin"
    public let jsName = "ZoneMap"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "snapshot", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pick", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise),
    ]

    /// Curbsy's own page in the Settings app. iOS only asks for location once, so after "Don't Allow"
    /// this is the only way back. JS: openAppSettings in frontend/src/junk/device.js
    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let url = URL(string: UIApplication.openSettingsURLString) else {
                call.reject("Settings can't be opened.")
                return
            }
            UIApplication.shared.open(url, options: [:]) { ok in call.resolve(["opened": ok]) }
        }
    }

    /// The poster's private pickup pin (mode "home") or a public meeting spot (mode "public"), picked on Apple Maps.
    /// Resolves { lat, lng, name }, or {} when cancelled. JS: frontend/src/junk/PinPicker.js
    @objc func pick(_ call: CAPPluginCall) {
        guard let lat = call.getDouble("lat"), let lng = call.getDouble("lng") else {
            call.reject("lat and lng are required")
            return
        }
        let isPublic = call.getString("mode") == "public"
        let name = call.getString("name") ?? ""
        let wide = call.getBool("wide") ?? false
        // "area": someone with location off picking the area Curbsy shows free stuff around.
        let isArea = call.getString("mode") == "area"
        DispatchQueue.main.async {
            let picker = PinPickerViewController(center: CLLocationCoordinate2D(latitude: lat, longitude: lng), isPublic: isPublic, placeName: name, wide: wide, isArea: isArea)
            picker.onFinish = { result in
                if let r = result {
                    call.resolve(["lat": r.coordinate.latitude, "lng": r.coordinate.longitude, "name": r.name])
                } else {
                    call.resolve([:])
                }
            }
            let nav = UINavigationController(rootViewController: picker)
            nav.modalPresentationStyle = .pageSheet
            guard let host = self.bridge?.viewController else {
                call.reject("No screen to show the map on.")
                return
            }
            host.present(nav, animated: true)
        }
    }

    // A snapshotter must stay alive until it finishes.
    private var running: [ObjectIdentifier: MKMapSnapshotter] = [:]

    @objc func snapshot(_ call: CAPPluginCall) {
        guard let lat = call.getDouble("lat"), let lng = call.getDouble("lng"), let km = call.getDouble("km"), km > 0 else {
            call.reject("lat, lng and km are required")
            return
        }
        let width = min(max(call.getDouble("width") ?? 340, 80), 1000)
        let height = min(max(call.getDouble("height") ?? 150, 60), 600)
        let dark = call.getBool("dark") ?? false
        DispatchQueue.main.async {
            let center = CLLocationCoordinate2D(latitude: lat, longitude: lng)
            let meters = km * 1000
            let options = MKMapSnapshotter.Options()
            // The circle fills most of the height, with some map showing around it.
            let tall = meters * 2.6
            options.region = MKCoordinateRegion(center: center, latitudinalMeters: tall, longitudinalMeters: tall * width / height)
            options.size = CGSize(width: width, height: height)
            options.traitCollection = UITraitCollection(traitsFrom: [
                UITraitCollection(displayScale: UIScreen.main.scale),
                UITraitCollection(userInterfaceStyle: dark ? .dark : .light),
            ])
            options.pointOfInterestFilter = .excludingAll
            let snapper = MKMapSnapshotter(options: options)
            let key = ObjectIdentifier(snapper)
            self.running[key] = snapper
            snapper.start(with: .global(qos: .userInitiated)) { snap, error in
                DispatchQueue.main.async { self.running[key] = nil }
                guard let snap = snap else {
                    call.reject(error?.localizedDescription ?? "Couldn't draw the map.")
                    return
                }
                let format = UIGraphicsImageRendererFormat()
                format.scale = snap.image.scale
                let image = UIGraphicsImageRenderer(size: options.size, format: format).image { ctx in
                    snap.image.draw(at: .zero)
                    let c = snap.point(for: center)
                    let north = CLLocationCoordinate2D(latitude: lat + km / 111.32, longitude: lng)
                    let r = abs(c.y - snap.point(for: north).y)
                    let green = dark
                        ? UIColor(red: 0x3f / 255.0, green: 0xbf / 255.0, blue: 0x6c / 255.0, alpha: 1)
                        : UIColor(red: 0x15 / 255.0, green: 0x80 / 255.0, blue: 0x3d / 255.0, alpha: 1)
                    let g = ctx.cgContext
                    let circle = CGRect(x: c.x - r, y: c.y - r, width: r * 2, height: r * 2)
                    g.setFillColor(green.withAlphaComponent(0.14).cgColor)
                    g.fillEllipse(in: circle)
                    g.setStrokeColor(green.cgColor)
                    g.setLineWidth(2)
                    g.strokeEllipse(in: circle.insetBy(dx: 1, dy: 1))
                    // You are here: a dot with a white ring.
                    g.setFillColor(UIColor.white.cgColor)
                    g.fillEllipse(in: CGRect(x: c.x - 7, y: c.y - 7, width: 14, height: 14))
                    g.setFillColor(green.cgColor)
                    g.fillEllipse(in: CGRect(x: c.x - 5, y: c.y - 5, width: 10, height: 10))
                }
                guard let data = image.jpegData(compressionQuality: 0.85) else {
                    call.reject("Couldn't draw the map.")
                    return
                }
                call.resolve(["src": "data:image/jpeg;base64," + data.base64EncodedString()])
            }
        }
    }
}

// The map behind ZoneMapPlugin.pick: drag the map under a fixed pin. In public mode, Apple's place search and
// nearby public places (police stations, libraries, parks, stores) to meet at; moving far from the place you
// picked un-picks it. No street address is ever written out.
final class PinPickerViewController: UIViewController, MKMapViewDelegate, UISearchBarDelegate,
    UITableViewDataSource, UITableViewDelegate, UIAdaptivePresentationControllerDelegate {
    struct Result {
        let coordinate: CLLocationCoordinate2D
        let name: String
    }
    var onFinish: ((Result?) -> Void)?

    private let start: CLLocationCoordinate2D
    private let isPublic: Bool
    // No location to start from (location off): the map starts zoomed out and you search your address or town.
    private let wide: Bool
    private let isArea: Bool
    private var placeName: String
    private var placeCoordinate: CLLocationCoordinate2D?
    private let map = MKMapView()
    private let pin = UIImageView()
    private let searchBar = UISearchBar()
    private let table = UITableView(frame: .zero, style: .plain)
    private let nameLabel = UILabel()
    private let hintLabel = UILabel()
    private let useButton = UIButton(type: .system)
    private var suggestions: [MKMapItem] = []
    private var results: [MKMapItem] = []
    private var searching = false
    private var search: MKLocalSearch?
    private var finished = false
    private static let green = UIColor(red: 0x15 / 255.0, green: 0x80 / 255.0, blue: 0x3d / 255.0, alpha: 1)

    init(center: CLLocationCoordinate2D, isPublic: Bool, placeName: String, wide: Bool = false, isArea: Bool = false) {
        self.start = center
        self.isPublic = isPublic
        self.wide = wide
        self.isArea = isArea
        self.placeName = placeName
        self.placeCoordinate = placeName.isEmpty ? nil : center
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError("not used") }

    private var shown: [MKMapItem] { searching ? results : suggestions }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        title = isPublic ? "Pick a public spot" : isArea ? "Your area" : "Pickup pin"
        navigationItem.leftBarButtonItem = UIBarButtonItem(barButtonSystemItem: .cancel, target: self, action: #selector(cancelTapped))
        navigationController?.presentationController?.delegate = self

        map.delegate = self
        map.showsUserLocation = true
        map.pointOfInterestFilter = isPublic ? .includingAll : .excludingAll
        let meters: CLLocationDistance = wide ? 4_000_000 : isArea ? 4000 : isPublic ? (placeName.isEmpty ? 3000 : 300) : 120
        map.setRegion(MKCoordinateRegion(center: start, latitudinalMeters: meters, longitudinalMeters: meters), animated: false)

        let kind = UISegmentedControl(items: ["Map", "Satellite"])
        kind.selectedSegmentIndex = 0
        kind.addTarget(self, action: #selector(kindChanged(_:)), for: .valueChanged)
        navigationItem.titleView = isPublic || isArea ? nil : kind

        pin.image = UIImage(systemName: "mappin", withConfiguration: UIImage.SymbolConfiguration(pointSize: 40, weight: .semibold))
        pin.tintColor = .systemRed
        pin.translatesAutoresizingMaskIntoConstraints = false

        nameLabel.font = .preferredFont(forTextStyle: .headline)
        nameLabel.numberOfLines = 2
        hintLabel.font = .preferredFont(forTextStyle: .footnote)
        hintLabel.textColor = .secondaryLabel
        hintLabel.numberOfLines = 0
        hintLabel.text = homeHint

        var config = UIButton.Configuration.filled()
        config.title = isArea ? "Use this area" : "Use this spot"
        config.baseBackgroundColor = Self.green
        config.cornerStyle = .large
        config.buttonSize = .large
        useButton.configuration = config
        useButton.addTarget(self, action: #selector(useTapped), for: .touchUpInside)

        let panel = UIStackView(arrangedSubviews: [nameLabel, hintLabel, useButton])
        panel.axis = .vertical
        panel.spacing = 8
        panel.isLayoutMarginsRelativeArrangement = true
        panel.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 12, leading: 16, bottom: 12, trailing: 16)

        let stack = UIStackView()
        stack.axis = .vertical
        stack.translatesAutoresizingMaskIntoConstraints = false
        // Public: search stores, parks, libraries. Home: search an address or town to jump the map there.
        searchBar.placeholder = isPublic ? "Search for a store, park or library" : "Search an address or town"
        searchBar.searchBarStyle = .minimal
        searchBar.delegate = self
        table.dataSource = self
        table.delegate = self
        table.keyboardDismissMode = .onDrag
        table.heightAnchor.constraint(equalToConstant: 220).isActive = true
        table.isHidden = !isPublic || !placeName.isEmpty
        stack.addArrangedSubview(searchBar)
        stack.addArrangedSubview(table)
        stack.addArrangedSubview(map)
        stack.addArrangedSubview(panel)
        view.addSubview(stack)
        map.addSubview(pin)
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            stack.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            stack.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            stack.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            pin.centerXAnchor.constraint(equalTo: map.centerXAnchor),
            pin.bottomAnchor.constraint(equalTo: map.centerYAnchor),
        ])
        updatePanel()
        if isPublic && !wide { loadSuggestions() }
        if wide { DispatchQueue.main.async { self.searchBar.becomeFirstResponder() } }
    }

    private var homeHint: String {
        if isPublic { return "Pick somewhere busy and well lit. Only the person on the way gets directions here." }
        if isArea { return "Search your town or drag the map. Curbsy shows free stuff around this spot, and nobody else sees it." }
        if zoomedOut { return "Search your address or town above, or zoom in, then drag the map so the pin sits where the item will be." }
        return "Drag the map so the pin sits where the item will be, like the curb or the end of the driveway. Only the person on the way gets directions here, never your address."
    }

    // Too far out to be a real spot (so nobody posts from the middle of the country by accident).
    private var zoomedOut: Bool { map.region.span.latitudeDelta > (isArea ? 0.6 : 0.08) }

    private func loadSuggestions() {
        let request = MKLocalPointsOfInterestRequest(center: start, radius: 8000)
        request.pointOfInterestFilter = MKPointOfInterestFilter(including: [.police, .library, .park, .store, .foodMarket, .fireStation])
        let s = MKLocalSearch(request: request)
        s.start { [weak self] response, _ in
            guard let self = self, let items = response?.mapItems else { return }
            self.suggestions = self.byDistance(items)
            if !self.searching { self.table.reloadData() }
        }
    }

    private func byDistance(_ items: [MKMapItem]) -> [MKMapItem] {
        let here = CLLocation(latitude: start.latitude, longitude: start.longitude)
        return Array(items.filter { ($0.name ?? "").count > 1 }
            .sorted { a, b in
                let ca = a.placemark.coordinate, cb = b.placemark.coordinate
                return here.distance(from: CLLocation(latitude: ca.latitude, longitude: ca.longitude))
                    < here.distance(from: CLLocation(latitude: cb.latitude, longitude: cb.longitude))
            }
            .prefix(25))
    }

    private func updatePanel() {
        if isPublic {
            nameLabel.text = placeName.isEmpty ? "Pick a place from the list" : placeName
            nameLabel.textColor = placeName.isEmpty ? .secondaryLabel : .label
        } else {
            nameLabel.isHidden = true
        }
        hintLabel.text = homeHint
        useButton.isEnabled = isPublic ? !placeName.isEmpty : !zoomedOut
    }

    // MARK: Search

    func searchBarTextDidBeginEditing(_ searchBar: UISearchBar) {
        table.isHidden = !isPublic && results.isEmpty
    }

    func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) {
        if searchText.trimmingCharacters(in: .whitespaces).isEmpty {
            searching = false
            results = []
            if !isPublic { table.isHidden = true }
            table.reloadData()
        }
    }

    func searchBarSearchButtonClicked(_ searchBar: UISearchBar) {
        guard let text = searchBar.text?.trimmingCharacters(in: .whitespaces), !text.isEmpty else { return }
        searchBar.resignFirstResponder()
        let request = MKLocalSearch.Request()
        request.naturalLanguageQuery = text
        request.resultTypes = isPublic ? .pointOfInterest : [.address, .pointOfInterest]
        if !wide { request.region = MKCoordinateRegion(center: start, latitudinalMeters: 30000, longitudinalMeters: 30000) }
        search?.cancel()
        let s = MKLocalSearch(request: request)
        search = s
        s.start { [weak self] response, _ in
            guard let self = self else { return }
            self.searching = true
            let items = response?.mapItems ?? []
            self.results = self.wide ? Array(items.filter { ($0.name ?? "").count > 1 }.prefix(25)) : self.byDistance(items)
            self.table.isHidden = false
            self.table.reloadData()
        }
    }

    func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { shown.count }

    func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let cell = UITableViewCell(style: .subtitle, reuseIdentifier: nil)
        let item = shown[indexPath.row]
        cell.textLabel?.text = item.name
        let c = item.placemark.coordinate
        let miles = CLLocation(latitude: start.latitude, longitude: start.longitude)
            .distance(from: CLLocation(latitude: c.latitude, longitude: c.longitude)) / 1609.344
        let place = [item.placemark.locality, item.placemark.administrativeArea].compactMap { $0 }.joined(separator: ", ")
        cell.detailTextLabel?.text = wide
            ? place
            : [String(format: "%.1f mi", miles), isPublic ? item.placemark.thoroughfare : place].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " · ")
        cell.detailTextLabel?.textColor = .secondaryLabel
        return cell
    }

    func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        tableView.deselectRow(at: indexPath, animated: true)
        let item = shown[indexPath.row]
        let c = item.placemark.coordinate
        searchBar.resignFirstResponder()
        table.isHidden = true
        if !isPublic {
            // A street address lands right on it; a town shows the town so you can drag to your street.
            let exact = item.placemark.thoroughfare != nil && !isArea
            let meters: CLLocationDistance = exact ? 150 : 4000
            map.setRegion(MKCoordinateRegion(center: c, latitudinalMeters: meters, longitudinalMeters: meters), animated: true)
            return
        }
        placeName = String((item.name ?? "").prefix(80))
        placeCoordinate = c
        map.setRegion(MKCoordinateRegion(center: c, latitudinalMeters: 250, longitudinalMeters: 250), animated: true)
        updatePanel()
    }

    // MARK: Map

    func mapView(_ mapView: MKMapView, regionDidChangeAnimated animated: Bool) {
        if !isPublic { updatePanel(); return }
        guard let p = placeCoordinate else { return }
        let moved = CLLocation(latitude: p.latitude, longitude: p.longitude)
            .distance(from: CLLocation(latitude: mapView.centerCoordinate.latitude, longitude: mapView.centerCoordinate.longitude))
        if moved > 300 {
            placeName = ""
            placeCoordinate = nil
            updatePanel()
        }
    }

    @objc private func kindChanged(_ control: UISegmentedControl) {
        map.mapType = control.selectedSegmentIndex == 1 ? .hybrid : .standard
    }

    // MARK: Done

    @objc private func useTapped() {
        let c = map.centerCoordinate
        finish(Result(coordinate: c, name: isPublic ? placeName : ""))
    }

    @objc private func cancelTapped() { finish(nil) }

    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        if !finished {
            finished = true
            onFinish?(nil)
        }
    }

    private func finish(_ result: Result?) {
        guard !finished else { return }
        finished = true
        onFinish?(result)
        dismiss(animated: true)
    }
}
