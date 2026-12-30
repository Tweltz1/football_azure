// The apps that share one sign-in (supabase/functions/_shared/appData.ts), for the Delete account choices.
export const SHARED_APPS = {
  hoodleague: 'Hood League',
  games: 'Weltzcraft Games',
  curbsy: 'Curbsy',
  playoffs: 'Fantasy Playoff Showdown',
  stork: 'Stork View',
};

// What "Delete my <app> data" removes in each app.
export const APP_DATA_NOTE = {
  hoodleague: 'You leave your leagues, and your profile, player notes, emails and alerts are deleted. Teams in drafts that already started stay so the league still adds up.',
  games: 'Your scores, saved games and characters are deleted, and you leave your campaigns.',
  curbsy: 'Your listings, photos, messages, pickups, saved searches and alerts are deleted.',
  playoffs: 'You leave your leagues and your alerts are turned off. Teams in drafts that already started stay so the standings still add up. A league you run passes to another team.',
  stork: 'Your backup is deleted. Everything on this phone stays.',
};

const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** "Hood League, Curbsy, Fantasy Playoff Showdown and Stork View" for every app but this one. */
export const otherAppNames = (app) => list(Object.entries(SHARED_APPS).filter(([key]) => key !== app).map(([, name]) => name));
