"use client";

import { duelPlayers } from "@/lib/league/duel";
import { hasStarted, sideOf } from "@/lib/league/fixtures";
import type { MatchSide } from "@/lib/league/raw";
import { subMinutes, xiRole } from "@/lib/match/match-lineup";
import type { Fixture, LineupPlayer, LineupSide, MatchLineup, TimelineEvent } from "@/lib/types";
import { useLive, useMyDuel, useOwner, usePlayer, usePool } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { OwnerName } from "@/components/shared/Owner";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { Pips } from "@/components/shared/PlayerChip";
import { PlayerIcon } from "@/components/shared/PlayerIcon";
import { Shirt } from "@/components/shared/Shirt";
import { PitchLines } from "@/components/shared/svg";
import { Joined, Min } from "@/components/shared/text";

/** שם המשפחה, למי שלא מוכר ל-FPL */
const short = (name: string) => name.split(" ").slice(1).join(" ") || name;

/** שני ההרכבים על המגרש, הבית למעלה. שחקני העימות שלי צבועים, ומתחת הספסלים. */
export function MatchXI({ f, lineup, events }: { f: Fixture; lineup: MatchLineup; events: TimelineEvent[] }) {
  // פרטי השחקנים שלא שייכים לאף אחד בליגה נטענים רק כשפותחים הרכב
  usePool();
  return (
    <div className="xi">
      <div className="xi-pitch">
        <PitchLines className="xi-lines" tall />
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

function Half({ side, at, team, events }: { side: LineupSide; at: MatchSide; team: string; events: TimelineEvent[] }) {
  return <div className="xi-half" data-at={at}>{side.rows.map((row, i) => <div key={i} className="xi-row">{row.map((p) => <Spot key={p.name} p={p} team={team} keeper={i === 0} events={events} />)}</div>)}</div>;
}

function Spot({ p: spot, team, keeper, events }: { p: LineupPlayer; team: string; keeper: boolean; events: TimelineEvent[] }) {
  const p = usePlayer(spot.id);
  const { owner, tone } = useOwner(p?.ownerId);
  const { off } = subMinutes(spot, events);
  const name = p?.name ?? short(spot.name);
  const played = p !== undefined && hasStarted(p);
  return (
    <PlayerButton id={p?.id ?? null} className="chip" data-tone={tone}
      aria-label={`${name}${owner ? `, ${owner.isMe ? "שלי" : `של ${owner.manager}`}` : ""}${played ? `, ${p.points} נקודות` : ""}${off ? `, יצא בדקה ${off}` : ""}`}>
      <span className="chip-shirt">
        {p ? <PlayerIcon player={p} /> : <Shirt team={team} type={keeper ? 1 : 3} />}
        {played && <b><bdi dir="ltr">{p.points}</bdi></b>}
        {p && <Pips player={p} />}
      </span>
      <span className="plate">
        <strong dir="ltr">{name}</strong>
        <small>{off ? <>יצא <Min n={off} /></> : owner ? <OwnerName owner={owner} short /> : <bdi>{spot.shirt}</bdi>}</small>
      </span>
    </PlayerButton>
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
  return (
    <li>
      <PlayerButton id={p?.id ?? null} data-tone={tone}>
        <span className="num">{spot.shirt}</span>
        <span><bdi>{p?.name ?? short(spot.name)}</bdi>{owner && <small><OwnerName owner={owner} /></small>}{on && <small className="xi-on">נכנס <Min n={on} /></small>}</span>
      </PlayerButton>
    </li>
  );
}

/** שחקנים מהעימות שלי שלא נכנסו אפילו לסגל המשחק */
function Missing({ f, lineup }: { f: Fixture; lineup: MatchLineup }) {
  const players = useLive((d) => d.players);
  const duel = duelPlayers(useMyDuel());
  const out = f.owned.filter((id) => duel.includes(id) && players[id] && xiRole(lineup[sideOf(players[id])], id) === "out");
  if (!out.length) return null;
  return <p className="xi-missing">מהעימות שלך, לא בסגל למשחק: <Joined list={out.map((id) => <bdi key={id}>{players[id]!.name}</bdi>)} /></p>;
}
