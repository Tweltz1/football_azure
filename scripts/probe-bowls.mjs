const r = await fetch('https://nkwedlskhnojseeroezm.supabase.co/functions/v1/api/playoff/nfl/2026');
const j = await r.json(); console.log('race', r.status, j.teams?.length, 'games left', j.games?.length, JSON.stringify(j.games?.slice(0, 2)));
