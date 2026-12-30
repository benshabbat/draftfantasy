"use client";

import { useEffect, useState } from "react";
import { fmtAgo, fmtDay, fmtTime } from "@/lib/format";
import { ARRIVALS, MOVE_NAME, MOVES, STAGE_NAME, UPDATED, type Arrival, type Move } from "@/lib/january";
import { replacementFor } from "@/lib/market";
import { easeLevel } from "@/lib/strength";
import { fold } from "@/lib/text";
import type { NewsItem, Pos, Recommendation } from "@/lib/types";
import { useLeague, useLive, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { Crest, ManagerBadge, TeamName } from "./Crest";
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
      <Transfers newcomers={market?.newcomers ?? []} moves={market?.moves ?? {}} />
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

function Transfers({ newcomers, moves }: { newcomers: number[]; moves: Record<string, number> }) {
  const [tab, setTab] = useState<"in" | "out">("in");
  const mine = useLeague((s) => s.market?.mine) ?? [];
  // קודם מי שנמצא אצלי, ואחריו לפי הסדר ברשימה
  const isMine = (m: Move) => mine.some((x) => x.id === moves[m.name]);
  const sorted = [...MOVES.filter(isMine), ...MOVES.filter((m) => !isMine(m))];

  return (
    <aside className="arrivals">
      <h2>מעברים בינואר</h2>
      <p className="empty">החלון נפתח ב-1.1 ונסגר ב-2.2 ב-01:00. נכון ל-{fmtDay(`${UPDATED}T12:00:00Z`)}. עד חתימה אלה דיווחים, לא עובדות.</p>
      <div className="segmented" role="group" aria-label="סוג מעבר">
        <button aria-pressed={tab === "in"} onClick={() => setTab("in")}>מגיעים לליגה</button>
        <button aria-pressed={tab === "out"} onClick={() => setTab("out")}>עוזבים ועוברים</button>
      </div>
      {tab === "in" ? <>
        {newcomers.length > 0 && (
          <section><h3>כבר נוספו ל-FPL</h3>{newcomers.slice(0, 10).map((id) => <PlayerRow key={id} id={id} />)}</section>
        )}
        <ul>{ARRIVALS.map((a) => <ArrivalItem key={a.name} a={a} />)}</ul>
      </> : <ul>{sorted.map((m) => <MoveItem key={m.name} m={m} id={moves[m.name] ?? null} />)}</ul>}
    </aside>
  );
}

function ArrivalItem({ a }: { a: Arrival }) {
  // הכותרת האחרונה על השחקן מתוך החדשות החיות
  const latest = useLeague((s) => s.news?.items.find((i) => { const t = fold(i.title); return a.keywords.some((k) => t.includes(k)); }));
  return (
    <li className="arrival">
      <header>
        <strong><bdi>{a.name}</bdi> <PosTag type={a.type} /></strong>
        <span data-stage={a.stage}>{STAGE_NAME[a.stage]}</span>
        <Route from={a.from} to={a.to} />
      </header>
      <p>{a.note}</p>
      <p className="draft">{a.draft}</p>
      <Source source={a.source} latest={latest} />
    </li>
  );
}

function MoveItem({ m, id }: { m: Move; id: number | null }) {
  const p = usePlayer(id);
  const owner = useLeague((s) => (p?.ownerId ? s.data?.managers[p.ownerId] : undefined));
  const openPlayer = useLeague((s) => s.openPlayer);
  const latest = useLeague((s) => (id === null ? undefined : s.news?.items.find((i) => i.players.some((x) => x.id === id))));
  return (
    <li className="arrival" data-mine={owner?.isMe || undefined}>
      <header>
        <strong>{p ? <button onClick={() => openPlayer(p.id)}><bdi>{m.name}</bdi></button> : <bdi>{m.name}</bdi>} {p && <PosTag type={p.type} />}</strong>
        <span data-stage={m.stage}>{MOVE_NAME[m.stage]}</span>
        <Route from={m.from} to={m.to} open={m.stage !== "stays"} />
        {p && (
          <span className="held named" data-tone={owner ? (owner.isMe ? "mine" : "league") : "free"}>
            {owner ? <><ManagerBadge entryId={p.ownerId!} />{owner.isMe ? "שלי" : <bdi>{owner.manager}</bdi>}</> : "פנוי"}
          </span>
        )}
      </header>
      <p>{m.note}</p>
      <p className="draft">{m.draft}</p>
      <Source source={m.source} latest={latest} />
    </li>
  );
}

/** מאיזו קבוצה לאיזו, עם הסמלים */
function Route({ from, to, open = true }: { from: string; to: string | null; open?: boolean }) {
  return (
    <span className="route">
      <TeamName team={from} />
      {(to ?? open) && <><i role="img" aria-label="אל">←</i>{to ? <TeamName team={to} /> : <span className="unknown">עוד לא ידוע לאן</span>}</>}
    </span>
  );
}

function Source({ source, latest }: { source: { name: string; url: string }; latest: NewsItem | undefined }) {
  return (
    <p className="src">
      <a href={source.url} target="_blank" rel="noreferrer">{source.name}</a>
      {latest && <a href={latest.url} target="_blank" rel="noreferrer">כותרת חדשה{latest.at && `, ${fmtAgo(latest.at)}`}</a>}
    </p>
  );
}
