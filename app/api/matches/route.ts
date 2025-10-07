
import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { calculateEloChange } from '../lib/elo';
// import { Match, Player } from '../lib/types';

export const dynamic = 'force-dynamic';

async function updatePlayerElos(sql: ReturnType<typeof neon>, matchId: string, playerIds: string[], eloChange: number, date: string) {
    for (const playerId of playerIds) {
        const playerResult = await sql`SELECT current_elo FROM players WHERE id = ${playerId}`;
        const oldElo = playerResult[0].current_elo;
        const newElo = oldElo + eloChange;

        await sql`UPDATE players SET current_elo = ${newElo} WHERE id = ${playerId}`;
        await sql`
            INSERT INTO elo_history (event_id, player_id, elo_before, elo_after, delta, date, type)
            VALUES (${matchId}, ${playerId}, ${oldElo}, ${newElo}, ${eloChange}, ${date}, 'match')
        `;
    }
}

export async function POST(request: Request) {
    const { date, team1, team2, sets, winner } = await request.json();
    if (!date || !team1 || !team2 || !sets || !winner) {
        return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    const sql = neon(process.env.DATABASE_URL!);
    try {
        const result = await sql`
            INSERT INTO matches (date, team1_p1_id, team1_p2_id, team2_p1_id, team2_p2_id, sets, winner)
            VALUES (${date}, ${team1[0]}, ${team1[1]}, ${team2[0]}, ${team2[1]}, ${JSON.stringify(sets)}, ${winner})
            RETURNING id
        `;
        const matchId = result[0].id;

        const allPlayerIds = [...team1, ...team2];
        const playersResult = await sql`SELECT id, current_elo FROM players WHERE id = ANY(${allPlayerIds})`;
        const playersData = playersResult.reduce((acc, row) => ({ ...acc, [row.id]: row.current_elo }), {});

        const team1EloAvg = (playersData[team1[0]] + playersData[team1[1]]) / 2;
        const team2EloAvg = (playersData[team2[0]] + playersData[team2[1]]) / 2;
        const score1 = winner === 'team1' ? 1 : 0;
        
        const eloDelta = calculateEloChange(team1EloAvg, team2EloAvg, score1);
        
        await updatePlayerElos(sql, matchId, team1, eloDelta, date);
        await updatePlayerElos(sql, matchId, team2, -eloDelta, date);

        return NextResponse.json({ message: 'Match added and ELO updated successfully', matchId });
    } catch (error) {
        console.error('Failed to add match:', error);
        return NextResponse.json({ message: 'Failed to add match', error: (error as Error).message }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const { matchUpdates } = await request.json();
        if (!matchUpdates || !Array.isArray(matchUpdates)) {
            return NextResponse.json({ message: 'Match updates array is required' }, { status: 400 });
        }

        const sql = neon(process.env.DATABASE_URL!);
        for (const update of matchUpdates) {
            const { matchId, sets } = update;
            if (!matchId || !sets) {
                throw new Error('Each update must have matchId and sets');
            }

            await sql`UPDATE matches SET sets = ${JSON.stringify(sets)} WHERE id = ${matchId}`;
        }

        return NextResponse.json({ message: 'Matches updated successfully' });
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
    const sql = neon(process.env.DATABASE_URL!);
    try {
        // Delete ELO history associated with this match
        await sql`DELETE FROM elo_history WHERE event_id = ${id}`;
        
        // Delete the match itself
        await sql`DELETE FROM matches WHERE id = ${id}`;

        return NextResponse.json({ message: 'Match and associated ELO history deleted. Note: Player ELOs were NOT reverted.' });
    } catch (error) {
        console.error('Failed to delete match:', error);
        return NextResponse.json({ message: 'Failed to delete match', error: (error as Error).message }, { status: 500 });
    }
}
