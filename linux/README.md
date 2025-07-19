# espressoFlow Linux Installation

This directory contains all necessary files for installing espressoFlow on Linux systems.

## Quick Installation

```bash
cd linux
./install.sh
```

## Files Included

- `99-espresso-displays.rules` - udev rules for USB device permissions
- `espressoflow.service` - systemd user service for auto-start
- `espressoFlow.desktop` - Desktop entry for application launchers
- `install.sh` - Automated installation script
- `uninstall.sh` - Uninstallation script

## Manual Installation

If you prefer to install manually or the script doesn't work for your distribution:

### 1. Install Dependencies

#### Ubuntu/Debian/Pop!_OS:
```bash
sudo apt-get install libusb-1.0-0 libudev1 libgtk-3-0 libnotify4 libappindicator3-1 libxtst6 libnss3 libxss1 libasound2
```

#### Fedora:
```bash
sudo dnf install libusb libudev gtk3 libnotify libappindicator-gtk3 libXtst nss libXScrnSaver alsa-lib
```

#### Arch Linux:
```bash
sudo pacman -S libusb libudev0 gtk3 libnotify libappindicator-gtk3 libxtst nss libxss alsa-lib
```

### 2. Install udev Rules
```bash
sudo cp 99-espresso-displays.rules /etc/udev/rules.d/
sudo udevadm control --reload-rules
sudo udevadm trigger
```

### 3. Add User to Groups
```bash
sudo usermod -a -G plugdev,dialout $USER
```
Log out and back in for group changes to take effect.

### 4. Install Application
```bash
sudo mkdir -p /opt/espressoFlow
sudo cp -r ../* /opt/espressoFlow/
sudo chmod +x /opt/espressoFlow/espressoFlow
```

### 5. Install Desktop Entry
```bash
sudo cp espressoFlow.desktop /usr/share/applications/
sudo update-desktop-database
```

## Auto-Start Setup

To enable auto-start with your desktop session:

```bash
mkdir -p ~/.config/systemd/user
cp espressoflow.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable espressoflow.service
systemctl --user start espressoflow.service
```

## Troubleshooting

### USB Permission Issues
If you get permission errors when accessing the display:
1. Ensure you're in the `plugdev` and `dialout` groups: `groups $USER`
2. Log out and back in after adding groups
3. Check udev rules are loaded: `sudo udevadm info -a -n /dev/ttyUSB0`

### Display Not Detected
1. Check USB connection: `lsusb | grep 1a40`
2. Check serial ports: `ls -la /dev/ttyUSB* /dev/ttyACM*`
3. Check dmesg for errors: `dmesg | tail -20`

### Application Won't Start
1. Run from terminal to see errors: `/opt/espressoFlow/espressoFlow`
2. Check dependencies: `ldd /opt/espressoFlow/espressoFlow`
3. Check logs: `journalctl --user -u espressoflow`

## Uninstallation

To remove espressoFlow:
```bash
./uninstall.sh
```

## Support

For additional help, visit: https://espresso-displays.com/support