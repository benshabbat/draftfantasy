import type { ReactNode } from "react";
import { PATHS } from "./icon-paths";

/** מה שאין בסט: מצבים נייחים. מצוירים על אותה רשת, באותו עובי קו ועם אותן פינות עגולות. */
const DRAWN = {
  corners: (
    <>
      <path d="M11 3v12.2M2.8 20.2l8.2-5 9.8 5" />
      <path d="M6.9 17.9c1.1 1.7 2.6 2.6 4.4 2.6s3.2-.8 4.2-2.3" strokeWidth="1.7" />
      <path d="M11 3.6 19.6 6.8 11 10z" fill="currentColor" strokeWidth="1.6" />
    </>
  ),
  freeKicks: (
    <>
      <circle cx="4.9" cy="18.2" r="3" fill="currentColor" stroke="none" />
      <path d="M4.9 11.7C6.4 6.8 11 4.2 18 5M14.7 1.9 18.2 5l-3.1 3.5" />
      <path d="M12.6 13.7V20M16.7 13.7V20M20.8 13.7V20" strokeWidth="2.6" />
    </>
  ),
  penalties: (
    <>
      <path d="M2.5 18V6.5A1.5 1.5 0 0 1 4 5h16a1.5 1.5 0 0 1 1.5 1.5V18" />
      <path d="M7.2 6v9M12 6v5M16.8 6v9M3.5 10h17" strokeWidth="1.2" opacity=".6" />
      <circle cx="12" cy="16.8" r="3.7" fill="currentColor" stroke="none" />
    </>
  ),
} satisfies Record<string, ReactNode>;

type Drawn = keyof typeof DRAWN;
export type IconName = keyof typeof PATHS | Drawn;
const isDrawn = (name: IconName): name is Drawn => name in DRAWN;

export function Icon({ name, filled = false }: { name: IconName; filled?: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      {isDrawn(name)
        ? <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{DRAWN[name]}</g>
        : <path d={PATHS[name][filled ? "solid" : "line"]} />}
    </svg>
  );
}
