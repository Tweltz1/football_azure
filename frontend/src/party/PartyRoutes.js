import React, { Suspense, lazy } from 'react';
import { applyThemeLook } from './season';
import './themeLook.css';

// Every party page (TV, phones, Card Table, Daily 5...) wears the holiday colors and title font on now.
applyThemeLook();

// Loaded only when a party page is opened, so the draft site doesn't carry the game.
const PartyHost = lazy(() => import('./PartyHost'));
const PartyPlay = lazy(() => import('./PartyPlay'));
const PartyHome = lazy(() => import('./PartyHome'));
const CardsApp = lazy(() => import('../cards/CardsApp'));
const DailyQuiz = lazy(() => import('./SoloGames').then((m) => ({ default: m.DailyQuiz })));
const PassPlay = lazy(() => import('./SoloGames').then((m) => ({ default: m.PassPlay })));
const MyQuestions = lazy(() => import('./SoloGames').then((m) => ({ default: m.MyQuestions })));

const SOLO = { '/daily': DailyQuiz, '/pass-play': PassPlay, '/my-questions': MyQuestions };

export const isPartyPath = (path) => /^\/(party|play|games-night|cards|daily|pass-play|my-questions)\/?$/.test(path || '');

export default function PartyRoutes() {
  const path = window.location.pathname.replace(/\/$/, '');
  const Page = SOLO[path] || (path === '/party' ? PartyHost : path === '/play' ? PartyPlay : path === '/cards' ? CardsApp : PartyHome);
  return (
    <div id="lc-root">
      <Suspense fallback={<div style={{ background: '#120c24', minHeight: '100vh' }} />}>
        <Page />
      </Suspense>
    </div>
  );
}
