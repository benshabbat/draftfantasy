"use client";

import { useEffect, useState } from "react";
import { Pending, Segmented } from "@/components/shared/ui";
import { useLeague } from "@/stores/league-provider";
import { ManagerStatsTable } from "./ManagerStats";
import { PlayerStatsTable } from "./PlayerStats";

export function StatsView() {
  const season = useLeague((s) => s.season);
  const error = useLeague((s) => s.seasonError);
  const load = useLeague((s) => s.loadSeason);
  const loadPool = useLeague((s) => s.loadPool);
  const [view, setView] = useState<"players" | "managers">("players");
  useEffect(() => { void load(); void loadPool(); }, [load, loadPool]);
  return (
    <div className="stats">
      <h1>סטטיסטיקה</h1>
      <Segmented label="תצוגה" options={[{ id: "players", label: "שחקנים" }, { id: "managers", label: "הסגלים בליגה" }]} value={view} onChange={setView} />
      {!season ? <Pending error={error} loading="טוען את הנתונים" failed="הנתונים לא נטענו." retry={() => void load()} />
        : view === "players" ? <PlayerStatsTable rows={season.rows} /> : <ManagerStatsTable list={season.managers} />}
    </div>
  );
}
