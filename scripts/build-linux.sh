#!/bin/bash

# Build script for espressoFlow on Linux

set -e  # Exit on error

echo "========================================="
echo "espressoFlow Linux Build Script"
echo "========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if we're on Linux
if [[ "$OSTYPE" != "linux-gnu"* ]]; then
    echo -e "${RED}Error: This script must be run on Linux${NC}"
    exit 1
fi

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check for Node.js
if ! command_exists node; then
    echo -e "${RED}Error: Node.js is not installed${NC}"
    echo "Please install Node.js 16 or later"
    exit 1
fi

# Check for npm
if ! command_exists npm; then
    echo -e "${RED}Error: npm is not installed${NC}"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo -e "${RED}Error: Node.js version 16 or later is required${NC}"
    echo "Current version: $(node -v)"
    exit 1
fi

echo "Node.js version: $(node -v)"
echo "npm version: $(npm -v)"
echo ""

# Run dependency check
echo "Checking native dependencies..."
node scripts/check-native-deps.js
if [ $? -ne 0 ]; then
    echo -e "${YELLOW}Warning: Some dependencies are missing${NC}"
    echo "Continue anyway? (y/n)"
    read -r response
    if [[ "$response" != "y" ]]; then
        exit 1
    fi
fi

# Clean previous builds
echo ""
echo "Cleaning previous builds..."
npm run clean

# Install dependencies
echo ""
echo "Installing dependencies..."
npm install

# Rebuild native modules for Linux
echo ""
echo "Rebuilding native modules for Linux..."
npm run rebuild-linux

# Build the React app
echo ""
echo "Building React application..."
npm run build

# Check if icons exist
if [ ! -d "build-resources/icons" ] || [ -z "$(ls -A build-resources/icons 2>/dev/null)" ]; then
    echo -e "${YELLOW}Warning: No icons found in build-resources/icons${NC}"
    echo "Please run: ./scripts/generate-linux-icons.sh <your-icon-file>"
    echo "Using default electron icon for now..."
fi

# Build for Linux
echo ""
echo "Building Linux packages..."
echo "Select build target:"
echo "1) AppImage (Universal)"
echo "2) Debian package (.deb)"
echo "3) RPM package (.rpm)"
echo "4) Snap package"
echo "5) All packages"
echo ""
read -p "Enter your choice (1-5): " choice

case $choice in
    1)
        echo "Building AppImage..."
        npm run dist:linux:appimage
        ;;
    2)
        echo "Building Debian package..."
        npm run dist:linux:deb
        ;;
    3)
        echo "Building RPM package..."
        npm run dist:linux:rpm
        ;;
    4)
        echo "Building Snap package..."
        npm run dist:linux:snap
        ;;
    5)
        echo "Building all Linux packages..."
        npm run dist:linux:all
        ;;
    *)
        echo -e "${RED}Invalid choice${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${GREEN}Build completed successfully!${NC}"
echo ""
echo "Build artifacts are located in: ./dist/"
echo ""

# List built files
if [ -d "dist" ]; then
    echo "Generated files:"
    ls -la dist/
fi

echo ""
echo "Installation instructions:"
echo ""
echo "For AppImage:"
echo "  chmod +x dist/espressoFlow-*.AppImage"
echo "  ./dist/espressoFlow-*.AppImage"
echo ""
echo "For Debian/Ubuntu:"
echo "  sudo dpkg -i dist/espressoFlow-*.deb"
echo "  # If dependencies are missing:"
echo "  sudo apt-get install -f"
echo ""
echo "For Fedora/RHEL:"
echo "  sudo rpm -i dist/espressoFlow-*.rpm"
echo "  # Or using dnf:"
echo "  sudo dnf install dist/espressoFlow-*.rpm"
echo ""
echo "For Snap:"
echo "  sudo snap install dist/espressoFlow-*.snap --dangerous"
echo ""