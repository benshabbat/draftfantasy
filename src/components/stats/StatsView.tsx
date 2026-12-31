"use client";

import { useState } from "react";
import { usePool, useSeason } from "@/stores/league-provider";
import { Pending, Segmented } from "@/components/shared/ui";
import { ManagerStatsTable } from "./ManagerStats";
import { PlayerStatsTable } from "./PlayerStats";

export function StatsView() {
  const { season, error, load } = useSeason();
  const [view, setView] = useState<"players" | "managers">("players");
  usePool();
  return (
    <div className="stats">
      <h1>סטטיסטיקה</h1>
      <Segmented label="תצוגה" options={[{ id: "players", label: "שחקנים" }, { id: "managers", label: "הסגלים בליגה" }]} value={view} onChange={setView} />
      {!season ? <Pending error={error} loading="טוען את הנתונים" failed="הנתונים לא נטענו." retry={() => void load()} />
        : view === "players" ? <PlayerStatsTable rows={season.rows} /> : <ManagerStatsTable list={season.managers} />}
    </div>
  );
}
