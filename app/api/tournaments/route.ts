
import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
    try {
        const { id, name, club, date } = await request.json();
        if (!id || !name || !club || !date) {
            return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
        }
        
        const sql = neon(process.env.DATABASE_URL!);
        await sql`
            UPDATE tournaments SET name = ${name}, club = ${club}, date = ${date}
            WHERE id = ${id}
        `;

        return NextResponse.json({ message: 'Tournament updated successfully' });
    } catch (error) {
        console.error('Failed to update tournament:', error);
        return NextResponse.json({ message: 'Failed to update tournament', error: (error as Error).message }, { status: 500 });
    }
}


export async function DELETE(request: Request) {
    try {
        const { id } = await request.json();
        if (!id) {
            return NextResponse.json({ message: 'Tournament ID is required' }, { status: 400 });
        }
        
        const sql = neon(process.env.DATABASE_URL!);
        // Using ON DELETE CASCADE on the matches table will automatically delete them
        await sql`DELETE FROM tournaments WHERE id = ${id}`;
        // Note: ELO history from this tournament is not deleted by default unless also cascaded.
        // For simplicity, we'll delete it manually.
        await sql`DELETE FROM elo_history WHERE event_id = ${id} AND type = 'tournament'`;

        return NextResponse.json({ message: 'Tournament deleted successfully' });
    } catch (error) {
        console.error('Failed to delete tournament:', error);
        return NextResponse.json({ message: 'Failed to delete tournament', error: (error as Error).message }, { status: 500 });
    }
}
