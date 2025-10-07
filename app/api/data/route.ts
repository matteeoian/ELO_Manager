
import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { Player, Match, Tournament, EloHistoryEntry } from '../lib/types';

export const dynamic = 'force-dynamic';

// Helper function to create tables if they don't exist.
async function ensureTablesExist() {
    const sql = neon(process.env.DATABASE_URL!);
    await sql`
        CREATE TABLE IF NOT EXISTS players (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL,
            surname VARCHAR(255) NOT NULL,
            position VARCHAR(50) NOT NULL,
            initial_elo REAL NOT NULL DEFAULT 1500,
            current_elo REAL NOT NULL DEFAULT 1500
        );
    `;
    await sql`
        CREATE TABLE IF NOT EXISTS tournaments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL,
            type VARCHAR(100) NOT NULL,
            date TIMESTAMPTZ NOT NULL,
            club VARCHAR(255) NOT NULL
        );
    `;
    await sql`
        CREATE TABLE IF NOT EXISTS matches (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            date TIMESTAMPTZ NOT NULL,
            team1_p1_id UUID REFERENCES players(id) ON DELETE CASCADE,
            team1_p2_id UUID REFERENCES players(id) ON DELETE CASCADE,
            team2_p1_id UUID REFERENCES players(id) ON DELETE CASCADE,
            team2_p2_id UUID REFERENCES players(id) ON DELETE CASCADE,
            sets JSONB NOT NULL,
            winner VARCHAR(10) NOT NULL,
            tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE
        );
    `;
    await sql`
        CREATE TABLE IF NOT EXISTS elo_history (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            event_id UUID NOT NULL,
            player_id UUID REFERENCES players(id) ON DELETE CASCADE,
            elo_before REAL NOT NULL,
            elo_after REAL NOT NULL,
            delta REAL NOT NULL,
            date TIMESTAMPTZ NOT NULL,
            type VARCHAR(50) NOT NULL
        );
    `;
}

export async function GET(request: Request) {
    try {
        const sql = neon(process.env.DATABASE_URL!);
        await ensureTablesExist();

        const [playersResult, matchesResult, tournamentsResult, eloHistoryResult] = await Promise.all([
            sql`SELECT * FROM players;`,
            sql`SELECT id, date, team1_p1_id, team1_p2_id, team2_p1_id, team2_p2_id, sets, winner, tournament_id FROM matches;`,
            sql`SELECT id, name, type, date, club FROM tournaments;`,
            sql`SELECT event_id, player_id, elo_before, elo_after, delta, date, type FROM elo_history;`
        ]);

        const players: Player[] = playersResult.rows.map(p => ({
            id: p.id,
            name: p.name,
            surname: p.surname,
            position: p.position,
            initialElo: p.initial_elo,
            currentElo: p.current_elo,
        }));

        const tournaments: Tournament[] = tournamentsResult.rows.map(t => ({
            id: t.id,
            name: t.name,
            type: t.type,
            date: t.date,
            club: t.club,
            matchIds: [] // This can be populated if needed by another query
        }));

        const matches: Match[] = matchesResult.rows.map(m => ({
            id: m.id,
            date: m.date,
            team1: [m.team1_p1_id, m.team1_p2_id],
            team2: [m.team2_p1_id, m.team2_p2_id],
            sets: m.sets,
            winner: m.winner,
            tournamentId: m.tournament_id,
        }));
        
        const eloHistory: EloHistoryEntry[] = eloHistoryResult.rows.map(h => ({
            eventId: h.event_id,
            playerId: h.player_id,
            eloBefore: h.elo_before,
            eloAfter: h.elo_after,
            delta: h.delta,
            date: h.date,
            type: h.type
        }));

        return NextResponse.json({ players, matches, tournaments, eloHistory });
    } catch (error) {
        console.error('Failed to fetch data:', error);
        return NextResponse.json({ message: 'Failed to fetch data', error: (error as Error).message }, { status: 500 });
    }
}
