<p align="center">
  <img src="assets/cover-16x9.jpg" alt="espresso-flow-debian — Native Linux port of espressoFlow display management software" width="100%" />
</p>

# espressoFlow for Linux (Debian/Ubuntu)

Native Linux port of espressoFlow - Display management software for espresso displays.

## Features

- 🖥️ Multi-monitor management with XRandR
- 🔆 DDC/CI brightness and contrast control
- 🪟 Window workspace management
- 🔌 USB device auto-detection
- 🚀 Native performance with C++ modules
- 🐧 Full Linux desktop integration

## Supported Distributions

- Ubuntu 20.04+ / Pop!_OS 20.04+
- Debian 11+
- Fedora 35+
- Arch Linux
- openSUSE Leap 15.3+

## Quick Start

### Install from AppImage (Universal)

```bash
# Download the latest AppImage
wget https://github.com/aegntic/espresso-flow-debian/releases/latest/download/espressoFlow-x86_64.AppImage
chmod +x espressoFlow-x86_64.AppImage
./espressoFlow-x86_64.AppImage
```

### Install from Package

#### Debian/Ubuntu/Pop!_OS
```bash
# Download and install the .deb package
wget https://github.com/aegntic/espresso-flow-debian/releases/latest/download/espressoflow_3.1.1_amd64.deb
sudo dpkg -i espressoflow_3.1.1_amd64.deb
sudo apt-get install -f  # Install dependencies if needed
```

#### Fedora
```bash
# Download and install the .rpm package
wget https://github.com/aegntic/espresso-flow-debian/releases/latest/download/espressoflow-3.1.1.x86_64.rpm
sudo dnf install espressoflow-3.1.1.x86_64.rpm
```

### Build from Source

```bash
# Clone the repository
git clone https://github.com/aegntic/espresso-flow-debian.git
cd espresso-flow-debian

# Install dependencies and build
./scripts/build-linux.sh
```

## Manual Installation

1. Install system dependencies:
   ```bash
   # Debian/Ubuntu
   sudo apt-get install libx11-dev libxrandr-dev libxext-dev libudev-dev

   # Fedora
   sudo dnf install libX11-devel libXrandr-devel libXext-devel libudev-devel
   ```

2. Install Node.js dependencies:
   ```bash
   npm install
   npm run rebuild-linux
   ```

3. Build the application:
   ```bash
   npm run dist:linux
   ```

4. Install system integration:
   ```bash
   cd linux
   sudo ./install.sh
   ```

## USB Device Access

To use espresso displays, add your user to the necessary groups:

```bash
sudo usermod -a -G plugdev,dialout $USER
```

Then logout and login again for the changes to take effect.

## Development

### Prerequisites

- Node.js 16+
- npm or yarn
- C++ build tools
- X11 development libraries

### Building

```bash
# Install dependencies
npm install

# Rebuild native modules
npm run rebuild-linux

# Run in development mode
npm start

# Build for production
npm run dist:linux:all
```

### Architecture

The Linux port maintains the same architecture as the original:
- Electron main process handles application lifecycle
- Native C++ module (`flowliblinux.node`) provides display management
- React frontend for the UI
- D-Bus for system integration

## Troubleshooting

### Display Detection Issues
```bash
# Check if displays are detected
xrandr --query

# Verify DDC/CI access
sudo ddcutil detect
```

### USB Permission Issues
```bash
# Check udev rules are installed
ls -la /etc/udev/rules.d/99-espresso-displays.rules

# Reload udev rules
sudo udevadm control --reload-rules
sudo udevadm trigger
```

### Native Module Build Errors
```bash
# Clean and rebuild
npm run clean
npm run rebuild-linux
```

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

## License

This project is licensed under the terms specified in the LICENSE file.

## Credits

Linux port developed by ae.ltd and aegntic.ai

Original espressoFlow by espresso Displays