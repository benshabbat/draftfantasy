"use client";

import { easeLevel } from "@/lib/strength";
import type { PlayerLive } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { Crest } from "./Crest";

/** שלושת המשחקים הבאים, בצבע לפי הקושי לעמדה של השחקן */
export function NextFixtures({ player: p, large }: { player: Pick<PlayerLive, "teamId" | "type">; large?: boolean }) {
  const list = useLeague((s) => s.data?.upcoming[p.teamId]);
  if (!list?.length) return null;
  return (
    <ol className={large ? "upcoming" : "run"} aria-label="המשחקים הבאים">
      {list.slice(0, 3).map((u) => (
        <li key={`${u.gw}${u.opponent}`} data-ease={easeLevel(p.type <= 2 ? u.easeDef : u.easeAtk)}>
          {large && <small>מחזור {u.gw}</small>}
          <Crest team={u.opponent} /><strong><bdi>{u.opponent}</bdi></strong><small>{u.home ? "בית" : "חוץ"}</small>
        </li>
      ))}
    </ol>
  );
}
