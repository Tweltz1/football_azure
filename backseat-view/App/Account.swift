import AuthenticationServices
import CryptoKit
import Foundation
import Security
import SwiftUI

/// Optional sign-in (Apple or Google) that backs up the sleep log and settings, so a new or reset phone
/// gets them back. Monitoring never needs an account. Clips, photos and the baby's picture and sound are
/// never uploaded. Accounts are the studio's shared Supabase sign-in (the same project as the relay);
/// the backup is one row per account, read and written only through the API (supabase/functions/api).
@MainActor
final class StorkAccount: NSObject, ObservableObject {
    static let shared = StorkAccount()

    @Published private(set) var email: String?
    @Published private(set) var name: String?
    @Published private(set) var provider: String?
    @Published private(set) var lastBackup: Date?
    @Published private(set) var busy = false
    @Published var message: String?

    var signedIn: Bool { session != nil }
    static var available: Bool { base != nil && key != nil }

    private struct Session: Codable {
        var access: String
        var refresh: String
        var expires: Date
        var email: String?
        var provider: String
        var name: String?
    }

    private var session: Session? {
        didSet {
            Keychain.save(session.flatMap { try? JSONEncoder().encode($0) }, as: "storkSession")
            showSession()
        }
    }

    /// Copies who is signed in to the published values. Also called from init, where didSet doesn't run
    /// (that's why a reopened app showed "with your account" instead of the email).
    private func showSession() {
        email = session?.email
        name = session?.name
        provider = session?.provider
    }

    /// What follows "Signed in as": the person's name, else their email, else which account.
    /// Apple's "Hide My Email" relay address means nothing to the person, so it's skipped.
    var signedInAs: String {
        if let name, !name.isEmpty { return name }
        if let email, !email.isEmpty, !email.lowercased().hasSuffix("privaterelay.appleid.com") { return email }
        switch provider {
        case "Apple": return "your Apple Account"
        case "Google": return "your Google account"
        default: return email ?? "your account"
        }
    }
    private var appleNonce: String?
    private var appleDone: ((Result<ASAuthorizationAppleIDCredential, Error>) -> Void)?
    private var webSession: ASWebAuthenticationSession?
    private var backupTask: Task<Void, Never>?

    /// The shared Supabase project, from the relay address filled in at build time (backseat-view.yml).
    private static var base: URL? {
        guard let relay = Bundle.main.object(forInfoDictionaryKey: "StorkRelayURL") as? String,
              var parts = URLComponents(string: relay) else { return nil }
        parts.scheme = "https"
        parts.path = ""
        parts.query = nil
        return parts.url
    }
    private static var key: String? {
        let key = Bundle.main.object(forInfoDictionaryKey: "StorkRelayKey") as? String
        return key?.isEmpty == false ? key : nil
    }

    override init() {
        super.init()
        if let data = Keychain.load("storkSession"), let saved = try? JSONDecoder().decode(Session.self, from: data) {
            session = saved
            showSession()
        }
        #if DEBUG || targetEnvironment(simulator)
        // Screenshot runs can show a signed-in account with -demoAccount "Name" (simulator only, never sent anywhere).
        if let demo = UserDefaults.standard.string(forKey: "demoAccount") {
            session = Session(access: "", refresh: "", expires: .distantFuture, email: nil, provider: "Apple", name: demo.isEmpty ? nil : demo)
            showSession()
            lastBackup = Date().addingTimeInterval(-3 * 60)
            return
        }
        #endif
        lastBackup = UserDefaults.standard.object(forKey: "accountLastBackup") as? Date
    }

    // MARK: Sign in

    /// Called from SignInWithAppleButton's request closure.
    func prepare(_ request: ASAuthorizationAppleIDRequest) {
        let raw = (0..<32).map { _ in String(format: "%02x", UInt8.random(in: 0...255)) }.joined()
        appleNonce = raw
        request.requestedScopes = [.fullName, .email]
        request.nonce = SHA256.hash(data: Data(raw.utf8)).map { String(format: "%02x", $0) }.joined()
    }

