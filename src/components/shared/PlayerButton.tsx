"use client";

import type { ComponentProps } from "react";
import { useLeague } from "@/stores/league-provider";

/** כפתור שפותח את הכרטיס של השחקן. id ריק: שחקן שלא זוהה, אז אין מה לפתוח. onClick: מה שקורה לפני כן. */
export function PlayerButton({ id, onClick, ...rest }: Omit<ComponentProps<"button">, "id" | "onClick"> & { id: number | null; onClick?: () => void }) {
  const openPlayer = useLeague((s) => s.openPlayer);
  return <button {...rest} disabled={id === null} onClick={() => { onClick?.(); if (id !== null) openPlayer(id); }} />;
}
