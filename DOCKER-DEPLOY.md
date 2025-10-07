# 🐳 Docker Deployment Guide

## 🚀 Quick Start

### 1. Install Docker
```bash
# macOS
brew install docker

# Or download from https://www.docker.com/products/docker-desktop
```

### 2. Build & Run
```bash
# Build the image
./build-docker.sh

# Or manually:
docker build -t torneottino/elo_manager:latest .

# Run locally
docker run -p 3000:3000 \
  -e DATABASE_URL='postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require' \
  torneottino/elo_manager:latest

# Or use docker-compose
docker-compose up -d
```

### 3. Push to Docker Hub
```bash
# Login to Docker Hub
docker login

# Push the image
docker push torneottino/elo_manager:latest
```

## 🌐 Deploy Options

### Option 1: Railway
```bash
# Install Railway CLI
npm install -g @railway/cli

# Deploy
railway login
railway init
railway up
```

### Option 2: Render
- Connect GitHub repo
- Use Docker deployment
- Set environment variable: `DATABASE_URL`

### Option 3: DigitalOcean App Platform
- Connect GitHub repo
- Use Docker deployment
- Set environment variable: `DATABASE_URL`

### Option 4: AWS ECS/Fargate
- Push to ECR
- Create ECS service
- Set environment variable: `DATABASE_URL`

## 🔧 Environment Variables

Required:
- `DATABASE_URL`: PostgreSQL connection string
- `NODE_ENV`: production

## 📊 Monitoring

The app will be available at:
- Local: http://localhost:3000
- Production: Depends on your deployment platform

## 🆘 Troubleshooting

### Build Issues
```bash
# Clear Docker cache
docker system prune -a

# Rebuild from scratch
docker build --no-cache -t torneottino/elo_manager:latest .
```

### Runtime Issues
```bash
# Check logs
docker logs <container-id>

# Enter container
docker exec -it <container-id> sh
```

### Database Connection
- Verify `DATABASE_URL` is correct
- Check Neon DB is active
- Test connection: `psql $DATABASE_URL`
