
import { sql } from '@vercel/postgres';
import { NextResponse } from 'next/server';
import { calculateEloChange } from '../lib/elo';
import { Match, Player } from '../lib/types';

export const dynamic = 'force-dynamic';

async function updatePlayerElos(client: any, matchId: string, playerIds: string[], eloChange: number, date: string) {
    for (const playerId of playerIds) {
        const playerResult = await client.query('SELECT current_elo FROM players WHERE id = $1', [playerId]);
        const oldElo = playerResult.rows[0].current_elo;
        const newElo = oldElo + eloChange;

        await client.query('UPDATE players SET current_elo = $1 WHERE id = $2', [newElo, playerId]);
        await client.query(
            `INSERT INTO elo_history (event_id, player_id, elo_before, elo_after, delta, date, type)
             VALUES ($1, $2, $3, $4, $5, $6, 'match')`,
            [matchId, playerId, oldElo, newElo, eloChange, date]
        );
    }
}

export async function POST(request: Request) {
    const { date, team1, team2, sets, winner } = await request.json();
    if (!date || !team1 || !team2 || !sets || !winner) {
        return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    const client = await sql.connect();
    try {
        await client.query('BEGIN');

        const result = await client.query(
            `INSERT INTO matches (date, team1_p1_id, team1_p2_id, team2_p1_id, team2_p2_id, sets, winner)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
            [date, team1[0], team1[1], team2[0], team2[1], JSON.stringify(sets), winner]
        );
        const matchId = result.rows[0].id;

        const allPlayerIds = [...team1, ...team2];
        const playersResult = await client.query('SELECT id, current_elo FROM players WHERE id = ANY($1::uuid[])', [allPlayerIds]);
        const playersData = playersResult.rows.reduce((acc, row) => ({ ...acc, [row.id]: row.current_elo }), {});

        const team1EloAvg = (playersData[team1[0]] + playersData[team1[1]]) / 2;
        const team2EloAvg = (playersData[team2[0]] + playersData[team2[1]]) / 2;
        const score1 = winner === 'team1' ? 1 : 0;
        
        const eloDelta = calculateEloChange(team1EloAvg, team2EloAvg, score1);
        
        await updatePlayerElos(client, matchId, team1, eloDelta, date);
        await updatePlayerElos(client, matchId, team2, -eloDelta, date);

        await client.query('COMMIT');
        return NextResponse.json({ message: 'Match added and ELO updated successfully', matchId });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Failed to add match:', error);
        return NextResponse.json({ message: 'Failed to add match', error: (error as Error).message }, { status: 500 });
    } finally {
        client.release();
    }
}

export async function PUT(request: Request) {
    try {
        const { matchUpdates } = await request.json();
        if (!matchUpdates || !Array.isArray(matchUpdates)) {
            return NextResponse.json({ message: 'Match updates array is required' }, { status: 400 });
        }

        const client = await sql.connect();
        try {
            await client.query('BEGIN');

            for (const update of matchUpdates) {
                const { matchId, sets } = update;
                if (!matchId || !sets) {
                    throw new Error('Each update must have matchId and sets');
                }

                await client.query(
                    'UPDATE matches SET sets = $1 WHERE id = $2',
                    [JSON.stringify(sets), matchId]
                );
            }

            await client.query('COMMIT');
            return NextResponse.json({ message: 'Matches updated successfully' });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Failed to update matches:', error);
        return NextResponse.json({ message: 'Failed to update matches', error: (error as Error).message }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
     const { id } = await request.json();
    if (!id) {
        return NextResponse.json({ message: 'Match ID is required' }, { status: 400 });
    }
    // Note: Reverting ELO changes on delete is complex and often not desired.
    // A simple delete is implemented here. A more robust system might "archive" matches instead.
    const client = await sql.connect();
    try {
        await client.query('BEGIN');

        // Delete ELO history associated with this match
        await client.query('DELETE FROM elo_history WHERE event_id = $1', [id]);
        
        // Delete the match itself
        await client.query('DELETE FROM matches WHERE id = $1', [id]);

        await client.query('COMMIT');
        return NextResponse.json({ message: 'Match and associated ELO history deleted. Note: Player ELOs were NOT reverted.' });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Failed to delete match:', error);
        return NextResponse.json({ message: 'Failed to delete match', error: (error as Error).message }, { status: 500 });
    } finally {
        client.release();
    }
}
