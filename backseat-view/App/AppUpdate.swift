import SwiftUI
import UIKit

/// "Update Available" / "Update Required" pop-up. When the start screen shows (app opened or brought back), asks
/// weltzcraft.com/api/app-versions for the version on the App Store and the required minimum
/// (weltzcraft-site/app-versions.json on main):
/// - Newer version on the store: Not Now / Update, at most once a day and 3 times per version, starting a day
///   after that version came out (Apple can take that long to offer it everywhere).
/// - This version is below the required minimum and the fix is live: Update only, every time.
/// Nothing shows when this iPhone's iOS is too old for the new version, offline, or in screenshot runs.
@MainActor
enum AppUpdate {
    static let appKey = "storkview"
    private static let versionsURL = URL(string: "https://weltzcraft.com/api/app-versions")!
    private static let day: TimeInterval = 24 * 60 * 60
    private static let maxOptional = 3

    struct Info: Decodable {
        let id: Int?
        let name: String?
        let url: String?
        let store: String?
        let storeMinOs: String?
        let released: String?
        let minimum: String?
        let message: String?
    }
    private struct All: Decodable { let apps: [String: Info] }

    enum Kind { case optional, required }
    struct Found: Identifiable {
        let kind: Kind
        let info: Info
        var id: String { info.store ?? "" }
    }

    /// Negative when a < b ("1.0.10" > "1.0.9", "1.0" == "1.0.0").
    static func compare(_ a: String, _ b: String) -> Int {
        let pa = a.split(separator: ".").map { Int($0) ?? 0 }
        let pb = b.split(separator: ".").map { Int($0) ?? 0 }
        for i in 0..<max(pa.count, pb.count) {
            let x = i < pa.count ? pa[i] : 0, y = i < pb.count ? pb[i] : 0
            if x != y { return x < y ? -1 : 1 }
        }
        return 0
    }

    static func toShow(_ info: Info, current: String, os: String, seenVersion: String?, seenAt: TimeInterval,
                       seenCount: Int, now: Date) -> Kind? {
        guard let store = info.store, !store.isEmpty, !current.isEmpty else { return nil }
        if let minOs = info.storeMinOs, !minOs.isEmpty, compare(os, minOs) < 0 { return nil }
        if let minimum = info.minimum, !minimum.isEmpty, compare(current, minimum) < 0, compare(store, minimum) >= 0 {
            return .required
        }
        if compare(store, current) <= 0 { return nil }
        if let r = info.released, let date = ISO8601DateFormatter().date(from: r), now.timeIntervalSince(date) < day {
            return nil
        }
        if seenVersion == store && (seenCount >= maxOptional || now.timeIntervalSince1970 - seenAt < day) { return nil }
        return .optional
    }

    /// What to show now, if anything (records an optional prompt as shown).
    static func check() async -> Found? {
        let d = UserDefaults.standard
        if d.bool(forKey: "demoData") || d.string(forKey: "exampleMode") != nil || d.string(forKey: "guideTopic") != nil {
            return nil
        }
        guard let current = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String else { return nil }
        var req = URLRequest(url: versionsURL, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 8)
        req.setValue("application/json", forHTTPHeaderField: "Accept")
        guard let (data, resp) = try? await URLSession.shared.data(for: req),
              (resp as? HTTPURLResponse)?.statusCode == 200,
              let all = try? JSONDecoder().decode(All.self, from: data),
              let info = all.apps[appKey] else { return nil }
        let now = Date()
        let seenVersion = d.string(forKey: "appUpdateSeenVersion")
        let seenCount = d.integer(forKey: "appUpdateSeenCount")
        guard let kind = toShow(info, current: current, os: UIDevice.current.systemVersion, seenVersion: seenVersion,
                                seenAt: d.double(forKey: "appUpdateSeenAt"), seenCount: seenCount, now: now) else { return nil }
        if kind == .optional {
            d.set(info.store, forKey: "appUpdateSeenVersion")
            d.set(seenVersion == info.store ? seenCount + 1 : 1, forKey: "appUpdateSeenCount")
            d.set(now.timeIntervalSince1970, forKey: "appUpdateSeenAt")
        }
        return Found(kind: kind, info: info)
    }

    static func openStore(_ info: Info) {
        let link = info.url ?? "https://apps.apple.com/app/id\(info.id ?? 0)"
        if let url = URL(string: link) { UIApplication.shared.open(url) }
    }
}

/// Checks for an App Store update each time the app comes to the front while this screen shows.
struct AppUpdateModifier: ViewModifier {
    @State private var found: AppUpdate.Found?
    @State private var show = false
    @Environment(\.scenePhase) private var phase

    func body(content: Content) -> some View {
        content
            .task(id: phase) {
                guard phase == .active else { return }
                try? await Task.sleep(for: .seconds(1.5))
                if Task.isCancelled || show { return }
                if let f = await AppUpdate.check(), !Task.isCancelled {
                    found = f
                    show = true
                }
            }
            .alert(found?.kind == .required ? "Update Required" : "Update Available", isPresented: $show, presenting: found) { f in
                if f.kind == .optional { Button("Not Now", role: .cancel) {} }
                Button("Update") { AppUpdate.openStore(f.info) }
            } message: { f in
                let name = f.info.name ?? "this app"
                if f.kind == .required {
                    Text(f.info.message.flatMap { $0.isEmpty ? nil : $0 }
                         ?? "This version of \(name) is no longer supported. Update to keep using it.")
                } else {
                    Text("A new version of \(name) is available on the App Store.")
                }
            }
    }
}
