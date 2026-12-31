import { STATUS_NAME } from "@/lib/format";
import { canPlay, readAvailability } from "@/lib/player/availability";
import { roleOf } from "@/lib/player/role";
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
      <b>{out ? STATUS_NAME[p.status] ?? "לא כשיר" : role!.label}</b>
      {p.status === "d" && <b data-doubt>בספק</b>}
      {withStarts && <Starts p={p} />}
    </span>
  );
}

/** ריבוע לכל משחק: מלא פתח, חצי נכנס מהספסל, ריק לא שיחק. האחרון מימין. */
export function Starts({ p }: { p: Pick<PlayerLive, "recent"> }) {
  const role = roleOf(p);
  if (!role) return null;
  return (
    <span className="starts" role="img" aria-label={role.detail}>
      {p.recent!.map((g) => <i key={g.gw} data-on={g.started ? "start" : g.minutes ? "sub" : undefined} title={`מחזור ${g.gw}: ${g.started ? `פתח, ${g.minutes} דקות` : g.minutes ? `נכנס, ${g.minutes} דקות` : "לא שיחק"}`} />)}
    </span>
  );
}
