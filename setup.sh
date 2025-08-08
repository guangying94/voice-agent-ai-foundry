#!/bin/bash

# 🚀 Azure AI Realtime Agent - Quick Setup Script
# This script helps you get started quickly with the project

set -e

echo "🚀 Azure AI Realtime Agent - Quick Setup"
echo "========================================"

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created. Please edit it with your Azure credentials."
    echo ""
    echo "⚠️  IMPORTANT: You need to update these values in .env:"
    echo "   - VITE_SESSIONS_URL (your Azure OpenAI endpoint)"
    echo "   - VITE_API_KEY (your Azure OpenAI API key)"
    echo "   - VITE_PROJECT_URL (your Azure AI Foundry project URL)"
    echo "   - VITE_AGENT_ID (your supervisor agent ID)"
    echo "   - AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, AZURE_TENANT_ID"
    echo ""
else
    echo "✅ .env file already exists"
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 20+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
    echo "⚠️  Node.js version $NODE_VERSION detected. This project requires Node.js 20+."
    echo "   Please upgrade Node.js and try again."
    exit 1
fi

echo "✅ Node.js $(node --version) detected"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

echo ""
echo "🎉 Setup complete!"
echo ""
echo "🔧 Next steps:"
echo "   1. Edit .env file with your Azure credentials"
echo "   2. Run 'npm run dev' for development"
echo "   3. Or run 'docker compose up --build' for production"
echo ""
echo "📚 Documentation:"
echo "   - README.md - Complete setup guide"
echo "   - DOCKER_DEPLOYMENT.md - Deployment options"
echo "   - .env.example - Environment variable reference"
echo ""
echo "🆘 Need help? Check the troubleshooting section in README.md"
