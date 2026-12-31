import { TeamName } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";

/** מאיזו קבוצה לאיזו, עם הסמלים. to: null כשעוד לא ידוע לאן, וחסר כשהוא נשאר. */
export const Route = ({ from, to }: { from: string | null; to?: string | null }) => (
  <span className="route">
    {from && <TeamName team={from} />}
    {from && to !== undefined && <i role="img" aria-label="אל"><Icon name="to" /></i>}
    {to ? <TeamName team={to} /> : to === null && <span className="unknown">עוד לא ידוע לאן</span>}
  </span>
);
