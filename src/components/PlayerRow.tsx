"use client";

import type { ReactNode } from "react";
import { useLeague, usePlayer } from "@/stores/league-provider";
import { OwnerTag } from "./Owner";
import { PlayerIcon, PlayerLabel } from "./PlayerIcon";

/** שורת שחקן אחידה לכל הרשימות: תמונה, שם, של מי, ומשהו בקצה. */
export function PlayerRow({ id, note, end }: { id: number; note?: ReactNode; end?: ReactNode }) {
  const p = usePlayer(id);
  const mine = useLeague((s) => !!p?.ownerId && !!s.data?.managers[p.ownerId]?.isMe);
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!p) return null;
  return (
    <button className="row" data-mine={mine || undefined} onClick={() => openPlayer(id)}>
      <PlayerIcon player={p} />
      <span className="row-text">
        <PlayerLabel player={p} />
        <small>{note ?? <OwnerTag ownerId={p.ownerId} locked={p.locked} />}</small>
      </span>
      <b className="num">{end ?? (p.phase === "pre" || p.phase === "none" ? "" : p.points)}</b>
    </button>
  );
}
