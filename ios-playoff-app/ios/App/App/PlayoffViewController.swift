import UIKit
import Capacitor
import AuthenticationServices
import UserNotifications

// Fantasy Playoff Showdown: registers the app's own native plugins with the web view.
class PlayoffViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(AuthSessionPlugin())
        bridge?.registerPluginInstance(PushPlugin())
        bridge?.registerPluginInstance(ShowdownHapticsPlugin())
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
