import AuthenticationServices
import Capacitor
import CryptoKit
import UIKit

// Shows Apple's sign-in sheet and gives the page Apple's signed token, which weltzcraft.com checks
// (see /api/midnight/login in weltzcraft-site/_worker.js). It asks for no name and no email on purpose.
// JS: midnight-again/src/account.js
@objc(AppleLoginPlugin)
public class AppleLoginPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "AppleLoginPlugin"
    public let jsName = "AppleLogin"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise)]
    private var waiting: CAPPluginCall?
    private var sheet: ASAuthorizationController?

    /// `nonce` is a random string from the page. Apple signs its SHA-256, so an old token can't be used again.
    @objc func signIn(_ call: CAPPluginCall) {
        guard let nonce = call.getString("nonce"), !nonce.isEmpty else {
            call.reject("A nonce is needed.")
            return
        }
        DispatchQueue.main.async {
            if self.waiting != nil {
                call.reject("The sign-in sheet is already open.", "CANCELLED")
                return
            }
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = []
            request.nonce = SHA256.hash(data: Data(nonce.utf8)).map { String(format: "%02x", $0) }.joined()
            let sheet = ASAuthorizationController(authorizationRequests: [request])
            sheet.delegate = self
            sheet.presentationContextProvider = self
            self.waiting = call
            self.sheet = sheet
            sheet.performRequests()
        }
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        defer { waiting = nil; sheet = nil }
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let data = credential.identityToken, let token = String(data: data, encoding: .utf8) else {
            waiting?.reject("Apple didn't send a sign-in token.")
            return
        }
        waiting?.resolve(["token": token])
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        defer { waiting = nil; sheet = nil }
        if let error = error as? ASAuthorizationError, error.code == .canceled {
            waiting?.reject("Sign-in was cancelled.", "CANCELLED")
        } else {
            waiting?.reject(error.localizedDescription)
        }
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return bridge?.webView?.window ?? ASPresentationAnchor()
    }
}
