#!/bin/bash

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

clear
echo -e "${BLUE}"
echo "╔══════════════════════════════════════╗"
echo "║       ChikoChat Server v2.0          ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"

# Check if .env exists
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}[!] .env not found. Running install first...${NC}"
    ./install.sh
fi

# Check if API key is set
if grep -q "API_KEY=your_api_key_here" .env; then
    echo -e "${YELLOW}[!] Warning: API_KEY not set in .env${NC}"
    echo "Please edit .env and add your Claude API key"
    echo ""
    read -p "Press Enter to continue anyway, or Ctrl+C to cancel..."
fi

echo -e "${GREEN}[✓] Starting server...${NC}"
echo ""

# Run server
npm start