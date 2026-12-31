"use client";

import { useLeague, useOwner } from "@/stores/league-provider";
import { ManagerBadge } from "./Crest";

/** מנג'ר עם העיגול שלו */
export function ManagerName({ entryId }: { entryId: number }) {
  const name = useLeague((s) => s.data?.managers[entryId]?.manager);
  return <span className="named"><ManagerBadge entryId={entryId} /><bdi>{name}</bdi></span>;
}

/** של מי השחקן: שלי, שם של יריב, או פנוי. הצבע לפי data-tone. */
export function OwnerTag({ ownerId, locked, badge }: { ownerId: number | null; locked?: boolean; badge?: boolean }) {
  const { owner, tone } = useOwner(ownerId);
  return (
    <span className="held named" data-tone={tone}>
      {owner && badge && <ManagerBadge entryId={ownerId!} />}
      {owner ? (owner.isMe ? "שלי" : <bdi>{owner.manager}</bdi>) : locked ? "פנוי, נעול" : "פנוי"}
    </span>
  );
}
