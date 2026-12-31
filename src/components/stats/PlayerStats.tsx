"use client";

import { useState } from "react";
import { count, LINE_OPTIONS } from "@/lib/format";
import { FILTERS, passes, type Filter } from "@/lib/league/ownership";
import { columnsFor, minMinutes, rankRows, showValue, valueOf, type Mode } from "@/lib/league/season-stats";
import type { Pos, SeasonRow } from "@/lib/types";
import { useFilterContext, useOwner, usePlayer } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { useSteps } from "@/components/shared/hooks";
import { OwnerName } from "@/components/shared/Owner";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";
import { Segmented } from "@/components/shared/ui";
import { Grid, useSort } from "./Grid";

const STEP = 25;

/** כל השחקנים לפי כל מדד, לסכום העונה או ל-90 דקות */
export function PlayerStatsTable({ rows }: { rows: SeasonRow[] }) {
  const ctx = useFilterContext();
  const [pos, setPos] = useState<Pos | 0>(0);
  const [who, setWho] = useState<Filter>("all");
  const [mode, setMode] = useState<Mode>("total");
  const columns = columnsFor(pos);
  const sort = useSort(columns);
  const { by, up, pick } = sort;
  const [shown, more] = useSteps(STEP, `${pos} ${who} ${by.id} ${up}`);
  const list = rankRows(rows, by, mode, up !== !!by.low).filter((r) => (pos === 0 || r.type === pos) && passes(who, r, ctx));

  return (
    <>
      <div className="toolbar">
        <Segmented<Pos | 0> label="עמדה" options={[{ id: 0, label: "כל העמדות" }, ...LINE_OPTIONS]} value={pos} onChange={setPos} />
        <Segmented<Filter> label="של מי" options={FILTERS} value={who} onChange={setWho} />
        <Segmented<Mode> label="חישוב" options={[{ id: "total", label: "כל העונה" }, { id: "per90", label: "ל-90 דקות" }]} value={mode} onChange={setMode} />
        <label className="sort-by">מיון לפי <select value={by.id} onChange={(e) => pick(e.target.value)}>{columns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
      </div>
      {list.length ? (
        <Grid caption={`שחקנים לפי ${by.title}`} name="שחקן" columns={columns} sort={sort} rows={list.slice(0, shown)} keyOf={(r) => r.id}
          mine={(r) => passes("mine", r, ctx)} title={(r) => <Who r={r} />} show={(r, c) => showValue(c, valueOf(c, r, mode), mode)} />
      ) : <p className="empty">אין שחקן שמתאים לסינון.</p>}
      {list.length > shown && <button className="solid more-btn" onClick={more}>עוד {count(Math.min(STEP, list.length - shown), "שחקן אחד", "שחקנים")}</button>}
      <p className="how">לחיצה על כותרת ממיינת לפיה, ולחיצה נוספת הופכת את הסדר. &quot;מעל xG&quot; חיובי: כבש יותר ממה שהמצבים שלו מצדיקים. שלילי: מגיע למצבים ולא כובש, אז אולי זה עוד יבוא.
        {(mode === "per90" || by.low) && ` כאן מופיעים רק מי ששיחקו לפחות ${Math.round(minMinutes(rows))} דקות.`}{" "}בעיטות לשער נמצאות ב&quot;משחקים&quot;, במצטיינים של כל מחזור.</p>
    </>
  );
}

function Who({ r }: { r: SeasonRow }) {
  const p = usePlayer(r.id);
  const { owner, tone } = useOwner(r.ownerId);
  return (
    <PlayerButton id={p ? r.id : null} data-tone={tone}>
      {p && <PlayerIcon player={p} />}
      <span className="who"><strong><bdi>{r.name}</bdi></strong><small><Crest team={r.team} /><PosTag type={r.type} id={r.id} short />{owner ? <OwnerName owner={owner} /> : "פנוי"}</small></span>
    </PlayerButton>
  );
}
