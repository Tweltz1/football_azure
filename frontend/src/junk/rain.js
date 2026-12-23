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

/** "Dry for about 3 more hours", or '' once it's wet. */
export function dryFor(wet, nowMs = Date.now()) {
  const left = wet && wet.at ? Date.parse(wet.at) - nowMs : NaN;
  if (!(left > 0)) return '';
  const h = Math.round(left / HOUR);
  return h < 1 ? 'Dry for less than an hour' : `Dry for about ${h} more ${h === 1 ? 'hour' : 'hours'}`;
}
