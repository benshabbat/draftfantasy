"use client";

import { useEffect, useState } from "react";
import { fmtDay, fmtTime } from "@/lib/format";
import { hotPicks, replacementFor, type HotPick } from "@/lib/market/swaps";
import { canPlay } from "@/lib/player/availability";
import type { Pos } from "@/lib/types";
import { useLeague, useLive, usePlayer, useMyEntryId } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { Icon } from "@/components/shared/icons";
import { MarketPending } from "@/components/shared/MarketPending";
import { NextFixtures } from "@/components/shared/NextFixtures";
import { ManagerName } from "@/components/shared/Owner";
import { PlayerIcon, PlayerName } from "@/components/shared/PlayerIcon";
import { Segmented } from "@/components/shared/ui";
import { NextLineup } from "./NextLineup";
import { Pick, PickTags, PickTitle, POSITIONS } from "./Pick";
import { RoundPlan } from "./RoundPlan";
import { SetPieceBoard } from "./SetPieces";
import { WaiverRace } from "./WaiverRace";

export function MarketView() {
  const next = useLive((d) => d.next);
  const now = useLive((d) => d.updatedAt);
  const [view, setView] = useState<"picks" | "round" | "lineup" | "set">("round");
  // הקישור ממסך הבית יכול לפתוח ישר את ההרכב
  useEffect(() => { if (location.hash === "#lineup") setView("lineup"); }, []);

  return (
    <div className="split">
      <div className="market">
        <h1>שוק השחקנים</h1>
        {next?.waivers && next.waivers > now && (
          <p className="notice"><Icon name="clock" />בקשות waiver למחזור {next.gw} נסגרות ב{fmtDay(next.waivers)}, {fmtTime(next.waivers)}.</p>
        )}
        <Segmented label="תצוגה" options={[{ id: "round", label: "היריב שלי" }, { id: "picks", label: "מומלצים" }, { id: "lineup", label: "ההרכב הבא" }, { id: "set", label: "כדורים נייחים" }]} value={view} onChange={setView} />
        {view === "set" ? <SetPieceBoard /> : view === "round" ? <RoundPlan /> : view === "lineup" ? <NextLineup /> : <Picks />}
      </div>
      <aside className="panel"><WaiverRace /></aside>
    </div>
  );
}

function Picks() {
  const market = useLeague((s) => s.market);
  const me = useMyEntryId();
  const keep = useSettings((s) => s.keep);
  const [pos, setPos] = useState<Pos | 0>(0);
  if (!market) return <MarketPending loading="מחשב המלצות" failed="ההמלצות לא נטענו." />;
  const hot = hotPicks(market, me, keep);
  // מי שכבר מופיע למעלה לא חוזר בתקציר, רק כשבוחרים עמדה
  const listed = pos === 0 ? market.recommended.filter((r) => !hot.some((h) => h.rec.id === r.id)) : market.recommended;
  return (
    <>
      <section className="hot">
        <h2><Icon name="fire" filled />המלצות חמות</h2>
        {hot.length ? <ol>{hot.map((h) => <HotCard key={h.rec.id} h={h} />)}</ol> : <p className="empty">אין כרגע פנוי שעדיף בבירור על מי שיש לך.</p>}
      </section>
      <section className="picks">
        <h2>עוד פנויים מומלצים</h2>
        <Segmented<Pos | 0> label="עמדה" options={[{ id: 0, label: "הכול" }, ...POSITIONS]} value={pos} onChange={setPos} />
      </section>
      {POSITIONS.filter((p) => pos === 0 || pos === p.id).map((p) => {
        const list = listed.filter((r) => r.type === p.id).slice(0, pos === 0 ? 3 : undefined);
        return (
          <section key={p.id} className="picks">
            <h3>{p.label}</h3>
            {list.length ? <ol>{list.map((r) => <Pick key={r.id} rec={r} out={replacementFor(r, market.mine, keep)} />)}</ol> : <p className="empty">{p.empty}</p>}
          </section>
        );
      })}
      <p className="how">הדירוג משלב כושר, ממוצע עונתי, דקות משחק, כדורים נייחים ושלושת המשחקים הבאים. אלה מספרים בלבד: כדאי לבדוק הרכבים ופציעות לפני שמחליטים.</p>
    </>
  );
}

/** החלפה עם פער גדול לעומת מי שיש לי עכשיו */
function HotCard({ h }: { h: HotPick }) {
  const p = usePlayer(h.rec.id);
  const out = usePlayer(h.out);
  const openPlayer = useLeague((s) => s.openPlayer);
  const setCompare = useLeague((s) => s.setCompare);
  if (!p || !out) return null;
  return (
    <li className="card">
      <button className="hot-main" onClick={() => openPlayer(p.id)}>
        <PlayerIcon player={p} />
        <PickTitle p={p} />
      </button>
      <p className="swap">במקום <PlayerName id={out.id} name={out.name} />{!canPlay(out.status) && " שלא כשיר"}</p>
      <PickTags rec={h.rec} p={p} />
      <NextFixtures player={p} />
      <p className="draft">
        {h.ahead.length > 0
          ? <>לפניך בתור, ואולי גם {h.ahead.length > 1 ? "צריכים" : "צריך"} את העמדה: {h.ahead.map((id) => <ManagerName key={id} entryId={id} />)}</>
          : p.locked ? "אפשר לקחת רק ב-waiver. אף אחד לפניך לא חסר בעמדה הזאת." : "אף אחד לפניך בתור לא חסר בעמדה הזאת."}
      </p>
      <button className="ghost" onClick={() => setCompare([p.id, out.id])}>השוואה ל-<bdi>{out.name}</bdi></button>
    </li>
  );
}