    /// Called from SignInWithAppleButton's completion closure.
    func finishApple(_ result: Result<ASAuthorization, Error>) {
        switch result {
        case .failure(let error):
            if (error as? ASAuthorizationError)?.code != .canceled { message = "Couldn't sign in with Apple. \(error.localizedDescription)" }
        case .success(let auth):
            guard let cred = auth.credential as? ASAuthorizationAppleIDCredential,
                  let tokenData = cred.identityToken, let token = String(data: tokenData, encoding: .utf8),
                  let nonce = appleNonce else { message = "Apple didn't send a sign-in token."; return }
            // Apple only shares the name the first time someone signs in to the app, so save it to the account.
            let given = cred.fullName.map { PersonNameComponentsFormatter.localizedString(from: $0, style: .default) }
            Task { await run {
                let json = try await self.auth("token?grant_type=id_token", ["provider": "apple", "id_token": token, "nonce": nonce])
                try self.adopt(json, provider: "Apple")
                if let given, !given.trimmingCharacters(in: .whitespaces).isEmpty {
                    self.session?.name = given
                    await self.saveName(given)
                } else {
                    await self.refreshProfile()
                }
                await self.afterSignIn()
            } }
        }
    }

    /// The Google web client Supabase uses (public: it's in every Google sign-in link).
    private static let googleClientID = "702751253649-jb32iprmrugdkg2b3qclkoc0atkb5jvd.apps.googleusercontent.com"

