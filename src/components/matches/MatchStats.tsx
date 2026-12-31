"use client";

import { count } from "@/lib/format";
import { clubAt } from "@/lib/league/fixtures";
import { SIDES, type MatchSide } from "@/lib/league/raw";
import type { Defence, Fixture, MatchStat, Shooter, TimelineWho } from "@/lib/types";
import { useLeague, useOwner, usePlayer, usePool } from "@/stores/league-provider";
import { Crest, TeamName } from "@/components/shared/Crest";
import { useShort } from "@/components/shared/hooks";
import { OwnerName } from "@/components/shared/Owner";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";

/** הנתונים של הקבוצות, מי בעט לשער, ומי הבועטים הקבועים */
export function MatchStats({ f, stats, shooters, defence }: { f: Fixture; stats: MatchStat[]; shooters: Shooter[]; defence: Defence[] }) {
  usePool();
  const free = shooters.some((s) => s.freeKicks > 0);
  return (
    <>
      <TeamStats f={f} stats={stats} />
      <PlayerTable f={f} title="מי בעט לשער" columns={["בעיטות", "למסגרת", ...(free ? ["מחופשית"] : [])]}
        rows={shooters.map((s) => ({ ...s, values: [s.shots, s.onTarget, ...(free ? [s.freeKicks] : [])] }))} />
      <Takers f={f} corners={stats.find((s) => s.name === "קרנות")} />
      <PlayerTable f={f} title="תיקולים והגנה" columns={["תיקולים", "הרחקות וחטיפות", "חילוצים"]}
        rows={defence.map((d) => ({ ...d, values: [d.tackles, d.blocks, d.recoveries] }))} />
    </>
  );
}

interface Row { who: TimelineWho; side: MatchSide; values: number[] }
const FEW = 8;

/** שחקן בכל שורה, עם הקבוצה ומי מחזיק בו. מתחילים מהראשונים, והשאר בלחיצה. */
function PlayerTable({ f, title, columns, rows }: { f: Fixture; title: string; columns: string[]; rows: Row[] }) {
  const { shown, button } = useShort(rows, FEW, `עוד ${count(rows.length - FEW, "שחקן אחד", "שחקנים")}`);
  if (!rows.length) return null;
  return (
    <>
      <table className="shooters">
        <caption>{title}</caption>
        <thead><tr><th scope="col"><span className="sr">שחקן</span></th>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{shown.map((r) => <PlayerLine key={`${r.side}${r.who.id ?? r.who.name}`} r={r} team={clubAt(f, r.side)} />)}</tbody>
      </table>
      {button}
    </>
  );
}

function PlayerLine({ r, team }: { r: Row; team: string }) {
  const p = usePlayer(r.who.id);
  const { owner, tone } = useOwner(p?.ownerId);
  return (
    <tr data-tone={tone}>
      <th scope="row"><span><Crest team={team} /><span><bdi>{p?.name ?? r.who.name}</bdi>{p && <PosTag type={p.type} id={p.id} />}{owner && <small><OwnerName owner={owner} /></small>}</span></span></th>
      {r.values.map((v, i) => <td key={i} data-none={v === 0 || undefined}><b className="num">{v}</b></td>)}
    </tr>
  );
}

/** אין מקור שמפרסם מי הרים כל קרן, אז מוצג מספר הקרנות של הקבוצה ומי הבועטים הקבועים */
function Takers({ f, corners }: { f: Fixture; corners: MatchStat | undefined }) {
  const clubs = useLeague((s) => s.market?.setPieces);
  const rows = SIDES.flatMap((side) => {
    const t = clubs?.find((c) => c.team === clubAt(f, side));
    return t && t.corners.length + t.freeKicks.length > 0 ? [{ side, t }] : [];
  });
  if (!rows.length) return null;
  const names = (ids: number[]) => ids.slice(0, 2).map((id) => <PlayerName key={id} id={id} />);
  return (
    <section className="match-takers">
      <h3>מי מרים</h3>
      <ul className="lined">{rows.map(({ side, t }) => (
        <li key={side}>
          <Crest team={t.team} />
          <p>{t.corners.length > 0 && <span><span>{corners ? `${corners[side]} קרנות:` : "קרנות:"}</span>{names(t.corners)}</span>}
            {t.freeKicks.length > 0 && <span><span>חופשיות:</span>{names(t.freeKicks)}</span>}</p>
        </li>
      ))}</ul>
      <small>הבועטים הקבועים לפי FPL. אין מידע מי הרים כל כדור במשחק הזה.</small>
    </section>
  );
}

/** נתון בכל שורה, הבית מימין כמו בתוצאה. הפס הכהה הוא של מי שמוביל. */
function TeamStats({ f, stats }: { f: Fixture; stats: MatchStat[] }) {
  return (
    <table className="mstats">
      <caption className="sr">נתוני המשחק</caption>
      <thead><tr><th scope="col"><TeamName team={f.home} /></th><td /><th scope="col"><TeamName team={f.away} /></th></tr></thead>
      <tbody>
        {stats.map(({ name, h, a, unit = "" }) => {
          const share = (n: number) => ({ width: `${h + a ? (100 * n) / (h + a) : 0}%` });
          return (
            <tr key={name}>
              <td data-lead={h > a || undefined}><b className="num" dir="ltr">{h}{unit}</b></td>
              <th scope="row">{name}<span aria-hidden><i data-lead={h > a || undefined}><i style={share(h)} /></i><i data-lead={a > h || undefined}><i style={share(a)} /></i></span></th>
              <td data-lead={a > h || undefined}><b className="num" dir="ltr">{a}{unit}</b></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
