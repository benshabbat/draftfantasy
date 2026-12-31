"use client";

import { useState } from "react";
import { canPlay } from "@/lib/availability";
import { fmtDay, fmtTime } from "@/lib/format";
import { hotPicks, replacementFor, roundReplacement, type HotPick } from "@/lib/market";
import type { PlayerLive, Pos, Recommendation } from "@/lib/types";
import { useLeague, useLive, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { TeamName } from "./Crest";
import { Icon } from "./icons";
import { NextFixtures } from "./NextFixtures";
import { NextLineup } from "./NextLineup";
import { ManagerName } from "./Owner";
import { PlayerIcon, PlayerLabel, PlayerName } from "./PlayerIcon";
import { RoleTag } from "./RoleTag";
import { DutyBadges, SetPieceBoard } from "./SetPieces";
import { Pending, Segmented } from "./ui";
import { WaiverRace } from "./WaiverRace";

const POSITIONS: { id: Pos; label: string; empty: string }[] = [
  { id: 4, label: "התקפה", empty: "אין חלוץ פנוי ששווה להמליץ עליו כרגע." },
  { id: 3, label: "קישור", empty: "אין קשר פנוי ששווה להמליץ עליו כרגע." },
  { id: 2, label: "הגנה", empty: "אין מגן פנוי ששווה להמליץ עליו כרגע." },
  { id: 1, label: "שוערים", empty: "אין שוער פנוי שפותח בקבוצה שלו." },
];

export function MarketView() {
  const next = useLive((d) => d.next);
  const now = useLive((d) => d.updatedAt);
  const [view, setView] = useState<"picks" | "round" | "lineup" | "set">("picks");

  return (
    <div className="split">
      <div className="market">
        <h1>שוק השחקנים</h1>
        {next?.waivers && next.waivers > now && (
          <p className="notice"><Icon name="clock" />בקשות waiver למחזור {next.gw} נסגרות ב{fmtDay(next.waivers)}, {fmtTime(next.waivers)}.</p>
        )}
        <Segmented label="תצוגה" options={[{ id: "picks", label: "מומלצים" }, { id: "round", label: "לפי מחזור" }, { id: "lineup", label: "ההרכב הבא" }, { id: "set", label: "כדורים נייחים" }]} value={view} onChange={setView} />
        {view === "set" ? <SetPieceBoard /> : view === "round" ? <RoundPicks /> : view === "lineup" ? <NextLineup /> : <Picks />}
      </div>
      <aside className="panel"><WaiverRace /></aside>
    </div>
  );
}

function Picks() {
  const market = useLeague((s) => s.market);
  const error = useLeague((s) => s.marketError);
  const load = useLeague((s) => s.loadMarket);
  const me = useLeague((s) => Number(Object.entries(s.data?.managers ?? {}).find(([, m]) => m.isMe)?.[0] ?? 0));
  const keep = useSettings((s) => s.keep);
  const [pos, setPos] = useState<Pos | 0>(0);
  if (!market) return <Pending error={error} loading="מחשב המלצות" failed="ההמלצות לא נטענו." retry={() => void load()} />;
  const hot = hotPicks(market, me, keep);
  // מי שכבר מופיע למעלה לא חוזר בתקציר, רק כשבוחרים עמדה
  const listed = pos === 0 ? market.recommended.filter((r) => !hot.some((h) => h.rec.id === r.id)) : market.recommended;
  return (
    <>
      <section className="hot">
        <h2><Icon name="fire" />המלצות חמות</h2>
        {hot.length ? <ol>{hot.map((h) => <HotCard key={h.rec.id} h={h} />)}</ol> : <p className="empty">אין כרגע פנוי שעדיף בבירור על מי שיש לך.</p>}
      </section>
      <section className="picks">
        <h2>עוד פנויים מומלצים</h2>
        <Segmented<Pos | 0> label="עמדה" options={[{ id: 0, label: "הכול" }, ...POSITIONS]} value={pos} onChange={setPos} />
      </section>
      {POSITIONS.filter((p) => pos === 0 || pos === p.id).map((p) => {
        const list = listed.filter((r) => r.type === p.id).slice(0, pos === 0 ? 3 : undefined);
        return (
          <section key={p.id} className="picks">
            <h3>{p.label}</h3>
            {list.length ? <ol>{list.map((r) => <Pick key={r.id} rec={r} out={replacementFor(r, market.mine, keep)} />)}</ol> : <p className="empty">{p.empty}</p>}
          </section>
        );
      })}
      <p className="how">הדירוג משלב כושר, ממוצע עונתי, דקות משחק, כדורים נייחים ושלושת המשחקים הבאים. אלה מספרים בלבד: כדאי לבדוק הרכבים ופציעות לפני שמחליטים.</p>
    </>
  );
}

/** מי הכי כדאי מהפנויים במחזור אחד, לפי היריבה באותו שבוע */
function RoundPicks() {
  const market = useLeague((s) => s.market);
  const error = useLeague((s) => s.marketError);
  const load = useLeague((s) => s.loadMarket);
  const keep = useSettings((s) => s.keep);
  const [chosen, setChosen] = useState<number | null>(null);
  if (!market) return <Pending error={error} loading="מחשב המלצות" failed="ההמלצות לא נטענו." retry={() => void load()} />;
  const round = market.byRound.find((r) => r.gw === chosen) ?? market.byRound[0];
  if (!round) return <p className="empty">אין עוד מחזורים קבועים.</p>;
  return (
    <>
      <Segmented<string> label="מחזור" options={market.byRound.map((r) => ({ id: String(r.gw), label: `מחזור ${r.gw}` }))} value={String(round.gw)} onChange={(v) => setChosen(Number(v))} />
      {POSITIONS.map((p) => {
        const list = round.free.filter((r) => r.type === p.id);
        return (
          <section key={p.id} className="picks">
            <h3>{p.label}</h3>
            {list.length ? <ol>{list.map((r) => <Pick key={r.id} rec={r} out={roundReplacement(r, round.mine, keep)} gw={round.gw} />)}</ol> : <p className="empty">{p.empty}</p>}
          </section>
        );
      })}
      <p className="how">הפנויים שצפויים להביא הכי הרבה במחזור {round.gw}, לפי כושר, דקות משחק וקושי היריבה באותו שבוע. ירוק: משחק נוח, אדום: קשה. &quot;במקום&quot; מופיע רק כשהחילוף לא פוגע בך גם במשחקים שאחריו.</p>
    </>
  );
}

/** החלפה עם פער גדול לעומת מי שיש לי עכשיו */
function HotCard({ h }: { h: HotPick }) {
  const p = usePlayer(h.rec.id);
  const out = usePlayer(h.out);
  const openPlayer = useLeague((s) => s.openPlayer);
  const setCompare = useLeague((s) => s.setCompare);
  if (!p || !out) return null;
  return (
    <li className="card">
      <button className="hot-main" onClick={() => openPlayer(p.id)}>
        <PlayerIcon player={p} />
        <PickTitle p={p} />
      </button>
      <p className="swap">במקום <PlayerName id={out.id} name={out.name} />{!canPlay(out.status) && " שלא כשיר"}</p>
      <PickTags rec={h.rec} p={p} />
      <NextFixtures player={p} />
      <p className="draft">
        {h.ahead.length > 0
          ? <>לפניך בתור, ואולי גם {h.ahead.length > 1 ? "צריכים" : "צריך"} את העמדה: {h.ahead.map((id) => <ManagerName key={id} entryId={id} />)}</>
          : p.locked ? "אפשר לקחת רק ב-waiver. אף אחד לפניך לא חסר בעמדה הזאת." : "אף אחד לפניך בתור לא חסר בעמדה הזאת."}
      </p>
      <button className="ghost" onClick={() => setCompare([p.id, out.id])}>השוואה ל-<bdi>{out.name}</bdi></button>
    </li>
  );
}

function PickTitle({ p }: { p: PlayerLive }) {
  return <span className="pick-name"><PlayerLabel player={p} /><small><TeamName team={p.team} />, כושר {p.form.toFixed(1)}, {p.total} נק&apos;</small></span>;
}

function PickTags({ rec, p }: { rec: Recommendation; p: PlayerLive }) {
  return (
    <span className="tags">
      <DutyBadges duties={p.duties} />
      <RoleTag p={p} withStarts />
      {p.seasonMinutes !== null && <i data-plain>{p.seasonMinutes.toLocaleString("en")} דק&apos; העונה</i>}
      {rec.pros.map((x) => <i key={x}>{x}</i>)}
      {rec.cons.map((x) => <i key={x} data-con>{x}</i>)}
    </span>
  );
}

function Pick({ rec, out: outId, gw }: { rec: Recommendation; out: number | null; gw?: number }) {
  const p = usePlayer(rec.id);
  const watched = useSettings((s) => s.watch.includes(rec.id));
  const toggleWatch = useSettings((s) => s.toggleWatch);
  const openPlayer = useLeague((s) => s.openPlayer);
  const out = usePlayer(outId);
  if (!p) return null;
  const label = watched ? "הפסקת מעקב" : "מעקב";

  return (
    <li className="pick">
      <button className="pick-main" onClick={() => openPlayer(p.id)}><PlayerIcon player={p} /><PickTitle p={p} /><PickTags rec={rec} p={p} /></button>
      <NextFixtures player={p} gw={gw} />
      <p className="swap">{out ? <>במקום <PlayerName id={out.id} name={out.name} /></> : "לא עדיף על מי שיש לך"}</p>
      <button className="icon-btn" aria-pressed={watched} aria-label={`${label} אחרי ${p.name}`} title={label} onClick={() => toggleWatch(p.id)}><Icon name="star" filled={watched} /></button>
    </li>
  );
}