    /// True once hood-league.com/auth/google-config.json says Google sign-in goes straight through hood-league.com.
    private static func googleDirectOn() async -> Bool {
        guard let url = URL(string: "https://hood-league.com/auth/google-config.json") else { return false }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 3)
        request.httpMethod = "GET"
        guard let (data, response) = try? await URLSession.shared.data(for: request),
              (response as? HTTPURLResponse)?.statusCode == 200,
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return false }
        return json["direct"] as? Bool == true
    }

    func signInWithGoogle() {
        Task { @MainActor in
            if await Self.googleDirectOn() { self.signInWithGoogleDirect() } else { self.signInWithGoogleViaSupabase() }
        }
    }

    /// Google's own page, coming back through weltzcraft.com/auth/google, so Google's chooser says
    /// "to continue to weltzcraft.com" instead of the database's supabase.co address. Supabase then trades
    /// Google's ID token for a session (same as Sign in with Apple).
    private func signInWithGoogleDirect() {
        let raw = (0..<32).map { _ in String(format: "%02x", UInt8.random(in: 0...255)) }.joined()
        let state = "sv." + (0..<16).map { _ in String(format: "%02x", UInt8.random(in: 0...255)) }.joined()
        var parts = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")
        parts?.queryItems = [
            URLQueryItem(name: "client_id", value: Self.googleClientID),
            URLQueryItem(name: "redirect_uri", value: "https://weltzcraft.com/auth/google"),
            URLQueryItem(name: "response_type", value: "id_token"),
            URLQueryItem(name: "scope", value: "openid email profile"),
            URLQueryItem(name: "nonce", value: SHA256.hash(data: Data(raw.utf8)).map { String(format: "%02x", $0) }.joined()),
            URLQueryItem(name: "state", value: state),
            URLQueryItem(name: "prompt", value: "select_account"),
        ]
        guard let url = parts?.url else { return }
        let web = ASWebAuthenticationSession(url: url, callbackURLScheme: "storkview") { [weak self] callback, error in
            Task { @MainActor in
                guard let self else { return }
                self.webSession = nil
                guard let callback else {
                    if (error as? ASWebAuthenticationSessionError)?.code != .canceledLogin {
                        self.message = "Couldn't sign in with Google. \(error?.localizedDescription ?? "")"
                    }
                    return
                }
                var fields: [String: String] = [:]
                for part in (callback.fragment ?? callback.query ?? "").split(separator: "&") {
                    let pair = part.split(separator: "=", maxSplits: 1).map { String($0).removingPercentEncoding ?? String($0) }
                    if pair.count == 2 { fields[pair[0]] = pair[1] }
                }
                if fields["error"] == "access_denied" { return }
                guard let token = fields["id_token"], fields["state"] == state else {
                    self.message = "Google sign-in didn't finish. \(fields["error_description"]?.replacingOccurrences(of: "+", with: " ") ?? fields["error"] ?? "")"
                    return
                }
                await self.run {
                    let json = try await self.auth("token?grant_type=id_token", ["provider": "google", "id_token": token, "nonce": raw])
                    try self.adopt(json, provider: "Google")
                    await self.refreshProfile()
                    await self.afterSignIn()
                }
            }
        }
        web.presentationContextProvider = self
        web.prefersEphemeralWebBrowserSession = false
        webSession = web
        if !web.start() { webSession = nil; message = "Couldn't open Google sign-in." }
    }

    private func signInWithGoogleViaSupabase() {
        guard let base = Self.base, var parts = URLComponents(url: base.appendingPathComponent("auth/v1/authorize"), resolvingAgainstBaseURL: false) else { return }
        parts.queryItems = [
            URLQueryItem(name: "provider", value: "google"),
            URLQueryItem(name: "redirect_to", value: "storkview://auth"),
            URLQueryItem(name: "prompt", value: "select_account"),
        ]
        guard let url = parts.url else { return }
        let web = ASWebAuthenticationSession(url: url, callbackURLScheme: "storkview") { [weak self] callback, error in
            Task { @MainActor in
                guard let self else { return }
                self.webSession = nil
                guard let callback else {
                    if (error as? ASWebAuthenticationSessionError)?.code != .canceledLogin {
                        self.message = "Couldn't sign in with Google. \(error?.localizedDescription ?? "")"
                    }
                    return
                }
                // Supabase sends the tokens back after the # (or an error).
                var fields: [String: String] = [:]
                for part in (callback.fragment ?? callback.query ?? "").split(separator: "&") {
                    let pair = part.split(separator: "=", maxSplits: 1).map { String($0).removingPercentEncoding ?? String($0) }
                    if pair.count == 2 { fields[pair[0]] = pair[1] }
                }
                guard let access = fields["access_token"], let refresh = fields["refresh_token"] else {
                    self.message = "Google sign-in didn't finish. \(fields["error_description"]?.replacingOccurrences(of: "+", with: " ") ?? "")"
                    return
                }
                await self.run {
                    let expires = Double(fields["expires_in"] ?? "") ?? 3600
                    self.session = Session(access: access, refresh: refresh, expires: Date().addingTimeInterval(expires - 60),
                                           email: Self.email(fromJWT: access), provider: "Google")
                    await self.refreshProfile()
                    await self.afterSignIn()
                }
            }
        }
        web.presentationContextProvider = self
        web.prefersEphemeralWebBrowserSession = false
        webSession = web
        if !web.start() { webSession = nil; message = "Couldn't open Google sign-in." }
    }

    /// After signing in: bring back an earlier backup (a new or reset phone), then back up this phone.
    private func afterSignIn() async {
        do {
            if let saved = try await api("GET", "stork/backup")["data"] as? [String: Any] {
                StorkBackup.restore(saved)
                message = "Signed in. Your sleep log and settings are back."
            } else {
                message = "Signed in. Your sleep log and settings are backed up."
            }
            try await uploadNow()
        } catch {
            message = "Signed in, but the backup didn't finish. It will try again later."
        }
    }

    func signOut() {
        session = nil
        lastBackup = nil
        UserDefaults.standard.removeObject(forKey: "accountLastBackup")
        message = "Signed out. Everything stays on this phone."
    }

    /// The sign-in is shared with Hood League, Weltzcraft Games, Curbsy and Fantasy Playoff Showdown.
    /// everything: every app's data and the sign-in (App Store rule 5.1.1(v)). Otherwise only the Stork View backup;
    /// the sign-in stays for the other apps. Either way this phone keeps its own copy and signs out here.
    func deleteAccount(everything: Bool) {
        Task { await run {
            _ = try await self.api("DELETE", everything ? "me/account" : "me/apps/stork")
            self.session = nil
            self.lastBackup = nil
            UserDefaults.standard.removeObject(forKey: "accountLastBackup")
            self.message = everything
                ? "Your account and its data in every app are deleted. Everything on this phone stays."
                : "Your Stork View backup is deleted and you're signed out here. Everything on this phone stays."
        } }
    }

    // MARK: Backup

    /// Backs up a little after something changes (a new sleep log entry, a settings change).
    func backupSoon(after seconds: Double = 20) {
        guard signedIn else { return }
        backupTask?.cancel()
        backupTask = Task {
            if seconds > 0 { try? await Task.sleep(for: .seconds(seconds)) }
            guard !Task.isCancelled else { return }
            try? await uploadNow()
        }
    }

    func backupNow() {
        Task { await run {
            try await self.uploadNow()
            self.message = "Backed up."
        } }
    }

    private func uploadNow() async throws {
        // Another signed-in phone may have backed up entries this phone doesn't have: keep them too.
        if let saved = try await api("GET", "stork/backup")["data"] as? [String: Any] { StorkBackup.mergeLog(saved) }
        _ = try await api("POST", "stork/backup", ["data": StorkBackup.make()])
        lastBackup = Date()
        UserDefaults.standard.set(lastBackup, forKey: "accountLastBackup")
    }

    // MARK: Network

    private func run(_ work: @escaping () async throws -> Void) async {
        busy = true
        defer { busy = false }
        do { try await work() } catch { message = (error as? AccountError)?.text ?? "Something went wrong. Check your connection and try again." }
    }

    private struct AccountError: Error { let text: String }

    private func adopt(_ json: [String: Any], provider: String) throws {
        guard let access = json["access_token"] as? String, let refresh = json["refresh_token"] as? String else {
            throw AccountError(text: (json["error_description"] as? String) ?? (json["msg"] as? String) ?? "Sign-in didn't finish.")
        }
        let expires = (json["expires_in"] as? Double) ?? 3600
        let user = json["user"] as? [String: Any]
        session = Session(access: access, refresh: refresh, expires: Date().addingTimeInterval(expires - 60),
                          email: (user?["email"] as? String) ?? Self.email(fromJWT: access), provider: provider,
                          name: Self.name(from: user))
    }

    private static func name(from user: [String: Any]?) -> String? {
        let meta = user?["user_metadata"] as? [String: Any]
        for key in ["full_name", "name"] {
            if let value = (meta?[key] as? String)?.trimmingCharacters(in: .whitespaces), !value.isEmpty { return value }
        }
        return nil
    }

    /// Fills in the name and email from the account (for phones signed in before names were shown,
    /// and for Google, whose name comes in the account details). Quiet if it fails.
    func refreshProfile() async {
        guard signedIn, let user = try? await userRequest("GET") else { return }
        if let name = Self.name(from: user) { session?.name = name }
        if let email = user["email"] as? String, !email.isEmpty { session?.email = email }
    }

    /// Keeps the Apple name on the account, so another phone signing in shows it too. Quiet if it fails.
    private func saveName(_ name: String) async {
        _ = try? await userRequest("PUT", ["data": ["full_name": name]])
    }

    private func userRequest(_ method: String, _ body: [String: Any]? = nil) async throws -> [String: Any] {
        guard let base = Self.base, let key = Self.key, let url = URL(string: "auth/v1/user", relativeTo: base) else {
            throw AccountError(text: "Sign-in isn't available in this version.")
        }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.setValue(key, forHTTPHeaderField: "apikey")
        request.setValue("Bearer " + (try await freshToken()), forHTTPHeaderField: "Authorization")
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
        }
        let (data, response) = try await URLSession.shared.data(for: request)
        guard ((response as? HTTPURLResponse)?.statusCode ?? 0) < 300 else { throw AccountError(text: "") }
        return (try? JSONSerialization.jsonObject(with: data) as? [String: Any]) ?? [:]
    }

    private func auth(_ path: String, _ body: [String: Any]) async throws -> [String: Any] {
        guard let base = Self.base, let key = Self.key, let url = URL(string: "auth/v1/" + path, relativeTo: base) else {
            throw AccountError(text: "Sign-in isn't available in this version.")
        }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue(key, forHTTPHeaderField: "apikey")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, _) = try await URLSession.shared.data(for: request)
        return (try? JSONSerialization.jsonObject(with: data) as? [String: Any]) ?? [:]
    }

    private func freshToken() async throws -> String {
        guard var current = session else { throw AccountError(text: "Sign in first.") }
        if current.expires > Date() { return current.access }
        let json = try await auth("token?grant_type=refresh_token", ["refresh_token": current.refresh])
        guard let access = json["access_token"] as? String, let refresh = json["refresh_token"] as? String else {
            session = nil
            throw AccountError(text: "Your sign-in expired. Sign in again to keep backing up.")
        }
        current.access = access
        current.refresh = refresh
        current.expires = Date().addingTimeInterval(((json["expires_in"] as? Double) ?? 3600) - 60)
        session = current
        return access
    }

    @discardableResult
    private func api(_ method: String, _ path: String, _ body: [String: Any]? = nil) async throws -> [String: Any] {
        guard let base = Self.base, let key = Self.key, let url = URL(string: "functions/v1/api/" + path, relativeTo: base) else {
            throw AccountError(text: "Backup isn't available in this version.")
        }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.setValue(key, forHTTPHeaderField: "apikey")
        request.setValue("Bearer " + (try await freshToken()), forHTTPHeaderField: "Authorization")
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
        }
        let (data, response) = try await URLSession.shared.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            if status == 401 { session = nil; throw AccountError(text: "Your sign-in expired. Sign in again to keep backing up.") }
            throw AccountError(text: String(data: data, encoding: .utf8).flatMap { $0.isEmpty ? nil : $0 } ?? "The backup didn't go through (\(status)).")
        }
        return (try? JSONSerialization.jsonObject(with: data) as? [String: Any]) ?? [:]
    }

    private static func email(fromJWT token: String) -> String? {
        let parts = token.split(separator: ".")
        guard parts.count > 1 else { return nil }
        var payload = String(parts[1]).replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while payload.count % 4 != 0 { payload += "=" }
        guard let data = Data(base64Encoded: payload), let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return nil }
        return json["email"] as? String
    }
}

