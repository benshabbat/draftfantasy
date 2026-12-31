"use client";

import Link from "next/link";
import { useState } from "react";
import { dayKey, fmtDay, fmtTime } from "@/lib/format";
import { duelPlayers } from "@/lib/league/duel";
import { byRelevance } from "@/lib/league/fixtures";
import { useLive, useMyDuel } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { Min } from "@/components/shared/text";
import { Segmented } from "@/components/shared/ui";
import { MatchCard } from "./MatchCard";

export function FixtureStrip() {
  const fixtures = useLive((d) => d.fixtures);
  return (
    <div className="strip" role="group" aria-label="משחקי המחזור">
      {byRelevance(fixtures).map((f) => (
        <Link key={f.id} href={{ pathname: "/matches", hash: `m${f.id}` }} data-phase={f.phase}>
          <span><Crest team={f.home} /><bdi>{f.home}</bdi><b className="num">{f.homeScore ?? ""}</b></span>
          <span><Crest team={f.away} /><bdi>{f.away}</bdi><b className="num">{f.awayScore ?? ""}</b></span>
          <small>{f.phase === "live" ? <Min n={f.minute} /> : f.phase === "done" ? "סיום" : fmtTime(f.kickoff)}</small>
        </Link>
      ))}
    </div>
  );
}

type Show = "all" | "live" | "duel";

export function FixtureList() {
  const fixtures = useLive((d) => d.fixtures);
  const duel = duelPlayers(useMyDuel());
  const [show, setShow] = useState<Show>("all");
  const list = fixtures.filter((f) => show === "all" || (show === "live" ? f.phase === "live" : f.owned.some((id) => duel.includes(id))));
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
          <div className="matches">{day.map((f) => <MatchCard key={f.id} f={f} />)}</div>
        </section>
      ))}
    </>
  );
}
