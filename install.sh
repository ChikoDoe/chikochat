#!/bin/bash

# ChikoChat Installer for Linux/macOS
# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Banner
echo -e "${BLUE}"
echo "╔══════════════════════════════════════╗"
echo "║       ChikoChat Installer v1.0       ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"

# Check if .env exists
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}[!] .env file not found. Creating from .env.example...${NC}"
    cp .env.example .env
    echo -e "${GREEN}[✓] .env created${NC}"
else
    echo -e "${GREEN}[✓] .env ditemukan${NC}"
fi

# Check if API key is set
API_KEY=$(grep "^API_KEY=" .env | cut -d '=' -f2-)
if [ -z "$API_KEY" ] || [ "$API_KEY" = "your_api_key_here" ]; then
    echo -e "${YELLOW}[!] API Key belum dikonfigurasi${NC}"
    echo -n "Masukkan API Key Claude Anda: "
    read -r user_api_key
    if [ -n "$user_api_key" ]; then
        sed -i.bak "s/^API_KEY=.*/API_KEY=$user_api_key/" .env
        echo -e "${GREEN}[✓] API Key telah disimpan${NC}"
    else
        echo -e "${RED}[✗] API Key tidak boleh kosong!${NC}"
        exit 1
    fi
fi

# Generate config.js
echo -e "${BLUE}[*] Generating config.js...${NC}"
cat > config.js << 'EOF'
// config.js — AUTO-GENERATED oleh install script. Jangan edit manual.
// Edit file .env lalu jalankan ulang install script.

window.ENV = {
EOF

# Read values from .env
BASE_URL=$(grep "^BASE_URL=" .env | cut -d '=' -f2-)
API_KEY=$(grep "^API_KEY=" .env | cut -d '=' -f2-)
MODEL=$(grep "^MODEL=" .env | cut -d '=' -f2-)
MAX_TOKENS=$(grep "^MAX_TOKENS=" .env | cut -d '=' -f2-)
APP_NAME=$(grep "^APP_NAME=" .env | cut -d '=' -f2-)
APP_VERSION=$(grep "^APP_VERSION=" .env | cut -d '=' -f2-)

# Write to config.js
echo "  BASE_URL: \"$BASE_URL\"," >> config.js
echo "  API_KEY: \"$API_KEY\"," >> config.js
echo "  MODEL: \"$MODEL\"," >> config.js
echo "  MAX_TOKENS: $MAX_TOKENS," >> config.js
echo "  APP_NAME: \"$APP_NAME\"," >> config.js
echo "  APP_VERSION: \"$APP_VERSION\"" >> config.js
echo "};" >> config.js

echo -e "${GREEN}[✓] config.js berhasil di-generate${NC}"

# Validate API key
if [ "$API_KEY" = "your_api_key_here" ] || [ -z "$API_KEY" ]; then
    echo -e "${RED}[✗] ERROR: API_KEY masih kosong atau default!${NC}"
    echo -e "${RED}Silakan edit file .env dan isi API_KEY yang valid, lalu jalankan ulang script.${NC}"
    exit 1
fi

echo -e "${GREEN}[✓] API Key terkonfigurasi${NC}"

# Ask to start server
echo ""
read -p "[?] Jalankan server lokal sekarang? (y/n): " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    # Try to find a web server
    PORT=8080
    
    if command -v python3 &> /dev/null; then
        echo -e "${GREEN}[✓] Menggunakan Python 3${NC}"
        echo -e "${GREEN}[✓] Server berjalan di → http://localhost:$PORT${NC}"
        echo -e "${GREEN}[✓] Membuka browser...${NC}"
        
        # Open browser
        if command -v xdg-open &> /dev/null; then
            xdg-open "http://localhost:$PORT"
        elif command -v open &> /dev/null; then
            open "http://localhost:$PORT"
        fi
        
        echo -e "${YELLOW}Tekan Ctrl+C untuk menghentikan server.${NC}"
        python3 -m http.server $PORT
        
    elif command -v php &> /dev/null; then
        echo -e "${GREEN}[✓] Menggunakan PHP${NC}"
        echo -e "${GREEN}[✓] Server berjalan di → http://localhost:$PORT${NC}"
        echo -e "${GREEN}[✓] Membuka browser...${NC}"
        
        if command -v xdg-open &> /dev/null; then
            xdg-open "http://localhost:$PORT"
        elif command -v open &> /dev/null; then
            open "http://localhost:$PORT"
        fi
        
        echo -e "${YELLOW}Tekan Ctrl+C untuk menghentikan server.${NC}"
        php -S localhost:$PORT
        
    elif command -v npx &> /dev/null; then
        echo -e "${GREEN}[✓] Menggunakan npx serve${NC}"
        echo -e "${GREEN}[✓] Server berjalan di → http://localhost:$PORT${NC}"
        echo -e "${GREEN}[✓] Membuka browser...${NC}"
        
        if command -v xdg-open &> /dev/null; then
            xdg-open "http://localhost:$PORT"
        elif command -v open &> /dev/null; then
            open "http://localhost:$PORT"
        fi
        
        echo -e "${YELLOW}Tekan Ctrl+C untuk menghentikan server.${NC}"
        npx serve -l $PORT
        
    else
        echo -e "${RED}[✗] Tidak ada web server yang terdeteksi!${NC}"
        echo -e "${YELLOW}Silakan install Python 3, PHP, atau Node.js, atau buka file index.html secara manual.${NC}"
    fi
fi

echo -e "${GREEN}Installasi selesai!${NC}"