
import { sql } from '@vercel/postgres';
import { NextResponse } from 'next/server';
import { calculateEloChange } from '../../lib/elo';
import { Match, Tournament } from '../../lib/types';

export const dynamic = 'force-dynamic';

async function updatePlayerElos(client: any, eventId: string, playerIds: string[], eloChange: number, date: string, type: 'match' | 'tournament') {
    for (const playerId of playerIds) {
        // Fetch the most up-to-date ELO within the transaction
        const playerResult = await client.query('SELECT current_elo FROM players WHERE id = $1 FOR UPDATE', [playerId]);
        const oldElo = playerResult.rows[0].current_elo;
        const newElo = oldElo + eloChange;

        await client.query('UPDATE players SET current_elo = $1 WHERE id = $2', [newElo, playerId]);
        await client.query(
            `INSERT INTO elo_history (event_id, player_id, elo_before, elo_after, delta, date, type)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [eventId, playerId, oldElo, newElo, eloChange, date, type]
        );
    }
}

export async function POST(request: Request) {
    const { tournament, matches } = await request.json();
    if (!tournament || !matches || !Array.isArray(matches)) {
        return NextResponse.json({ message: 'Missing or invalid tournament/matches data' }, { status: 400 });
    }

    const client = await sql.connect();
    try {
        await client.query('BEGIN');

        const tournamentResult = await client.query(
            `INSERT INTO tournaments (name, type, date, club) VALUES ($1, $2, $3, $4) RETURNING id`,
            [tournament.name, tournament.type, tournament.date, tournament.club]
        );
        const tournamentId = tournamentResult.rows[0].id;

        const allPlayerIds = new Set<string>();
        matches.forEach((match: Match) => {
            match.team1.forEach(id => allPlayerIds.add(id));
            match.team2.forEach(id => allPlayerIds.add(id));
        });

        // Lock players and get their initial ELOs for this transaction
        const playersResult = await client.query(
            'SELECT id, current_elo FROM players WHERE id = ANY($1::uuid[]) FOR UPDATE',
            [Array.from(allPlayerIds)]
        );
        const playersData = playersResult.rows.reduce((acc, row) => ({ ...acc, [row.id]: row.current_elo }), {});

        // Process matches sequentially to ensure ELO updates are based on the previous match within the tournament
        for (const match of matches) {
            const result = await client.query(
                `INSERT INTO matches (date, team1_p1_id, team1_p2_id, team2_p1_id, team2_p2_id, sets, winner, tournament_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
                [match.date, match.team1[0], match.team1[1], match.team2[0], match.team2[1], JSON.stringify(match.sets), match.winner, tournamentId]
            );
            const matchId = result.rows[0].id;

            // Get current ELOs *within the transaction* for calculation
            const team1P1Elo = (await client.query('SELECT current_elo FROM players WHERE id = $1', [match.team1[0]])).rows[0].current_elo;
            const team1P2Elo = (await client.query('SELECT current_elo FROM players WHERE id = $1', [match.team1[1]])).rows[0].current_elo;
            const team2P1Elo = (await client.query('SELECT current_elo FROM players WHERE id = $1', [match.team2[0]])).rows[0].current_elo;
            const team2P2Elo = (await client.query('SELECT current_elo FROM players WHERE id = $1', [match.team2[1]])).rows[0].current_elo;

            const team1EloAvg = (team1P1Elo + team1P2Elo) / 2;
            const team2EloAvg = (team2P1Elo + team2P2Elo) / 2;
            const score1 = match.winner === 'team1' ? 1 : 0;
            
            const eloDelta = calculateEloChange(team1EloAvg, team2EloAvg, score1);
            
            await updatePlayerElos(client, tournamentId, match.team1, eloDelta, match.date, 'tournament');
            await updatePlayerElos(client, tournamentId, match.team2, -eloDelta, match.date, 'tournament');
        }

        await client.query('COMMIT');
        return NextResponse.json({ message: 'Tournament and matches added successfully', tournamentId });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Failed to bulk add matches:', error);
        return NextResponse.json({ message: 'Failed to bulk add matches', error: (error as Error).message }, { status: 500 });
    } finally {
        client.release();
    }
}
