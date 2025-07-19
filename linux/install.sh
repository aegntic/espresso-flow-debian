#!/bin/bash
#
# espressoFlow Linux Installation Script
# Supports major distributions including Pop!_OS, Ubuntu, Debian, Fedora, and Arch
#

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Installation paths
INSTALL_DIR="/opt/espressoFlow"
DESKTOP_FILE="/usr/share/applications/espressoFlow.desktop"
ICON_DIR="/usr/share/icons/hicolor"
UDEV_RULES="/etc/udev/rules.d/99-espresso-displays.rules"
SYSTEMD_USER_DIR="$HOME/.config/systemd/user"

# Functions
print_status() {
    echo -e "${GREEN}[*]${NC} $1"
}

print_error() {
    echo -e "${RED}[!]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

check_root() {
    if [[ $EUID -eq 0 ]]; then
        print_error "This script should not be run as root"
        print_status "Please run as a normal user. The script will use sudo when needed."
        exit 1
    fi
}

detect_distro() {
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        OS=$ID
        VER=$VERSION_ID
    else
        print_error "Cannot detect distribution"
        exit 1
    fi
    print_status "Detected: $OS $VER"
}

install_dependencies() {
    print_status "Installing dependencies..."
    
    case $OS in
        ubuntu|debian|pop|linuxmint)
            sudo apt-get update
            sudo apt-get install -y libusb-1.0-0 libudev1 libgtk-3-0 libnotify4 libappindicator3-1 libxtst6 libnss3 libxss1 libasound2
            ;;
        fedora|rhel|centos)
            sudo dnf install -y libusb libudev gtk3 libnotify libappindicator-gtk3 libXtst nss libXScrnSaver alsa-lib
            ;;
        arch|manjaro)
            sudo pacman -S --needed --noconfirm libusb libudev0 gtk3 libnotify libappindicator-gtk3 libxtst nss libxss alsa-lib
            ;;
        opensuse|sles)
            sudo zypper install -y libusb-1_0-0 libudev1 libgtk-3-0 libnotify4 libappindicator3-1 libXtst6 mozilla-nss libXss1 alsa
            ;;
        *)
            print_warning "Unknown distribution. Please install dependencies manually."
            ;;
    esac
}

setup_user_groups() {
    print_status "Adding user to required groups..."
    
    # Add user to plugdev group (for USB access)
    if getent group plugdev > /dev/null 2>&1; then
        sudo usermod -a -G plugdev $USER
    else
        sudo groupadd plugdev
        sudo usermod -a -G plugdev $USER
    fi
    
    # Add user to dialout group (for serial port access)
    if getent group dialout > /dev/null 2>&1; then
        sudo usermod -a -G dialout $USER
    else
        sudo groupadd dialout
        sudo usermod -a -G dialout $USER
    fi
    
    print_warning "You may need to log out and back in for group changes to take effect"
}

install_udev_rules() {
    print_status "Installing udev rules..."
    
    if [ -f "99-espresso-displays.rules" ]; then
        sudo cp 99-espresso-displays.rules "$UDEV_RULES"
        sudo chmod 644 "$UDEV_RULES"
        
        # Reload udev rules
        sudo udevadm control --reload-rules
        sudo udevadm trigger
        
        print_status "udev rules installed successfully"
    else
        print_error "udev rules file not found!"
        exit 1
    fi
}

install_application() {
    print_status "Installing espressoFlow application..."
    
    # Create installation directory
    sudo mkdir -p "$INSTALL_DIR"
    
    # Copy application files
    if [ -f "../espressoFlow" ]; then
        sudo cp -r ../* "$INSTALL_DIR/"
        sudo chmod +x "$INSTALL_DIR/espressoFlow"
    else
        print_error "espressoFlow executable not found!"
        exit 1
    fi
    
    # Set permissions
    sudo chown -R root:root "$INSTALL_DIR"
    sudo chmod -R 755 "$INSTALL_DIR"
}

install_desktop_file() {
    print_status "Installing desktop entry..."
    
    if [ -f "espressoFlow.desktop" ]; then
        sudo cp espressoFlow.desktop "$DESKTOP_FILE"
        sudo chmod 644 "$DESKTOP_FILE"
        
        # Update desktop database
        if command -v update-desktop-database > /dev/null; then
            sudo update-desktop-database
        fi
        
        print_status "Desktop entry installed successfully"
    else
        print_error "Desktop file not found!"
    fi
}

install_icons() {
    print_status "Installing application icons..."
    
    # Look for icon files
    if [ -f "../icon.png" ] || [ -f "../icon.svg" ]; then
        # Install PNG icons in various sizes
        for size in 16 32 48 64 128 256 512; do
            icon_dir="$ICON_DIR/${size}x${size}/apps"
            sudo mkdir -p "$icon_dir"
            
            if [ -f "../icon.png" ]; then
                # If we have ImageMagick, resize the icon
                if command -v convert > /dev/null; then
                    sudo convert "../icon.png" -resize ${size}x${size} "$icon_dir/espressoFlow.png"
                else
                    # Otherwise just copy the original
                    sudo cp "../icon.png" "$icon_dir/espressoFlow.png"
                fi
            fi
        done
        
        # Install SVG if available
        if [ -f "../icon.svg" ]; then
            sudo mkdir -p "$ICON_DIR/scalable/apps"
            sudo cp "../icon.svg" "$ICON_DIR/scalable/apps/espressoFlow.svg"
        fi
        
        # Update icon cache
        if command -v gtk-update-icon-cache > /dev/null; then
            sudo gtk-update-icon-cache -f -t "$ICON_DIR"
        fi
        
        print_status "Icons installed successfully"
    else
        print_warning "No icon files found"
    fi
}

install_systemd_service() {
    print_status "Installing systemd user service..."
    
    # Create systemd user directory
    mkdir -p "$SYSTEMD_USER_DIR"
    
    if [ -f "espressoflow.service" ]; then
        cp espressoflow.service "$SYSTEMD_USER_DIR/"
        
        # Reload systemd user daemon
        systemctl --user daemon-reload
        
        print_status "systemd user service installed"
        print_status "To enable auto-start: systemctl --user enable espressoflow.service"
        print_status "To start now: systemctl --user start espressoflow.service"
    else
        print_warning "systemd service file not found"
    fi
}

create_config_directory() {
    print_status "Creating user configuration directory..."
    
    CONFIG_DIR="$HOME/.config/espressoFlow"
    mkdir -p "$CONFIG_DIR"
    
    # Create default config if it doesn't exist
    if [ ! -f "$CONFIG_DIR/config.json" ]; then
        cat > "$CONFIG_DIR/config.json" << EOF
{
  "version": "1.0",
  "checkForUpdates": true,
  "startMinimized": false,
  "showInSystemTray": true
}
EOF
    fi
}

# Main installation
main() {
    echo "===================================="
    echo "espressoFlow Linux Installer"
    echo "===================================="
    echo
    
    check_root
    detect_distro
    
    print_status "Starting installation..."
    
    install_dependencies
    setup_user_groups
    install_udev_rules
    install_application
    install_desktop_file
    install_icons
    install_systemd_service
    create_config_directory
    
    echo
    print_status "Installation completed successfully!"
    echo
    echo "Next steps:"
    echo "1. Log out and back in for group permissions to take effect"
    echo "2. Connect your espresso display"
    echo "3. Launch espressoFlow from your applications menu"
    echo
    echo "Optional:"
    echo "- Enable auto-start: systemctl --user enable espressoflow.service"
    echo "- Start service now: systemctl --user start espressoflow.service"
    echo
}

# Run main function
main "$@"