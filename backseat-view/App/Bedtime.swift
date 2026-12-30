import Foundation
import UserNotifications

/// One-time "Bedtime?" reminder the evening after someone first opens Stork View.
/// Most people try the monitor once on install day and never come back for the real night, so the next
/// evening at 7:30 PM (their time) it nudges them once. Never asks for alert permission itself (it only
/// rides on permission the monitor already got), never repeats, and is dropped if they're already using
/// the app that evening. Off in screenshot runs.
enum BedtimeReminder {
    static let id = "stork-bedtime-once"
    private static let firstOpenKey = "bedtimeFirstOpenAt"
    private static let doneKey = "bedtimeReminderDone"

    /// The moment to remind: 7:30 PM local on the day after the first open.
    static func fireDate(firstOpen: Date, calendar: Calendar = .current) -> Date? {
        guard let nextDay = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: firstOpen)) else { return nil }
        return calendar.date(bySettingHour: 19, minute: 30, second: 0, of: nextDay)
    }

    /// Called when the app goes to the background.
    static func scheduleIfNeeded(now: Date = Date()) {
        let d = UserDefaults.standard
        if d.bool(forKey: "demoData") || d.string(forKey: "exampleMode") != nil || d.string(forKey: "guideTopic") != nil { return }
        if d.bool(forKey: doneKey) { return }
        var first = d.double(forKey: firstOpenKey)
        if first == 0 { first = now.timeIntervalSince1970; d.set(first, forKey: firstOpenKey) }
        guard let at = fireDate(firstOpen: Date(timeIntervalSince1970: first)) else { return }
        // Past the moment (they came back later, or alerts were off until now): nothing to do, ever.
        if at <= now.addingTimeInterval(10 * 60) { d.set(true, forKey: doneKey); return }
        Task {
            let center = UNUserNotificationCenter.current()
            let status = await center.notificationSettings().authorizationStatus
            guard status == .authorized || status == .provisional else { return }
            let content = UNMutableNotificationContent()
            content.title = "Bedtime tonight?"
            content.body = "Set the baby phone by the crib and open Stork View on yours to listen in."
            content.sound = .default
            let parts = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: at)
            let trigger = UNCalendarNotificationTrigger(dateMatching: parts, repeats: false)
            try? await center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
        }
    }

    /// Called when the app comes to the front: on the reminder's evening they're already here, so drop it.
    static func cancelIfUsingNow(now: Date = Date()) {
        let d = UserDefaults.standard
        let first = d.double(forKey: firstOpenKey)
        guard first > 0, !d.bool(forKey: doneKey), let at = fireDate(firstOpen: Date(timeIntervalSince1970: first)) else { return }
        let until = at.timeIntervalSince(now)
        if until < 4 * 60 * 60 {
            UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [id])
            d.set(true, forKey: doneKey)
        }
    }
}
