#!/bin/bash

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

clear
echo -e "${BLUE}"
echo "╔══════════════════════════════════════╗"
echo "║       ChikoChat Installer v2.0       ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}[✗] Node.js not found!${NC}"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo -e "${GREEN}[✓] Node.js found${NC}"

# Setup .env
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}[!] Creating .env from template...${NC}"
    cp .env.example .env
    echo -e "${GREEN}[✓] .env created${NC}"
else
    echo -e "${GREEN}[✓] .env exists${NC}"
fi

# Install dependencies
echo -e "${BLUE}[*] Installing dependencies...${NC}"
npm install

# Initialize database
echo -e "${BLUE}[*] Initializing database...${NC}"
node database/init.js

echo -e "${GREEN}"
echo "╔══════════════════════════════════════╗"
echo "║     Installation Complete! 🎉        ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "1. Edit .env and add your API_KEY"
echo "2. Run: ./run.sh"
echo ""