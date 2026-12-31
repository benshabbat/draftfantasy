import type { ReactNode } from "react";

/** הגדרות שכמה ציורים משתמשים בהן, פעם אחת בדף */
export const SvgDefs = ({ children }: { children: ReactNode }) => <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden><defs>{children}</defs></svg>;

/** קווי המגרש, לרוחב. tall: אותו ציור לאורך. */
export const PitchLines = ({ className, tall }: { className: string; tall?: boolean }) => (
  <svg className={className} viewBox={tall ? "0 0 680 1050" : "0 0 1050 680"} preserveAspectRatio="none" aria-hidden>
    <g fill="none" stroke="currentColor" strokeWidth={tall ? 1.5 : 2} transform={tall ? "matrix(0 1 1 0 0 0)" : undefined}>
      <circle cx="525" cy="340" r="92" vectorEffect="non-scaling-stroke" />
      <path d="M14 14H1036V666H14ZM525 14V666M14 138H179V542H14M14 248H69V432H14M1036 138H871V542H1036M1036 248H981V432H1036M179 267A92 92 0 0 1 179 413M871 267A92 92 0 0 0 871 413" vectorEffect="non-scaling-stroke" />
    </g>
  </svg>
);

/** שלבי הצבע של גרדיאנט */
export const Stops = ({ list }: { list: [offset: string, color: string, opacity: string][] }) =>
  list.map(([offset, color, opacity]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />);
