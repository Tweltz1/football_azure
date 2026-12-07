// Sign-in page for playoff league links on the website (hood-league.com/playoffs/...). Same screen as the
// Fantasy Playoff Showdown app's welcome: shows which league you're joining, then Apple, Google or email.
// After sign-in you land back on the same link.
import React from 'react';
import PlayoffWelcome from '../playoffapp/PlayoffWelcome';
import './Playoffs.css';

export default function PlayoffLogin() {
  return <PlayoffWelcome />;
}
