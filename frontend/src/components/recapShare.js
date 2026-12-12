// Draft recap picture: a grade for every team and the draft's headlines, drawn on a canvas so people can text
// it to their league's group chat. Used by Draft History (real league drafts) and the free mock draft.
import { getEstimatedAuctionValue } from '../data/strategyUtils';

const LETTERS = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'D'];

/** Turns a 0..1 standing (1 = best in the league) into a letter. */
export const letterFor = (standing) => {
  const s = Math.max(0, Math.min(1, Number(standing) || 0));
  if (s >= 0.95) return 'A+';
  if (s >= 0.8) return 'A';
  if (s >= 0.68) return 'A-';
  if (s >= 0.56) return 'B+';
  if (s >= 0.44) return 'B';
  if (s >= 0.33) return 'B-';
  if (s >= 0.22) return 'C+';
  if (s >= 0.1) return 'C';
  return 'D';
};

/**
 * Grades every team in a finished draft by how much player value it got per dollar, compared with the
 * rest of the league. Returns teams best first: { team, value, spent, surplus, letter, best }.
 */
export function gradeTeams(entry) {
  const teams = (entry?.teams || []).filter(Boolean);
  const log = entry?.draftLog || [];
  const rows = teams.map((team) => {
    const picks = log.filter((pick) => pick.winningTeamId === team.id);
    const value = picks.reduce((sum, pick) => sum + getEstimatedAuctionValue(pick.player), 0);
    const spent = picks.reduce((sum, pick) => sum + (Number(pick.winningBid) || 0), 0);
    const best = [...picks]
      .map((pick) => ({ pick, delta: getEstimatedAuctionValue(pick.player) - (Number(pick.winningBid) || 0) }))
      .sort((a, b) => b.delta - a.delta)[0]?.pick || null;
    return { team, picks: picks.length, value, spent, surplus: value - spent, best };
  }).filter((row) => row.picks > 0);
  // Total value matters most (a stacked roster), value for money breaks near-ties.
  const score = (row) => row.value + row.surplus * 0.35;
  rows.sort((a, b) => score(b) - score(a));
  const n = rows.length;
  return rows.map((row, i) => ({ ...row, rank: i + 1, letter: n <= 1 ? 'A' : letterFor(1 - i / (n - 1)) }));
}

export const GRADE_LETTERS = LETTERS;

const W = 1080;
const PAD = 64;

/** Draws the recap picture and resolves with a PNG blob. lines = [{ left, right, highlight }]. */
export function drawRecapImage({ kicker, title, subtitle, lines, footer = 'hood-league.com', brand = 'Hood League' }) {
  const rowH = 78;
  const H = Math.max(1080, 360 + lines.length * rowH + 160);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#11141b');
  grad.addColorStop(1, '#05060a');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#f5c542';
  g.fillRect(0, 0, W, 14);

  g.textBaseline = 'alphabetic';
  g.fillStyle = '#f5c542';
  g.font = '700 34px system-ui, -apple-system, Segoe UI, sans-serif';
  g.fillText(String(kicker || '').toUpperCase(), PAD, 110);
  g.fillStyle = '#ffffff';
  g.font = '800 72px system-ui, -apple-system, Segoe UI, sans-serif';
  g.fillText(clip(g, title, W - PAD * 2), PAD, 196);
  g.fillStyle = '#aab2c5';
  g.font = '500 34px system-ui, -apple-system, Segoe UI, sans-serif';
  g.fillText(clip(g, subtitle || '', W - PAD * 2), PAD, 252);

  let y = 330;
  lines.forEach((line, i) => {
    if (line.highlight) {
      g.fillStyle = 'rgba(245,197,66,0.14)';
      roundRect(g, PAD - 20, y - 52, W - PAD * 2 + 40, rowH - 10, 16);
    } else if (i % 2 === 0) {
      g.fillStyle = 'rgba(255,255,255,0.04)';
      roundRect(g, PAD - 20, y - 52, W - PAD * 2 + 40, rowH - 10, 16);
    }
    g.fillStyle = line.highlight ? '#f5c542' : '#ffffff';
    g.font = '800 44px system-ui, -apple-system, Segoe UI, sans-serif';
    const right = String(line.right ?? '');
    const rightW = g.measureText(right).width;
    g.fillText(right, W - PAD - rightW, y);
    g.font = `${line.highlight ? 700 : 500} 38px system-ui, -apple-system, Segoe UI, sans-serif`;
    g.fillStyle = line.highlight ? '#ffffff' : '#dde3f0';
    g.fillText(clip(g, line.left, W - PAD * 2 - rightW - 30), PAD, y);
    y += rowH;
  });

  g.fillStyle = '#7c8499';
  g.font = '600 30px system-ui, -apple-system, Segoe UI, sans-serif';
  g.fillText(`Drafted on ${brand} · ${footer}`, PAD, H - 64);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

function clip(g, text, max) {
  let s = String(text || '');
  if (g.measureText(s).width <= max) return s;
  while (s.length > 1 && g.measureText(`${s}…`).width > max) s = s.slice(0, -1);
  return `${s}…`;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
  g.fill();
}

/**
 * Opens the phone's share sheet with the picture (iPhone app and phone browsers), or downloads it where
 * pictures can't be shared. Resolves 'shared', 'downloaded' or 'cancelled'.
 */
export async function shareImage(blob, fileName, text) {
  if (!blob) return 'cancelled';
  const file = typeof File === 'function' ? new File([blob], fileName, { type: 'image/png' }) : null;
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return 'shared';
    } catch (error) {
      if (error && error.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}

/** The recap lines for a finished league draft. */
export function leagueRecapLines(entry, grades, myTeamId) {
  return grades.slice(0, 12).map((row) => ({
    left: `${row.rank}. ${row.team.name}${row.best?.player?.name ? ` · steal: ${row.best.player.name}` : ''}`,
    right: row.letter,
    highlight: row.team.id === myTeamId,
  }));
}
