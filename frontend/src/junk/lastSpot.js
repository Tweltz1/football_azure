// "Post another from the same spot": right after a post, the pickup details (pin, handoff, meeting place, where-to-find
// note, pickup times) are kept on this phone for a few hours so the next post can start with them. For someone
// clearing out a garage. Kept only in this app session's storage, never sent anywhere new.
const KEY = 'jk.lastSpot';
export const LAST_SPOT_MS = 3 * 60 * 60 * 1000;

/** Pure: the fields a new post starts with, or null when the saved spot is missing, broken or too old. */
export function spotFieldsFrom(saved, nowMs) {
  if (!saved || typeof saved !== 'object' || !(nowMs - Number(saved.at) < LAST_SPOT_MS) || nowMs < Number(saved.at)) return null;
  const pin = saved.pin && Number.isFinite(saved.pin.lat) && Number.isFinite(saved.pin.lng) ? { lat: saved.pin.lat, lng: saved.pin.lng } : null;
  const handoff = ['porch', 'meet', 'public'].includes(saved.handoff) ? saved.handoff : 'porch';
  if (!pin) return null;
  if (handoff === 'public' && !saved.placeName) return null;
  return { pin, handoff, placeName: handoff === 'public' ? String(saved.placeName) : '', spot: String(saved.spot || ''), pickup: String(saved.pickup || '') };
}

export function rememberSpot(fields) {
  try { window.sessionStorage.setItem(KEY, JSON.stringify({ ...fields, at: Date.now() })); } catch (error) { /* private mode */ }
}
export function lastSpot() {
  try { return spotFieldsFrom(JSON.parse(window.sessionStorage.getItem(KEY) || 'null'), Date.now()); } catch (error) { return null; }
}
