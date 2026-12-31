"use client";

import { fmtDay, fmtTime } from "@/lib/format";
import { easeLevel } from "@/lib/strength";
import { loanedFrom } from "@/lib/transfers";
import type { PlayerLive, Upcoming } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { Crest } from "./Crest";

type Who = Pick<PlayerLive, "teamId" | "type" | "name" | "fullName" | "team">;
const easeFor = (p: Who, u: Upcoming) => easeLevel(p.type <= 2 ? u.easeDef : u.easeAtk);

/** שלושת המשחקים הבאים, או רק של מחזור אחד, בצבע לפי הקושי לעמדה של השחקן */
export function NextFixtures({ player: p, large, gw }: { player: Who; large?: boolean; gw?: number }) {
  const list = useLeague((s) => s.data?.upcoming[p.teamId]);
  if (!list?.length) return null;
  const parent = loanedFrom(p);
  const shown = gw === undefined ? list.slice(0, 3) : list.filter((u) => u.gw === gw);
  return (
    <ol className={large ? "upcoming" : "run"} aria-label="המשחקים הבאים">
      {shown.map((u) => (
        <li key={`${u.gw}${u.opponent}`} data-ease={u.opponent === parent ? "barred" : easeFor(p, u)} title={u.opponent === parent ? `מושאל מ-${parent}, לא אמור לשחק נגדה` : undefined}>
          {large && <small>מחזור {u.gw}</small>}
          <Crest team={u.opponent} /><strong><bdi>{u.opponent}</bdi></strong><small>{u.opponent === parent ? "לא משחק" : u.home ? "בית" : "חוץ"}</small>
        </li>
      ))}
    </ol>
  );
}

const EASE_NAME = { easy: "נוח", mid: "בינוני", hard: "קשה" } as const;

/** כל המשחקים שנשארו העונה */
export function Schedule({ player: p, list }: { player: Who; list: Upcoming[] }) {
  if (!list.length) return <p className="empty">אין עוד משחקים קבועים.</p>;
  return (
    <ol className="schedule">
      {list.map((u) => (
        <li key={`${u.gw}${u.opponent}`}>
          <b className="num">{u.gw}</b><Crest team={u.opponent} /><strong><bdi>{u.opponent}</bdi></strong><span>{u.home ? "בית" : "חוץ"}</span>
          <small>{u.kickoff && `${fmtDay(u.kickoff)}, ${fmtTime(u.kickoff)}`}</small><i data-ease={easeFor(p, u)}>{EASE_NAME[easeFor(p, u)]}</i>
        </li>
      ))}
    </ol>
  );
}
