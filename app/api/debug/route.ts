import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
    return NextResponse.json({
        hasDatabaseUrl: !!process.env.DATABASE_URL,
        hasPostgresUrl: !!process.env.POSTGRES_URL,
        hasPostgresUser: !!process.env.POSTGRES_USER,
        hasPostgresPassword: !!process.env.POSTGRES_PASSWORD,
        hasPostgresHost: !!process.env.POSTGRES_HOST,
        hasPostgresDatabase: !!process.env.POSTGRES_DATABASE,
        nodeEnv: process.env.NODE_ENV,
        vercelEnv: process.env.VERCEL_ENV,
        // Don't expose actual values for security
        databaseUrlLength: process.env.DATABASE_URL?.length || 0,
        postgresUrlLength: process.env.POSTGRES_URL?.length || 0
    });
}
