"use client";

import { useEffect, useState } from "react";
import { inCount } from "@/lib/format";
import { FILTERS, passes, type Filter } from "@/lib/league/ownership";
import { METRICS, ranked, standouts, TOP, type Metric, type RecapRow } from "@/lib/match/recap";
import { MINUTE } from "@/lib/time";
import { useFilterContext, useFindPlayer, useLeague, useLive, usePlayer, usePool } from "@/stores/league-provider";
import { useShort } from "@/components/shared/hooks";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerRow } from "@/components/shared/PlayerRow";
import { Panel, Pending, Segmented } from "@/components/shared/ui";

/** מי הרשים במחזור: נקודות, בעיטות, מצבים, הגנה והצלות */
export function RoundRecap({ gw }: { gw: number }) {
  const recap = useLeague((s) => s.recaps[gw]);
  const load = useLeague((s) => s.loadRecap);
  const live = useLive((d) => d.live && d.gw === gw);
  const [who, setWho] = useState<Filter>("all");
  const ctx = useFilterContext();
  const find = useFindPlayer();
  usePool();
  useEffect(() => {
    void load(gw);
    if (!live) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") void load(gw); }, MINUTE);
    return () => clearInterval(t);
  }, [load, gw, live]);

  if (!recap) return <Pending error={recap === null} loading="טוען את המצטיינים" failed="המצטיינים לא נטענו." retry={() => void load(gw)} />;
  if (!recap.rows.length) return <p className="empty">המצטיינים יופיעו כאן כשהמחזור יתחיל.</p>;
  const rows = recap.rows.filter((r) => passes(who, { id: r.id, ownerId: find(r.id)?.ownerId ?? null }, ctx));
  const stars = standouts(recap.rows).filter((s) => rows.includes(s.row));
  return (
    <div className="recap">
      <Segmented<Filter> label="סינון שחקנים" options={FILTERS} value={who} onChange={setWho} />
      {!recap.over && <p className="xi-hint">המחזור עוד לא נגמר, אז הסדר יכול להשתנות.</p>}
      {recap.missing > 0 && <p className="xi-hint">{inCount(recap.missing, "משחק אחד", "משחקים")} אין נתוני בעיטות.</p>}
      {!rows.length && <p className="empty">אין שחקן שמתאים לסינון.</p>}
      <div className="recap-grid">
        {stars.length > 0 && (
          <Panel title="בלטו בכמה מדדים">
            {stars.map((s) => <PlayerRow key={s.row.id} id={s.row.id} note={<>{s.in.join(", ")}. <Owner id={s.row.id} /></>} end={s.row.points} />)}
          </Panel>
        )}
        {METRICS.map((m) => <Board key={`${m.id}${who}`} m={m} rows={ranked(rows, m)} />)}
      </div>
    </div>
  );
}

function Board({ m, rows }: { m: Metric; rows: RecapRow[] }) {
  const { shown, button } = useShort(rows, TOP, "להציג עוד", TOP * 3);
  if (!rows.length) return null;
  return (
    <Panel title={m.title}>
      {shown.map((r) => {
        const v = m.value(r), note = m.note(r);
        return <PlayerRow key={r.id} id={r.id} note={<>{note && `${note}. `}<Owner id={r.id} /></>} end={Number.isInteger(v) ? v : v.toFixed(2)} />;
      })}
      {button}
    </Panel>
  );
}

const Owner = ({ id }: { id: number }) => <OwnerTag ownerId={usePlayer(id)?.ownerId ?? null} />;
