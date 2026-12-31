"use client";

import type { ReactNode } from "react";
import type { PlayerIdentity } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { OwnerTag } from "./Owner";
import { PlayerIcon, PlayerLabel } from "./PlayerIcon";

/** שורה ברשימת עדכונים: השחקן, של מי הוא, מה קרה, ומתחת הפירוט */
export function FeedItem({ player: p, ownerId, kind, fresh, children }: {
  player: PlayerIdentity; ownerId: number | null; kind: ReactNode; fresh?: boolean; children?: ReactNode;
}) {
  const openPlayer = useLeague((s) => s.openPlayer);
  return (
    <li data-new={fresh || undefined}>
      <button onClick={() => openPlayer(p.id)}>
        <PlayerIcon player={p} />
        <span><PlayerLabel player={p} /><small><OwnerTag ownerId={ownerId} badge /></small></span>
        <span className="feed-kind">{kind}</span>
      </button>
      {children}
    </li>
  );
}
