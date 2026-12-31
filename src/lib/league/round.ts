import type { RawBootstrap, RawLeague, RawNextFixture, Round } from "@/lib/types";

/** מחזור עתידי: המשחקים לפי הסדר, המועדים, ומי היריב שלי בו */
export function buildRound(gw: number, list: RawNextFixture[], bootstrap: RawBootstrap, league: RawLeague, entryId: number): Round {
  const teams = new Map(bootstrap.teams.map((t) => [t.id, t]));
  const event = bootstrap.events.data.find((e) => e.id === gw);
  const me = league.league_entries.find((e) => e.entry_id === entryId)?.id;
  const match = league.matches.find((m) => m.event === gw && (m.league_entry_1 === me || m.league_entry_2 === me));
  const rival = match && (match.league_entry_1 === me ? match.league_entry_2 : match.league_entry_1);
  return {
    gw,
    waivers: event?.waivers_time ?? null,
    deadline: event?.deadline_time ?? null,
    opponentEntryId: league.league_entries.find((e) => e.id === rival)?.entry_id ?? null,
    fixtures: list
      .map((f) => {
        const h = teams.get(f.team_h), a = teams.get(f.team_a);
        return { id: f.id, home: h?.short_name ?? "?", away: a?.short_name ?? "?", homeName: h?.name ?? "", awayName: a?.name ?? "", kickoff: f.kickoff_time };
      })
      // מה שאין לו מועד בסוף
      .sort((x, y) => (x.kickoff ?? "9").localeCompare(y.kickoff ?? "9") || x.id - y.id),
  };
}
