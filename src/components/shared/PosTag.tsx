"use client";

import { LINE_OPTIONS, POS_NAME } from "@/lib/format";
import { spotName } from "@/lib/player/spots";
import type { Pos } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { Segmented, type Option } from "./ui";

/** התפקיד של שחקן, בצבע קבוע לכל עמדה ב-FPL. עם id מוצג התפקיד המדויק, כשהוא ידוע. short: לסימון קטן על המגרש. */
export function PosTag({ type, id, short }: { type: Pos; id?: number; short?: boolean }) {
  const spot = useLeague((s) => (id === undefined ? undefined : s.spots[id]?.main));
  return <span className="pos" data-pos={type}>{spotName(type, spot, short) ?? POS_NAME[type]}</span>;
}

/** סינון לפי עמדה. 0: כל העמדות. */
export function PosPicker({ value, onChange, all = "הכול", names = LINE_OPTIONS }: { value: Pos | 0; onChange: (pos: Pos | 0) => void; all?: string; names?: readonly Option<Pos>[] }) {
  return <Segmented<Pos | 0> label="עמדה" options={[{ id: 0, label: all }, ...names]} value={value} onChange={onChange} />;
}
