"use client";

import { POS_NAME } from "@/lib/format";
import { isOfficial } from "@/lib/league/duel";
import type { RaceRow } from "@/lib/types";
import { useLeague, useLive, useMyEntryId } from "@/stores/league-provider";
import { MarketPending } from "@/components/shared/MarketPending";
import { ManagerName, NextRivalMark } from "@/components/shared/Owner";
import { PlayerName } from "@/components/shared/PlayerIcon";

/** תור ה-waiver, ומי חסר לכל יריב. כך רואים על איזו עמדה תהיה תחרות. */
export function WaiverRace() {
  const race = useLeague((s) => s.market?.race);
  const place = useLive((d) => d.table.length - d.table.findIndex((r) => r.isMe));
  const done = useLive(isOfficial);
  if (!race) return <MarketPending loading="טוען את התור" failed="התור לא נטען." />;
  return (
    <>
      <p className="empty">{done ? "הסדר הרשמי מ-FPL, הראשון בתור למעלה." : <>הסדר כרגע ב-FPL. הוא מתעדכן בסוף המחזור לפי הטבלה, האחרון ראשון. אם המחזור נגמר עכשיו, תהיה מקום {place} בתור.</>}</p>
      <ol className="race">{race.map((r, i) => <Row key={r.entryId} r={r} pick={r.pick ?? i + 1} />)}</ol>
    </>
  );
}

function Row({ r, pick }: { r: RaceRow; pick: number }) {
  return (
    <li data-me={r.entryId === useMyEntryId() || undefined}>
      <b className="num">{pick}</b>
      <div>
        <p><ManagerName entryId={r.entryId} /><NextRivalMark entryId={r.entryId} />{r.needs.map((n) => <i key={n} data-con>חסר {POS_NAME[n]}</i>)}</p>
        <Names label="לא כשירים" ids={r.out} />
        <Names label="בספק" ids={r.doubt} />
        {r.out.length + r.doubt.length === 0 && <small>כל הסגל כשיר</small>}
      </div>
    </li>
  );
}

const Names = ({ label, ids }: { label: string; ids: number[] }) => ids.length > 0 && <small>{label}: {ids.map((id) => <PlayerName key={id} id={id} />)}</small>;
