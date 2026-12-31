"use client";

import { useEffect, useState } from "react";
import { METRICS, ranked, standouts, TOP, type Metric, type RecapRow } from "@/lib/match/recap";
import { useLeague, useLive } from "@/stores/league-provider";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerRow } from "@/components/shared/PlayerRow";
import { Pending, Segmented } from "@/components/shared/ui";

type Who = "all" | "mine" | "league" | "free";
const REFRESH_MS = 60_000;

/** מי הרשים במחזור: נקודות, בעיטות, מצבים, הגנה והצלות */
export function RoundRecap({ gw }: { gw: number }) {
  const recap = useLeague((s) => s.recaps[gw]);
  const load = useLeague((s) => s.loadRecap);
  const loadPool = useLeague((s) => s.loadPool);
  const pool = useLeague((s) => s.pool);
  const players = useLive((d) => d.players);
  const managers = useLive((d) => d.managers);
  const live = useLive((d) => d.live && d.gw === gw);
  const [who, setWho] = useState<Who>("all");
  useEffect(() => { void loadPool(); }, [loadPool]);
  useEffect(() => {
    void load(gw);
    if (!live) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") void load(gw); }, REFRESH_MS);
    return () => clearInterval(t);
  }, [load, gw, live]);

  if (!recap) return <Pending error={recap === null} loading="טוען את המצטיינים" failed="המצטיינים לא נטענו." retry={() => void load(gw)} />;
  if (!recap.rows.length) return <p className="empty">המצטיינים יופיעו כאן כשהמחזור יתחיל.</p>;
  const rows = recap.rows.filter((r) => {
    const owner = (players[r.id] ?? pool?.[r.id])?.ownerId ?? null;
    return who === "all" || (who === "free" ? owner === null : owner !== null && (who === "mine") === !!managers[owner]?.isMe);
  });
  const stars = standouts(recap.rows).filter((s) => rows.includes(s.row));
  return (
    <div className="recap">
      <Segmented<Who> label="סינון שחקנים" value={who} onChange={setWho}
        options={[{ id: "all", label: "הכול" }, { id: "mine", label: "שלי" }, { id: "league", label: "יריבים" }, { id: "free", label: "פנויים" }]} />
      {!recap.over && <p className="xi-hint">המחזור עוד לא נגמר, אז הסדר יכול להשתנות.</p>}
      {recap.missing > 0 && <p className="xi-hint">{recap.missing === 1 ? "במשחק אחד" : `ב-${recap.missing} משחקים`} אין נתוני בעיטות.</p>}
      <div className="recap-grid">
        {stars.length > 0 && (
          <section className="panel">
            <h2>בלטו בכמה מדדים</h2>
            {stars.map((s) => <PlayerRow key={s.row.id} id={s.row.id} note={<>{s.in.join(", ")}. <Owner id={s.row.id} /></>} end={s.row.points} />)}
          </section>
        )}
        {METRICS.map((m) => <Board key={`${m.id}${who}`} m={m} rows={ranked(rows, m)} />)}
      </div>
    </div>
  );
}

function Board({ m, rows }: { m: Metric; rows: RecapRow[] }) {
  const [more, setMore] = useState(false);
  if (!rows.length) return null;
  return (
    <section className="panel">
      <h2>{m.title}</h2>
      {rows.slice(0, more ? TOP * 3 : TOP).map((r) => {
        const v = m.value(r), note = m.note(r);
        return <PlayerRow key={r.id} id={r.id} note={<>{note && `${note}. `}<Owner id={r.id} /></>} end={Number.isInteger(v) ? v : v.toFixed(2)} />;
      })}
      {rows.length > TOP && <button className="link more" aria-expanded={more} onClick={() => setMore(!more)}>{more ? "להציג פחות" : "להציג עוד"}</button>}
    </section>
  );
}

function Owner({ id }: { id: number }) {
  const owner = useLeague((s) => (s.data?.players[id] ?? s.pool?.[id])?.ownerId ?? null);
  return <OwnerTag ownerId={owner} />;
}
