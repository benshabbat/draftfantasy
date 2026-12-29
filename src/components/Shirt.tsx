import { kitOf } from "@/lib/kits";

export function Shirt({ team, type }: { team: string; type: number }) {
  const { base, sleeve, stripe } = kitOf(team, type);
  return (
    <svg className="shirt" viewBox="0 0 48 44" aria-hidden>
      <path d="M12 7.5 6.5 9 1 19.5l8 4 3.5-5.5zM36 7.5 41.5 9 47 19.5l-8 4-3.5-5.5z" fill={sleeve} />
      <path d="M17 4c1.6 3.4 12.4 3.4 14 0l7 3.4V40a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V7.4z" fill={base} />
      {stripe && <path d="M14 5.5h4V42h-4zM22 6.6h4V42h-4zM30 5.5h4V42h-4z" fill={stripe} />}
      <path d="M17 4c1.6 3.4 12.4 3.4 14 0" fill="none" stroke="#0003" strokeWidth="1.6" />
      <path d="M30 4.6 38 7.4V40a2 2 0 0 1-2 2h-6z" fill="#0000001f" />
    </svg>
  );
}
