# Deployment Instructions for Vercel

## 🚀 Automatic Deployment Setup

### 1. Connect GitHub Repository to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "New Project"
3. Import your GitHub repository: `https://github.com/torneottino/ELO_Manager`
4. Vercel will automatically detect Next.js framework

### 2. Configure Environment Variables

In your Vercel project dashboard, go to **Settings > Environment Variables** and add:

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

**Important**: Set these for **Production**, **Preview**, and **Development** environments.

### 3. Enable Automatic Deployments

1. In Vercel dashboard, go to **Settings > Git**
2. Ensure "Auto-deploy" is enabled
3. Set branch to deploy: `main`
4. Save settings

### 4. Deploy

1. Click "Deploy" in Vercel dashboard
2. Vercel will automatically build and deploy your application
3. Your app will be available at `https://your-project-name.vercel.app`

## 🔧 Troubleshooting

### If Auto-Deploy Doesn't Work:

1. **Check GitHub Integration**:
   - Go to Vercel Settings > Git
   - Reconnect GitHub repository if needed
   - Ensure proper permissions

2. **Verify Branch Settings**:
   - Make sure main branch is set for auto-deploy
   - Check if branch protection rules are blocking

3. **Check Build Logs**:
   - Go to Vercel dashboard > Deployments
   - Click on failed deployment to see logs
   - Common issues: missing environment variables, build errors

4. **Manual Trigger**:
   - Go to Vercel dashboard
   - Click "Redeploy" on latest deployment
   - Or push a new commit to trigger deployment

## 📊 Local Development

1. Install dependencies: `npm install`
2. Create a `.env.local` file with the environment variables above
3. Run the development server: `npm run dev`

## 🗄️ Database

The application uses PostgreSQL with the following tables:
- `players` - Player information and ELO ratings
- `matches` - Match results and scores
- `tournaments` - Tournament information
- `elo_history` - ELO rating changes over time

Tables are automatically created on first API call.

## 🔄 Continuous Deployment

Once configured, every push to the `main` branch will automatically trigger a new deployment on Vercel.
