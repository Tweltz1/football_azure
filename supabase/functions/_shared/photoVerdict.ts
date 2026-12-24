// Verdict rule for the free chat photo filter (supabase/functions/photo-check). Two open-source models:
// - NudeNet 3.4 detector: best score per exposed body part (0..1).
// - NSFWJS MobileNetV2 classifier: Drawing, Hentai, Neutral, Porn, Sexy probabilities.
// NudeNet looks twice: at the whole photo and at a close-up of its middle (closeUpBox), so a photo inside a phone
// screenshot or a person who fills little of the picture isn't missed.
// Tuned 2026-12-11 and again 2026-12-24 on real Wikimedia Commons photos, also darkened, turned sideways, in black and
// white and inside a phone screenshot. The fixed test list is scripts/photo-filter-photos.json.
// - NSFWJS "Sexy" alone never blocks: it fires on swimsuits and football players in uniform.
// - "Hentai" alone needs near certainty: it fires on black-and-white and dark everyday photos.
export type NsfwScores = Partial<Record<'Drawing' | 'Hentai' | 'Neutral' | 'Porn' | 'Sexy', number>>;
export type PartScores = Record<string, number>;
const GENITALS = ['FEMALE_GENITALIA_EXPOSED', 'MALE_GENITALIA_EXPOSED', 'ANUS_EXPOSED'];
const PARTS = ['FEMALE_BREAST_EXPOSED', 'BUTTOCKS_EXPOSED', ...GENITALS];
export const PHOTO_BLOCK = {
  anyPart: 0.65, genitals: 0.4, twoParts: 0.4,
  // A weaker body part counts when the whole photo also looks sexual (Sexy + Porn + Hentai).
  softPart: 0.33, softButtocks: 0.45, sexual: 0.55,
  // Porn / hentai scores: enough alone at the first number, or at 0.5 when a body part shows at least a little.
  pornAlone: 0.6, hentaiAlone: 0.92, withPart: 0.5, partSupport: 0.15,
  leaning: 0.25, leaningTotal: 0.6, leaningPart: 0.1,
};

/** The close-up NudeNet also checks: the middle of the photo, at most 60% of the longest side each way. */
export function closeUpBox(width: number, height: number) {
  const s = Math.round(Math.max(width, height) * 0.6), w = Math.min(width, s), h = Math.min(height, s);
  return { x: (width - w) >> 1, y: (height - h) >> 1, w, h };
}

/** parts = NudeNet on the whole photo, nsfw = NSFWJS on the whole photo, closeUp = NudeNet on closeUpBox. */
export function photoVerdict(parts: PartScores, nsfw: NsfwScores, closeUp: PartScores = {}): 'ok' | 'blocked' {
  const R = PHOTO_BLOCK;
  const porn = nsfw.Porn ?? 0, hentai = nsfw.Hentai ?? 0, sexual = porn + hentai + (nsfw.Sexy ?? 0);
  let best = 0;
  for (const seen of [parts, closeUp]) {
    const at = (p: string) => seen[p] ?? 0;
    const scores = PARTS.map(at);
    best = Math.max(best, ...scores);
    if (scores.some((s) => s >= R.anyPart)) return 'blocked';
    if (GENITALS.some((p) => at(p) >= R.genitals)) return 'blocked';
    if (scores.filter((s) => s >= R.twoParts).length >= 2) return 'blocked';
    if (sexual >= R.sexual && PARTS.some((p) => at(p) >= (p === 'BUTTOCKS_EXPOSED' ? R.softButtocks : R.softPart))) return 'blocked';
  }
  if (porn >= R.pornAlone || hentai >= R.hentaiAlone) return 'blocked';
  if (Math.max(porn, hentai) >= R.withPart && best >= R.partSupport) return 'blocked';
  // Leans explicit: some porn/hentai and mostly sexual overall (a plain swimsuit photo has porn + hentai near 0).
  if (porn + hentai >= R.leaning && sexual >= R.leaningTotal && best >= R.leaningPart) return 'blocked';
  return 'ok';
}
