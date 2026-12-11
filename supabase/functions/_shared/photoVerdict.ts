// Verdict rule for the free chat photo filter (NSFWJS, MobileNetV2Mid). Scores are the model's five class
// probabilities: Drawing, Hentai, Neutral, Porn, Sexy. Family app, so anything that leans explicit is blocked;
// borderline "Sexy" (swimsuits, cheer uniforms) only when the model is fairly sure.
export type PhotoScores = Partial<Record<'Drawing' | 'Hentai' | 'Neutral' | 'Porn' | 'Sexy', number>>;
export const PHOTO_BLOCK = { porn: 0.3, hentai: 0.4, sexy: 0.7, total: 0.75 };
export function photoVerdict(s: PhotoScores): 'ok' | 'blocked' {
  const porn = s.Porn ?? 0, hentai = s.Hentai ?? 0, sexy = s.Sexy ?? 0;
  const bad = porn >= PHOTO_BLOCK.porn || hentai >= PHOTO_BLOCK.hentai || sexy >= PHOTO_BLOCK.sexy || porn + hentai + sexy >= PHOTO_BLOCK.total;
  return bad ? 'blocked' : 'ok';
}
