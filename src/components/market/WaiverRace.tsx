"use client";

import { POS_NAME } from "@/lib/format";
import type { RaceRow } from "@/lib/types";
import { useLeague, useLive } from "@/stores/league-provider";
import { ManagerName } from "@/components/shared/Owner";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { Pending } from "@/components/shared/ui";

/** תור ה-waiver, ומי חסר לכל יריב. כך רואים על איזו עמדה תהיה תחרות. */
export function WaiverRace() {
  const race = useLeague((s) => s.market?.race);
  const error = useLeague((s) => s.marketError);
  const place = useLive((d) => d.table.length - d.table.findIndex((r) => r.isMe));
  const done = useLive((d) => d.duels.every((x) => x.finished));
  if (!race) return <Pending error={error} loading="טוען את התור" failed="התור לא נטען." />;
  return (
    <>
      <h2>תור ה-waiver</h2>
      <p className="empty">{done ? "הסדר הרשמי מ-FPL, הראשון בתור למעלה." : <>הסדר כרגע ב-FPL. הוא מתעדכן בסוף המחזור לפי הטבלה, האחרון ראשון. אם המחזור נגמר עכשיו, תהיה מקום {place} בתור.</>}</p>
      <ol className="race">{race.map((r, i) => <Row key={r.entryId} r={r} pick={r.pick ?? i + 1} />)}</ol>
    </>
  );
}

function Row({ r, pick }: { r: RaceRow; pick: number }) {
  const managers = useLive((d) => d.managers);
  const players = useLive((d) => d.players);
  const next = useLive((d) => d.next?.opponentEntryId) === r.entryId;
  return (
    <li data-me={managers[r.entryId]?.isMe || undefined}>
      <b className="num">{pick}</b>
      <div>
        <p><ManagerName entryId={r.entryId} />{next && <i>היריב הבא</i>}{r.needs.map((n) => <i key={n} data-con>חסר {POS_NAME[n]}</i>)}</p>
        {r.out.length > 0 && <small>לא כשירים: {r.out.map((id) => players[id] && <PlayerName key={id} id={id} name={players[id].name} />)}</small>}
        {r.doubt.length > 0 && <small>בספק: {r.doubt.map((id) => players[id] && <PlayerName key={id} id={id} name={players[id].name} />)}</small>}
        {r.out.length + r.doubt.length === 0 && <small>כל הסגל כשיר</small>}
      </div>
    </li>
  );
}
