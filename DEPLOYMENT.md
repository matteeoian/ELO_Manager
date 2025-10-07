# Deployment Instructions for Vercel

## Environment Variables

Set the following environment variables in your Vercel project settings:

```
DATABASE_URL=postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require
POSTGRES_URL=postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require
POSTGRES_URL_NON_POOLING=postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require
POSTGRES_USER=neondb_owner
POSTGRES_HOST=ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech
POSTGRES_PASSWORD=npg_QaHw1W3GbcON
POSTGRES_DATABASE=neondb
POSTGRES_URL_NO_SSL=postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb
POSTGRES_PRISMA_URL=postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb?connect_timeout=15&sslmode=require
```

## Deployment Steps

1. Connect your GitHub repository to Vercel
2. Set the environment variables in Vercel dashboard
3. Deploy the application

## Local Development

1. Install dependencies: `npm install`
2. Create a `.env.local` file with the environment variables above
3. Run the development server: `npm run dev`

## Database

The application uses PostgreSQL with the following tables:
- `players` - Player information and ELO ratings
- `matches` - Match results and scores
- `tournaments` - Tournament information
- `elo_history` - ELO rating changes over time

Tables are automatically created on first API call.
