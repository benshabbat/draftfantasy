"use client";

import type { ReactNode } from "react";
import type { PlayerIdentity } from "@/lib/types";
import { OwnerTag } from "./Owner";
import { PlayerButton } from "./PlayerButton";
import { PlayerIcon, PlayerLabel } from "./PlayerIcon";

/** שורה ברשימת עדכונים: השחקן, של מי הוא, מה קרה, ומתחת הפירוט */
export function FeedItem({ player: p, ownerId, kind, fresh, children }: {
  player: PlayerIdentity; ownerId: number | null; kind: ReactNode; fresh?: boolean; children?: ReactNode;
}) {
  return (
    <li data-new={fresh || undefined}>
      <PlayerButton id={p.id}>
        <PlayerIcon player={p} />
        <span><PlayerLabel player={p} /><small><OwnerTag ownerId={ownerId} badge /></small></span>
        {kind}
      </PlayerButton>
      {children}
    </li>
  );
}
