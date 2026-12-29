"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { fmtClock } from "@/lib/format";
import { useLive } from "./LiveProvider";

const NAV = [
  { href: "/", label: "העימות שלי" },
  { href: "/matches", label: "משחקים" },
  { href: "/rivals", label: "יריבים" },
  { href: "/news", label: "מעברים" },
];

export function Header() {
  const path = usePathname();
  const { state, error, refreshing, refresh } = useLive();

  return (
    <header className="top">
      <div className="top-id">
        <strong><bdi>{state?.leagueName ?? "FPL Draft"}</bdi></strong>
        {state && <span>מחזור {state.gw}</span>}
      </div>
      <nav aria-label="ראשי">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={path === n.href ? "page" : undefined}>{n.label}</Link>
        ))}
      </nav>
      <div className="top-status">
        <NotifyButton />
        <button className="status" onClick={refresh} disabled={refreshing} title="רענון עכשיו"
          data-state={error ? "error" : state?.live ? "live" : "idle"}>
          <i aria-hidden />
          {error ? "אין חיבור, מנסה שוב" : state ? (
            <>{state.live ? "לייב" : "אין משחקים כרגע"}<time suppressHydrationWarning>{fmtClock(state.updatedAt)}</time></>
          ) : "טוען"}
        </button>
      </div>
      {state?.demo && (
        <p className="demo-note">מצב הדגמה: צילום מצב מ-29.12, ואחרי חצי דקה נוסף שער מומצא של Cherki. להפעלה אמיתית: <code dir="ltr">npm run dev</code></p>
      )}
    </header>
  );
}

function NotifyButton() {
  const [perm, setPerm] = useState<NotificationPermission | "none">("none");
  useEffect(() => {
    if (typeof Notification !== "undefined") setPerm(Notification.permission);
  }, []);
  if (perm !== "default") return null;
  return (
    <button className="ghost" onClick={async () => setPerm(await Notification.requestPermission())}>הפעלת התראות על שערים</button>
  );
}
