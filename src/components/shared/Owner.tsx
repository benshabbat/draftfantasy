"use client";

import type { PlayerLive } from "@/lib/types";
import { useLeague, useNextRivalId, useOwner } from "@/stores/league-provider";
import { ManagerBadge, TeamName } from "./Crest";

/** מנג'ר עם העיגול שלו */
export function ManagerName({ entryId }: { entryId: number }) {
  const name = useLeague((s) => s.data?.managers[entryId]?.manager);
  return <span className="named"><ManagerBadge entryId={entryId} /><bdi>{name}</bdi></span>;
}

/** "שלי", או השם של היריב. of: "של דני". short: רק השם הפרטי. */
export function OwnerName({ owner: o, of, short }: { owner: { isMe: boolean; manager: string }; of?: boolean; short?: boolean }) {
  if (o.isMe) return "שלי";
  const name = <bdi>{short ? o.manager.split(" ")[0] : o.manager}</bdi>;
  return of ? <>של {name}</> : name;
}

/** סימון ליד המנג'ר שאני פוגש במחזור הבא */
export const NextRivalMark = ({ entryId }: { entryId: number }) => (useNextRivalId() === entryId ? <i className="tag">היריב הבא</i> : null);

/** של מי השחקן: שלי, שם של יריב, או פנוי. הצבע לפי data-tone. */
export function OwnerTag({ ownerId, locked, badge }: { ownerId: number | null; locked?: boolean; badge?: boolean }) {
  const { owner, tone } = useOwner(ownerId);
  return (
    <span className="held named" data-tone={tone}>
      {owner && badge && <ManagerBadge entryId={ownerId!} />}
      {owner ? <OwnerName owner={owner} /> : locked ? "פנוי, נעול" : "פנוי"}
    </span>
  );
}

export const ClubAndOwner = ({ p }: { p: Pick<PlayerLive, "team" | "ownerId" | "locked"> }) => <><TeamName team={p.team} /> <OwnerTag ownerId={p.ownerId} locked={p.locked} badge /></>;
