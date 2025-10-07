import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const envVars = {
            DATABASE_URL: process.env.DATABASE_URL ? 'SET' : 'NOT SET',
            NODE_ENV: process.env.NODE_ENV,
            VERCEL: process.env.VERCEL,
            timestamp: new Date().toISOString()
        };
        
        return NextResponse.json(envVars);
    } catch (error) {
        return NextResponse.json({ 
            error: 'Test endpoint failed',
            message: (error as Error).message 
        }, { status: 500 });
    }
}
