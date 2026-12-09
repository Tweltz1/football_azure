// Line icons for the Fantasy Playoff Showdown app (tab bar, buttons). Drawn here so they look the same on every phone
// (emoji differ by iOS version and read as a web page).
import React from 'react';

const Svg = ({ children, size = 24, fill = 'none', ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
    {children}
  </svg>
);

export const HomeIcon = (p) => <Svg {...p}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></Svg>;
export const ShieldIcon = (p) => <Svg {...p}><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6L12 3Z" /><path d="m8.8 12 2.2 2.2 4.2-4.4" /></Svg>;
export const ChatIcon = (p) => <Svg {...p}><path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-8l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z" /></Svg>;
export const DraftIcon = (p) => <Svg {...p}><rect x="4" y="3.5" width="16" height="17" rx="2.5" /><path d="M8 8h8M8 12h8M8 16h5" /></Svg>;
export const LiveIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="2.5" /><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" /></Svg>;
export const TrophyIcon = (p) => <Svg {...p}><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5a2.5 2.5 0 0 0 3 4M16 6h3a2.5 2.5 0 0 1-3 4" /><path d="M12 13v3.5M8.5 20.5h7M9.5 20.5c0-2 1.1-4 2.5-4s2.5 2 2.5 4" /></Svg>;
export const MoreIcon = (p) => <Svg {...p}><circle cx="5.5" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18.5" cy="12" r="1.3" fill="currentColor" /></Svg>;
export const PersonIcon = (p) => <Svg {...p}><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" /></Svg>;
export const PlusIcon = (p) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>;
export const TicketIcon = (p) => <Svg {...p}><path d="M3.5 8.5V6.5a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v2a2.5 2.5 0 0 0 0 5v2a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-2a2.5 2.5 0 0 0 0-5Z" /><path d="M14 6v12" strokeDasharray="2 2.4" /></Svg>;
export const BellIcon = (p) => <Svg {...p}><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2Z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></Svg>;
export const ChevronLeft = (p) => <Svg {...p}><path d="m15 5-7 7 7 7" /></Svg>;
export const ChevronRight = (p) => <Svg {...p}><path d="m9 5 7 7-7 7" /></Svg>;
export const EyeIcon = (p) => <Svg {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></Svg>;
export const ClockIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Svg>;
export const ChartIcon = (p) => <Svg {...p}><path d="M4 20h16" /><path d="M7 16v-5M12 16V7M17 16v-8" /></Svg>;
export const UsersIcon = (p) => <Svg {...p}><circle cx="9" cy="9" r="3.3" /><path d="M3.5 19.5c.9-3 3-4.5 5.5-4.5s4.6 1.5 5.5 4.5" /><path d="M15.5 6a3 3 0 0 1 0 6M17.5 15.2c1.6.6 2.6 2 3 4.3" /></Svg>;

export const AppleLogo = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 17 20" aria-hidden="true" focusable="false">
    <path fill="currentColor" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1ZM11.5 3c.7-.9 1.2-2 1-3.2-1 .1-2.2.7-2.9 1.5-.6.7-1.2 1.9-1.1 3.1 1.2.1 2.3-.6 3-1.4Z" />
  </svg>
);

export const GoogleLogo = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true" focusable="false">
    <path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5Z" />
    <path fill="#34A853" d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.8.9-3.1.9-2.4 0-4.4-1.6-5.1-3.7H.9v2.3A9 9 0 0 0 9 18Z" />
    <path fill="#FBBC05" d="M3.9 10.7a5.4 5.4 0 0 1 0-3.4V5H.9a9 9 0 0 0 0 8l3-2.3Z" />
    <path fill="#EA4335" d="M9 3.6c1.3 0 2.5.5 3.4 1.4L15 2.4A9 9 0 0 0 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6Z" />
  </svg>
);

/** The app's mark: a gold trophy on a midnight tile with a football-lace stripe. */
export const AppMark = ({ size = 88 }) => (
  <svg width={size} height={size} viewBox="0 0 88 88" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="pa-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1c2a52" /><stop offset="1" stopColor="#0a1024" /></linearGradient>
      <linearGradient id="pa-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe08a" /><stop offset="1" stopColor="#e09a1c" /></linearGradient>
    </defs>
    <rect width="88" height="88" rx="22" fill="url(#pa-tile)" />
    <path d="M30 20h28v15a14 14 0 0 1-28 0V20Z" fill="url(#pa-gold)" />
    <path d="M30 25h-7a7 7 0 0 0 8 11M58 25h7a7 7 0 0 1-8 11" fill="none" stroke="url(#pa-gold)" strokeWidth="4" strokeLinecap="round" />
    <rect x="41" y="48" width="6" height="10" rx="1.5" fill="url(#pa-gold)" />
    <rect x="31" y="58" width="26" height="8" rx="3" fill="url(#pa-gold)" />
    <path d="M37 27h14M39 31.5h10" stroke="#0a1024" strokeOpacity=".35" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);
