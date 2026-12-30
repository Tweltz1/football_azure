// Rain (or snow) due on something left outside. The server sends { at, clock: "6 PM", kind } with a listing
// (supabase/functions/_shared/junkRain.ts), or null when it's staying dry or it isn't outside.

const HOUR = 3600000;

/** "Rain around 6 PM", "Out in the rain", or '' when there's nothing to say. */
export function wetLabel(wet, nowMs = Date.now()) {
  if (!wet || !wet.at) return '';
  const word = wet.kind === 'snow' ? 'snow' : 'rain';
  const left = Date.parse(wet.at) - nowMs;
  if (!Number.isFinite(left)) return '';
  if (left <= 0) return `Out in the ${word}`;
  return `${word === 'snow' ? 'Snow' : 'Rain'} around ${wet.clock}`;
}

/** On something the poster covered: "Rain around 6 PM, but it's covered", or just that it's covered. */
export function coveredLabel(covered, nowMs = Date.now()) {
  if (!covered) return '';
  const wet = wetLabel(covered.wet, nowMs);
  if (!wet) return 'It\'s covered';
  const now = Date.parse(covered.wet.at) <= nowMs;
  return `${now ? (covered.wet.kind === 'snow' ? 'Snowing now' : 'Raining now') : wet}, but it's covered`;
}

/** "Dry for about 3 more hours", or '' once it's wet. */
export function dryFor(wet, nowMs = Date.now()) {
  const left = wet && wet.at ? Date.parse(wet.at) - nowMs : NaN;
  if (!(left > 0)) return '';
  const h = Math.round(left / HOUR);
  return h < 1 ? 'Dry for less than an hour' : `Dry for about ${h} more ${h === 1 ? 'hour' : 'hours'}`;
}
