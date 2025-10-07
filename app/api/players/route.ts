
import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
// import { Player } from '../lib/types';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    try {
        const { name, surname, position } = await request.json();
        if (!name || !surname || !position) {
            return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
        }

        const sql = neon(process.env.DATABASE_URL!);
        await sql`
            INSERT INTO players (name, surname, position, initial_elo, current_elo)
            VALUES (${name}, ${surname}, ${position}, 1500, 1500);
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

        const sql = neon(process.env.DATABASE_URL!);
        
        const playerResult = await sql`SELECT current_elo FROM players WHERE id = ${id}`;
        if (playerResult.length === 0) {
            return NextResponse.json({ message: 'Player not found' }, { status: 404 });
        }
        const oldElo = playerResult[0].current_elo;

        await sql`
            UPDATE players SET name = ${name}, surname = ${surname}, position = ${position}, current_elo = ${currentElo}
            WHERE id = ${id}
        `;

        if (oldElo !== currentElo) {
            const delta = currentElo - oldElo;
            await sql`
                INSERT INTO elo_history (event_id, player_id, elo_before, elo_after, delta, date, type)
                VALUES (gen_random_uuid(), ${id}, ${oldElo}, ${currentElo}, ${delta}, NOW(), 'manual')
            `;
        }

        return NextResponse.json({ message: 'Player updated successfully' });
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
        
        const sql = neon(process.env.DATABASE_URL!);
        // The ON DELETE CASCADE constraint will handle deleting related matches and history
        await sql`DELETE FROM players WHERE id = ${id}`;

        return NextResponse.json({ message: 'Player deleted successfully' });
    } catch (error) {
        console.error('Failed to delete player:', error);
        return NextResponse.json({ message: 'Failed to delete player', error: (error as Error).message }, { status: 500 });
    }
}
