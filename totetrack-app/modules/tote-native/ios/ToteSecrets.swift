import Foundation
import Security

/// Tote keys in the iPhone Keychain, marked to travel with iCloud Keychain so a new iPhone gets them too.
enum ToteSecrets {
  private static let service = "com.tweltz1.totetrack.totekey"

  private static func query(_ name: String? = nil) -> [String: Any] {
    var q: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrSynchronizable as String: kCFBooleanTrue as Any,
    ]
    if let name { q[kSecAttrAccount as String] = name }
    return q
  }

  static func set(_ name: String, _ value: String) -> OSStatus {
    let data = Data(value.utf8)
    let status = SecItemUpdate(query(name) as CFDictionary, [kSecValueData as String: data] as CFDictionary)
    guard status == errSecItemNotFound else { return status }
    var item = query(name)
    item[kSecValueData as String] = data
    item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
    item[kSecAttrLabel as String] = "ToteTrack tote key"
    return SecItemAdd(item as CFDictionary, nil)
  }

  /// nil when there is no such key. Any other trouble throws, so it's never mistaken for "no key".
  static func get(_ name: String) throws -> String? {
    var q = query(name)
    q[kSecReturnData as String] = true
    q[kSecMatchLimit as String] = kSecMatchLimitOne
    var out: CFTypeRef?
    let status = SecItemCopyMatching(q as CFDictionary, &out)
    if status == errSecItemNotFound { return nil }
    guard status == errSecSuccess, let data = out as? Data else { throw Failure(status: status) }
    return String(data: data, encoding: .utf8)
  }

  static func list() throws -> [String] {
    var q = query()
    q[kSecReturnAttributes as String] = true
    q[kSecMatchLimit as String] = kSecMatchLimitAll
    var out: CFTypeRef?
    let status = SecItemCopyMatching(q as CFDictionary, &out)
    if status == errSecItemNotFound { return [] }
    guard status == errSecSuccess, let items = out as? [[String: Any]] else { throw Failure(status: status) }
    return items.compactMap { $0[kSecAttrAccount as String] as? String }.sorted()
  }

  static func delete(_ name: String) -> Bool {
    let status = SecItemDelete(query(name) as CFDictionary)
    return status == errSecSuccess || status == errSecItemNotFound
  }

  struct Failure: Error, LocalizedError {
    let status: OSStatus
    var errorDescription: String? { "The iPhone Keychain isn't available right now (\(status))." }
  }
}