extension StorkAccount: ASWebAuthenticationPresentationContextProviding {
    nonisolated func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        MainActor.assumeIsolated {
            UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first ?? ASPresentationAnchor()
        }
    }
}

/// What the backup holds: the sleep log and the app's settings. Nothing else.
enum StorkBackup {
    static let settings = ["autoClip", "autoSoothe", "autoSootheFussing", "autoSootheMinutes", "autoSootheSound", "babyName", "backSeatReminder",
                           "morningSummary", "nightLightLevel", "sootheMinutes", "sootheVolume", "watchWristAlerts"]

    @MainActor
    static func make() -> [String: Any] {
        var values: [String: Any] = [:]
        for key in settings {
            if let value = UserDefaults.standard.object(forKey: key), JSONSerialization.isValidJSONObject([value]) { values[key] = value }
        }
        let entries = (try? JSONSerialization.jsonObject(with: JSONEncoder.storkDates.encode(SleepLog.shared.entries))) ?? []
        return ["version": 1, "settings": values, "sleepLog": entries]
    }

    @MainActor
    static func restore(_ data: [String: Any]) {
        for (key, value) in data["settings"] as? [String: Any] ?? [:] where settings.contains(key) {
            UserDefaults.standard.set(value, forKey: key)
        }
        mergeLog(data)
    }

