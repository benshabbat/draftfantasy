"use client";

import { useEffect } from "react";
import { subMinutes, xiRole } from "@/lib/match/match-lineup";
import type { Fixture, LineupPlayer, LineupSide, MatchLineup, TimelineEvent } from "@/lib/types";
import { useLeague, useLive, useMyDuel, useOwner, usePlayer } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { Pips } from "@/components/shared/PlayerChip";
import { PlayerIcon } from "@/components/shared/PlayerIcon";
import { Shirt } from "@/components/shared/Shirt";

/** שם המשפחה, למי שלא מוכר ל-FPL */
const short = (name: string) => name.split(" ").slice(1).join(" ") || name;

/** שני ההרכבים על המגרש, הבית למעלה. שחקני העימות שלי צבועים, ומתחת הספסלים. */
export function MatchXI({ f, lineup, events }: { f: Fixture; lineup: MatchLineup; events: TimelineEvent[] }) {
  const loadPool = useLeague((s) => s.loadPool);
  // פרטי השחקנים שלא שייכים לאף אחד בליגה נטענים רק כשפותחים הרכב
  useEffect(() => { void loadPool(); }, [loadPool]);
  return (
    <div className="xi">
      <div className="xi-pitch">
        <Markings />
        <TeamRow team={f.home} name={f.homeName} side={lineup.h} />
        <Half side={lineup.h} at="h" team={f.home} events={events} />
        <Half side={lineup.a} at="a" team={f.away} events={events} />
        <TeamRow team={f.away} name={f.awayName} side={lineup.a} />
      </div>
      <Missing f={f} lineup={lineup} />
      <div className="xi-benches">
        <Bench team={f.home} name={f.homeName} list={lineup.h.bench} events={events} />
        <Bench team={f.away} name={f.awayName} list={lineup.a.bench} events={events} />
      </div>
    </div>
  );
}

const TeamRow = ({ team, name, side }: { team: string; name: string; side: LineupSide }) => (
  <p className="xi-team"><Crest team={team} /><strong><bdi>{name}</bdi></strong>{side.formation && <bdi className="num" dir="ltr">{side.formation}</bdi>}</p>
);

function Half({ side, at, team, events }: { side: LineupSide; at: "h" | "a"; team: string; events: TimelineEvent[] }) {
  return <div className="xi-half" data-at={at}>{side.rows.map((row, i) => <div key={i} className="xi-row">{row.map((p) => <Spot key={p.name} p={p} team={team} keeper={i === 0} events={events} />)}</div>)}</div>;
}

function Spot({ p: spot, team, keeper, events }: { p: LineupPlayer; team: string; keeper: boolean; events: TimelineEvent[] }) {
  const p = usePlayer(spot.id);
  const { owner, tone } = useOwner(p?.ownerId);
  const openPlayer = useLeague((s) => s.openPlayer);
  const { off } = subMinutes(spot, events);
  const name = p?.name ?? short(spot.name);
  const played = p !== undefined && p.phase !== "pre" && p.phase !== "none";
  return (
    <button className="chip" data-tone={tone} disabled={!p} onClick={() => p && openPlayer(p.id)}
      aria-label={`${name}${owner ? `, ${owner.isMe ? "שלי" : `של ${owner.manager}`}` : ""}${played ? `, ${p.points} נקודות` : ""}${off ? `, יצא בדקה ${off}` : ""}`}>
      <span className="chip-shirt">
        {p ? <PlayerIcon player={p} /> : <Shirt team={team} type={keeper ? 1 : 3} />}
        {played && <b><bdi dir="ltr">{p.points}</bdi></b>}
        {p && <Pips player={p} />}
      </span>
      <span className="plate">
        <strong dir="ltr">{name}</strong>
        <small>{off ? <>יצא <bdi>{off}′</bdi></> : owner ? <bdi>{owner.isMe ? "שלי" : owner.manager.split(" ")[0]}</bdi> : <bdi>{spot.shirt}</bdi>}</small>
      </span>
    </button>
  );
}

function Bench({ team, name, list, events }: { team: string; name: string; list: LineupPlayer[]; events: TimelineEvent[] }) {
  return (
    <section>
      <h3><Crest team={team} /> ספסל<span className="sr"> של {name}</span></h3>
      <ul>{list.map((p) => <BenchRow key={p.name} p={p} on={subMinutes(p, events).on} />)}</ul>
    </section>
  );
}

function BenchRow({ p: spot, on }: { p: LineupPlayer; on: string | null }) {
  const p = usePlayer(spot.id);
  const { owner, tone } = useOwner(p?.ownerId);
  const openPlayer = useLeague((s) => s.openPlayer);
  return (
    <li>
      <button data-tone={tone} disabled={!p} onClick={() => p && openPlayer(p.id)}>
        <span className="num">{spot.shirt}</span>
        <span><bdi>{p?.name ?? short(spot.name)}</bdi>{owner && <small><bdi>{owner.isMe ? "שלי" : owner.manager}</bdi></small>}{on && <small className="xi-on">נכנס <bdi>{on}′</bdi></small>}</span>
      </button>
    </li>
  );
}

/** שחקנים מהעימות שלי שלא נכנסו אפילו לסגל המשחק */
function Missing({ f, lineup }: { f: Fixture; lineup: MatchLineup }) {
  const players = useLive((d) => d.players);
  const duel = useMyDuel();
  const ids = [...(duel?.a.slots ?? []), ...(duel?.b.slots ?? [])].map((s) => s.id);
  const out = f.owned.filter((id) => ids.includes(id) && players[id] && xiRole(lineup[players[id].home ? "h" : "a"], id) === "out");
  if (!out.length) return null;
  return <p className="xi-missing">מהעימות שלך, לא בסגל למשחק: {out.map((id, i) => <span key={id}>{i > 0 && ", "}<bdi>{players[id]!.name}</bdi></span>)}</p>;
}

function Markings() {
  return (
    <svg className="xi-lines" viewBox="0 0 680 1050" preserveAspectRatio="none" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <path vectorEffect="non-scaling-stroke" d="M14 14H666V1036H14ZM14 525H666M138 14V179H542V14M248 14V69H432V14M138 1036V871H542V1036M248 1036V981H432V1036" />
        <circle vectorEffect="non-scaling-stroke" cx="340" cy="525" r="92" />
      </g>
    </svg>
  );
}
