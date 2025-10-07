
import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { calculateEloChange } from '../../lib/elo';
import { Match } from '../../lib/types';

export const dynamic = 'force-dynamic';

async function updatePlayerElos(sql: ReturnType<typeof neon>, eventId: string, playerIds: string[], eloChange: number, date: string, type: 'match' | 'tournament') {
    for (const playerId of playerIds) {
        // Fetch the most up-to-date ELO
        const playerResult = await sql`SELECT current_elo FROM players WHERE id = ${playerId}`;
        const oldElo = playerResult[0].current_elo;
        const newElo = oldElo + eloChange;

        await sql`UPDATE players SET current_elo = ${newElo} WHERE id = ${playerId}`;
        await sql`
            INSERT INTO elo_history (event_id, player_id, elo_before, elo_after, delta, date, type)
            VALUES (${eventId}, ${playerId}, ${oldElo}, ${newElo}, ${eloChange}, ${date}, ${type})
        `;
    }
}

export async function POST(request: Request) {
    const { tournament, matches } = await request.json();
    if (!tournament || !matches || !Array.isArray(matches)) {
        return NextResponse.json({ message: 'Missing or invalid tournament/matches data' }, { status: 400 });
    }

    const sql = neon(process.env.DATABASE_URL!);
    try {
        const tournamentResult = await sql`
            INSERT INTO tournaments (name, type, date, club) VALUES (${tournament.name}, ${tournament.type}, ${tournament.date}, ${tournament.club})
            RETURNING id
        `;
        const tournamentId = tournamentResult[0].id;

        const allPlayerIds = new Set<string>();
        matches.forEach((match: Match) => {
            match.team1.forEach(id => allPlayerIds.add(id));
            match.team2.forEach(id => allPlayerIds.add(id));
        });

        // Get their initial ELOs for this transaction
        const playersResult = await sql`SELECT id, current_elo FROM players WHERE id = ANY(${Array.from(allPlayerIds)})`;
        const playersData = playersResult.reduce((acc, row) => ({ ...acc, [row.id]: row.current_elo }), {});

        // Process matches sequentially to ensure ELO updates are based on the previous match within the tournament
        for (const match of matches) {
            const result = await sql`
                INSERT INTO matches (date, team1_p1_id, team1_p2_id, team2_p1_id, team2_p2_id, sets, winner, tournament_id)
                VALUES (${match.date}, ${match.team1[0]}, ${match.team1[1]}, ${match.team2[0]}, ${match.team2[1]}, ${JSON.stringify(match.sets)}, ${match.winner}, ${tournamentId})
                RETURNING id
            `;
            const matchId = result[0].id;

            // Get current ELOs for calculation
            const team1P1Elo = (await sql`SELECT current_elo FROM players WHERE id = ${match.team1[0]}`)[0].current_elo;
            const team1P2Elo = (await sql`SELECT current_elo FROM players WHERE id = ${match.team1[1]}`)[0].current_elo;
            const team2P1Elo = (await sql`SELECT current_elo FROM players WHERE id = ${match.team2[0]}`)[0].current_elo;
            const team2P2Elo = (await sql`SELECT current_elo FROM players WHERE id = ${match.team2[1]}`)[0].current_elo;

            const team1EloAvg = (team1P1Elo + team1P2Elo) / 2;
            const team2EloAvg = (team2P1Elo + team2P2Elo) / 2;
            const score1 = match.winner === 'team1' ? 1 : 0;
            
            const eloDelta = calculateEloChange(team1EloAvg, team2EloAvg, score1);
            
            await updatePlayerElos(sql, tournamentId, match.team1, eloDelta, match.date, 'tournament');
            await updatePlayerElos(sql, tournamentId, match.team2, -eloDelta, match.date, 'tournament');
        }

        return NextResponse.json({ message: 'Tournament and matches added successfully', tournamentId });
    } catch (error) {
        console.error('Failed to bulk add matches:', error);
        return NextResponse.json({ message: 'Failed to bulk add matches', error: (error as Error).message }, { status: 500 });
    }
}
