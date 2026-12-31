"use client";

import type { ReactNode } from "react";
import { hasStarted } from "@/lib/league/fixtures";
import { useOwner, usePlayer } from "@/stores/league-provider";
import { OwnerTag } from "./Owner";
import { PlayerButton } from "./PlayerButton";
import { PlayerIcon, PlayerTitle } from "./PlayerIcon";

/** שורת שחקן אחידה לכל הרשימות: תמונה, שם, של מי, ומשהו בקצה. */
export function PlayerRow({ id, note, end }: { id: number; note?: ReactNode; end?: ReactNode }) {
  const p = usePlayer(id);
  const { tone } = useOwner(p?.ownerId);
  if (!p) return null;
  return (
    <PlayerButton id={id} className="row" data-mine={tone === "mine" || undefined}>
      <PlayerIcon player={p} />
      <PlayerTitle player={p}>{note ?? <OwnerTag ownerId={p.ownerId} locked={p.locked} />}</PlayerTitle>
      <b className="num">{end ?? (hasStarted(p) ? p.points : "")}</b>
    </PlayerButton>
  );
}
