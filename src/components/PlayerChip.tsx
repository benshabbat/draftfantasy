"use client";

import { fmtTime } from "@/lib/format";
import type { PlayerLive, Slot } from "@/lib/types";
import { useLeague, usePlayer } from "@/stores/league-provider";

export function PlayerChip({ slot, side }: { slot: Slot; side: "mine" | "rival" }) {
  const player = usePlayer(slot.id);
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!player) return null;

  const unused = player.phase === "live" && player.minutes === 0;
  const waiting = player.phase === "pre";
  const off = player.phase === "live" && player.minutes > 0 && !player.onPitch;
  const flag = slot.sub === "out" ? "יוצא" : slot.sub === "in" ? (slot.pending ? "אמור להיכנס" : "נכנס") : unused ? "לא על הדשא" : off ? "הוחלף" : null;

  return (
    <button
      className="chip" data-side={side} data-phase={player.phase} data-sub={slot.sub ?? undefined}
      data-unused={unused || undefined} onClick={() => openPlayer(player.id)}
      aria-label={`${player.name}, ${waiting ? "עוד לא שיחק" : `${player.points} נקודות`}${flag ? `, ${flag}` : ""}`}
    >
      <span className="disc">
        {/* key גורם למספר לקפוץ כשהניקוד משתנה */}
        <b key={player.points}>{waiting ? "–" : player.points}</b>
        <Pips player={player} />
      </span>
      <span className="chip-name" dir="ltr">{player.name}</span>
      <span className="chip-meta">
        {flag ?? (waiting && player.kickoff
          ? <><bdi>{player.opponent}</bdi> {fmtTime(player.kickoff)}</>
          : player.phase === "live" ? <bdi>{player.minutes}′</bdi> : player.phase === "none" ? "לא משחק" : "סיים")}
      </span>
    </button>
  );
}

function Pips({ player: p }: { player: PlayerLive }) {
  if (!p.goals && !p.assists && !p.yellow && !p.red && !p.ownGoals) return null;
  return (
    <span className="pips" aria-hidden>
      {Array.from({ length: p.goals }, (_, i) => <i key={`g${i}`} className="pip goal" />)}
      {Array.from({ length: p.assists }, (_, i) => <i key={`a${i}`} className="pip assist" />)}
      {p.ownGoals > 0 && <i className="pip own" />}
      {p.yellow > 0 && !p.red && <i className="pip yellow" />}
      {p.red > 0 && <i className="pip red" />}
    </span>
  );
}
