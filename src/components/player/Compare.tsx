"use client";

import type { CSSProperties } from "react";
import { STATUS_NAME } from "@/lib/format";
import { readAvailability } from "@/lib/player/availability";
import { compareMetrics, leadersOf, MAX_COMPARE, type Metric } from "@/lib/player/compare";
import { STAGE_NAME } from "@/lib/transfers/transfers";
import type { PlayerGame, PlayerLive } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { DutyBadges } from "@/components/market/SetPieces";
import { Crest, TeamName } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { NextFixtures } from "@/components/shared/NextFixtures";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerIcon, PlayerLabel } from "@/components/shared/PlayerIcon";
import { Modal } from "@/components/shared/ui";

/** עד שלושה שחקנים זה מול זה */
export function Compare() {
  const ids = useLeague((s) => s.compare);
  const setCompare = useLeague((s) => s.setCompare);
  return (
    <Modal open={ids.length > 0} onClose={() => setCompare([])} className="full" label="השוואת שחקנים">
      {ids.length > 0 && <Board ids={ids} />}
    </Modal>
  );
}

function Board({ ids }: { ids: number[] }) {
  const setCompare = useLeague((s) => s.setCompare);
  const openSearch = useLeague((s) => s.openSearch);
  const mine = useLeague((s) => s.data?.players) ?? {};
  const pool = useLeague((s) => s.pool);
  const details = useLeague((s) => s.details);
  const demo = useLeague((s) => s.data?.demo ?? false);
  const list = ids.flatMap((id) => { const p = mine[id] ?? pool?.[id]; return p ? [{ p, games: details[id]?.games }] : []; });
  const metrics = compareMetrics(list);
  const wins = list.map((_, i) => metrics.filter((m) => leadersOf(m).includes(i)).length);
  const counted = metrics.filter((m) => leadersOf(m).length > 0).length;
  const top = Math.max(...wins);
  const ahead = wins.filter((w) => w === top).length === 1 ? list[wins.indexOf(top)] : undefined;

  return (
    <div className="compare" style={{ "--n": list.length } as CSSProperties}>
      <header>
        <h2>השוואת שחקנים</h2>
        <button className="icon-btn" onClick={() => setCompare([])} aria-label="סגירה" autoFocus><Icon name="close" /></button>
      </header>
      {list.length > 1 && (
        <p className="insight">{ahead ? <><bdi>{ahead.p.name}</bdi> מוביל ב-{top} מתוך {counted} מדדים.</> : "אין מוביל ברור במדדים."} המספרים לא יודעים מי יפתח, אז כדאי לבדוק גם כשירות ומשחקים.</p>
      )}

      <div className="compare-heads">
        {list.map(({ p }) => <Head key={p.id} p={p} onRemove={ids.length > 1 ? () => setCompare(ids.filter((x) => x !== p.id)) : undefined} />)}
      </div>
      {ids.length < MAX_COMPARE && <Add ids={ids} first={list[0]?.p} onSearch={() => openSearch("compare")} onAdd={(id) => setCompare([...ids, id])} />}

      <div className="compare-rows">{metrics.map((m) => <Row key={m.key} m={m} />)}</div>
      {demo && <p className="empty">בהדגמה ההיסטוריה המלאה קיימת רק ל-Barry, אז חלק מהמדדים חסרים. בנתונים חיים הם מופיעים לכולם.</p>}

      <h3>5 המשחקים האחרונים</h3>
      <div className="compare-heads">{list.map(({ p, games }) => <Last key={p.id} games={games} />)}</div>
      <h3>המשחקים הבאים</h3>
      <div className="compare-heads">{list.map(({ p }) => <NextFixtures key={p.id} player={p} />)}</div>
      <h3>כדאי לדעת</h3>
      <div className="compare-heads">{list.map(({ p }) => <Notes key={p.id} p={p} />)}</div>
    </div>
  );
}

function Head({ p, onRemove }: { p: PlayerLive; onRemove: (() => void) | undefined }) {
  const openPlayer = useLeague((s) => s.openPlayer);
  return (
    <div className="compare-head">
      <button onClick={() => openPlayer(p.id)}><PlayerIcon player={p} /><PlayerLabel player={p} /></button>
      <small><TeamName team={p.team} /> <OwnerTag ownerId={p.ownerId} locked={p.locked} badge /></small>
      {onRemove && <button className="link" onClick={onRemove} aria-label={`הסרת ${p.name} מההשוואה`}>הסרה</button>}
    </div>
  );
}

/** הוספה בחיפוש, או בלחיצה על שחקן שלי באותה עמדה */
function Add({ ids, first, onSearch, onAdd }: { ids: number[]; first: PlayerLive | undefined; onSearch: () => void; onAdd: (id: number) => void }) {
  const players = useLeague((s) => s.data?.players) ?? {};
  const managers = useLeague((s) => s.data?.managers) ?? {};
  const same = Object.values(players)
    .filter((p) => first && p.type === first.type && !ids.includes(p.id) && p.ownerId !== null && managers[p.ownerId]?.isMe)
    .sort((a, b) => b.total - a.total);
  return (
    <div className="compare-add">
      <button className="solid" onClick={onSearch}><Icon name="search" />הוספת שחקן</button>
      {same.length > 0 && <span>או מהסגל שלי:</span>}
      {same.map((p) => <button key={p.id} className="ghost" onClick={() => onAdd(p.id)}><bdi>{p.name}</bdi></button>)}
    </div>
  );
}

function Row({ m }: { m: Metric }) {
  const lead = leadersOf(m);
  const top = Math.max(1e-9, ...m.values.map((v) => v ?? 0));
  return (
    <section aria-label={m.label}>
      <h4>{m.label}</h4>
      <div className="compare-heads">
        {m.values.map((v, i) => (
          <div key={i} className="compare-cell" data-lead={lead.includes(i) || undefined}>
            <b className="num">{v === null ? "–" : v.toLocaleString("en", { minimumFractionDigits: m.digits, maximumFractionDigits: m.digits })}</b>
            {m.extra?.[i] && <small><bdi dir="ltr">{m.extra[i]}</bdi></small>}
            <i style={{ width: `${v === null ? 0 : Math.max(0, (v / top) * 100)}%` }} />
          </div>
        ))}
      </div>
    </section>
  );
}

function Last({ games }: { games: PlayerGame[] | undefined }) {
  if (!games?.length) return <p className="empty">אין נתונים</p>;
  return (
    <ul className="compare-last">
      {games.slice(-5).reverse().map((g) => (
        <li key={`${g.gw}${g.opponent}`}><Crest team={g.opponent} /><small>{g.home ? "בית" : "חוץ"}</small><small><bdi>{g.minutes}′</bdi></small><b className="num">{g.minutes ? g.points : "–"}</b></li>
      ))}
    </ul>
  );
}

function Notes({ p }: { p: PlayerLive }) {
  const news = readAvailability(p.news);
  const transfer = useLeague((s) => s.news?.transfers.find((t) => t.id === p.id));
  return (
    <ul className="compare-notes">
      <li data-down={p.status !== "a" || undefined}>{p.status === "a" ? "כשיר" : news.text || STATUS_NAME[p.status]}</li>
      {transfer && <li>שוק ההעברות: {STAGE_NAME[transfer.stage]}</li>}
      {p.duties.some((d) => d.acting || d.order <= 2) && <li><DutyBadges duties={p.duties} /></li>}
    </ul>
  );
}
