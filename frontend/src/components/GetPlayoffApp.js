import React from 'react';
import { Link } from 'react-router-dom';
import './GetPlayoffApp.css';

// Inside the Hood League iPhone app the playoff league isn't a tab any more: it has its own app,
// Fantasy Playoff Showdown (App Store 4.3, one app per idea). This card points there.
export const PLAYOFF_APP_URL = 'https://apps.apple.com/app/id6843855410';

export default function GetPlayoffApp() {
  return (
    <section className="get-playoff-app">
      <img src="/playoff-app-icon.png" alt="" width="96" height="96" />
      <h1>Fantasy Playoff Showdown</h1>
      <p>Our playoff league has its own app. Draft playoff players with your group, then follow every game together until the championship.</p>
      <a className="get-playoff-app-button" href={PLAYOFF_APP_URL} target="_blank" rel="noopener noreferrer">Get it on the App Store</a>
      <Link to="/" className="get-playoff-app-back">Back to Hood League</Link>
    </section>
  );
}
