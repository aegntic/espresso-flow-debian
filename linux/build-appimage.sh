#!/bin/bash
#
# Build AppImage for espressoFlow
# This creates a portable executable that works across Linux distributions
#

set -e

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

print_status() {
    echo -e "${GREEN}[*]${NC} $1"
}

print_error() {
    echo -e "${RED}[!]${NC} $1"
}

# Check for required tools
check_requirements() {
    print_status "Checking requirements..."
    
    if ! command -v wget &> /dev/null; then
        print_error "wget is required but not installed"
        exit 1
    fi
    
    if ! command -v file &> /dev/null; then
        print_error "file command is required but not installed"
        exit 1
    fi
}

# Download AppImage tools
download_tools() {
    print_status "Downloading AppImage tools..."
    
    if [ ! -f appimagetool-x86_64.AppImage ]; then
        wget -q https://github.com/AppImage/AppImageKit/releases/download/continuous/appimagetool-x86_64.AppImage
        chmod +x appimagetool-x86_64.AppImage
    fi
}

# Create AppDir structure
create_appdir() {
    print_status "Creating AppDir structure..."
    
    rm -rf espressoFlow.AppDir
    mkdir -p espressoFlow.AppDir/{usr/bin,usr/lib,usr/share/applications,usr/share/icons/hicolor/256x256/apps}
    
    # Copy main executable
    cp ../espressoFlow espressoFlow.AppDir/usr/bin/
    chmod +x espressoFlow.AppDir/usr/bin/espressoFlow
    
    # Copy desktop file
    cp espressoFlow.desktop espressoFlow.AppDir/usr/share/applications/
    
    # Copy or create icon
    if [ -f ../icon.png ]; then
        cp ../icon.png espressoFlow.AppDir/usr/share/icons/hicolor/256x256/apps/espressoFlow.png
    else
        # Create a simple icon if none exists
        print_status "Creating default icon..."
        convert -size 256x256 xc:white \
            -fill '#4A90E2' \
            -draw "circle 128,128 128,32" \
            -fill white \
            -font DejaVu-Sans -pointsize 120 \
            -gravity center -annotate +0+0 'e' \
            espressoFlow.AppDir/usr/share/icons/hicolor/256x256/apps/espressoFlow.png 2>/dev/null || \
        echo "No icon found and ImageMagick not available"
    fi
    
    # Create AppRun script
    cat > espressoFlow.AppDir/AppRun << 'EOF'
#!/bin/bash
set -e

# Get the directory where this AppImage is mounted
HERE="$(dirname "$(readlink -f "${0}")")"

# Export library path
export LD_LIBRARY_PATH="${HERE}/usr/lib:${LD_LIBRARY_PATH}"

# Export other paths
export PATH="${HERE}/usr/bin:${PATH}"
export XDG_DATA_DIRS="${HERE}/usr/share:${XDG_DATA_DIRS}"

# Check if running as AppImage
if [ ! -z "$APPIMAGE" ]; then
    # If --install-udev-rules is passed, extract and install them
    if [ "$1" = "--install-udev-rules" ]; then
        echo "Installing udev rules..."
        if [ -f "${HERE}/usr/share/99-espresso-displays.rules" ]; then
            if command -v pkexec &> /dev/null; then
                pkexec cp "${HERE}/usr/share/99-espresso-displays.rules" /etc/udev/rules.d/
                pkexec udevadm control --reload-rules
                pkexec udevadm trigger
                echo "udev rules installed successfully!"
                echo "You may need to add your user to the plugdev group:"
                echo "  sudo usermod -a -G plugdev $USER"
                exit 0
            else
                echo "Error: pkexec not found. Please install udev rules manually:"
                echo "  sudo cp ${HERE}/usr/share/99-espresso-displays.rules /etc/udev/rules.d/"
                exit 1
            fi
        fi
    fi
fi

# Run the application
exec "${HERE}/usr/bin/espressoFlow" "$@"
EOF
    chmod +x espressoFlow.AppDir/AppRun
    
    # Copy udev rules for optional installation
    mkdir -p espressoFlow.AppDir/usr/share
    cp 99-espresso-displays.rules espressoFlow.AppDir/usr/share/
    
    # Create .DirIcon symlink
    ln -s usr/share/icons/hicolor/256x256/apps/espressoFlow.png espressoFlow.AppDir/.DirIcon
}

# Copy required libraries
copy_libraries() {
    print_status "Copying required libraries..."
    
    # List of libraries to bundle (basic set, extend as needed)
    LIBS=(
        "libusb-1.0.so.0"
        "libudev.so.1"
    )
    
    for lib in "${LIBS[@]}"; do
        lib_path=$(ldconfig -p | grep "$lib" | head -1 | awk '{print $NF}')
        if [ -f "$lib_path" ]; then
            cp "$lib_path" espressoFlow.AppDir/usr/lib/
            print_status "Copied $lib"
        fi
    done
}

# Build AppImage
build_appimage() {
    print_status "Building AppImage..."
    
    # Set architecture
    export ARCH=x86_64
    
    # Build
    ./appimagetool-x86_64.AppImage espressoFlow.AppDir espressoFlow-x86_64.AppImage
    
    if [ -f espressoFlow-x86_64.AppImage ]; then
        chmod +x espressoFlow-x86_64.AppImage
        print_status "AppImage built successfully: espressoFlow-x86_64.AppImage"
        echo
        echo "To install udev rules from the AppImage:"
        echo "  ./espressoFlow-x86_64.AppImage --install-udev-rules"
    else
        print_error "Failed to build AppImage"
        exit 1
    fi
}

# Main
main() {
    echo "===================================="
    echo "espressoFlow AppImage Builder"
    echo "===================================="
    echo
    
    check_requirements
    download_tools
    create_appdir
    copy_libraries
    build_appimage
    
    echo
    print_status "Build complete!"
    echo "The AppImage can be distributed and run on any Linux system without installation."
}

main "$@"