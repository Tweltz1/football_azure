import React from 'react';
import { canSignInWithApple, signInWithApple } from './account';

// Apple's logo as Apple's own system font draws it (U+F8FF in San Francisco), the same way the approved
// Curbsy app shows it. Never a hand-drawn logo, and never inside Google's colored circle: App Review
// rejected Weltzcraft Games 1.0 (build 53, 2026-12-04, guideline 4) for exactly that.
export const APPLE_LOGO = '\uF8FF';

// Only Apple devices have that font; elsewhere (Windows, Android browsers) the button is plain text.
const hasAppleFont = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.userAgent || '');

export function AppleGlyph({ className = 'lcp-apple-logo' }) {
  return hasAppleFont() ? <span className={className} aria-hidden="true">{APPLE_LOGO}</span> : null;
}

/**
 * "Sign in with Apple", shown next to every Google button inside the iPhone apps (App Store guideline 4.8
 * asks for it wherever another sign-in is offered), and on the website.
 * Apple's Human Interface Guidelines allow only a few titles on the button, so it always says
 * "Sign in with Apple"; `label` (why to sign in) shows as small text under it instead.
 * `before` runs first, e.g. to save the table code so the page comes back to it after the reload.
 */
export default function AppleSignIn({ label, before }) {
  if (!canSignInWithApple()) return null;
  const why = label && label !== 'Sign in with Apple' ? label.replace(/^Sign in with Apple\s*/i, '').replace(/^to /, 'Sign in to ') : '';
  return (
    <span className="lcp-apple-wrap">
      <button type="button" className="lcp-apple" onClick={() => { if (before) before(); signInWithApple(); }}>
        <AppleGlyph />Sign in with Apple
      </button>
      {why && <small className="lcp-apple-why">{why.replace(/^./, (c) => c.toUpperCase())}</small>}
    </span>
  );
}
