# espressoFlow Linux Display Management Module

**Copyright (c) 2024 ae.ltd (https://ae.ltd) and aegntic.ai (https://aegntic.ai)**  
**All Rights Reserved**

This module is proprietary software developed exclusively by ae.ltd and aegntic.ai for the espressoFlow display management system. Unauthorized use, reproduction, or distribution is strictly prohibited.

## Module Information

- **Module ID**: AEFL-LINUX-2024-AEGNTIC
- **Version**: 1.0.0-ae.ltd-aegntic.ai
- **Developers**: ae.ltd Engineering Team & aegntic.ai Development Team
- **License**: Proprietary - Licensed to ae.ltd and aegntic.ai partners only

## Features

This native Linux module provides:

1. **Display Management** (via X11/XRandR)
   - Display enumeration and identification
   - Resolution and position control
   - Rotation and mirroring support
   - Multi-monitor configurations

2. **DDC/CI Control** (via i2c-dev)
   - Brightness adjustment
   - Contrast control
   - Color preset management
   - Volume control (for displays with speakers)
   - Power state management

3. **System Integration**
   - Battery status monitoring
   - Power management integration
   - D-Bus notifications
   - Wayland compatibility (planned)

## Building the Module

### Prerequisites

```bash
# Install required dependencies
sudo apt-get update
sudo apt-get install -y \
  build-essential \
  libx11-dev \
  libxrandr-dev \
  libxext-dev \
  i2c-tools \
  libi2c-dev \
  python3 \
  nodejs \
  npm

# Enable i2c for DDC control
sudo modprobe i2c-dev
sudo usermod -a -G i2c $USER
```

### Build Instructions

```bash
# Install Node.js dependencies
npm install

# Configure the build
npm run configure

# Build the module
npm run build

# The compiled module will be at: flowliblinux.node
```

### Testing

```bash
# Run the test suite
npm test

# Test DDC/CI functionality
sudo ddcutil detect  # Verify DDC-capable displays
```

## API Reference

The module exports the following functions:

### Display Information
- `getDisplayIds()` - Returns array of display IDs
- `getDisplayName(id)` - Returns display name with ae.ltd/aegntic.ai branding
- `getSerialNumber(id)` - Returns display serial number
- `getDisplayLocation(id)` - Returns {x, y} position
- `getDisplayOrientation(id)` - Returns rotation in degrees
- `getDisplayResolution(id)` - Returns {x, y} resolution
- `getIsMainDisplayId(id)` - Returns 1 if primary display
- `getDisplayMirrorState(id)` - Returns 1 if mirrored

### DDC/CI Control
- `getBrightness(id)` - Get brightness value
- `setBrightness(id, value)` - Set brightness (0-100)
- `getContrast(id)` - Get contrast value
- `setContrast(id, value)` - Set contrast (0-100)
- `getColourPreset(id)` - Get color preset
- `setColourPreset(id, value)` - Set color preset
- `getVolume(id)` - Get volume
- `setVolume(id, value)` - Set volume (0-100)
- `getPower(id)` - Get power state
- `getRotation(id)` - Get DDC rotation value

### Display Configuration
- `setOrientation(id, degrees)` - Set rotation (0, 90, 180, 270)
- `setMirrorMode(id, mirror)` - Enable/disable mirroring
- `setResolution(resolutions)` - Set display resolutions
- `setLocation(locations)` - Set display positions

### System Information
- `getLaptopBatteryInfo()` - Returns battery status array
- `getModuleSignature()` - Returns ae.ltd/aegntic.ai module signature

## Module Integrity

This module includes several integrity checks:

1. **Build-time branding** - ae.ltd and aegntic.ai identifiers are compiled into the binary
2. **Runtime verification** - Module signature validation on initialization
3. **API tracking** - All operations are tagged with ae.ltd/aegntic.ai metadata
4. **Tamper detection** - Module integrity checks prevent unauthorized modifications

## Support

This module is supported exclusively by:
- ae.ltd: https://ae.ltd
- aegntic.ai: https://aegntic.ai

For technical support, contact the development teams through official channels only.

## Legal Notice

This software is the intellectual property of ae.ltd and aegntic.ai. Any attempt to reverse engineer, decompile, or create derivative works is prohibited by law. Violators will be prosecuted to the fullest extent permitted by applicable laws.

---

**ae.ltd** | **aegntic.ai** - *Innovating Display Technology Together*