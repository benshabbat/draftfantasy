"use client";

import { Fragment, useState, type ReactNode } from "react";
import type { PlayerGame, PlayerLive, Pos } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { TeamName } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { Schedule } from "@/components/shared/NextFixtures";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerIcon, PlayerLabel } from "@/components/shared/PlayerIcon";
import { Segmented } from "@/components/shared/ui";
import { GameStory, ResultTag } from "./GameStory";
import { NoGames, SeasonGrid } from "./PlayerSeason";

type View = "games" | "schedule";

/** החלון המלא: כל מחזור עם דקות ונקודות, סיכום העונה, ומה נשאר לו */
export function PlayerFull({ p, onClose }: { p: PlayerLive; onClose: () => void }) {
  const [view, setView] = useState<View>("games");
  const d = useLeague((s) => s.details[p.id]);
  return (
    <div>
      <header>
        <PlayerIcon player={p} />
        <h2><PlayerLabel player={p} /></h2>
        <p><TeamName team={p.team} /> <OwnerTag ownerId={p.ownerId} locked={p.locked} badge /> <span>{p.total} נק&apos; העונה</span></p>
        <button className="icon-btn" onClick={onClose} aria-label="סגירה" autoFocus><Icon name="close" /></button>
      </header>
      {!!d?.games.length && <SeasonGrid games={d.games} type={p.type} />}
      <Segmented<View> label="תצוגה" value={view} onChange={setView} options={[{ id: "games", label: "כל המשחקים" }, { id: "schedule", label: "מה נשאר לו" }]} />
      {view === "games" ? (d?.games.length ? <GameTable games={d.games} type={p.type} /> : <NoGames id={p.id} />)
        : d ? <Schedule player={p} list={d.schedule} /> : <NoGames id={p.id} />}
    </div>
  );
}

interface Column { label: string; title: string; show: (g: PlayerGame) => ReactNode; total?: (g: PlayerGame) => number; digits?: number }

const num = (key: keyof PlayerGame & string, label: string, title: string, digits?: number): Column => {
  const pick = (g: PlayerGame) => Number(g[key]);
  return { label, title, total: pick, digits, show: (g) => (pick(g) ? <bdi dir="ltr">{pick(g).toFixed(digits ?? 0)}</bdi> : <i>0</i>) };
};

const columns = (type: Pos): Column[] => [
  ...(type === 1 ? [num("saves", "הצלות", "הצלות"), num("penSaved", "פנדל נעצר", "פנדלים שעצר")] : [num("goals", "שערים", "שערים"), num("assists", "בישולים", "בישולים")]),
  num("cleanSheet", "שער נקי", "שער נקי"),
  num("conceded", "ספיגות", "שערים שהקבוצה ספגה כשהיה על הדשא"),
  ...(type === 1 ? [] : [num("defActions", "הגנה", "פעולות הגנה: תיקולים, חסימות, הרחקות וחטיפות, ולקשרים וחלוצים גם חילוצי כדור")]),
  num("bonus", "בונוס", "נקודות בונוס"),
  num("bps", "BPS", "הניקוד שקובע מי מקבל בונוס"),
  { label: "כרטיסים", title: "צהובים ואדומים", show: (g) => (g.red ? <span className="booking" data-red>אדום</span> : g.yellow ? <span className="booking">צהוב</span> : <i>–</i>) },
  ...(type === 1 ? [] : [num("xg", "xG", "שערים צפויים לפי איכות המצבים", 2), num("xa", "xA", "בישולים צפויים", 2)]),
];

function GameTable({ games, type }: { games: PlayerGame[]; type: Pos }) {
  const cols = columns(type);
  const [open, setOpen] = useState<number | null>(null);
  const sum = (pick: (g: PlayerGame) => number) => games.reduce((n, g) => n + pick(g), 0);
  return (
    <>
      <p className="empty">לחיצה על משחק מסבירה מה הוא עשה בו.</p>
      <div className="scroll-x games" tabIndex={0} role="region" aria-label="כל המשחקים העונה">
      <table>
        <thead>
          <tr><th scope="col">מחזור</th><th scope="col">משחק</th><th scope="col">נק&apos;</th><th scope="col">דקות</th>{cols.map((c) => <th key={c.label} scope="col" title={c.title}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {games.toReversed().map((g) => (
            <Fragment key={`${g.gw}${g.opponent}`}>
              <Game g={g} cols={cols} open={open === g.gw} onToggle={() => setOpen(open === g.gw ? null : g.gw)} />
              {open === g.gw && <tr className="told"><td colSpan={cols.length + 4}><GameStory g={g} type={type} /></td></tr>}
            </Fragment>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>סך הכול</th><td><b className="num">{sum((g) => g.points)}</b></td><td>{sum((g) => g.minutes).toLocaleString("en")}</td>
            {cols.map((c) => <td key={c.label}>{c.total && sum(c.total).toFixed(c.digits ?? 0)}</td>)}
          </tr>
        </tfoot>
      </table>
      </div>
    </>
  );
}

function Game({ g, cols, open, onToggle }: { g: PlayerGame; cols: Column[]; open: boolean; onToggle: () => void }) {
  return (
    <tr data-off={g.minutes === 0 || undefined} data-open={open || undefined} onClick={onToggle}>
      <td>{g.gw}</td>
      <th scope="row">
        <button aria-expanded={open}><TeamName team={g.opponent} /><small>{g.home ? "בית" : "חוץ"}</small><bdi dir="ltr">{g.score}</bdi><ResultTag g={g} short /></button>
      </th>
      <td><b className="num" data-high={g.points >= 6 || undefined}>{g.minutes ? g.points : "–"}</b></td>
      <td>
        {g.minutes ? <span className="mins"><bdi>{g.minutes}′</bdi><i style={{ width: `${Math.min(100, (g.minutes / 90) * 100)}%` }} />{!g.started && <small>מהספסל</small>}</span> : <small>לא שיחק</small>}
      </td>
      {cols.map((c) => <td key={c.label}>{g.minutes ? c.show(g) : ""}</td>)}
    </tr>
  );
}
