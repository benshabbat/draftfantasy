"use client";

import { useState } from "react";
import { fmtTime, signed, statName, XI_NAME } from "@/lib/format";
import { hasStarted } from "@/lib/league/fixtures";
import type { Tone } from "@/lib/league/ownership";
import { isGoal } from "@/lib/match/timeline";
import type { Fixture, MatchEvent, PlayerLive } from "@/lib/types";
import { useLeague, useMyRivalId, useXiRole } from "@/stores/league-provider";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon, PlayerName } from "@/components/shared/PlayerIcon";
import { Segmented } from "@/components/shared/ui";
import { LeagueName, LeaguePlayers, MatchHead } from "./MatchParts";
import { MatchStats } from "./MatchStats";
import { MatchXI } from "./MatchXI";
import { MatchTimeline } from "./Timeline";

type View = "story" | "xi" | "stats";

/** משחק אחד: התוצאה, מה קרה בו, ההרכבים, הנתונים והשחקנים של הליגה */
export function MatchCard({ f }: { f: Fixture }) {
  const rivalId = useMyRivalId();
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
  // אחרי הבעיטה כל שחקן מוצג עם כל מה שהביא או הוריד לו נקודות
  const [Row, list] = f.phase === "pre" ? [OwnedTag, "owned"] as const : [PointsRow, "earned lined"] as const;

  return (
    <article id={`m${f.id}`} className="match" data-phase={f.phase}>
      <MatchHead f={f}>
        {f.phase === "pre" ? <time>{fmtTime(f.kickoff)}</time> : <><b>{f.homeScore}</b><i>:</i><b>{f.awayScore}</b></>}
        <small>{f.phase === "live" ? <>דקה <bdi>{f.minute}</bdi></> : f.phase === "done" ? "סיום" : ""}</small>
      </MatchHead>
      {(lineup || stats || f.phase === "done") && <Segmented<View | null> label="מה להציג" options={[{ id: "story" as const, label: f.phase === "pre" ? "השחקנים שלנו" : "מה קרה" }, ...(lineup ? [{ id: "xi" as const, label: "הרכבים" }] : []), ...(stats ? [{ id: "stats" as const, label: "נתונים" }] : [])]} value={view} onChange={pick} />}
      {view === "xi" && lineup ? <MatchXI f={f} lineup={lineup} events={events ?? []} /> : view === "stats" && stats ? <MatchStats f={f} stats={stats.teams} shooters={stats.shooters} defence={stats.defence} /> : <>
      {told && view ? <MatchTimeline f={f} events={events} /> : goals.length > 0 && (
        <div className="scorers"><Events list={goals.filter((e) => e.side === "h")} /><Events list={goals.filter((e) => e.side === "a")} /></div>
      )}
      <LeaguePlayers ids={f.owned} rivalId={rivalId} className={list} row={(p, tone) => <Row key={p.id} p={p} tone={tone} />} />
      </>}
    </article>
  );
}

interface Held { p: PlayerLive; tone: Tone }

function OwnedTag({ p, tone }: Held) {
  const xi = useXiRole(p);
  const started = hasStarted(p);
  return (
    <PlayerButton id={p.id} data-tone={tone} data-off={(started && p.minutes === 0) || undefined}>
      <PlayerIcon player={p} /><LeagueName p={p} tone={tone} />{xi && <small>{XI_NAME[xi]}</small>}{started && <b className="num" dir="ltr">{p.points}</b>}
    </PlayerButton>
  );
}

function PointsRow({ p, tone }: Held) {
  return (
    <PlayerButton id={p.id} data-tone={tone} data-off={p.minutes === 0 || undefined}>
      <PlayerIcon player={p} />
      <span>
        <span className="earned-who"><LeagueName p={p} tone={tone} /></span>
        <small className="earned-why">
          {p.breakdown.map((l) => <span key={l.stat} data-down={l.points < 0 || undefined}>{statName(l.stat)} <bdi dir="ltr">{signed(l.points)}</bdi></span>)}
          {p.breakdown.length === 0 && (p.minutes > 0 ? "עוד אין נקודות" : p.phase === "live" ? "לא על הדשא" : "לא שיחק")}
        </small>
      </span>
      <b className="num" dir="ltr">{p.points}</b>
    </PlayerButton>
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
