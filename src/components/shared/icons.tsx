import type { ReactNode } from "react";

const PATHS = {
  duel: <><rect x="3" y="4.5" width="18" height="15" rx="2.5" /><path d="M12 4.5v15" /><circle cx="12" cy="12" r="2.6" /></>,
  matches: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  rivals: <path d="M4 20V11M10 20V4M16 20v-6M21 20H3" />,
  stats: <path d="M4 4v16h16M7.5 15.5l4-5 3.2 2.8L20 7" />,
  news: <path d="M7 7h13l-3.5-3.5M17 17H4l3.5 3.5" />,
  moves: <path d="M8 20V4L4.5 7.5M16 4v16l3.5-3.5" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  bell: <><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" /><path d="M10 20.5h4" /></>,
  star: <path d="m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z" />,
  market: <path d="M4 9.5 5.5 4h13L20 9.5M4 9.5V20h16V9.5M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M9.5 20v-5.5h5V20" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  palette: <><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.9-.9 1.7-1.9-.3-1.4.5-2.6 2-2.6h1.8a3 3 0 0 0 3-3c0-5.2-3.9-9.5-8.5-9.5z" /><path d="M7.5 12h.01M9.5 8h.01M14.5 8h.01" strokeWidth="2.6" /></>,
  corners: <path d="M7 21V3.5l10 4.2-10 4.2M3.5 21c.8-2.4 6.2-2.4 7 0" />,
  freeKicks: <><circle cx="6.5" cy="17.5" r="3" /><path d="M11 15.5C13 8 17 5.5 20.5 5.5M16.5 3.5l4 2-2.6 3.6" /></>,
  penalties: <><path d="M3.5 13V5h17v8" /><circle cx="12" cy="17.8" r="2.7" /></>,
  compare: <path d="M12 4v16M8 8H3.5M8 12H5.5M8 16H3.5M16 8h4.5M16 12h2.5M16 16h4.5" />,
  goal: <><circle cx="12" cy="12" r="8.5" /><path d="m12 8.2 3.6 2.6-1.4 4.2H9.8l-1.4-4.2zM12 3.5v4.7M20.1 9.4l-4.5 1.4M17 18.9l-2.8-3.9M7 18.9 9.8 15M3.9 9.4l4.5 1.4" /></>,
  fire: <path d="M12 3c.5 3.2 5.5 5.3 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.3 1.2-3.7 2.2-4.8.2 1.5.9 2.3 1.7 2.5C10 8.3 10.5 5.3 12 3z" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, filled }: { name: IconName; filled?: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}
