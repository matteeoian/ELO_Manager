#!/bin/bash

echo "🚀 Building and pushing ELO Manager to Docker Hub..."

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo "❌ Docker is not running!"
    echo "Please start Docker Desktop and try again."
    exit 1
fi

# Build the image
echo "🔨 Building Docker image..."
docker build -t torneottino/elo_manager:latest .

if [ $? -ne 0 ]; then
    echo "❌ Build failed!"
    exit 1
fi

echo "✅ Build successful!"

# Tag for different versions
docker tag torneottino/elo_manager:latest torneottino/elo_manager:v1.0.0

# Push to Docker Hub
echo "📦 Pushing to Docker Hub..."
docker push torneottino/elo_manager:latest
docker push torneottino/elo_manager:v1.0.0

if [ $? -ne 0 ]; then
    echo "❌ Push failed!"
    echo "Please make sure you're logged in to Docker Hub:"
    echo "   docker login"
    exit 1
fi

echo "🎉 Successfully pushed to Docker Hub!"
echo ""
echo "🌐 Your app is now available at:"
echo "   https://hub.docker.com/r/torneottino/elo_manager"
echo ""
echo "🚀 To run locally:"
echo "   docker run -p 3000:3000 -e DATABASE_URL='postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require' torneottino/elo_manager:latest"
echo ""
echo "🌐 To deploy on Railway:"
echo "   1. Go to https://railway.app"
echo "   2. Connect GitHub repo"
echo "   3. Use Docker deployment"
echo "   4. Set DATABASE_URL environment variable"
