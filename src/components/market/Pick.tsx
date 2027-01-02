"use client";

import { fmtNum } from "@/lib/format";
import type { PlayerLive, Recommendation, Upcoming } from "@/lib/types";
import { usePlayer } from "@/stores/league-provider";
import { useWatch } from "@/stores/settings-store";
import { TeamName } from "@/components/shared/Crest";
import { NextFixtures } from "@/components/shared/NextFixtures";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon, PlayerName, PlayerTitle } from "@/components/shared/PlayerIcon";
import { RoleTag } from "@/components/shared/RoleTag";
import { IconButton } from "@/components/shared/ui";
import { LockedTag } from "./LockedTag";
import { DutyBadges } from "./SetPieces";

/** team: בלי הקבוצה, כשהיא כבר ברורה מההקשר */
export const PickTitle = ({ p, team = true }: { p: PlayerLive; team?: boolean }) => (
  <PlayerTitle player={p}>{team && <><TeamName team={p.team} />, </>}כושר {p.form.toFixed(1)}, {p.total} נק&apos;</PlayerTitle>
);

export function PickTags({ rec, p }: { rec: Recommendation; p: PlayerLive }) {
  return (
    <span className="tags">
      {rec.later && <LockedTag />}
      <DutyBadges duties={p.duties} />
      <RoleTag p={p} withStarts />
      {p.seasonMinutes !== null && <i data-plain>{fmtNum(p.seasonMinutes)} דק&apos; העונה</i>}
      {rec.pros.map((x) => <i key={x}>{x}</i>)}
      {rec.cons.map((x) => <i key={x} data-con>{x}</i>)}
    </span>
  );
}

interface Offer { rec: Recommendation; out: number | null }
type Games = Record<number, Upcoming[]>;

/** ההמלצות לפי הסדר. games: המשחקים של מחזור מסוים, במקום שלושת הבאים. */
export const PickList = ({ list, games, empty }: { list: Offer[]; games?: Games; empty: string }) =>
  list.length ? <ol className="lined">{list.map((x) => <Pick key={x.rec.id} {...x} games={games} />)}</ol> : <p className="empty">{empty}</p>;

function Pick({ rec, out, games }: Offer & { games?: Games }) {
  const p = usePlayer(rec.id);
  const [watched, toggle] = useWatch(rec.id);
  if (!p) return null;
  const label = watched ? "הפסקת מעקב" : "מעקב";

  return (
    <li className="pick">
      <PlayerButton id={p.id} className="pick-main"><PlayerIcon player={p} /><PickTitle p={p} /><PickTags rec={rec} p={p} /></PlayerButton>
      <NextFixtures player={p} games={games && (games[p.teamId] ?? [])} />
      <p className="swap">{rec.leaving ? "לא כדאי כרגע" : out !== null ? <>במקום <PlayerName id={out} /></> : "לא עדיף על מי שיש לך"}</p>
      <IconButton icon="star" filled={watched} aria-pressed={watched} label={`${label} אחרי ${p.name}`} title={label} onClick={toggle} />
    </li>
  );
}
