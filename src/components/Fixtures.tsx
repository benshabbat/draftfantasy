"use client";

import Link from "next/link";
import { useState } from "react";
import { dayKey, fmtDay, fmtTime, signed, STAT_NAME, XI_NAME } from "@/lib/format";
import { byRelevance } from "@/lib/fixtures";
import { toneOf } from "@/lib/ownership";
import { isGoal } from "@/lib/timeline";
import type { Fixture, MatchEvent } from "@/lib/types";
import { useLeague, useLive, useMyDuel, useOwner, usePlayer, useXiRole } from "@/stores/league-provider";
import { Crest } from "./Crest";
import { MatchStats } from "./MatchStats";
import { MatchXI } from "./MatchXI";
import { PlayerIcon, PlayerName } from "./PlayerIcon";
import { PosTag } from "./PosTag";
import { MatchTimeline } from "./Timeline";
import { Segmented } from "./ui";

export function FixtureStrip() {
  const fixtures = useLive((d) => d.fixtures);
  return (
    <div className="strip" role="group" aria-label="משחקי המחזור">
      {byRelevance(fixtures).map((f) => (
        <Link key={f.id} href={{ pathname: "/matches", hash: `m${f.id}` }} data-phase={f.phase}>
          <span><Crest team={f.home} /><bdi>{f.home}</bdi><b className="num">{f.homeScore ?? ""}</b></span>
          <span><Crest team={f.away} /><bdi>{f.away}</bdi><b className="num">{f.awayScore ?? ""}</b></span>
          <small>{f.phase === "live" ? <bdi>{f.minute}′</bdi> : f.phase === "done" ? "סיום" : fmtTime(f.kickoff)}</small>
        </Link>
      ))}
    </div>
  );
}

type Show = "all" | "live" | "duel";

export function FixtureList() {
  const fixtures = useLive((d) => d.fixtures);
  const duel = useMyDuel();
  const [show, setShow] = useState<Show>("all");
  const ids = new Set([...(duel?.a.slots ?? []), ...(duel?.b.slots ?? [])].map((s) => s.id));
  const list = fixtures.filter((f) => show === "all" || (show === "live" ? f.phase === "live" : f.owned.some((id) => ids.has(id))));
  const groups = [...Map.groupBy(byRelevance(list), (f) => (f.phase === "pre" ? dayKey(f.kickoff) : f.phase))];
  const liveCount = fixtures.filter((f) => f.phase === "live").length;

  return (
    <>
      <Segmented<Show> label="סינון משחקים" value={show} onChange={setShow}
        options={[{ id: "all", label: "הכול" }, { id: "live", label: liveCount ? `בלייב (${liveCount})` : "בלייב" }, { id: "duel", label: "מהעימות שלי" }]} />
      {fixtures.some((f) => f.phase === "pre") && <p className="xi-hint">ההרכבים מופיעים כאן כשהם מתפרסמים, כ-75 דקות לפני כל משחק.</p>}
      {!groups.length && <p className="empty">{show === "live" ? "אין כרגע משחקים בלייב." : "אין משחקים להצגה."}</p>}
      {groups.map(([k, day]) => (
        <section key={k} className="day">
          <h2 data-live={k === "live" || undefined}>{k === "live" ? "עכשיו במשחק" : k === "done" ? "הסתיימו" : fmtDay(day[0]!.kickoff)}</h2>
          <div className="matches">{day.map((f) => <Match key={f.id} f={f} />)}</div>
        </section>
      ))}
    </>
  );
}

type View = "story" | "xi" | "stats";

