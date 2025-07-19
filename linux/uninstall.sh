#!/bin/bash
#
# espressoFlow Linux Uninstallation Script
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
SYSTEMD_USER_SERVICE="$HOME/.config/systemd/user/espressoflow.service"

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

stop_service() {
    print_status "Stopping espressoFlow service..."
    
    # Stop systemd user service if running
    if systemctl --user is-active --quiet espressoflow.service 2>/dev/null; then
        systemctl --user stop espressoflow.service
    fi
    
    # Kill any remaining processes
    pkill -f espressoFlow || true
}

remove_service() {
    print_status "Removing systemd service..."
    
    if [ -f "$SYSTEMD_USER_SERVICE" ]; then
        systemctl --user disable espressoflow.service 2>/dev/null || true
        rm -f "$SYSTEMD_USER_SERVICE"
        systemctl --user daemon-reload
    fi
}

remove_application() {
    print_status "Removing application files..."
    
    if [ -d "$INSTALL_DIR" ]; then
        sudo rm -rf "$INSTALL_DIR"
    fi
}

remove_desktop_file() {
    print_status "Removing desktop entry..."
    
    if [ -f "$DESKTOP_FILE" ]; then
        sudo rm -f "$DESKTOP_FILE"
        
        # Update desktop database
        if command -v update-desktop-database > /dev/null; then
            sudo update-desktop-database
        fi
    fi
}

remove_icons() {
    print_status "Removing application icons..."
    
    # Remove icons from all sizes
    for size in 16 32 48 64 128 256 512; do
        icon_file="$ICON_DIR/${size}x${size}/apps/espressoFlow.png"
        if [ -f "$icon_file" ]; then
            sudo rm -f "$icon_file"
        fi
    done
    
    # Remove SVG icon
    if [ -f "$ICON_DIR/scalable/apps/espressoFlow.svg" ]; then
        sudo rm -f "$ICON_DIR/scalable/apps/espressoFlow.svg"
    fi
    
    # Update icon cache
    if command -v gtk-update-icon-cache > /dev/null; then
        sudo gtk-update-icon-cache -f -t "$ICON_DIR"
    fi
}

remove_udev_rules() {
    print_status "Removing udev rules..."
    
    if [ -f "$UDEV_RULES" ]; then
        sudo rm -f "$UDEV_RULES"
        
        # Reload udev rules
        sudo udevadm control --reload-rules
        sudo udevadm trigger
    fi
}

remove_config() {
    print_warning "User configuration found at: $HOME/.config/espressoFlow"
    read -p "Do you want to remove user configuration? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        rm -rf "$HOME/.config/espressoFlow"
        print_status "User configuration removed"
    else
        print_status "User configuration preserved"
    fi
}

# Main uninstallation
main() {
    echo "===================================="
    echo "espressoFlow Linux Uninstaller"
    echo "===================================="
    echo
    
    check_root
    
    print_warning "This will remove espressoFlow from your system"
    read -p "Are you sure you want to continue? (y/N) " -n 1 -r
    echo
    
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_status "Uninstallation cancelled"
        exit 0
    fi
    
    print_status "Starting uninstallation..."
    
    stop_service
    remove_service
    remove_application
    remove_desktop_file
    remove_icons
    remove_udev_rules
    remove_config
    
    echo
    print_status "Uninstallation completed successfully!"
    echo
    print_status "Note: You may still be in the 'plugdev' and 'dialout' groups."
    print_status "These groups are used by other applications and were not removed."
    echo
}

# Run main function
main "$@"