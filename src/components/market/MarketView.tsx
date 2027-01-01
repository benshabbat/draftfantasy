"use client";

import { useState } from "react";
import { fmtWhen, LINE_OPTIONS, POS_NAME } from "@/lib/format";
import { takeNow, waiverRan } from "@/lib/league/round";
import { hotPicks, replacementFor, type HotPick } from "@/lib/market/swaps";
import { canPlay } from "@/lib/player/availability";
import type { Pos } from "@/lib/types";
import { useLeague, useLive, usePlayer, useMyEntryId } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { useHashView } from "@/components/shared/hooks";
import { Icon } from "@/components/shared/icons";
import { MarketPending } from "@/components/shared/MarketPending";
import { NextFixtures } from "@/components/shared/NextFixtures";
import { ManagerName } from "@/components/shared/Owner";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon, PlayerName } from "@/components/shared/PlayerIcon";
import { PosPicker } from "@/components/shared/PosTag";
import { Notice } from "@/components/shared/text";
import { Panel, Segmented } from "@/components/shared/ui";
import { NextLineup } from "./NextLineup";
import { PickList, PickTags, PickTitle } from "./Pick";
import { RoundPlan } from "./RoundPlan";
import { SetPieceBoard } from "./SetPieces";
import { WaiverRace } from "./WaiverRace";

export function MarketView() {
  const next = useLive((d) => d.next);
  const now = useLive((d) => d.updatedAt);
  // הקישור ממסך הבית יכול לפתוח ישר את ההרכב
  const [view, setView] = useHashView<"picks" | "round" | "lineup" | "set">("round", "lineup");

  return (
    <div className="split">
      <div>
        <h1>שוק השחקנים</h1>
        {next?.waivers && !waiverRan(next, now) && <Notice>בקשות waiver למחזור {next.gw} נסגרות ב{fmtWhen(next.waivers)}.</Notice>}
        {next?.deadline && takeNow(next, now) && <Notice>ה-waiver של מחזור {next.gw} כבר רץ. מי שפנוי אפשר לקחת מיד, עד הנעילה ב{fmtWhen(next.deadline)}.</Notice>}
        <Segmented label="תצוגה" options={[{ id: "round", label: "היריב שלי" }, { id: "picks", label: "מומלצים" }, { id: "lineup", label: "ההרכב הבא" }, { id: "set", label: "כדורים נייחים" }]} value={view} onChange={setView} />
        {view === "set" ? <SetPieceBoard /> : view === "round" ? <RoundPlan /> : view === "lineup" ? <NextLineup /> : <Picks />}
      </div>
      <Panel as="aside" title="תור ה-waiver"><WaiverRace /></Panel>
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
        <PosPicker value={pos} onChange={setPos} />
      </section>
      {LINE_OPTIONS.filter((p) => pos === 0 || pos === p.id).map(({ id, label }) => (
        <section key={id} className="picks">
          <h3>{label}</h3>
          <PickList list={listed.filter((r) => r.type === id).slice(0, pos === 0 ? 3 : undefined).map((rec) => ({ rec, out: replacementFor(rec, market.mine, keep) }))}
            empty={id === 1 ? "אין שוער פנוי שפותח בקבוצה שלו." : `אין ${POS_NAME[id]} פנוי ששווה להמליץ עליו כרגע.`} />
        </section>
      ))}
      <p className="how">הדירוג משלב כושר, ממוצע עונתי, דקות משחק, כדורים נייחים ושלושת המשחקים הבאים. אלה מספרים בלבד: כדאי לבדוק הרכבים ופציעות לפני שמחליטים.</p>
    </>
  );
}

/** החלפה עם פער גדול לעומת מי שיש לי עכשיו */
function HotCard({ h }: { h: HotPick }) {
  const p = usePlayer(h.rec.id);
  const out = usePlayer(h.out);
  const setCompare = useLeague((s) => s.setCompare);
  const open = useLive((d) => d.next !== null && takeNow(d.next, d.updatedAt));
  if (!p || !out) return null;
  return (
    <li className="card">
      <PlayerButton id={p.id} className="hot-main"><PlayerIcon player={p} /><PickTitle p={p} /></PlayerButton>
      <p className="swap">במקום <PlayerName id={out.id} />{!canPlay(out.status) && " שלא כשיר"}</p>
      <PickTags rec={h.rec} p={p} />
      <NextFixtures player={p} />
      <p className="draft">
        {open ? "אפשר לקחת אותו מיד, בלי תור."
          : h.ahead.length > 0 ? <>לפניך בתור, ואולי גם {h.ahead.length > 1 ? "צריכים" : "צריך"} את העמדה: {h.ahead.map((id) => <ManagerName key={id} entryId={id} />)}</>
          : "אף אחד לפניך בתור לא חסר בעמדה הזאת."}
      </p>
      <button className="ghost" onClick={() => setCompare([p.id, out.id])}><span>השוואה ל-<bdi>{out.name}</bdi></span></button>
    </li>
  );
}
