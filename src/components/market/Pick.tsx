"use client";

import type { PlayerLive, Pos, Recommendation, Upcoming } from "@/lib/types";
import { useLeague, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { TeamName } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { NextFixtures } from "@/components/shared/NextFixtures";
import { PlayerIcon, PlayerLabel, PlayerName } from "@/components/shared/PlayerIcon";
import { RoleTag } from "@/components/shared/RoleTag";
import { DutyBadges } from "./SetPieces";

export const POSITIONS: { id: Pos; label: string; empty: string }[] = [
  { id: 4, label: "התקפה", empty: "אין חלוץ פנוי ששווה להמליץ עליו כרגע." },
  { id: 3, label: "קישור", empty: "אין קשר פנוי ששווה להמליץ עליו כרגע." },
  { id: 2, label: "הגנה", empty: "אין מגן פנוי ששווה להמליץ עליו כרגע." },
  { id: 1, label: "שוערים", empty: "אין שוער פנוי שפותח בקבוצה שלו." },
];

export function PickTitle({ p }: { p: PlayerLive }) {
  return <span className="pick-name"><PlayerLabel player={p} /><small><TeamName team={p.team} />, כושר {p.form.toFixed(1)}, {p.total} נק&apos;</small></span>;
}

export function PickTags({ rec, p }: { rec: Recommendation; p: PlayerLive }) {
  return (
    <span className="tags">
      <DutyBadges duties={p.duties} />
      <RoleTag p={p} withStarts />
      {p.seasonMinutes !== null && <i data-plain>{p.seasonMinutes.toLocaleString("en")} דק&apos; העונה</i>}
      {rec.pros.map((x) => <i key={x}>{x}</i>)}
      {rec.cons.map((x) => <i key={x} data-con>{x}</i>)}
    </span>
  );
}

export function Pick({ rec, out: outId, games }: { rec: Recommendation; out: number | null; games?: Record<number, Upcoming[]> }) {
  const p = usePlayer(rec.id);
  const watched = useSettings((s) => s.watch.includes(rec.id));
  const toggleWatch = useSettings((s) => s.toggleWatch);
  const openPlayer = useLeague((s) => s.openPlayer);
  const out = usePlayer(outId);
  if (!p) return null;
  const label = watched ? "הפסקת מעקב" : "מעקב";

  return (
    <li className="pick">
      <button className="pick-main" onClick={() => openPlayer(p.id)}><PlayerIcon player={p} /><PickTitle p={p} /><PickTags rec={rec} p={p} /></button>
      <NextFixtures player={p} games={games && (games[p.teamId] ?? [])} />
      <p className="swap">{out ? <>במקום <PlayerName id={out.id} name={out.name} /></> : "לא עדיף על מי שיש לך"}</p>
      <button className="icon-btn" aria-pressed={watched} aria-label={`${label} אחרי ${p.name}`} title={label} onClick={() => toggleWatch(p.id)}><Icon name="star" filled={watched} /></button>
    </li>
  );
}
