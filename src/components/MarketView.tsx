"use client";

import { useEffect, useState } from "react";
import { fmtAgo, fmtDay, fmtTime } from "@/lib/format";
import { ARRIVALS, STAGE_NAME, UPDATED, type Arrival } from "@/lib/january";
import { replacementFor } from "@/lib/market";
import { easeLevel } from "@/lib/strength";
import { fold } from "@/lib/text";
import type { Pos, Recommendation } from "@/lib/types";
import { useLeague, useLive, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { Crest, TeamName } from "./Crest";
import { Icon } from "./icons";
import { DutyBadges, SetPieceBoard } from "./SetPieces";
import { PlayerIcon, PlayerName } from "./PlayerIcon";
import { PlayerRow } from "./PlayerRow";
import { PosTag } from "./PosTag";

const POSITIONS: { type: Pos; label: string; empty: string }[] = [
  { type: 4, label: "התקפה", empty: "אין חלוץ פנוי ששווה להמליץ עליו כרגע." },
  { type: 3, label: "קישור", empty: "אין קשר פנוי ששווה להמליץ עליו כרגע." },
  { type: 2, label: "הגנה", empty: "אין מגן פנוי ששווה להמליץ עליו כרגע." },
  { type: 1, label: "שוערים", empty: "אין שוער פנוי שפותח בקבוצה שלו." },
];

export function MarketView() {
  const market = useLeague((s) => s.market);
  const error = useLeague((s) => s.marketError);
  const load = useLeague((s) => s.loadMarket);
  const next = useLive((d) => d.next);
  const now = useLive((d) => d.updatedAt);
  const [view, setView] = useState<"picks" | "set">("picks");
  const [pos, setPos] = useState<Pos | 0>(0);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="market">
      <div className="market-main">
        <div className="segmented view-switch" role="group" aria-label="תצוגה">
          <button aria-pressed={view === "picks"} onClick={() => setView("picks")}>מומלצים</button>
          <button aria-pressed={view === "set"} onClick={() => setView("set")}>כדורים נייחים</button>
        </div>
        <h1>{view === "picks" ? "פנויים מומלצים" : "מי בועט"}</h1>
        {next?.waivers && next.waivers > now && (
          <p className="notice"><Icon name="clock" />בקשות waiver למחזור {next.gw} נסגרות ב{fmtDay(next.waivers)}, {fmtTime(next.waivers)}.</p>
        )}
        {view === "set" ? <SetPieceBoard /> : <>
        <div className="segmented" role="group" aria-label="עמדה">
          <button aria-pressed={pos === 0} onClick={() => setPos(0)}>הכול</button>
          {POSITIONS.map((p) => <button key={p.type} aria-pressed={pos === p.type} onClick={() => setPos(p.type)}>{p.label}</button>)}
        </div>
        {!market ? (
          <p className="empty">{error ? <>ההמלצות לא נטענו. <button className="link" onClick={() => void load()}>לנסות שוב</button></> : "מחשב המלצות"}</p>
        ) : (
          POSITIONS.filter((p) => pos === 0 || pos === p.type).map((p) => {
            const list = market.recommended.filter((r) => r.type === p.type).slice(0, pos === 0 ? 3 : undefined);
            return (
              <section key={p.type} className="picks">
                <h2>{p.label}</h2>
                {list.length ? <ol>{list.map((r) => <Pick key={r.id} rec={r} />)}</ol> : <p className="empty">{p.empty}</p>}
              </section>
            );
          })
        )}
        <p className="how">הדירוג משלב כושר, ממוצע עונתי, דקות משחק, כדורים נייחים ושלושת המשחקים הבאים. אלה מספרים בלבד: כדאי לבדוק הרכבים ופציעות לפני שמחליטים.</p>
        </>}
      </div>
      <Arrivals newcomers={market?.newcomers ?? []} />
    </div>
  );
}

