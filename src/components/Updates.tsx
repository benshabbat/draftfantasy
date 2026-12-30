"use client";

import { fmtAgo } from "@/lib/format";
import { passes, type Filter } from "@/lib/ownership";
import type { Update, UpdateKind } from "@/lib/types";
import { useFilterContext, useLeague, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { OwnerTag } from "./Owner";
import { PlayerIcon, PlayerLabel } from "./PlayerIcon";
import { Pending } from "./ui";

const KIND_NAME: Record<UpdateKind, string> = {
  out: "לא כשיר", doubt: "בספק", back: "חזר", left: "עזב", transfer: "שוק ההעברות", claim: "חילוף", new: "חדש ב-FPL",
};

interface Props {
  filter?: Filter;
  /** רק שחקנים של המנג'רים האלה */
  owners?: number[];
  limit?: number;
  empty?: string;
}

/** פציעות, חזרות, מעברים וחילופים. אותה רשימה בדף הראשי, ביריבים ובמעברים. */
export function UpdateList({ filter = "all", owners, limit, empty = "אין עדכונים שמתאימים לסינון." }: Props) {
  const updates = useLeague((s) => s.market?.updates);
  const error = useLeague((s) => s.marketError);
  const retry = useLeague((s) => s.loadMarket);
  const ctx = useFilterContext();
  if (!updates) return <Pending error={error} loading="טוען עדכונים" failed="העדכונים לא נטענו." retry={() => void retry()} />;

  const list = updates
    .filter((u) => (owners ? u.ownerId !== null && owners.includes(u.ownerId) : passes(filter, { id: u.playerId, ownerId: u.ownerId }, ctx)))
    .slice(0, limit);
  return list.length ? <ul className="feed">{list.map((u) => <Item key={u.id} u={u} />)}</ul> : <p className="empty">{empty}</p>;
}

function Item({ u }: { u: Update }) {
  const p = usePlayer(u.playerId);
  const openPlayer = useLeague((s) => s.openPlayer);
  const since = useSettings((s) => s.newSince);
  if (!p) return null;
  const fresh = !!since && !!u.at && u.at > since;
  return (
    <li data-new={fresh || undefined}>
      <button onClick={() => openPlayer(p.id)}>
        <PlayerIcon player={p} />
        <span><PlayerLabel player={p} /><small><OwnerTag ownerId={u.ownerId} badge /></small></span>
        <span className="feed-kind"><b data-kind={u.kind}>{KIND_NAME[u.kind]}</b><small>{fresh && <em>חדש</em>} {u.at && <time dateTime={u.at}>{fmtAgo(u.at)}</time>}</small></span>
      </button>
      {u.text && <p>{u.text}{u.source && <> <a href={u.source.url} target="_blank" rel="noreferrer">{u.source.name}</a></>}</p>}
    </li>
  );
}
