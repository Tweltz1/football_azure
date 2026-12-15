// The game's name in one place, so it is easy to change.
export const GAME_NAME = 'Hearthreach';

// Realistic look (smooth shading, natural proportions, soft light). ?classic=1 shows the old chunky look.
export const REAL = typeof location === 'undefined' || !new URLSearchParams(location.search).has('classic');
