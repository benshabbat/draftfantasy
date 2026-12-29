"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { fmtClock } from "@/lib/format";
import { useLeague } from "@/stores/league-provider";
import { settingsStore, useSettings } from "@/stores/settings-store";

const NAV = [
  { href: "/", label: "העימות שלי" },
  { href: "/matches", label: "משחקים" },
  { href: "/rivals", label: "יריבים" },
  { href: "/news", label: "מעברים" },
] as const;

export function Header() {
  const path = usePathname();
  const name = useLeague((s) => s.data?.leagueName);
  const gw = useLeague((s) => s.data?.gw);
  const demo = useLeague((s) => s.data?.demo ?? false);

  return (
    <header className="top">
      <div className="top-id">
        <strong><bdi>{name ?? "FPL Draft"}</bdi></strong>
        {gw && <span>מחזור {gw}</span>}
      </div>
      <nav aria-label="ראשי">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={path === n.href ? "page" : undefined}>{n.label}</Link>
        ))}
      </nav>
      <div className="top-status"><NotifyButton /><Status /></div>
      {demo && (
        <p className="demo-note">מצב הדגמה: צילום מצב מ-29.12, ואחרי חצי דקה נוסף שער מומצא של Cherki. להפעלה אמיתית: <code dir="ltr">npm run dev</code></p>
      )}
    </header>
  );
}

function Status() {
  const error = useLeague((s) => s.error);
  const live = useLeague((s) => s.data?.live);
  const at = useLeague((s) => s.data?.updatedAt);
  const refreshing = useLeague((s) => s.refreshing);
  const refresh = useLeague((s) => s.refresh);
  return (
    <button className="status" onClick={() => void refresh()} disabled={refreshing} title="רענון עכשיו"
      data-state={error ? "error" : live ? "live" : "idle"}>
      <i aria-hidden />
      {error ? "אין חיבור, מנסה שוב" : at ? <>{live ? "לייב" : "אין משחקים כרגע"}<time>{fmtClock(at)}</time></> : "טוען"}
    </button>
  );
}

function NotifyButton() {
  const on = useSettings((s) => s.notify);
  const [supported, setSupported] = useState(false);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    setSupported(typeof Notification !== "undefined");
    setBlocked(typeof Notification !== "undefined" && Notification.permission === "denied");
  }, []);
  if (!supported || blocked) return null;

  const toggle = async () => {
    const { setNotify } = settingsStore.getState();
    if (on) return setNotify(false);
    const perm = await Notification.requestPermission();
    setBlocked(perm === "denied");
    setNotify(perm === "granted");
  };
  return <button className="ghost" aria-pressed={on} onClick={() => void toggle()}>{on ? "כיבוי התראות" : "הפעלת התראות על שערים"}</button>;
}