    @MainActor
    static func mergeLog(_ data: [String: Any]) {
        if let raw = data["sleepLog"], let json = try? JSONSerialization.data(withJSONObject: raw),
           let entries = try? JSONDecoder.storkDates.decode([SleepLog.Entry].self, from: json) {
            SleepLog.shared.merge(entries)
        }
    }
}

extension JSONEncoder {
    static var storkDates: JSONEncoder { let e = JSONEncoder(); e.dateEncodingStrategy = .iso8601; return e }
}
extension JSONDecoder {
    static var storkDates: JSONDecoder { let d = JSONDecoder(); d.dateDecodingStrategy = .iso8601; return d }
}

/// The sign-in tokens live in the Keychain (this device only), not in the app's settings.
enum Keychain {
    static func save(_ data: Data?, as name: String) {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrAccount as String: name]
        SecItemDelete(query as CFDictionary)
        guard let data else { return }
        var add = query
        add[kSecValueData as String] = data
        add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(add as CFDictionary, nil)
    }

    static func load(_ name: String) -> Data? {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrAccount as String: name,
                                    kSecReturnData as String: true, kSecMatchLimit as String: kSecMatchLimitOne]
        var result: AnyObject?
        return SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess ? result as? Data : nil
    }
}

/// The Account section in the More tab.
struct AccountSection: View {
    @ObservedObject private var account = StorkAccount.shared
    @Environment(\.colorScheme) private var scheme
    @State private var askDelete = false

