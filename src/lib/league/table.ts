import type { Duel, RawBundle, TableRow } from "@/lib/types";

/** טבלת הליגה כאילו המחזור הנוכחי נגמר עכשיו: 3 נקודות לניצחון, 1 לתיקו. */
export function buildTable(
  ids: number[],
  standings: RawBundle["league"]["standings"],
  duels: Duel[],
  manager: (id: number) => string,
  team: (id: number) => string,
  entry: (id: number) => number,
  me: number | null,
): TableRow[] {
  const rows = new Map<number, TableRow>(
    ids.map((id) => {
      const s = standings.find((x) => x.league_entry === id);
      return [id, {
        leagueEntryId: id, entryId: entry(id), manager: manager(id), team: team(id), isMe: id === me,
        won: s?.matches_won ?? 0, drawn: s?.matches_drawn ?? 0, lost: s?.matches_lost ?? 0,
        pointsFor: s?.points_for ?? 0, pointsAgainst: s?.points_against ?? 0, total: s?.total ?? 0,
      }];
    }),
  );
  for (const d of duels) {
    if (d.finished) continue; // כבר נספר בטבלה הרשמית
    for (const [x, y] of [[d.a, d.b], [d.b, d.a]] as const) {
      const r = rows.get(x.leagueEntryId);
      if (!r) continue;
      r.pointsFor += x.projected;
      r.pointsAgainst += y.projected;
      if (x.projected > y.projected) { r.won++; r.total += 3; }
      else if (x.projected === y.projected) { r.drawn++; r.total += 1; }
      else r.lost++;
    }
  }
  return [...rows.values()].sort((a, b) => b.total - a.total || b.pointsFor - a.pointsFor || a.manager.localeCompare(b.manager));
}
