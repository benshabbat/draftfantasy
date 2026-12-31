import { statusName } from "@/lib/format";
import { canPlay, readAvailability } from "@/lib/player/availability";
import { partIn, roleOf } from "@/lib/player/role";
import type { PlayerLive } from "@/lib/types";

type Who = Pick<PlayerLive, "recent" | "status" | "news">;

/** מילה אחת על המצב שלו: לא כשיר, או כמה הוא פותח. withStarts מוסיף את חמשת המשחקים האחרונים. */
export function RoleTag({ p, withStarts = false }: { p: Who; withStarts?: boolean }) {
  const role = roleOf(p);
  const out = !canPlay(p.status);
  const news = p.status === "a" ? "" : readAvailability(p.news).text;
  if (!out && !role) return null;
  return (
    <span className="role" data-role={out ? "out" : role!.id} title={[news, role?.detail].filter(Boolean).join(". ")}>
      <b>{out ? statusName(p.status) : role!.label}</b>
      {p.status === "d" && <b data-doubt>בספק</b>}
      {withStarts && <Starts p={p} />}
    </span>
  );
}

/** ריבוע לכל משחק: מלא פתח, חצי נכנס מהספסל, ריק לא שיחק. האחרון מימין. */
function Starts({ p }: { p: Pick<PlayerLive, "recent"> }) {
  const role = roleOf(p);
  if (!role) return null;
  return (
    <span className="starts" role="img" aria-label={role.detail}>
      {p.recent!.map((g) => <i key={g.gw} data-on={partIn(g).on} title={`מחזור ${g.gw}: ${partIn(g).text}${g.minutes ? `, ${g.minutes} דקות` : ""}`} />)}
    </span>
  );
}