    var body: some View {
        Section {
            if account.signedIn {
                LabeledContent("Signed in as", value: account.signedInAs)
                if let last = account.lastBackup {
                    LabeledContent("Last backup") { Text(last, style: .relative) + Text(" ago") }
                }
                Button { account.backupNow() } label: { Label("Back up now", systemImage: "arrow.clockwise.icloud") }
                Button("Sign out") { account.signOut() }
                Button("Delete account", role: .destructive) { askDelete = true }
            } else {
                SignInWithAppleButton(.signIn) { account.prepare($0) } onCompletion: { account.finishApple($0) }
                    .signInWithAppleButtonStyle(scheme == .dark ? .white : .black)
                    .frame(height: 44)
                    .listRowInsets(EdgeInsets(top: 8, leading: 16, bottom: 8, trailing: 16))
                Button { account.signInWithGoogle() } label: {
                    Label("Sign in with Google", systemImage: "g.circle.fill")
                        .frame(maxWidth: .infinity, minHeight: 32)
                }
                .buttonStyle(.bordered)
                .listRowInsets(EdgeInsets(top: 8, leading: 16, bottom: 8, trailing: 16))
            }
            if account.busy { ProgressView().frame(maxWidth: .infinity) }
            if let message = account.message {
                Text(message).font(.footnote).foregroundStyle(.secondary)
            }
        } header: { Text("Account (optional)") } footer: {
            Text(account.signedIn
                 ? "Your sleep log and settings back up to your account, so a new phone gets them back when you sign in. Clips, photos and the baby's picture and sound are never uploaded."
                 : "Sign in to back up your sleep log and settings, and get them back on a new phone. You don't need an account to use Stork View.")
        }
        .task { if account.signedIn && account.name == nil { await account.refreshProfile() } }
        .confirmationDialog("Delete your account?", isPresented: $askDelete, titleVisibility: .visible) {
            Button("Delete my Stork View data", role: .destructive) { account.deleteAccount(everything: false) }
            Button("Delete everything", role: .destructive) { account.deleteAccount(everything: true) }
        } message: {
            Text("Stork View shares one sign-in with Hood League, Weltzcraft Games, Curbsy and Fantasy Playoff Showdown. Delete my Stork View data deletes your backup and keeps the sign-in for the others. Delete everything removes your sign-in and your data in every app. Everything on this phone stays either way.")
        }
    }
}

/// One-time card on the start screen: back up the sleep log? Skippable; afterwards sign-in lives in More > Account.
struct SignInCard: View {
    @ObservedObject private var account = StorkAccount.shared
    @AppStorage("signInCardDone") private var done = false
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        if !done && !account.signedIn && StorkAccount.available && !UserDefaults.standard.bool(forKey: "demoData") {
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Label("Back up your sleep log?", systemImage: "icloud.and.arrow.up").font(.headline)
                    Spacer()
                    Button("Not now") { done = true }.font(.subheadline.weight(.semibold))
                }
                Text("Sign in to keep the sleep log and settings, and get them back on a new phone. Optional: everything works without an account.")
                    .font(.subheadline).foregroundStyle(.secondary)
                SignInWithAppleButton(.signIn) { account.prepare($0) } onCompletion: { result in
                    account.finishApple(result)
                    if case .success = result { done = true }
                }
                .signInWithAppleButtonStyle(scheme == .dark ? .white : .black)
                .frame(height: 44)
                Button { done = true; account.signInWithGoogle() } label: {
                    Label("Sign in with Google", systemImage: "g.circle.fill").frame(maxWidth: .infinity, minHeight: 32)
                }
                .buttonStyle(.bordered)
                if let message = account.message { Text(message).font(.footnote).foregroundStyle(.secondary) }
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 18))
        }
    }
}
