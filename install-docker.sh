#!/bin/bash

echo "🐳 Installing Docker for ELO Manager deployment..."

# Check if running on macOS
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "📱 Detected macOS"
    
    # Check if Homebrew is installed
    if ! command -v brew &> /dev/null; then
        echo "🍺 Installing Homebrew..."
        /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
        
        # Add Homebrew to PATH
        echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
        eval "$(/opt/homebrew/bin/brew shellenv)"
    fi
    
    # Install Docker Desktop
    echo "🐳 Installing Docker Desktop..."
    brew install --cask docker
    
    echo "✅ Docker Desktop installed!"
    echo "🚀 Please start Docker Desktop from Applications and then run:"
    echo "   ./build-and-push.sh"
    
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "🐧 Detected Linux"
    
    # Install Docker on Linux
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    
    # Add user to docker group
    sudo usermod -aG docker $USER
    
    echo "✅ Docker installed!"
    echo "🔄 Please log out and log back in, then run:"
    echo "   ./build-and-push.sh"
    
else
    echo "❌ Unsupported OS: $OSTYPE"
    echo "Please install Docker manually from https://www.docker.com/products/docker-desktop"
fi
