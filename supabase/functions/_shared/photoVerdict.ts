// Verdict rule for the free chat photo filter (supabase/functions/photo-check). Two open-source models:
// - NudeNet 3.4 detector: best score per exposed body part (0..1).
// - NSFWJS MobileNetV2 classifier: Drawing, Hentai, Neutral, Porn, Sexy probabilities.
// Both look twice: at the whole photo and at a close-up of its middle (closeUpBox), so a photo inside a phone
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
  anyPart: 0.65, closeUpPart: 0.7, genitals: 0.4, twoParts: 0.4, // the close-up needs a bit more: sumo wrestlers
  // A weaker body part counts when that view also looks sexual (Sexy + Porn + Hentai).
  softPart: 0.33, softButtocks: 0.45, closeUpButtocks: 0.5, sexual: 0.55,
  // Porn / hentai scores: enough alone at the first number, or at 0.5 when a body part shows at least a little.
  pornAlone: 0.6, hentaiAlone: 0.92, withPart: 0.5, partSupport: 0.15,
  leaning: 0.25, leaningTotal: 0.6, leaningPart: 0.1,
};

/** The close-up NudeNet also checks: the middle of the photo, at most 60% of the longest side each way. */
export function closeUpBox(width: number, height: number) {
  const s = Math.round(Math.max(width, height) * 0.6), w = Math.min(width, s), h = Math.min(height, s);
  return { x: (width - w) >> 1, y: (height - h) >> 1, w, h };
}

/** parts, nsfw = NudeNet and NSFWJS on the whole photo; closeUp = the same two on closeUpBox. */
export function photoVerdict(parts: PartScores, nsfw: NsfwScores, closeUp: { parts: PartScores; nsfw: NsfwScores } = { parts: {}, nsfw: {} }): 'ok' | 'blocked' {
  const R = PHOTO_BLOCK;
  const sum = (n: NsfwScores) => (n.Porn ?? 0) + (n.Hentai ?? 0) + (n.Sexy ?? 0);
  const porn = nsfw.Porn ?? 0, hentai = nsfw.Hentai ?? 0, sexual = sum(nsfw);
  let best = 0;
  for (const view of [{ parts, sexual, any: R.anyPart, buttocks: R.softButtocks }, { parts: closeUp.parts, sexual: Math.max(sexual, sum(closeUp.nsfw)), any: R.closeUpPart, buttocks: R.closeUpButtocks }]) {
    const at = (p: string) => view.parts[p] ?? 0;
    const scores = PARTS.map(at);
    best = Math.max(best, ...scores);
    if (scores.some((s) => s >= view.any)) return 'blocked';
    if (GENITALS.some((p) => at(p) >= R.genitals)) return 'blocked';
    if (scores.filter((s) => s >= R.twoParts).length >= 2) return 'blocked';
    if (view.sexual >= R.sexual && PARTS.some((p) => at(p) >= (p === 'BUTTOCKS_EXPOSED' ? view.buttocks : R.softPart))) return 'blocked';
  }
  if (porn >= R.pornAlone || hentai >= R.hentaiAlone) return 'blocked';
  if (Math.max(porn, hentai) >= R.withPart && best >= R.partSupport) return 'blocked';
  // Leans explicit: some porn/hentai and mostly sexual overall (a plain swimsuit photo has porn + hentai near 0).
  if (porn + hentai >= R.leaning && sexual >= R.leaningTotal && best >= R.leaningPart) return 'blocked';
  return 'ok';
}
