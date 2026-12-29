"use client";

import type { ReactNode } from "react";
import { useLeague } from "@/stores/league-provider";

/** מציג את התוכן רק כשיש נתוני ליגה, אחרת מסך תקלה או טעינה. */
export function Ready({ children }: { children: ReactNode }) {
  const loaded = useLeague((s) => s.data !== null);
  const error = useLeague((s) => s.error);
  const refresh = useLeague((s) => s.refresh);
  if (loaded) return children;
  if (error) {
    return (
      <div className="blank">
        <h1>אין חיבור לנתוני הליגה</h1>
        <p>האתר של FPL Draft לא ענה. זה קורה בעיקר בזמן עיבוד waiver או נעילת מחזור.</p>
        <button className="solid" onClick={() => void refresh()}>לנסות שוב</button>
      </div>
    );
  }
  return <Loading />;
}

export function Loading() {
  return <div className="blank" aria-busy><div className="pitch ghost-pitch" /><p>טוען את הליגה</p></div>;
}
