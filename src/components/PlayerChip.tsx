"use client";

import { fmtTime, POS_NAME, XI_NAME } from "@/lib/format";
import type { PlayerLive, Slot } from "@/lib/types";
import { useLeague, usePlayer, useXiRole } from "@/stores/league-provider";
import { Crest } from "./Crest";
import { PlayerIcon } from "./PlayerIcon";
import { Ball, Boot } from "./marks";
import { PosTag } from "./PosTag";

/** order: המקום בתור העלייה מהספסל. 0 כשאין. */
export function PlayerChip({ slot, side, order = 0 }: { slot: Slot; side: "mine" | "rival"; order?: number }) {
  const p = usePlayer(slot.id);
  const openPlayer = useLeague((s) => s.openPlayer);
  const xi = useXiRole(p);
  if (!p) return null;

  const waiting = p.phase === "pre" || p.phase === "none";
  const unused = p.phase === "live" && p.minutes === 0;
  const off = p.phase === "live" && p.minutes > 0 && !p.onPitch;
  const flag = slot.sub === "out" ? "יוצא" : slot.sub === "in" ? (slot.pending ? "אמור להיכנס" : "נכנס") : unused ? "לא על הדשא" : off ? "הוחלף" : null;

  return (
    <button
      className="chip" data-side={side} data-phase={p.phase} data-xi={xi ?? undefined} data-dim={waiting || unused || slot.sub === "out" || undefined}
      onClick={() => openPlayer(p.id)}
      aria-label={`${p.name}, ${p.team}, ${POS_NAME[p.type]}, ${waiting ? (xi ? `${XI_NAME[xi]} היום` : "עוד לא שיחק") : `${p.points} נקודות`}${flag ? `, ${flag}` : ""}${order ? `, מחליף מספר ${order}` : ""}`}
    >
      <span className="chip-shirt">
        <PlayerIcon player={p} />
        <Crest team={p.team} />
        {/* key גורם למספר לקפוץ כשהניקוד משתנה */}
        {!waiting && <b key={p.points}><bdi dir="ltr">{p.points}</bdi></b>}
        <PosTag type={p.type} id={p.id} short />
        <Pips player={p} />
        {order > 0 && slot.sub === null && <em title={`מקום ${order} בתור העלייה מהספסל`}>{order}</em>}
      </span>
      <span className="plate">
        <strong dir="ltr">{p.name}</strong>
        <small>
          {flag ?? (xi && p.kickoff ? <><b>{XI_NAME[xi]}</b> {fmtTime(p.kickoff)}</> : p.phase === "pre" && p.kickoff ? <><Crest team={p.opponent} /><bdi>{p.opponent}</bdi> {fmtTime(p.kickoff)}</>
            : p.phase === "live" ? <bdi>{p.minutes}′</bdi> : p.phase === "none" ? "לא משחק" : <>סיים, <bdi>{p.minutes}′</bdi></>)}
        </small>
      </span>
    </button>
  );
}

export function Pips({ player: p }: { player: PlayerLive }) {
  if (!p.goals && !p.assists && !p.yellow && !p.red && !p.ownGoals) return null;
  return (
    <span className="pips" aria-hidden>
      {p.goals > 0 && <span className="tally"><Ball />{p.goals > 1 && <b>{p.goals}</b>}</span>}
      {p.assists > 0 && <span className="tally"><Boot />{p.assists > 1 && <b>{p.assists}</b>}</span>}
      {p.ownGoals > 0 && <span className="tally"><Ball own />{p.ownGoals > 1 && <b>{p.ownGoals}</b>}</span>}
      {p.yellow > 0 && !p.red && <i className="pip yellow" />}
      {p.red > 0 && <i className="pip red" />}
    </span>
  );
}
