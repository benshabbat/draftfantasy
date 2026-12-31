import type { ReactNode } from "react";

/** שחקני הליגה שלא מהעימות שלי, מקופלים */
export function OthersOfLeague({ count, children }: { count: number; children: ReactNode }) {
  if (!count) return null;
  return (
    <details>
      <summary>{count === 1 ? "עוד שחקן אחד של הליגה" : `עוד ${count} שחקנים של הליגה`}</summary>
      {children}
    </details>
  );
}
