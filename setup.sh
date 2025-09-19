#!/bin/bash

echo "🚀 dLocal Pix Payment Application Setup"
echo "======================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js (v14 or higher) first."
    echo "   Visit: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js version: $(node --version)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ npm version: $(npm --version)"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ Dependencies installed successfully"
else
    echo "❌ Failed to install dependencies"
    exit 1
fi

# Copy environment file if it doesn't exist
if [ ! -f .env ]; then
    echo ""
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created"
    echo ""
    echo "⚠️  IMPORTANT: Please edit .env file with your dLocal credentials:"
    echo "   - DLOCAL_X_LOGIN"
    echo "   - DLOCAL_X_TRANS_KEY" 
    echo "   - DLOCAL_SECRET_KEY"
    echo "   - BASE_URL (your ngrok URL for production)"
else
    echo "✅ .env file already exists"
fi

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "Next steps:"
echo "1. Edit .env file with your dLocal credentials"
echo "2. If testing webhooks, start ngrok: ngrok http 3000"
echo "3. Update BASE_URL in .env with your ngrok URL"
echo "4. Start the application: npm start"
echo "5. Open http://localhost:3000 in your browser"
echo ""
echo "For testing callback validation:"
echo "- Visit http://localhost:3000/test-callback"
echo ""
echo "Happy coding! 🚀" 