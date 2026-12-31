"use client";

import type { ReactNode } from "react";
import { count } from "@/lib/format";
import type { Tone } from "@/lib/league/ownership";
import type { Fixture, PlayerLive } from "@/lib/types";
import { useLive, useToneOf } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { PosTag } from "@/components/shared/PosTag";

/** שתי הקבוצות, וביניהן התוצאה או השעה */
export const MatchHead = ({ f, children }: { f: Pick<Fixture, "home" | "away" | "homeName" | "awayName">; children: ReactNode }) => (
  <div className="match-score">
    <Crest team={f.home} /><span>{f.homeName}</span>
    <div className="num">{children}</div>
    <span>{f.awayName}</span><Crest team={f.away} />
  </div>
);

/** שחקני הליגה במשחק: קודם מי שבעימות שלי, וכל השאר מקופלים. rivalId: היריב של אותו מחזור. */
export function LeaguePlayers({ ids, rivalId, className, row }: {
  ids: number[]; rivalId: number | null | undefined; className: "owned" | "earned lined"; row: (p: PlayerLive, tone: Tone) => ReactNode;
}) {
  const players = useLive((d) => d.players);
  const tone = useToneOf(rivalId);
  const groups = Map.groupBy(ids.flatMap((id) => players[id] ?? []), (p) => tone(p.ownerId));
  const rows = (tone: Tone) => (groups.get(tone) ?? []).map((p) => row(p, tone));
  const duel = [...rows("mine"), ...rows("rival")], rest = rows("league");
  return (
    <>
      <div className={className}>{duel.length ? duel : <span className="empty">אף שחקן מהעימות שלך</span>}</div>
      {rest.length > 0 && <details><summary>עוד {count(rest.length, "שחקן אחד", "שחקנים")} של הליגה</summary><div className={className}>{rest}</div></details>}
    </>
  );
}

/** שם ותפקיד, והמנג'ר כשזה לא אחד משני הצדדים של העימות */
export function LeagueName({ p, tone }: { p: PlayerLive; tone: Tone }) {
  const manager = useLive((d) => (p.ownerId === null ? undefined : d.managers[p.ownerId]?.manager));
  return <><bdi>{p.name}</bdi><PosTag type={p.type} id={p.id} />{tone === "league" && <small><bdi>{manager}</bdi></small>}</>;
}
