import type { Fixture, MatchStat } from "@/lib/types";
import { TeamName } from "./Crest";

/** נתון בכל שורה, הבית מימין כמו בתוצאה. הפס הכהה הוא של מי שמוביל. */
export function MatchStats({ f, stats }: { f: Fixture; stats: MatchStat[] }) {
  return (
    <table className="mstats">
      <caption className="sr">נתוני המשחק</caption>
      <thead><tr><th scope="col"><TeamName team={f.home} /></th><td /><th scope="col"><TeamName team={f.away} /></th></tr></thead>
      <tbody>
        {stats.map(({ name, h, a, unit = "" }) => {
          const share = (n: number) => ({ width: `${h + a ? (100 * n) / (h + a) : 0}%` });
          return (
            <tr key={name}>
              <td data-lead={h > a || undefined}><b className="num" dir="ltr">{h}{unit}</b></td>
              <th scope="row">{name}<span aria-hidden><i data-lead={h > a || undefined}><i style={share(h)} /></i><i data-lead={a > h || undefined}><i style={share(a)} /></i></span></th>
              <td data-lead={a > h || undefined}><b className="num" dir="ltr">{a}{unit}</b></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
