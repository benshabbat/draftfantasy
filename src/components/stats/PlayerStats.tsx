"use client";

import { useState } from "react";
import { FILTERS, passes, type Filter } from "@/lib/league/ownership";
import { columnsFor, minMinutes, rankRows, showValue, valueOf, type Mode } from "@/lib/league/season-stats";
import type { Pos, SeasonRow } from "@/lib/types";
import { useFilterContext, useLeague, useOwner, usePlayer } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { PlayerIcon } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";
import { Segmented } from "@/components/shared/ui";
import { Grid } from "./Grid";

const STEP = 25;
const POS: { id: Pos | 0; label: string }[] = [{ id: 0, label: "כל העמדות" }, { id: 4, label: "התקפה" }, { id: 3, label: "קישור" }, { id: 2, label: "הגנה" }, { id: 1, label: "שוערים" }];

/** כל השחקנים לפי כל מדד, לסכום העונה או ל-90 דקות */
export function PlayerStatsTable({ rows }: { rows: SeasonRow[] }) {
  const ctx = useFilterContext();
  const [pos, setPos] = useState<Pos | 0>(0);
  const [who, setWho] = useState<Filter>("all");
  const [mode, setMode] = useState<Mode>("total");
  const [sort, setSort] = useState({ id: "points", up: false });
  const [count, setCount] = useState(STEP);

  const columns = columnsFor(pos);
  // עמודה שלא קיימת בעמדה הזאת חוזרת לנקודות
  const by = columns.find((c) => c.id === sort.id) ?? columns[0]!;
  const list = rankRows(rows, by, mode, sort.up !== !!by.low).filter((r) => (pos === 0 || r.type === pos) && passes(who, r, ctx));
  const pick = (id: string) => { setCount(STEP); setSort((s) => ({ id, up: s.id === id ? !s.up : !!columns.find((c) => c.id === id)?.low })); };

  return (
    <>
      <div className="toolbar">
        <Segmented<Pos | 0> label="עמדה" options={POS} value={pos} onChange={(p) => { setPos(p); setCount(STEP); }} />
        <Segmented<Filter> label="של מי" options={FILTERS} value={who} onChange={(f) => { setWho(f); setCount(STEP); }} />
        <Segmented<Mode> label="חישוב" options={[{ id: "total", label: "כל העונה" }, { id: "per90", label: "ל-90 דקות" }]} value={mode} onChange={setMode} />
        <label className="sort-by">מיון לפי <select value={by.id} onChange={(e) => pick(e.target.value)}>{columns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
      </div>
      {list.length ? (
        <Grid caption={`שחקנים לפי ${by.title}`} name="שחקן" heads={columns} sort={{ id: by.id, up: sort.id === by.id && sort.up }} onSort={pick} rows={list.slice(0, count)} keyOf={(r) => r.id}
          mine={(r) => r.ownerId !== null && !!ctx.managers[r.ownerId]?.isMe} title={(r) => <Who r={r} />}
          cell={(r, id) => { const c = columns.find((x) => x.id === id)!; return <bdi dir="ltr">{showValue(c, valueOf(c, r, mode), mode)}</bdi>; }} />
      ) : <p className="empty">אין שחקן שמתאים לסינון.</p>}
      {list.length > count && <button className="solid more-btn" onClick={() => setCount(count + STEP)}>עוד {Math.min(STEP, list.length - count)} שחקנים</button>}
      <p className="how">לחיצה על כותרת ממיינת לפיה, ולחיצה נוספת הופכת את הסדר. &quot;מעל xG&quot; חיובי: כבש יותר ממה שהמצבים שלו מצדיקים. שלילי: מגיע למצבים ולא כובש, אז אולי זה עוד יבוא.
        {(mode === "per90" || by.low) && ` כאן מופיעים רק מי ששיחקו לפחות ${Math.round(minMinutes(rows))} דקות.`}{" "}בעיטות לשער נמצאות ב&quot;משחקים&quot;, במצטיינים של כל מחזור.</p>
    </>
  );
}

function Who({ r }: { r: SeasonRow }) {
  const p = usePlayer(r.id);
  const { owner, tone } = useOwner(r.ownerId);
  const openPlayer = useLeague((s) => s.openPlayer);
  return (
    <button data-tone={tone} disabled={!p} onClick={() => openPlayer(r.id)}>
      {p && <PlayerIcon player={p} />}
      <span><strong><bdi>{r.name}</bdi></strong><small><Crest team={r.team} /><PosTag type={r.type} id={r.id} short />{owner ? (owner.isMe ? "שלי" : <bdi>{owner.manager}</bdi>) : "פנוי"}</small></span>
    </button>
  );
}
