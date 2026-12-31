"use client";

import { useState } from "react";
import { MANAGER_COLUMNS, placesOf, showValue, type Column } from "@/lib/league/season-stats";
import type { ManagerStats } from "@/lib/types";
import { useMyEntryId } from "@/stores/league-provider";
import { ManagerName } from "@/components/shared/Owner";
import { Grid } from "./Grid";

const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
const ROUNDS: Column<ManagerStats>[] = [
  { id: "mean", label: "ממוצע", title: "ממוצע נקודות למחזור", value: (m) => mean(m.scores), digits: 1 },
  { id: "best", label: "שיא", title: "המחזור הכי טוב", value: (m) => Math.max(0, ...m.scores) },
];

/** מה שווה הסגל של כל מנג'ר, ואיפה הסגל שלי חזק וחלש */
export function ManagerStatsTable({ list }: { list: ManagerStats[] }) {
  const me = useMyEntryId();
  const [sort, setSort] = useState({ id: "points", up: false });
  const played = Math.max(0, ...list.map((m) => m.scores.length));
  const columns = played ? [...MANAGER_COLUMNS, ...ROUNDS.slice(0, played > 1 ? 2 : 1)] : MANAGER_COLUMNS;
  const by = columns.find((c) => c.id === sort.id)!;
  const rows = [...list].sort((a, b) => (by.value(b) - by.value(a)) * (sort.up ? -1 : 1) || b.points - a.points);
  const places = placesOf(list, me);
  const say = (x: typeof places) => x.map((p) => `${p.title} (מקום ${p.place})`).join(", ");
  return (
    <>
      {places.length > 0 && <p className="insight">מתוך {list.length} סגלים, אתה הכי חזק ב: {say(places.slice(0, 3))}. הכי חלש ב: {say(places.slice(-2).reverse())}.</p>}
      <Grid caption={`הסגלים בליגה לפי ${by.title}`} name="מנג'ר" heads={columns} sort={sort} onSort={(id) => setSort((s) => ({ id, up: s.id === id && !s.up }))}
        rows={rows} keyOf={(m) => m.entryId} mine={(m) => m.entryId === me} title={(m) => <ManagerName entryId={m.entryId} />}
        cell={(m, id) => <bdi dir="ltr">{showValue(columns.find((c) => c.id === id)!, columns.find((c) => c.id === id)!.value(m))}</bdi>} />
      <p className="how">הסכום של כל העונה לשחקנים שנמצאים בסגל עכשיו, גם מלפני שהגיעו אליו.{played > 0 && ` ${played === 1 ? "ממוצע: הנקודות שהמנג'ר צבר בפועל, בינתיים ממחזור אחד" : `ממוצע ושיא: הנקודות שהמנג'ר צבר בפועל ב-${played} מחזורים`}.`}</p>
    </>
  );
}
