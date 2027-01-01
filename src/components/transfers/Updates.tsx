"use client";

import { passes, type Filter } from "@/lib/league/ownership";
import { isInjury } from "@/lib/player/availability";
import type { Update, UpdateKind } from "@/lib/types";
import { useFilterContext, useLeague, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { FeedItem } from "@/components/shared/FeedItem";
import { MarketPending } from "@/components/shared/MarketPending";
import { Ext, FeedKind } from "@/components/shared/text";

const KIND_NAME: Record<UpdateKind, string> = {
  out: "לא כשיר", doubt: "בספק", back: "חזר", left: "עזב", transfer: "שוק ההעברות", claim: "חילוף", new: "חדש ב-FPL",
};

interface Props {
  filter?: Filter;
  /** רק שחקנים של המנג'רים האלה */
  owners?: number[];
  /** כמה להראות מכל חלק */
  limit?: number;
  empty?: string;
}

/** פציעות, חזרות, מעברים וחילופים. אותה רשימה בדף הראשי, ביריבים ובמעברים. מי שלא משחק או בספק תמיד למעלה, וגם כשאין כזה זה כתוב. */
export function UpdateList({ filter = "all", owners, limit, empty = "אין עדכונים שמתאימים לסינון." }: Props) {
  const updates = useLeague((s) => s.market?.updates);
  const ctx = useFilterContext();
  if (!updates) return <MarketPending loading="טוען עדכונים" failed="העדכונים לא נטענו." />;

  const list = updates.filter((u) => (owners ? u.ownerId !== null && owners.includes(u.ownerId) : passes(filter, { id: u.playerId, ownerId: u.ownerId }, ctx)));
  if (!list.length) return <p className="empty">{empty}</p>;
  const hurt = list.filter(isInjury);
  const rest = list.filter((u) => !isInjury(u));
  const feed = (part: Update[]) => <ul className="feed lined">{part.slice(0, limit).map((u) => <Item key={u.id} u={u} />)}</ul>;
  return (
    <div className="parts">
      <h3>פציעות וספקות{hurt.length > 0 && ` (${hurt.length})`}</h3>
      {hurt.length ? feed(hurt) : <p className="empty">אין כרגע פצועים או בספק.</p>}
      {rest.length > 0 && <><h3>מעברים, חזרות וחילופים ({rest.length})</h3>{feed(rest)}</>}
    </div>
  );
}

function Item({ u }: { u: Update }) {
  const p = usePlayer(u.playerId);
  const since = useSettings((s) => s.newSince);
  if (!p) return null;
  const fresh = !!since && !!u.at && u.at > since;
  return (
    <FeedItem player={p} ownerId={u.ownerId} fresh={fresh} kind={<FeedKind kind={u.kind} fresh={fresh} at={u.at}>{KIND_NAME[u.kind]}</FeedKind>}>
      {u.text && <p>{u.text}{u.source && <> <Ext href={u.source.url}>{u.source.name}</Ext></>}</p>}
    </FeedItem>
  );
}
