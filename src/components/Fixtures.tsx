"use client";

import Link from "next/link";
import { useState } from "react";
import { dayKey, fmtDay, fmtTime } from "@/lib/format";
import type { Fixture, MatchEvent } from "@/lib/types";
import { useLeague, useLive, useMyDuel, usePlayer } from "@/stores/league-provider";
import { Crest } from "./Crest";
import { PlayerIcon, PlayerName } from "./PlayerIcon";
import { PosTag } from "./PosTag";

export function FixtureStrip() {
  const fixtures = useLive((d) => d.fixtures);
  return (
    <div className="strip" role="group" aria-label="משחקי המחזור">
      {fixtures.map((f) => (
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
  const days = [...Map.groupBy(list, (f) => dayKey(f.kickoff))];
  const liveCount = fixtures.filter((f) => f.phase === "live").length;

  return (
    <>
      <div className="segmented" role="group" aria-label="סינון משחקים">
        {([["all", "הכול"], ["live", liveCount ? `בלייב (${liveCount})` : "בלייב"], ["duel", "מהעימות שלי"]] as [Show, string][]).map(([id, label]) => (
          <button key={id} aria-pressed={show === id} onClick={() => setShow(id)}>{label}</button>
        ))}
      </div>
      {!days.length && <p className="empty">{show === "live" ? "אין כרגע משחקים בלייב." : "אין משחקים להצגה."}</p>}
      {days.map(([k, day]) => (
        <section key={k} className="day">
          <h2>{fmtDay(day[0]!.kickoff)}</h2>
          <div className="matches">{day.map((f) => <Match key={f.id} f={f} />)}</div>
        </section>
      ))}
    </>
  );
}

function Match({ f }: { f: Fixture }) {
  const players = useLive((d) => d.players);
  const managers = useLive((d) => d.managers);
  const rivalId = useMyDuel()?.b.entryId;
  const goals = f.events.filter((e) => e.kind !== "assist" && e.kind !== "yellow");
  const ownerOf = (id: number) => players[id]?.ownerId ?? 0;
  const mine = f.owned.filter((id) => managers[ownerOf(id)]?.isMe);
  const rival = f.owned.filter((id) => ownerOf(id) === rivalId);
  const rest = f.owned.filter((id) => !mine.includes(id) && !rival.includes(id));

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
      {goals.length > 0 && (
        <div className="scorers"><Events list={goals.filter((e) => e.side === "h")} /><Events list={goals.filter((e) => e.side === "a")} /></div>
      )}
      <div className="owned">
        {mine.map((id) => <OwnedTag key={id} id={id} tone="mine" />)}
        {rival.map((id) => <OwnedTag key={id} id={id} tone="rival" />)}
        {mine.length + rival.length === 0 && <span className="empty">אף שחקן מהעימות שלך</span>}
      </div>
      {rest.length > 0 && (
        <details>
          <summary>{rest.length === 1 ? "עוד שחקן אחד של הליגה" : `עוד ${rest.length} שחקנים של הליגה`}</summary>
          <div className="owned">{rest.map((id) => <OwnedTag key={id} id={id} tone="league" />)}</div>
        </details>
      )}
    </article>
  );
}

function OwnedTag({ id, tone }: { id: number; tone: "mine" | "rival" | "league" }) {
  const p = usePlayer(id);
  const owner = useLeague((s) => (p?.ownerId ? s.data?.managers[p.ownerId] : undefined));
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!p) return null;
  return (
    <button data-tone={tone} data-off={(p.phase !== "pre" && p.minutes === 0) || undefined} onClick={() => openPlayer(id)}>
      <PlayerIcon player={p} /><bdi>{p.name}</bdi><PosTag type={p.type} />{tone === "league" && <small><bdi>{owner?.manager}</bdi></small>}{p.phase !== "pre" && <b className="num">{p.points}</b>}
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
