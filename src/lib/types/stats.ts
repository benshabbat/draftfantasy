import type { Pos } from "./player";

/** המספרים של שחקן מתחילת העונה */
export interface SeasonRow {
  id: number; name: string; team: string; type: Pos; ownerId: number | null;
  points: number; form: number; minutes: number; starts: number; goals: number; xg: number; assists: number; xa: number;
  cleanSheets: number; conceded: number; saves: number; defActions: number; tackles: number; bonus: number; yellow: number;
}

/** סכום העונה של 15 השחקנים שבסגל עכשיו, ומה המנג'ר צבר בכל מחזור שנגמר */
export interface ManagerStats {
  entryId: number; points: number; form: number; goals: number; xg: number; assists: number; xa: number; defActions: number; bonus: number;
  scores: number[];
}

export interface SeasonStats { rows: SeasonRow[]; managers: ManagerStats[] }