function Match({ f }: { f: Fixture }) {
  const players = useLive((d) => d.players);
  const managers = useLive((d) => d.managers);
  const rivalId = useMyDuel()?.b.entryId;
  const events = useLeague((s) => s.timelines[f.id]);
  const lineup = useLeague((s) => s.lineups[f.id]);
  const stats = useLeague((s) => s.stats[f.id]);
  const [picked, setPicked] = useState<View | null>(null);
  // לפני הבעיטה ההרכב הוא החדשות. אחריה, מה שקרה.
  // משחק שהסתיים מתחיל סגור, עם הכובשים והעימות בלבד.
  const view = picked ?? (f.phase === "done" ? null : f.phase === "pre" && lineup ? "xi" : "story");
  const pick = (v: View | null) => setPicked(f.phase === "done" && v === picked ? null : v);
  // שני המקורות לא תמיד מתעדכנים באותו רגע. כשהשערים לא מסתדרים עם התוצאה מציגים את מה ש-FPL נותן.
  const told = events !== undefined && events.length > 0 && events.filter((e) => isGoal(e.kind)).length === (f.homeScore ?? 0) + (f.awayScore ?? 0);
  const goals = f.events.filter((e) => e.kind !== "assist" && e.kind !== "yellow");
  const tones = Map.groupBy(f.owned, (id) => toneOf(players[id]?.ownerId, managers, rivalId));
  const duel = [...(tones.get("mine") ?? []), ...(tones.get("rival") ?? [])];
  const rest = tones.get("league") ?? [];
  // אחרי הבעיטה כל שחקן מוצג עם כל מה שהביא או הוריד לו נקודות
  const [Row, list] = f.phase === "pre" ? [OwnedTag, "owned"] : [PointsRow, "earned"];

  return (
    <article id={`m${f.id}`} className="match" data-phase={f.phase}>
      <div className="match-score">
        <Crest team={f.home} /><span>{f.homeName}</span>
        <div className="num">
          {f.phase === "pre" ? <time>{fmtTime(f.kickoff)}</time> : <><b>{f.homeScore}</b><i>:</i><b>{f.awayScore}</b></>}
          <small>{f.phase === "live" ? <>דקה <bdi>{f.minute}</bdi></> : f.phase === "done" ? "סיום" : ""}</small>
        </div>
        <span>{f.awayName}</span><Crest team={f.away} />
      </div>
      {(lineup || stats || f.phase === "done") && <Segmented<View | null> label="מה להציג" options={[{ id: "story" as const, label: f.phase === "pre" ? "השחקנים שלנו" : "מה קרה" }, ...(lineup ? [{ id: "xi" as const, label: "הרכבים" }] : []), ...(stats ? [{ id: "stats" as const, label: "נתונים" }] : [])]} value={view} onChange={pick} />}
      {view === "xi" && lineup ? <MatchXI f={f} lineup={lineup} events={events ?? []} /> : view === "stats" && stats ? <MatchStats f={f} stats={stats.teams} shooters={stats.shooters} defence={stats.defence} /> : <>
      {told && view ? <MatchTimeline f={f} events={events} /> : goals.length > 0 && (
        <div className="scorers"><Events list={goals.filter((e) => e.side === "h")} /><Events list={goals.filter((e) => e.side === "a")} /></div>
      )}
      <div className={list}>
        {duel.map((id) => <Row key={id} id={id} />)}
        {duel.length === 0 && <span className="empty">אף שחקן מהעימות שלך</span>}
      </div>
      {rest.length > 0 && (
        <details>
          <summary>{rest.length === 1 ? "עוד שחקן אחד של הליגה" : `עוד ${rest.length} שחקנים של הליגה`}</summary>
          <div className={list}>{rest.map((id) => <Row key={id} id={id} />)}</div>
        </details>
      )}
      </>}
    </article>
  );
}

function OwnedTag({ id }: { id: number }) {
  const p = usePlayer(id);
  const { owner, tone } = useOwner(p?.ownerId);
  const openPlayer = useLeague((s) => s.openPlayer);
  const xi = useXiRole(p);
  if (!p) return null;
  return (
    <button data-tone={tone} data-off={(p.phase !== "pre" && p.minutes === 0) || undefined} onClick={() => openPlayer(id)}>
      <PlayerIcon player={p} /><bdi>{p.name}</bdi><PosTag type={p.type} id={p.id} />{tone === "league" && <small><bdi>{owner?.manager}</bdi></small>}{xi && <small>{XI_NAME[xi]}</small>}{p.phase !== "pre" && <b className="num" dir="ltr">{p.points}</b>}
    </button>
  );
}

function PointsRow({ id }: { id: number }) {
  const p = usePlayer(id);
  const { owner, tone } = useOwner(p?.ownerId);
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!p) return null;
  return (
    <button data-tone={tone} data-off={p.minutes === 0 || undefined} onClick={() => openPlayer(id)}>
      <PlayerIcon player={p} />
      <span>
        <span className="earned-who"><bdi>{p.name}</bdi><PosTag type={p.type} id={p.id} />{tone === "league" && <small><bdi>{owner?.manager}</bdi></small>}</span>
        <small className="earned-why">
          {p.breakdown.map((l) => <span key={l.stat} data-down={l.points < 0 || undefined}>{STAT_NAME[l.stat] ?? l.stat} <bdi dir="ltr">{signed(l.points)}</bdi></span>)}
          {p.breakdown.length === 0 && (p.minutes > 0 ? "עוד אין נקודות" : p.phase === "live" ? "לא על הדשא" : "לא שיחק")}
        </small>
      </span>
      <b className="num" dir="ltr">{p.points}</b>
    </button>
  );
}

const EVENT_TEXT: Partial<Record<MatchEvent["kind"], string>> = { own: "עצמי", red: "אדום", penSaved: "עצר פנדל", penMissed: "החמיץ פנדל" };

function Events({ list }: { list: MatchEvent[] }) {
  return (
    <ul>
      {list.map((e, i) => (
        <li key={i}><PlayerName id={e.playerId} name={e.name} />{e.count > 1 && ` ×${e.count}`}{EVENT_TEXT[e.kind] && ` (${EVENT_TEXT[e.kind]})`}</li>
      ))}
    </ul>
  );
}
