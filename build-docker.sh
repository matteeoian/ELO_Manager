#!/bin/bash

echo "🐳 Building Docker image for ELO Manager..."

# Build the image
docker build -t torneottino/elo_manager:latest .

echo "✅ Build completed!"
echo ""
echo "🚀 To run locally:"
echo "   docker run -p 3000:3000 -e DATABASE_URL='postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require' torneottino/elo_manager:latest"
echo ""
echo "📦 To push to Docker Hub:"
echo "   docker push torneottino/elo_manager:latest"
echo ""
echo "🌐 Or use docker-compose:"
echo "   docker-compose up -d"