function Pick({ rec }: { rec: Recommendation }) {
  const p = usePlayer(rec.id);
  const mine = useLeague((s) => s.market?.mine) ?? [];
  const keep = useSettings((s) => s.keep);
  const watched = useSettings((s) => s.watch.includes(rec.id));
  const toggleWatch = useSettings((s) => s.toggleWatch);
  const upcoming = useLive((d) => (p ? d.upcoming[p.teamId] : undefined));
  const openPlayer = useLeague((s) => s.openPlayer);
  const out = usePlayer(replacementFor(rec, mine, keep));
  if (!p) return null;

  return (
    <li className="pick">
      <button className="pick-main" onClick={() => openPlayer(p.id)}>
        <PlayerIcon player={p} />
        <span className="pick-name">
          <strong><bdi>{p.name}</bdi> <PosTag type={p.type} /></strong>
          <small><TeamName team={p.team} />, כושר {p.form.toFixed(1)}, {p.total} נק&apos; העונה</small>
        </span>
        <span className="tags">
          <DutyBadges duties={p.duties} />
          {rec.pros.map((x) => <i key={x}>{x}</i>)}
          {rec.cons.map((x) => <i key={x} data-con>{x}</i>)}
        </span>
      </button>
      <ul className="run" aria-label="המשחקים הבאים">
        {upcoming?.slice(0, 3).map((u) => (
          <li key={u.gw} data-ease={easeLevel(rec.type <= 2 ? u.easeDef : u.easeAtk)}><Crest team={u.opponent} /><bdi>{u.opponent}</bdi><small>{u.home ? "בית" : "חוץ"}</small></li>
        ))}
      </ul>
      <p className="swap">{out ? <>במקום <PlayerName id={out.id} name={out.name} /></> : "לא עדיף על מי שיש לך"}</p>
      <button className="icon-btn" aria-pressed={watched} aria-label={watched ? `הפסקת מעקב אחרי ${p.name}` : `מעקב אחרי ${p.name}`} title={watched ? "הפסקת מעקב" : "מעקב"} onClick={() => toggleWatch(p.id)}><Icon name="star" filled={watched} /></button>
    </li>
  );
}

function Arrivals({ newcomers }: { newcomers: number[] }) {
  return (
    <aside className="arrivals">
      <h2>מגיעים בינואר</h2>
      <p className="empty">החלון נפתח ב-1.1 ונסגר ב-2.2 ב-01:00. נכון ל-{fmtDay(`${UPDATED}T12:00:00Z`)}. עד חתימה אלה דיווחים, לא עובדות.</p>
      {newcomers.length > 0 && (
        <section><h3>כבר נוספו ל-FPL</h3>{newcomers.slice(0, 10).map((id) => <PlayerRow key={id} id={id} />)}</section>
      )}
      <ul>{ARRIVALS.map((a) => <ArrivalItem key={a.name} a={a} />)}</ul>
    </aside>
  );
}

function ArrivalItem({ a }: { a: Arrival }) {
  // הכותרת האחרונה על השחקן מתוך החדשות החיות
  const latest = useLeague((s) => s.news?.items.find((i) => { const t = fold(i.title); return a.keywords.some((k) => t.includes(k)); }));
  return (
    <li className="arrival">
      <header>
        <Crest team={a.to} />
        <div><strong><bdi>{a.name}</bdi> <PosTag type={a.type} /></strong><small><bdi>{a.from}</bdi> ל-<bdi>{a.to}</bdi></small></div>
        <span data-stage={a.stage}>{STAGE_NAME[a.stage]}</span>
      </header>
      <p>{a.note}</p>
      <p className="draft">{a.draft}</p>
      <p className="src">
        <a href={a.source.url} target="_blank" rel="noreferrer">{a.source.name}</a>
        {latest && <a href={latest.url} target="_blank" rel="noreferrer">כותרת חדשה{latest.at && `, ${fmtAgo(latest.at)}`}</a>}
      </p>
    </li>
  );
}
