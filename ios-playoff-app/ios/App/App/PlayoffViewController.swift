import UIKit
import Capacitor
import AuthenticationServices
import UserNotifications
import ActivityKit
import StoreKit

// Fantasy Playoff Showdown: registers the app's own native plugins with the web view.
class PlayoffViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(AuthSessionPlugin())
        bridge?.registerPluginInstance(PushPlugin())
        bridge?.registerPluginInstance(ShowdownHapticsPlugin())
        bridge?.registerPluginInstance(DraftCardPlugin())
        bridge?.registerPluginInstance(StorePlugin())
        // Capacitor's bridge makes itself the notification delegate when it starts, which hid alerts while the app was
        // open and ignored alert taps. Take it back so PushRouter shows the banner and opens the right page.
        UNUserNotificationCenter.current().delegate = PushRouter.shared
        // Feels like an app, not a web page: no rubber-band zoom, no link previews on long press.
        webView?.allowsLinkPreview = false
        webView?.scrollView.pinchGestureRecognizer?.isEnabled = false
    }
}

// MARK: - Haptics
// Taps you can feel: tab switches, your pick landing, "you're on the clock".
// JS: frontend/src/playoffapp/native.js
@objc(ShowdownHapticsPlugin)
public class ShowdownHapticsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ShowdownHapticsPlugin"
    public let jsName = "Haptics"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "tap", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "appearance", returnType: CAPPluginReturnPromise),
    ]

    /// style: light | dark | auto. Sets the whole app's look so the status bar matches the page.
    @objc func appearance(_ call: CAPPluginCall) {
        let style = call.getString("style") ?? "auto"
        DispatchQueue.main.async {
            let ui: UIUserInterfaceStyle = style == "light" ? .light : style == "dark" ? .dark : .unspecified
            self.bridge?.viewController?.view.window?.overrideUserInterfaceStyle = ui
            call.resolve()
        }
    }

    /// style: light | medium | heavy | success | warning | error | select
    @objc func tap(_ call: CAPPluginCall) {
        let style = call.getString("style") ?? "light"
        DispatchQueue.main.async {
            switch style {
            case "success", "warning", "error":
                let g = UINotificationFeedbackGenerator()
                g.notificationOccurred(style == "success" ? .success : style == "warning" ? .warning : .error)
            case "select":
                UISelectionFeedbackGenerator().selectionChanged()
            default:
                let g = UIImpactFeedbackGenerator(style: style == "heavy" ? .heavy : style == "medium" ? .medium : .light)
                g.impactOccurred()
            }
            call.resolve()
        }
    }
}

// Opens Google sign-in in Apple's sign-in sheet and hands the result back to the app
// (Google refuses sign-in inside app web views, and a plain Safari hand-off never comes back).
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
    private var session: ASWebAuthenticationSession?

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

// MARK: - Draft alerts
// AppDelegate hands the device token and notification taps to PushRouter, which passes them to PushPlugin.
// JS: frontend/src/playoffapp/native.js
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

    // Show alerts while the app is open too.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .list, .sound])
    }

    /// showdown://playoffs/join/CODE/TOKEN (a team invite link) opens /playoffs/join/CODE/TOKEN, the same way an alert tap does.
    func openLink(_ url: URL) {
        guard url.scheme?.lowercased() == "showdown", let host = url.host, host.lowercased() == "playoffs" else { return }
        let rest = url.path.split(separator: "/").map(String.init)
        guard rest.allSatisfy({ $0.range(of: "^[A-Za-z0-9-]{1,40}$", options: .regularExpression) != nil }) else { return }
        let path = "/playoffs" + (rest.isEmpty ? "" : "/" + rest.joined(separator: "/"))
        if let open = onOpen { open(path) } else { pendingPath = path }
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        if let path = response.notification.request.content.userInfo["path"] as? String, path.hasPrefix("/"), !path.hasPrefix("//") {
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
                    case .failure(let error): call.reject("Alerts aren't set up for this build: \(error.localizedDescription)")
                    }
                }
                UIApplication.shared.registerForRemoteNotifications()
            }
        }
    }
}

