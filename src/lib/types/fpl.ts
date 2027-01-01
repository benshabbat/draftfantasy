/** צורת התשובות של FPL Draft, רק השדות שבשימוש */
import type { DutyKind } from "./player";

export interface RawElement {
  id: number;
  /** מספר קבוע של השחקן, זהה ב-Draft וב-FPL הרגיל */
  code?: number;
  web_name: string;
  first_name: string;
  second_name: string;
  team: number;
  element_type: number;
  status: string;
  news: string;
  form: string;
  total_points: number;
  minutes?: number;
  starts?: number;
  goals_scored?: number; assists?: number; clean_sheets?: number; goals_conceded?: number; saves?: number; bonus?: number; yellow_cards?: number;
  expected_goals?: string; expected_assists?: string; expected_goals_conceded?: string; defensive_contribution?: number; tackles?: number;
  chance_of_playing_next_round?: number | null;
  news_added?: string | null;
  /** מתי השחקן נוסף למשחק */
  added?: string;
}

export interface Strength { attack: Record<number, number>; defence: Record<number, number> }
/** xG למשחק: כמה כל קבוצה מייצרת, כמה היא נותנת ליריבות, והממוצע בליגה */
export interface Chances { made: Record<number, number>; given: Record<number, number>; average: number }

export interface RawTeam { id: number; code?: number; name: string; short_name: string }

export interface RawEvent { id: number; deadline_time: string; waivers_time: string; finished: boolean }

export interface RawBootstrap {
  elements: RawElement[];
  teams: RawTeam[];
  events: { current: number | null; next: number | null; data: RawEvent[] };
  /** רק בהדגמה, שבה אין את כל שחקני הליגה לחישוב */
  strength?: Strength;
  chances?: Chances;
  /** רק מחזורים עתידיים, לפי מספר מחזור */
  fixtures?: Record<string, RawNextFixture[]>;
}

export interface RawNextFixture { id: number; team_h: number; team_a: number; kickoff_time: string | null }

export interface RawGame { current_event: number | null; next_event: number | null }

export interface RawStats {
  minutes: number; goals_scored: number; assists: number; clean_sheets: number;
  own_goals: number; goals_conceded: number; penalties_saved: number; penalties_missed: number;
  yellow_cards: number; red_cards: number; saves: number; bonus: number;
  defensive_contribution: number; total_points: number; starts: number; expected_goals: string; expected_assists: string;
  tackles: number; clearances_blocks_interceptions: number; recoveries: number;
}

export interface RawFixtureStat { s: string; h: { element: number; value: number }[]; a: { element: number; value: number }[] }

export interface RawFixture {
  id: number; started: boolean; finished: boolean; finished_provisional: boolean;
  kickoff_time: string; minutes: number; team_h: number; team_a: number;
  team_h_score: number | null; team_a_score: number | null; stats?: RawFixtureStat[];
}

/** [[שורות ניקוד, מספר משחק], ...] */
export type RawExplain = [{ name: string; points: number; value: number; stat: string }[], number][];

export interface RawLive { elements: Record<string, { stats: Partial<RawStats>; explain?: RawExplain }>; fixtures: RawFixture[] }

export interface RawLeagueEntry { id: number; entry_id: number | null; entry_name: string; player_first_name: string; player_last_name: string; waiver_pick?: number | null }

export interface RawMatch { event: number; finished: boolean; started: boolean; league_entry_1: number; league_entry_2: number; league_entry_1_points?: number; league_entry_2_points?: number }

export interface RawStanding {
  league_entry: number; matches_won: number; matches_drawn: number; matches_lost: number;
  points_for: number; points_against: number; total: number;
}

export interface RawLeague { league: { id: number; name: string }; league_entries: RawLeagueEntry[]; matches: RawMatch[]; standings: RawStanding[] }

export interface RawOwnership { element_status: { element: number; owner: number | null; status: string }[] }

export interface RawPick { element: number; position: number }

export interface RawPicks { picks: RawPick[]; subs?: { element_in: number; element_out: number }[] }

/** רק השדות שבשימוש מתוך element-summary */
export interface RawHistory {
  history: {
    /** למשל "CRY (H) 2-0" */
    detail: string; event: number; minutes: number; starts: number; total_points: number; goals_scored: number; assists: number;
    clean_sheets: number; bonus: number; saves: number; defensive_contribution: number; expected_goals: string; expected_assists: string;
    goals_conceded: number; yellow_cards: number; red_cards: number; own_goals: number; penalties_saved: number; penalties_missed: number; bps: number;
    tackles: number; recoveries: number; clearances_blocks_interceptions: number;
  }[];
  fixtures: { event: number | null; opponent: number; is_home: boolean; kickoff_time: string | null }[];
}

export interface RawTransaction {
  id: number; entry: number; element_in: number; element_out: number;
  /** המחזור שהחילוף תקף ממנו */
  event: number;
  /** w: בקשת waiver, f: שחקן פנוי */
  kind: string;
  /** a: אושר. di: השחקן שביקשו כבר נלקח. do: מי שהיה אמור לצאת כבר יצא. */
  result: string;
  /** מתי נשלח. ב-waiver זה לפני שהסבב רץ. */
  added: string;
  /** הסדר שבו FPL עבר על הבקשות בסבב. ריק בשחקן פנוי. */
  index?: number | null;
}

/** מחזור קודם, בקיצור. לפי מספר שחקן: [דקות, פתיחות] */
export interface RecentRound { gw: number; teams: number[]; players: Record<string, [number, number]> }

export interface RawBundle {
  game: RawGame;
  bootstrap: RawBootstrap;
  league: RawLeague;
  live: RawLive;
  ownership: RawOwnership;
  transactions: RawTransaction[];
  /** לפי entry_id */
  picks: Record<number, RawPicks>;
  /** לפי מספר שחקן. חסר אם FPL הרגיל לא ענה. */
  setPieces?: Record<number, Partial<Record<DutyKind, number>>>;
  /** המחזורים שלפני הנוכחי */
  recent?: RecentRound[];
}

/** השדות שלוקחים מ-FPL הרגיל, כי ב-Draft הם ריקים */
export interface RawClassicElement {
  code: number;
  penalties_order: number | null;
  corners_and_indirect_freekicks_order: number | null;
  direct_freekicks_order: number | null;
}
