#!/bin/bash

RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${RED}[!] Stopping ChikoChat server...${NC}"
pkill -f "node server.js"
echo -e "${GREEN}[✓] Server stopped${NC}"