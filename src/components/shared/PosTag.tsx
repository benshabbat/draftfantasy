"use client";

import { POS_NAME } from "@/lib/format";
import { spotName } from "@/lib/player/spots";
import type { Pos } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";

/** התפקיד של שחקן, בצבע קבוע לכל עמדה ב-FPL. עם id מוצג התפקיד המדויק, כשהוא ידוע. short: לסימון קטן על המגרש. */
export function PosTag({ type, id, short }: { type: Pos; id?: number; short?: boolean }) {
  const spot = useLeague((s) => (id === undefined ? undefined : s.spots[id]?.main));
  return <span className="pos" data-pos={type}>{spotName(type, spot, short) ?? POS_NAME[type]}</span>;
}
