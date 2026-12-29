import { kitOf } from "@/lib/kits";

const BODY = "M22.4 5.6c3.2 5.6 16 5.6 19.2 0l8.6 3.5c1 .4 1.6 1.4 1.5 2.5L50 26v29.2c0 1.8-1.4 3.2-3.2 3.4-9.6 1-20 1-29.6 0-1.8-.2-3.2-1.6-3.2-3.4V26l-1.7-14.4c-.1-1.1.5-2.1 1.5-2.5z";
const LEFT = "M14.6 8.8 9 11.4c-1 .5-1.7 1.3-2.1 2.3L1.9 26.4c-.4 1.1.1 2.3 1.2 2.7l8.2 3.2c1.1.4 2.3-.1 2.7-1.2z";
const RIGHT = "M49.4 8.8 55 11.4c1 .5 1.7 1.3 2.1 2.3l5 12.7c.4 1.1-.1 2.3-1.2 2.7l-8.2 3.2c-1.1.4-2.3-.1-2.7-1.2z";

/** חולצה וקטורית בצבעי הקבוצה, חדה בכל גודל. בלי סמל ובלי ספונסר. */
export function Shirt({ team, type }: { team: string; type: number }) {
  const { base, sleeve, stripe } = kitOf(team, type);
  return (
    <svg className="shirt" viewBox="0 0 64 62" aria-hidden>
      <path d={LEFT} fill={sleeve} />
      <path d={RIGHT} fill={sleeve} />
      <path d={LEFT} fill="url(#kit-sleeve-l)" />
      <path d={RIGHT} fill="url(#kit-sleeve-r)" />
      <path d={BODY} fill={base} />
      {stripe && <path clipPath="url(#kit-body)" d="M17.5 4h5.4v56h-5.4zM29.3 4h5.4v56h-5.4zM41.1 4h5.4v56h-5.4z" fill={stripe} />}
      <path d={BODY} fill="url(#kit-light)" />
      <path d={BODY} fill="url(#kit-fold)" />
      <path d="M21.6 5.3c3.3 6.7 17.5 6.7 20.8 0l-2.6-1c-2.7 3.8-12.9 3.8-15.6 0z" fill={sleeve} stroke="#0000002b" strokeWidth=".7" />
      <path d="M14 26c-.9-3-1.3-7.5-1.5-12M50 26c.9-3 1.3-7.5 1.5-12" fill="none" stroke="#00000033" strokeWidth=".9" />
    </svg>
  );
}

/** הצללות משותפות לכל החולצות, פעם אחת בדף */
export function ShirtDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <defs>
        <clipPath id="kit-body"><path d={BODY} /></clipPath>
        <linearGradient id="kit-light" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".26" /><stop offset=".4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".3" />
        </linearGradient>
        <linearGradient id="kit-fold" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".2" /><stop offset=".14" stopColor="#000" stopOpacity="0" /><stop offset=".62" stopColor="#000" stopOpacity="0" />
          <stop offset=".72" stopColor="#000" stopOpacity=".07" /><stop offset=".8" stopColor="#fff" stopOpacity=".08" /><stop offset="1" stopColor="#000" stopOpacity=".24" />
        </linearGradient>
        <linearGradient id="kit-sleeve-l" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".18" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></linearGradient>
        <linearGradient id="kit-sleeve-r" x1="0" x2="1"><stop offset="0" stopColor="#000" stopOpacity=".28" /><stop offset="1" stopColor="#000" stopOpacity=".1" /></linearGradient>
      </defs>
    </svg>
  );
}
