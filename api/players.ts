
import { sql } from '@vercel/postgres';
import { NextResponse } from 'next/server';
import { INITIAL_ELO } from './lib/constants.ts';
import { Player } from './lib/types.ts';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    try {
        const { name, surname, position } = await request.json();
        if (!name || !surname || !position) {
            return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
        }

        await sql`
            INSERT INTO players (name, surname, position, initial_elo, current_elo)
            VALUES (${name}, ${surname}, ${position}, ${INITIAL_ELO}, ${INITIAL_ELO});
        `;

        return NextResponse.json({ message: 'Player added successfully' });
    } catch (error) {
        console.error('Failed to add player:', error);
        return NextResponse.json({ message: 'Failed to add player', error: (error as Error).message }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const { id, name, surname, position, currentElo } = await request.json();
        if (!id || !name || !surname || !position || currentElo === undefined) {
            return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
        }

        const client = await sql.connect();
        try {
            await client.query('BEGIN');
            
            const playerResult = await client.query('SELECT current_elo FROM players WHERE id = $1', [id]);
            if (playerResult.rows.length === 0) {
                 await client.query('ROLLBACK');
                 return NextResponse.json({ message: 'Player not found' }, { status: 404 });
            }
            const oldElo = playerResult.rows[0].current_elo;

            await client.query(
                'UPDATE players SET name = $1, surname = $2, position = $3, current_elo = $4 WHERE id = $5',
                [name, surname, position, currentElo, id]
            );

            if (oldElo !== currentElo) {
                const delta = currentElo - oldElo;
                await client.query(
                    `INSERT INTO elo_history (event_id, player_id, elo_before, elo_after, delta, date, type)
                     VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), 'manual')`,
                    [id, oldElo, currentElo, delta]
                );
            }

            await client.query('COMMIT');
            return NextResponse.json({ message: 'Player updated successfully' });
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Failed to update player:', error);
        return NextResponse.json({ message: 'Failed to update player', error: (error as Error).message }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const { id } = await request.json();
        if (!id) {
            return NextResponse.json({ message: 'Player ID is required' }, { status: 400 });
        }
        
        // The ON DELETE CASCADE constraint will handle deleting related matches and history
        await sql`DELETE FROM players WHERE id = ${id};`;

        return NextResponse.json({ message: 'Player deleted successfully' });
    } catch (error) {
        console.error('Failed to delete player:', error);
        return NextResponse.json({ message: 'Failed to delete player', error: (error as Error).message }, { status: 500 });
    }
}
