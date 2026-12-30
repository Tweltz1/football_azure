// Hood League, Weltzcraft Games, Curbsy, Fantasy Playoff Showdown and Stork View share one sign-in.
// Each app can delete only its own data and keep that sign-in for the others ("Delete my <app> data"),
// or delete everything: every app's data and then the sign-in itself (App Store rule 5.1.1(v)).
//
//   DELETE me/apps/<app>   one app's data; the sign-in stays
//   DELETE me/account      every app's data, then the sign-in

import type { Res } from './handlers.ts';

export const SHARED_APPS = ['hoodleague', 'games', 'curbsy', 'playoffs', 'stork'] as const;
export type SharedApp = typeof SHARED_APPS[number];

export const APP_NAMES: Record<SharedApp, string> = {
  hoodleague: 'Hood League',
  games: 'Weltzcraft Games',
  curbsy: 'Curbsy',
  playoffs: 'Fantasy Playoff Showdown',
  stork: 'Stork View',
};

export interface AppDataDeps {
  /** Deletes one app's data for this person. Must be safe to run twice. */
  forget: Record<SharedApp, (userId: string) => Promise<void>>;
  /** Deletes the sign-in account itself. */
  deleteSignIn: (userId: string) => Promise<void>;
}

const isApp = (value: string): value is SharedApp => (SHARED_APPS as readonly string[]).includes(value);

/** Every app's data, then the sign-in. Also used by the older Curbsy and Stork View delete routes. */
export async function deleteEverything(deps: AppDataDeps, userId: string): Promise<void> {
  for (const app of SHARED_APPS) await deps.forget[app](userId);
  await deps.deleteSignIn(userId);
}

export async function appDataRoute(userId: string | null, deps: AppDataDeps, method: string, parts: string[]): Promise<Res | null> {
  if (parts[0] !== 'me') return null;
  if (!userId) return { status: 401, body: 'Sign in first.' };
  if (method !== 'DELETE') return { status: 405, body: 'Not allowed.' };
  if (parts[1] === 'apps' && parts.length === 3) {
    const app = parts[2];
    if (!isApp(app)) return { status: 404, body: 'That app was not found.' };
    await deps.forget[app](userId);
    return { status: 200, body: { deleted: app, signInKept: true } };
  }
  if (parts[1] === 'account' && parts.length === 2) {
    await deleteEverything(deps, userId);
    return { status: 200, body: { deleted: true } };
  }
  return { status: 404, body: 'Not found.' };
}
