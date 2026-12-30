// Must stay first: fills in features old smart-TV browsers are missing.
import './polyfills';
// TV remote: arrow keys move a highlight between buttons; TV-only layout tweaks.
import './tvNavigation';
import './TvScreen.css';
import React from 'react';
import ReactDOM from 'react-dom';
import App from './App';
import { AuthProvider } from './AuthContext';
import ErrorBoundary from './ErrorBoundary';
import { finishWebSignIn } from './native/googleSignIn';
// iPhone apps: "Update available" pop-up (does nothing on the website).
import AppUpdatePrompt from './native/appUpdate';
// Hood League and Weltzcraft Games iPhone apps: "Loving ...?" review pop-up (does nothing on the website).
import HoodLovingPrompt from './native/loving';
// iPhone app: nearby-phones drafts (does nothing on the website).
import './offline/nearbyDraft';
// iPhone app: download the latest player list each day (does nothing on the website).
import './data/livePlayerData';

// Back from "Sign in with Google": finish signing in first, so every page opens signed in.
finishWebSignIn().catch(() => {}).finally(() => {
  ReactDOM.render(
    <React.StrictMode>
      <ErrorBoundary>
        <AuthProvider>
          <App />
          <AppUpdatePrompt />
          <HoodLovingPrompt />
        </AuthProvider>
      </ErrorBoundary>
    </React.StrictMode>,
    document.getElementById('root')
  );
});

// Lets the site open with no internet for a draft saved to this device (see public/sw.js).
if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
  // When a fixed offline cache takes over, reload once so the page comes from it.
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => console.warn('Offline support is unavailable:', error));
  });
}
