"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, ViewTransition } from "react";
import { fmtClock } from "@/lib/format";
import { newMoves } from "@/lib/league/moves";
import { unseen } from "@/lib/transfers/signings";
import { useLeague } from "@/stores/league-provider";
import { settingsStore, useSettings } from "@/stores/settings-store";
import { MiniScore } from "@/components/duel/Score";
import { Icon } from "@/components/shared/icons";
import { IconButton } from "@/components/shared/ui";
import { ThemePicker } from "./ThemePicker";

const NAV = [
  { href: "/", label: "העימות", icon: "duel" },
  { href: "/matches", label: "משחקים", icon: "matches" },
  { href: "/rivals", label: "יריבים", icon: "rivals" },
  { href: "/moves", label: "חילופים", icon: "moves" },
  { href: "/market", label: "שוק", icon: "market" },
  { href: "/stats", label: "נתונים", icon: "stats" },
  { href: "/transfers", label: "מעברים", icon: "transfers" },
] as const;

export function Header() {
  const path = usePathname();
  const name = useLeague((s) => s.data?.leagueName);
  const gw = useLeague((s) => s.data?.gw);
  const demo = useLeague((s) => s.data?.demo ?? false);
  const openSearch = useLeague((s) => s.openSearch);

  return (
    <>
      <header className="top">
        <div className="top-in">
          <div className="top-id">
            <strong dir="auto">{name ?? "FPL Draft"}</strong>
            {gw && <small>מחזור {gw}</small>}
          </div>
          <MiniScore />
          <nav aria-label="ראשי">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={path === n.href ? "page" : undefined}>
                {path === n.href && <ViewTransition name="nav-pill" share="nav-pill" default="none"><i className="nav-pill" /></ViewTransition>}
                <Icon name={n.icon} filled={path === n.href} /><span>{n.label}</span>{path !== n.href && (n.href === "/transfers" ? <NewUpdates /> : n.href === "/moves" && <NewMoves />)}
              </Link>
            ))}
          </nav>
          <div className="top-tools">
            <button className="search-btn" onClick={() => openSearch()}><Icon name="search" /><span>חיפוש שחקן</span><kbd dir="ltr">Ctrl K</kbd></button>
            <ThemePicker />
            <NotifyButton />
            <Status />
          </div>
        </div>
      </header>
      {demo && (
        <p className="demo-note">מצב הדגמה: צילום מצב מ-29.12, ואחרי חצי דקה נוסף שער מומצא של Cherki. להפעלה אמיתית: <code dir="ltr">npm run dev</code></p>
      )}
    </>
  );
}

const Badge = ({ count, what }: { count: number; what: string }) => count > 0 && <b className="badge" aria-label={`${count} ${what} חדשים`}>{count}</b>;

/** כמה חתימות לא ראיתי, וכמה עדכונים נוספו מאז הביקור האחרון בעמוד המעברים. חילופים נספרים בעמוד שלהם. */
function NewUpdates() {
  const seenAt = useSettings((s) => s.seenAt);
  const told = useSettings((s) => s.signingsSeen);
  const loaded = useSettings((s) => s.loaded);
  const signed = useLeague((s) => (loaded ? unseen(s.news?.signings ?? [], told).length : 0));
  const count = signed + useLeague((s) => (seenAt ? s.market?.updates.filter((u) => u.kind !== "claim" && u.kind !== "new" && u.at !== null && u.at > seenAt).length ?? 0 : 0));
  return <Badge count={count} what="עדכונים" />;
}

/** כמה חילופים בוצעו בליגה מאז הביקור האחרון בעמוד החילופים */
function NewMoves() {
  const seen = useSettings((s) => s.movesSeen);
  return <Badge count={useLeague((s) => newMoves(s.market?.rounds ?? [], seen))} what="חילופים" />;
}

function Status() {
  const error = useLeague((s) => s.error);
  const live = useLeague((s) => s.data?.live);
  const at = useLeague((s) => s.data?.updatedAt);
  const refreshing = useLeague((s) => s.refreshing);
  const refresh = useLeague((s) => s.refresh);
  return (
    <button className="status" onClick={() => void refresh()} disabled={refreshing} title={at ? `עודכן ב-${fmtClock(at)}. לחיצה מרעננת.` : "רענון"}
      data-state={error ? "error" : live ? "live" : "idle"}>
      <i aria-hidden />{error ? "אין חיבור" : !at ? "טוען" : live ? "לייב" : "אין משחקים"}
    </button>
  );
}

function NotifyButton() {
  const on = useSettings((s) => s.notify);
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    setAvailable(typeof Notification !== "undefined" && Notification.permission !== "denied");
  }, []);
  if (!available) return null;

  const toggle = async () => {
    const { setNotify } = settingsStore.getState();
    if (on) return setNotify(false);
    const perm = await Notification.requestPermission();
    setAvailable(perm !== "denied");
    setNotify(perm === "granted");
  };
  const label = on ? "כיבוי התראות" : "הפעלת התראות על שערים וחתימות";
  return <IconButton icon="bell" filled={on} aria-pressed={on} label={label} title={label} onClick={() => void toggle()} />;
}
