# Building espressoFlow for Linux

This guide provides instructions for building espressoFlow on Linux systems.

## Prerequisites

### System Requirements

- Linux distribution (Ubuntu 20.04+, Debian 10+, Fedora 34+, or similar)
- Node.js 16.x or later
- npm 7.x or later
- Python 3.x
- GCC/G++ compiler toolchain

### Install Build Dependencies

#### Ubuntu/Debian

```bash
sudo apt-get update
sudo apt-get install -y \
  build-essential \
  libx11-dev \
  libxkbfile-dev \
  libsecret-1-dev \
  libnss3-dev \
  libgtk-3-dev \
  libnotify-dev \
  libasound2-dev \
  libxtst-dev \
  libxss-dev \
  libatk-bridge2.0-0 \
  libdrm-dev \
  libxcomposite-dev \
  libxdamage-dev \
  libxrandr-dev \
  libgbm-dev \
  libxfixes-dev \
  rpm \
  fakeroot
```

#### Fedora/RHEL

```bash
sudo dnf install -y \
  @development-tools \
  libX11-devel \
  libxkbfile-devel \
  libsecret-devel \
  nss-devel \
  gtk3-devel \
  libnotify-devel \
  alsa-lib-devel \
  libXtst-devel \
  libXScrnSaver-devel \
  at-spi2-atk-devel \
  libdrm-devel \
  libXcomposite-devel \
  libXdamage-devel \
  libXrandr-devel \
  mesa-libgbm-devel \
  libXfixes-devel \
  rpm-build
```

#### Arch Linux

```bash
sudo pacman -S \
  base-devel \
  libx11 \
  libxkbfile \
  libsecret \
  nss \
  gtk3 \
  libnotify \
  alsa-lib \
  libxtst \
  libxss \
  at-spi2-atk \
  libdrm \
  libxcomposite \
  libxdamage \
  libxrandr \
  mesa \
  libxfixes \
  rpm-tools
```

## Building

### Quick Build

```bash
# Clone the repository
git clone https://github.com/espresso-Displays/edas-electron.git
cd edas-electron

# Install dependencies
npm install

# Check native dependencies
npm run check-native-deps

# Build for Linux (interactive)
./scripts/build-linux.sh
```

### Manual Build Steps

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Rebuild Native Modules**
   ```bash
   npm run rebuild-linux
   ```

3. **Build React Application**
   ```bash
   npm run build
   ```

4. **Generate Icons** (if needed)
   ```bash
   ./scripts/generate-linux-icons.sh path/to/your/icon.png
   ```

5. **Build Linux Packages**
   
   Build all packages:
   ```bash
   npm run dist:linux:all
   ```
   
   Or build specific packages:
   ```bash
   # AppImage (Universal)
   npm run dist:linux:appimage
   
   # Debian package
   npm run dist:linux:deb
   
   # RPM package
   npm run dist:linux:rpm
   
   # Snap package
   npm run dist:linux:snap
   ```

## Package Types

### AppImage
- Universal Linux package that runs on most distributions
- No installation required
- Includes all dependencies
- Best for distribution-agnostic deployment

### Debian Package (.deb)
- For Debian-based distributions (Ubuntu, Debian, Mint, etc.)
- Integrates with system package manager
- Automatic dependency resolution
- Updates through apt

### RPM Package (.rpm)
- For Red Hat-based distributions (Fedora, RHEL, CentOS, openSUSE)
- Integrates with system package manager
- Automatic dependency resolution
- Updates through dnf/yum

### Snap Package
- Universal Linux package with sandboxing
- Auto-updates
- Available through Snap Store
- Requires snapd installed

## Installation

### AppImage
```bash
chmod +x espressoFlow-*.AppImage
./espressoFlow-*.AppImage
```

### Debian/Ubuntu
```bash
sudo dpkg -i espressoFlow-*.deb
# If dependencies are missing:
sudo apt-get install -f
```

### Fedora/RHEL
```bash
sudo dnf install espressoFlow-*.rpm
# Or:
sudo rpm -i espressoFlow-*.rpm
```

### Snap
```bash
# From local file:
sudo snap install espressoFlow-*.snap --dangerous
# From Snap Store (when published):
sudo snap install espressoflow
```

## Troubleshooting

### Native Module Issues

If you encounter issues with native modules:

1. Clear npm cache:
   ```bash
   npm cache clean --force
   ```

2. Remove and reinstall node_modules:
   ```bash
   rm -rf node_modules
   npm install
   ```

3. Manually rebuild specific modules:
   ```bash
   npx electron-rebuild -f -w serialport
   ```

### Serial Port Permissions

For USB/serial port access:
```bash
sudo usermod -a -G dialout $USER
# Log out and back in for changes to take effect
```

### Wayland Issues

If running on Wayland and experiencing issues:
```bash
# Run with XWayland:
GDK_BACKEND=x11 ./espressoFlow-*.AppImage

# Or enable Ozone platform:
./espressoFlow-*.AppImage --enable-features=UseOzonePlatform --ozone-platform=wayland
```

### Missing Libraries

Check for missing libraries:
```bash
ldd espressoFlow | grep "not found"
```

## Cross-Platform Building

### Building for ARM64

Use Docker for cross-platform builds:
```bash
docker build -f Dockerfile.arm64 -t espressoflow:arm64 .
```

### GitHub Actions

The project includes GitHub Actions workflows for automated Linux builds.
See `.github/workflows/build-linux.yml` for details.

## Development

### Running in Development Mode
```bash
# Terminal 1: Start React dev server
npm start

# Terminal 2: Start Electron
npm run electron-dev
```

### Debugging Native Modules
```bash
# Enable verbose logging
export DEBUG=serialport*
npm run electron-dev
```

## Additional Resources

- [Electron Builder Documentation](https://www.electron.build/)
- [Linux Desktop Entry Specification](https://specifications.freedesktop.org/desktop-entry-spec/latest/)
- [AppImage Documentation](https://appimage.org/)
- [Snapcraft Documentation](https://snapcraft.io/docs)