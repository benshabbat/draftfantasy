/** סימני המשחק: שער, בישול, כרטיס וחילוף. צבעוניים ומלאים, כדי שיהיו ברורים גם בגודל קטן על המגרש. */

export function Ball({ own = false, missed = false }: { own?: boolean; missed?: boolean }) {
  return (
    <svg className="mark mark-ball" data-own={own || undefined} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="10.6" />
      <path d="m12 7.6 4.2 3-1.6 5H9.4l-1.6-5z" />
      {[0, 72, 144, 216, 288].map((a) => (
        <g key={a} transform={`rotate(${a} 12 12)`}>
          <path d="M8.6 2.2 12 4.7l3.4-2.5a10.6 10.6 0 0 0-6.8 0z" />
          <path className="seam" d="M12 4.7v2.9" />
        </g>
      ))}
      {missed && <g className="miss"><circle cx="19" cy="19" r="6" /><path d="m16.9 16.9 4.2 4.2M21.1 16.9l-4.2 4.2" /></g>}
    </svg>
  );
}

/** נעל כדורגל, מאותו סט של שאר האיקונים, בתוך עיגול בגודל הכדור */
export function Boot() {
  return (
    <svg className="mark mark-boot" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="10.6" />
      <path transform="translate(3.36 3.29) scale(.72)" d="M5.55 22.025q-.8 0-1.537-.3t-1.313-.9l-.175-.175q-.225-.2-.287-.5t.062-.575l1.55-3.95l2.325.8q.3.1.575-.037t.375-.438q.125-.275-.012-.55T6.7 15l-2.3-.775l.425-1.1l2.425.825q.3.1.575-.038t.375-.437q.1-.275-.025-.55t-.4-.375l-2.4-.825l.425-1.1l2.5.85q.3.125.575-.012t.375-.438q.125-.3-.013-.562t-.412-.388L6.35 9.25l.8-2.05q.2-.5.688-.762T8.85 6.3l1.45.275q.425.075.8-.062t.675-.438q.325-.35.45-.775t0-.85l-.125-.375q-.125-.4-.037-.812t.387-.713l1.075-1.075q.425-.45 1.063-.45t1.062.425l4.525 4.6q.55.575.563 1.363t-.513 1.362l.475.475q.15.175.263.363t.112.387q0 .175-.075.35t-.275.375q-.3.275-.712.288t-.713-.288l-.45-.475l-.7.725l.45.45q.275.275.275.7t-.275.7q-.3.275-.712.288t-.713-.288l-.45-.425l-2.8 2.85l.425.4q.3.3.3.713t-.3.712q-.3.275-.712.288t-.713-.288l-.4-.425l-.7.725l.4.4q.275.275.275.7t-.275.7q-.3.275-.712.287t-.713-.287l-.4-.375l-.7.7l.4.375q.275.3.275.713t-.275.712q-.3.275-.712.288t-.713-.288l-.4-.4q-.575.575-1.263.85t-1.462.275" />
    </svg>
  );
}

const Sheet = ({ color, ...place }: { color: "yellow" | "red"; x: string; y: string; transform?: string }) => <rect className={color} width="11" height="16.4" rx="2.4" {...place} />;

/** second: צהוב שני, כלומר צהוב ומעליו אדום */
export function Card({ kind }: { kind: "yellow" | "red" | "second" }) {
  const two = kind === "second";
  return (
    <svg className="mark mark-card" data-kind={kind} viewBox={`0 0 ${two ? 19 : 14} 24`} aria-hidden>
      {two ? <><Sheet color="yellow" x="1.8" y="2.6" transform="rotate(-9 7 11)" /><Sheet color="red" x="6.6" y="5" transform="rotate(5 12 13)" /></> : <Sheet color={kind} x="1.5" y="3.8" />}
    </svg>
  );
}

/** חילוף: ירוק נכנס, אדום יוצא */
export function Subs() {
  return (
    <svg className="mark mark-subs" viewBox="0 0 24 24" aria-hidden>
      <path className="in" d="M17 20V4.6M12.6 9 17 4.6 21.4 9" />
      <path className="out" d="M7 4v15.4M2.6 15 7 19.4 11.4 15" />
    </svg>
  );
}
