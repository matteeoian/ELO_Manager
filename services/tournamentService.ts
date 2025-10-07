
import { Player, Match, TournamentStandingEntry, SetScore } from '../types.ts';

const getTeamId = (team: [Player, Player]): string => {
    return team.map(p => p.id).sort().join('-');
};

const countGames = (sets: SetScore[]): { gamesWon: number, gamesLost: number } => {
    return sets.reduce((acc, set) => ({
        gamesWon: acc.gamesWon + set.team1,
        gamesLost: acc.gamesLost + set.team2
    }), { gamesWon: 0, gamesLost: 0 });
};

export function calculateTournamentStandings(
    tournamentMatches: Match[],
    getPlayerById: (id: string) => Player | undefined
): TournamentStandingEntry[] {
    const standingsMap = new Map<string, Omit<TournamentStandingEntry, 'team' | 'teamId'>>();
    const teamsMap = new Map<string, [Player, Player]>();

    for (const match of tournamentMatches) {
        const player1A = getPlayerById(match.team1[0]);
        const player1B = getPlayerById(match.team1[1]);
        const player2A = getPlayerById(match.team2[0]);
        const player2B = getPlayerById(match.team2[1]);

        if (!player1A || !player1B || !player2A || !player2B) continue;

        const team1: [Player, Player] = [player1A, player1B];
        const team2: [Player, Player] = [player2A, player2B];
        
        const team1Id = getTeamId(team1);
        const team2Id = getTeamId(team2);

        if (!standingsMap.has(team1Id)) {
            standingsMap.set(team1Id, { points: 0, gamesWon: 0, gamesLost: 0, gameDifference: 0 });
            teamsMap.set(team1Id, team1);
        }
        if (!standingsMap.has(team2Id)) {
            standingsMap.set(team2Id, { points: 0, gamesWon: 0, gamesLost: 0, gameDifference: 0 });
            teamsMap.set(team2Id, team2);
        }

        const team1Stats = standingsMap.get(team1Id)!;
        const team2Stats = standingsMap.get(team2Id)!;

        // Assign points
        if (match.winner === 'team1') {
            team1Stats.points += 3;
        } else {
            team2Stats.points += 3;
        }

        // Calculate games
        const team1Games = match.sets.reduce((acc, set) => acc + set.team1, 0);
        const team2Games = match.sets.reduce((acc, set) => acc + set.team2, 0);

        team1Stats.gamesWon += team1Games;
        team1Stats.gamesLost += team2Games;
        team2Stats.gamesWon += team2Games;
        team2Stats.gamesLost += team1Games;
    }

    const standings: TournamentStandingEntry[] = [];
    for (const [teamId, stats] of standingsMap.entries()) {
        standings.push({
            teamId,
            team: teamsMap.get(teamId)!,
            ...stats,
            gameDifference: stats.gamesWon - stats.gamesLost,
        });
    }

    // Sort standings: by points, then by game difference
    standings.sort((a, b) => {
        if (b.points !== a.points) {
            return b.points - a.points;
        }
        return b.gameDifference - a.gameDifference;
    });

    return standings;
}
