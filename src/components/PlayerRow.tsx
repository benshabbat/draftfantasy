"use client";

import { usePlayer, useLeague } from "@/stores/league-provider";
import type { ReactNode } from "react";
import { PlayerIcon } from "./PlayerIcon";
import { PosTag } from "./PosTag";

/** שורת שחקן אחידה לכל הרשימות: תמונה, שם, של מי, ומשהו בקצה. */
export function PlayerRow({ id, note, end }: { id: number; note?: ReactNode; end?: ReactNode }) {
  const p = usePlayer(id);
  const owner = useLeague((s) => (p?.ownerId ? s.data?.managers[p.ownerId] : undefined));
  const openPlayer = useLeague((s) => s.openPlayer);
  if (!p) return null;
  return (
    <button className="row" data-mine={owner?.isMe || undefined} onClick={() => openPlayer(id)}>
      <PlayerIcon player={p} />
      <span className="row-text">
        <strong><bdi>{p.name}</bdi> <PosTag type={p.type} /></strong>
        <small>{note ?? (owner ? (owner.isMe ? "שלי" : <bdi>{owner.manager}</bdi>) : p.locked ? "פנוי, נעול" : "פנוי")}</small>
      </span>
      <b className="num">{end ?? (p.phase === "pre" || p.phase === "none" ? "" : p.points)}</b>
    </button>
  );
}
