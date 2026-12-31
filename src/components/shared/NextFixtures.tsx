"use client";

import { EASE_NAME, fmtWhen, venue } from "@/lib/format";
import { easeFor, easeLevel, lookOf } from "@/lib/league/strength";
import { loanedFrom } from "@/lib/transfers/transfers";
import type { PlayerLive, Upcoming } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { Crest } from "./Crest";

type Who = Pick<PlayerLive, "teamId" | "type" | "name" | "fullName" | "team">;

/** שלושת המשחקים הבאים, או רק של מחזור אחד, בצבע לפי הקושי לעמדה של השחקן */
export function NextFixtures({ player: p, large, games }: { player: Who; large?: boolean; games?: Upcoming[] }) {
  const list = useLeague((s) => s.data?.upcoming[p.teamId]);
  const shown = games ?? list?.slice(0, 3);
  if (!shown?.length) return null;
  const parent = loanedFrom(p);
  return (
    <ol className={large ? "upcoming" : "run"} aria-label="המשחקים הבאים">
      {shown.map((u) => {
        const { level, note } = lookOf(p.type, parent, u);
        return (
          <li key={`${u.gw}${u.opponent}`} data-ease={level} title={level === "barred" ? `מושאל מ-${parent}, לא אמור לשחק נגדה` : undefined}>
            {large && <small>מחזור {u.gw}</small>}
            <Crest team={u.opponent} /><strong><bdi>{u.opponent}</bdi></strong><small>{note}</small>
          </li>
        );
      })}
    </ol>
  );
}

/** כל המשחקים שנשארו העונה */
export function Schedule({ player: p, list }: { player: Who; list: Upcoming[] }) {
  if (!list.length) return <p className="empty">אין עוד משחקים קבועים.</p>;
  return (
    <ol className="schedule lined">
      {list.map((u) => {
        const level = easeLevel(easeFor(p.type, u));
        return (
          <li key={`${u.gw}${u.opponent}`}>
            <b className="num">{u.gw}</b><Crest team={u.opponent} /><strong><bdi>{u.opponent}</bdi></strong><span>{venue(u.home)}</span>
            <small>{u.kickoff && fmtWhen(u.kickoff)}</small><i className="tag" data-ease={level}>{EASE_NAME[level]}</i>
          </li>
        );
      })}
    </ol>
  );
}