// MARK: - Draft card (Live Activity)
// The Lock Screen / Dynamic Island card during a live draft: who's on the clock, the pick clock, your next pick.
// The page starts and updates it while the app is open; Apple push updates from the server keep it current
// when the app is closed (the token is passed back to the page, which saves it with the API).
// JS: frontend/src/playoffapp/native.js (draftCard*)
@objc(DraftCardPlugin)
public class DraftCardPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DraftCardPlugin"
    public let jsName = "DraftCard"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "end", returnType: CAPPluginReturnPromise),
    ]

    #if DEBUG
    private let sandbox = true
    #else
    private let sandbox = false
    #endif

    private func state(_ call: CAPPluginCall) -> Any? {
        guard #available(iOS 16.2, *), let s = call.getObject("state") else { return nil }
        return DraftActivityAttributes.ContentState(
            onClock: s["onClock"] as? String ?? "",
            isMe: s["isMe"] as? Bool ?? false,
            pick: s["pick"] as? Int ?? 0,
            total: s["total"] as? Int ?? 0,
            round: s["round"] as? Int ?? 1,
            picksUntilMe: s["picksUntilMe"] as? Int ?? -1,
            endsAt: s["endsAt"] as? Double,
            lastPick: s["lastPick"] as? String ?? "",
            paused: s["paused"] as? Bool ?? false,
            done: s["done"] as? Bool ?? false,
            style: s["style"] as? String)
    }

    @available(iOS 16.2, *)
    private func activity(_ leagueId: String) -> Activity<DraftActivityAttributes>? {
        Activity<DraftActivityAttributes>.activities.first { $0.attributes.leagueId == leagueId }
    }

    /// Starts the card for this league (or updates the one already showing). Resolves { started }.
    @objc func start(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else { call.resolve(["started": false, "reason": "old-ios"]); return }
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { call.resolve(["started": false, "reason": "off"]); return }
        guard let leagueId = call.getString("leagueId"), let st = state(call) as? DraftActivityAttributes.ContentState else {
            call.resolve(["started": false, "reason": "bad-state"]); return
        }
        let content = ActivityContent(state: st, staleDate: nil)
        if let running = activity(leagueId) {
            Task { await running.update(content); call.resolve(["started": true]) }
            return
        }
        let attrs = DraftActivityAttributes(leagueId: leagueId, leagueName: call.getString("leagueName") ?? "Playoff draft",
                                            myTeam: call.getString("myTeam") ?? "")
        do {
            let a = try Activity.request(attributes: attrs, content: content, pushType: .token)
            let sandbox = self.sandbox
            Task { [weak self] in
                for await data in a.pushTokenUpdates {
                    let token = data.map { String(format: "%02x", $0) }.joined()
                    self?.notifyListeners("token", data: ["leagueId": leagueId, "token": token, "sandbox": sandbox], retainUntilConsumed: true)
                }
            }
            call.resolve(["started": true])
        } catch {
            call.resolve(["started": false, "reason": "\(error)"])
        }
    }

    @objc func update(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let leagueId = call.getString("leagueId"),
              let st = state(call) as? DraftActivityAttributes.ContentState, let a = activity(leagueId) else {
            call.resolve(); return
        }
        Task { await a.update(ActivityContent(state: st, staleDate: nil)); call.resolve() }
    }

    @objc func end(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let leagueId = call.getString("leagueId"), let a = activity(leagueId) else {
            call.resolve(); return
        }
        let st = (state(call) as? DraftActivityAttributes.ContentState) ?? a.content.state
        Task { await a.end(ActivityContent(state: st, staleDate: nil), dismissalPolicy: .after(Date().addingTimeInterval(15 * 60))); call.resolve() }
    }
}

// MARK: - League Pass and team packs (App Store purchases)
// A purchase stays open (unfinished) until the page says the server saved it (`finish`), so one made with a bad
// connection, or while the app was being closed, is sent again the next time the app opens.
// JS: frontend/src/components/extras/store.js
@objc(StorePlugin)
public class StorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StorePlugin"
    public let jsName = "Store"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "products", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pending", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
    ]
    private var updates: Task<Void, Never>?

    override public func load() {
        // Ask to Buy approvals and purchases made on another device arrive here.
        updates = Task.detached { [weak self] in
            for await result in Transaction.updates {
                guard case .verified = result else { continue }
                self?.notifyListeners("transaction", data: ["jws": result.jwsRepresentation], retainUntilConsumed: true)
            }
        }
    }

    deinit { updates?.cancel() }

    @objc func products(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task {
            do {
                let list = try await Product.products(for: ids)
                call.resolve(["products": list.map { ["id": $0.id, "title": $0.displayName, "description": $0.description, "price": $0.displayPrice] }])
            } catch {
                call.reject("The App Store isn't available right now.")
            }
        }
    }

    /// `account` is the signed-in person's id (a UUID). Resolves { status: purchased | cancelled | pending | failed, jws? }.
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
                switch try await product.purchase(options: [.appAccountToken(token)]) {
                case .success(let result):
                    if case .verified = result {
                        call.resolve(["status": "purchased", "jws": result.jwsRepresentation])
                    } else {
                        call.resolve(["status": "failed"])
                    }
                case .userCancelled: call.resolve(["status": "cancelled"])
                case .pending: call.resolve(["status": "pending"])
                @unknown default: call.resolve(["status": "failed"])
                }
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    /// Closes the transactions the server has saved. ids: Apple transaction ids, as text.
    @objc func finish(_ call: CAPPluginCall) {
        let ids = Set(call.getArray("ids", String.self) ?? [])
        Task {
            for await result in Transaction.unfinished {
                if case .verified(let t) = result, ids.contains(String(t.id)) { await t.finish() }
            }
            call.resolve()
        }
    }

    private static func unfinished() async -> [String] {
        var out: [String] = []
        for await result in Transaction.unfinished {
            if case .verified = result { out.append(result.jwsRepresentation) }
        }
        return out
    }

    /// Purchases the server hasn't confirmed yet.
    @objc func pending(_ call: CAPPluginCall) {
        Task { call.resolve(["transactions": await StorePlugin.unfinished()]) }
    }

    /// Team packs this Apple ID owns, plus anything not confirmed yet.
    @objc func restore(_ call: CAPPluginCall) {
        Task {
            do { try await AppStore.sync() } catch { /* cancelled sign-in: still send what's on the phone */ }
            var out: [String] = []
            for await result in Transaction.currentEntitlements {
                if case .verified = result { out.append(result.jwsRepresentation) }
            }
            for jws in await StorePlugin.unfinished() where !out.contains(jws) { out.append(jws) }
            call.resolve(["transactions": out])
        }
    }
}
