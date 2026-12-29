"use client";

import type { ReactNode } from "react";
import type { LiveState } from "@/lib/types";
import { useLive } from "./LiveProvider";

/** עוטף מסך שצריך את נתוני הליגה, ומטפל בטעינה ובתקלה. */
export function Screen({ children }: { children: (s: LiveState) => ReactNode }) {
  const { state, error, refresh } = useLive();
  if (state) return children(state);
  if (error) {
    return (
      <div className="blank">
        <h1>אין חיבור לנתוני הליגה</h1>
        <p>האתר של FPL Draft לא ענה. זה קורה בעיקר בזמן עיבוד waiver או נעילת מחזור.</p>
        <button className="solid" onClick={refresh}>לנסות שוב</button>
      </div>
    );
  }
  return <div className="blank" aria-busy><div className="pitch ghost-pitch" /><p>טוען את הליגה</p></div>;
}
