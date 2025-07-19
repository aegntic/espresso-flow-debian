#!/bin/bash

# Script to generate Linux icon sizes from a source icon
# Usage: ./generate-linux-icons.sh <source-icon-path>

SOURCE_ICON="$1"
ICON_DIR="build-resources/icons"

if [ -z "$SOURCE_ICON" ]; then
    echo "Usage: $0 <source-icon-path>"
    echo "Please provide a source icon file (preferably 1024x1024 or larger)"
    exit 1
fi

if [ ! -f "$SOURCE_ICON" ]; then
    echo "Error: Source icon file not found: $SOURCE_ICON"
    exit 1
fi

# Create icon directories
mkdir -p "$ICON_DIR"

# Standard Linux icon sizes
SIZES=(16 24 32 48 64 128 256 512 1024)

echo "Generating Linux icons from $SOURCE_ICON..."

for size in "${SIZES[@]}"; do
    output_file="$ICON_DIR/${size}x${size}.png"
    
    # Check if ImageMagick is installed
    if command -v convert &> /dev/null; then
        convert "$SOURCE_ICON" -resize ${size}x${size} "$output_file"
        echo "✓ Generated $output_file"
    # Check if GraphicsMagick is installed
    elif command -v gm &> /dev/null; then
        gm convert "$SOURCE_ICON" -resize ${size}x${size} "$output_file"
        echo "✓ Generated $output_file"
    else
        echo "Error: Neither ImageMagick nor GraphicsMagick found."
        echo "Please install one of them:"
        echo "  Ubuntu/Debian: sudo apt-get install imagemagick"
        echo "  Fedora: sudo dnf install ImageMagick"
        echo "  Arch: sudo pacman -S imagemagick"
        exit 1
    fi
done

# Create symbolic links for common icon names
ln -sf "512x512.png" "$ICON_DIR/icon.png"
ln -sf "256x256.png" "$ICON_DIR/espressoFlow.png"

echo ""
echo "Icon generation complete!"
echo "Icons saved to: $ICON_DIR/"
echo ""
echo "Note: For best results, start with a square PNG icon of at least 1024x1024 pixels."