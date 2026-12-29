"use client";

import Link from "next/link";
import { dayKey, fmtDay, fmtTime } from "@/lib/format";
import type { Fixture, MatchEvent } from "@/lib/types";
import { useLeague, useLive, useMyDuel } from "@/stores/league-provider";

export function FixtureStrip() {
  const fixtures = useLive((d) => d.fixtures);
  return (
    <div className="strip" aria-label="משחקי המחזור">
      {fixtures.map((f) => (
        <Link key={f.id} href={{ pathname: "/matches", hash: `m${f.id}` }} data-phase={f.phase}>
          <span><bdi>{f.home}</bdi><b>{f.homeScore ?? ""}</b></span>
          <span><bdi>{f.away}</bdi><b>{f.awayScore ?? ""}</b></span>
          <small>{f.phase === "live" ? <bdi>{f.minute}′</bdi> : f.phase === "done" ? "סיום" : fmtTime(f.kickoff)}</small>
        </Link>
      ))}
    </div>
  );
}

export function FixtureList() {
  const fixtures = useLive((d) => d.fixtures);
  const days = Map.groupBy(fixtures, (f) => dayKey(f.kickoff));
  return (
    <>
      {[...days].map(([k, list]) => (
        <section key={k} className="day">
          <h2>{fmtDay(list[0]!.kickoff)}</h2>
          {list.map((f) => <FixtureRow key={f.id} f={f} />)}
        </section>
      ))}
    </>
  );
}

function FixtureRow({ f }: { f: Fixture }) {
  const openPlayer = useLeague((s) => s.openPlayer);
  const players = useLive((d) => d.players);
  const managers = useLive((d) => d.managers);
  const rivalId = useMyDuel()?.b.entryId;
  const goals = f.events.filter((e) => e.kind !== "assist" && e.kind !== "yellow");
  const rank = (id: number) => {
    const o = players[id]?.ownerId;
    return o && managers[o]?.isMe ? 0 : o === rivalId ? 1 : 2;
  };
  const owned = [...f.owned].sort((a, b) => rank(a) - rank(b));

  return (
    <article id={`m${f.id}`} className="match" data-phase={f.phase}>
      <div className="match-score">
        <span className="t">{f.homeName}</span>
        <span className="s">{f.phase === "pre" ? <time>{fmtTime(f.kickoff)}</time> : <><b>{f.homeScore}</b><i>:</i><b>{f.awayScore}</b></>}</span>
        <span className="t">{f.awayName}</span>
        <small>{f.phase === "live" ? <>דקה <bdi>{f.minute}</bdi></> : f.phase === "done" ? "סיום" : ""}</small>
      </div>
      {goals.length > 0 && (
        <div className="scorers">
          <Events list={goals.filter((e) => e.side === "h")} />
          <Events list={goals.filter((e) => e.side === "a")} />
        </div>
      )}
      {owned.length > 0 && (
        <ul className="owned">
          {owned.map((id) => {
            const p = players[id]!;
            const o = p.ownerId ? managers[p.ownerId] : null;
            const tone = ["mine", "rival", "league"][rank(id)];
            return (
              <li key={id}>
                <button data-tone={tone} data-off={(p.phase !== "pre" && p.minutes === 0) || undefined} onClick={() => openPlayer(id)}>
                  <b>{f.phase === "pre" ? "–" : p.points}</b><bdi>{p.name}</bdi><small>{o?.isMe ? "שלי" : o?.manager}</small>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}

const EVENT_TEXT: Partial<Record<MatchEvent["kind"], string>> = { own: "עצמי", red: "אדום", penSaved: "עצר פנדל", penMissed: "החמיץ פנדל" };

function Events({ list }: { list: MatchEvent[] }) {
  return (
    <ul>
      {list.map((e, i) => (
        <li key={i}><bdi>{e.name}</bdi>{e.count > 1 && ` ×${e.count}`}{EVENT_TEXT[e.kind] && ` (${EVENT_TEXT[e.kind]})`}</li>
      ))}
    </ul>
  );
}
