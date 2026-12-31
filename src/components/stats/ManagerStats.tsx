"use client";

import { MANAGER_COLUMNS, placesOf, placesText, showValue, type Column } from "@/lib/league/season-stats";
import { meanOf } from "@/lib/math";
import type { ManagerStats } from "@/lib/types";
import { useMyEntryId } from "@/stores/league-provider";
import { ManagerName } from "@/components/shared/Owner";
import { Grid, useSort } from "./Grid";

const ROUNDS: Column<ManagerStats>[] = [
  { id: "mean", label: "ממוצע", title: "ממוצע נקודות למחזור", value: (m) => meanOf(m.scores, (n) => n), digits: 1 },
  { id: "best", label: "שיא", title: "המחזור הכי טוב", value: (m) => Math.max(0, ...m.scores) },
];

/** מה שווה הסגל של כל מנג'ר, ואיפה הסגל שלי חזק וחלש */
export function ManagerStatsTable({ list }: { list: ManagerStats[] }) {
  const me = useMyEntryId();
  const played = Math.max(0, ...list.map((m) => m.scores.length));
  const columns = played ? [...MANAGER_COLUMNS, ...ROUNDS.slice(0, played > 1 ? 2 : 1)] : MANAGER_COLUMNS;
  const sort = useSort(columns);
  const { by } = sort;
  const rows = list.toSorted((a, b) => (by.value(b) - by.value(a)) * (sort.up ? -1 : 1) || b.points - a.points);
  const places = placesOf(list, me);
  return (
    <>
      {places.length > 0 && <p className="insight">מתוך {list.length} סגלים, אתה הכי חזק ב: {placesText(places.slice(0, 3))}. הכי חלש ב: {placesText(places.slice(-2).reverse())}.</p>}
      <Grid caption={`הסגלים בליגה לפי ${by.title}`} name="מנג'ר" columns={columns} sort={sort} rows={rows} keyOf={(m) => m.entryId} mine={(m) => m.entryId === me} title={(m) => <ManagerName entryId={m.entryId} />} show={(m, c) => showValue(c, c.value(m))} />
      <p className="how">הסכום של כל העונה לשחקנים שנמצאים בסגל עכשיו, גם מלפני שהגיעו אליו.{played > 0 && ` ${played === 1 ? "ממוצע: הנקודות שהמנג'ר צבר בפועל, בינתיים ממחזור אחד" : `ממוצע ושיא: הנקודות שהמנג'ר צבר בפועל ב-${played} מחזורים`}.`}</p>
    </>
  );
}
