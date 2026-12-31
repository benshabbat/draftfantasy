"use client";

import { useEffect, useState } from "react";
import type { Defence, Fixture, MatchStat, Shooter, TimelineWho } from "@/lib/types";
import { useLeague, useOwner, usePlayer } from "@/stores/league-provider";
import { Crest, TeamName } from "@/components/shared/Crest";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";

/** הנתונים של הקבוצות, מי בעט לשער, ומי הבועטים הקבועים */
export function MatchStats({ f, stats, shooters, defence }: { f: Fixture; stats: MatchStat[]; shooters: Shooter[]; defence: Defence[] }) {
  const loadPool = useLeague((s) => s.loadPool);
  useEffect(() => { void loadPool(); }, [loadPool]);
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

interface Row { who: TimelineWho; side: "h" | "a"; values: number[] }
const FEW = 8;

/** שחקן בכל שורה, עם הקבוצה ומי מחזיק בו. מתחילים מהראשונים, והשאר בלחיצה. */
function PlayerTable({ f, title, columns, rows }: { f: Fixture; title: string; columns: string[]; rows: Row[] }) {
  const [all, setAll] = useState(false);
  if (!rows.length) return null;
  return (
    <>
      <table className="shooters">
        <caption>{title}</caption>
        <thead><tr><th scope="col"><span className="sr">שחקן</span></th>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{(all ? rows : rows.slice(0, FEW)).map((r) => <PlayerLine key={`${r.side}${r.who.id ?? r.who.name}`} r={r} team={r.side === "h" ? f.home : f.away} />)}</tbody>
      </table>
      {rows.length > FEW && <button className="link more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "להציג פחות" : `עוד ${rows.length - FEW} שחקנים`}</button>}
    </>
  );
}

function PlayerLine({ r, team }: { r: Row; team: string }) {
  const p = usePlayer(r.who.id);
  const { owner, tone } = useOwner(p?.ownerId);
  return (
    <tr data-tone={tone}>
      <th scope="row"><span><Crest team={team} /><span><bdi>{p?.name ?? r.who.name}</bdi>{p && <PosTag type={p.type} id={p.id} />}{owner && <small>{owner.isMe ? "שלי" : <bdi>{owner.manager}</bdi>}</small>}</span></span></th>
      {r.values.map((v, i) => <td key={i} data-none={v === 0 || undefined}><b className="num">{v}</b></td>)}
    </tr>
  );
}

/** אין מקור שמפרסם מי הרים כל קרן, אז מוצג מספר הקרנות של הקבוצה ומי הבועטים הקבועים */
function Takers({ f, corners }: { f: Fixture; corners: MatchStat | undefined }) {
  const clubs = useLeague((s) => s.market?.setPieces);
  const pool = useLeague((s) => s.pool) ?? {};
  const rows = ([["h", f.home], ["a", f.away]] as const).flatMap(([side, team]) => {
    const t = clubs?.find((c) => c.team === team);
    return t && t.corners.length + t.freeKicks.length > 0 ? [{ side, team, t }] : [];
  });
  if (!rows.length) return null;
  const names = (ids: number[]) => ids.slice(0, 2).map((id) => pool[id] && <PlayerName key={id} id={id} name={pool[id]!.name} />);
  return (
    <section className="match-takers">
      <h3>מי מרים</h3>
      {rows.map(({ side, team, t }) => (
        <div key={side}>
          <Crest team={team} />
          <p>{t.corners.length > 0 && <span><span>{corners ? `${corners[side]} קרנות:` : "קרנות:"}</span>{names(t.corners)}</span>}
            {t.freeKicks.length > 0 && <span><span>חופשיות:</span>{names(t.freeKicks)}</span>}</p>
        </div>
      ))}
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
