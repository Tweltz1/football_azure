// Verdict rule for the free chat photo filter (supabase/functions/photo-check). Two open-source models:
// - NudeNet 3.4 detector: best score per exposed body part (0..1).
// - NSFWJS MobileNetV2 classifier: Drawing, Hentai, Neutral, Porn, Sexy probabilities.
// Tuned 2026-12-11 on real Wikimedia Commons photos (scripts/photo-filter-test.mjs): every everyday photo passed
// (football, fans, food, pets, parties); nudity and sex photos were blocked unless the people were small or it was
// artwork. NSFWJS "Sexy" is ignored: it fires on football players in uniform.
export type NsfwScores = Partial<Record<'Drawing' | 'Hentai' | 'Neutral' | 'Porn' | 'Sexy', number>>;
export type PartScores = Record<string, number>;
const PARTS = ['FEMALE_BREAST_EXPOSED', 'FEMALE_GENITALIA_EXPOSED', 'MALE_GENITALIA_EXPOSED', 'ANUS_EXPOSED', 'BUTTOCKS_EXPOSED'];
const GENITALS = ['FEMALE_GENITALIA_EXPOSED', 'MALE_GENITALIA_EXPOSED', 'ANUS_EXPOSED'];
export const PHOTO_BLOCK = { anyPart: 0.65, genitals: 0.4, twoParts: 0.4, porn: 0.5, hentai: 0.5, leaning: 0.25, leaningTotal: 0.6 };

export function photoVerdict(parts: PartScores, nsfw: NsfwScores): 'ok' | 'blocked' {
  const scores = PARTS.map((p) => parts[p] ?? 0);
  if (scores.some((s) => s >= PHOTO_BLOCK.anyPart)) return 'blocked';
  if (GENITALS.some((p) => (parts[p] ?? 0) >= PHOTO_BLOCK.genitals)) return 'blocked';
  if (scores.filter((s) => s >= PHOTO_BLOCK.twoParts).length >= 2) return 'blocked';
  const porn = nsfw.Porn ?? 0, hentai = nsfw.Hentai ?? 0;
  if (porn >= PHOTO_BLOCK.porn || hentai >= PHOTO_BLOCK.hentai) return 'blocked';
  // Leans explicit: some porn/hentai and mostly "sexy" overall (a plain swimsuit photo has porn + hentai near 0).
  if (porn + hentai >= PHOTO_BLOCK.leaning && porn + hentai + (nsfw.Sexy ?? 0) >= PHOTO_BLOCK.leaningTotal) return 'blocked';
  return 'ok';
}
