#!/usr/bin/env node

const os = require('os');
const fs = require('fs');
const { execSync } = require('child_process');

function getLinuxDistro() {
  try {
    if (fs.existsSync('/etc/os-release')) {
      const osRelease = fs.readFileSync('/etc/os-release', 'utf8');
      const lines = osRelease.split('\n');
      const distroInfo = {};
      
      lines.forEach(line => {
        const [key, value] = line.split('=');
        if (key && value) {
          distroInfo[key] = value.replace(/"/g, '');
        }
      });
      
      return {
        name: distroInfo.NAME || 'Unknown',
        version: distroInfo.VERSION || 'Unknown',
        id: distroInfo.ID || 'unknown',
        id_like: distroInfo.ID_LIKE || '',
        pretty_name: distroInfo.PRETTY_NAME || 'Unknown Linux'
      };
    }
  } catch (error) {
    console.error('Error reading /etc/os-release:', error);
  }
  
  return {
    name: 'Unknown Linux',
    version: 'Unknown',
    id: 'unknown',
    id_like: '',
    pretty_name: 'Unknown Linux Distribution'
  };
}

function getDesktopEnvironment() {
  const de = process.env.XDG_CURRENT_DESKTOP || 
             process.env.DESKTOP_SESSION || 
             process.env.XDG_SESSION_DESKTOP || 
             'Unknown';
  
  return de;
}

function getDisplayServer() {
  try {
    // Check for Wayland
    if (process.env.WAYLAND_DISPLAY) {
      return 'Wayland';
    }
    
    // Check for X11
    if (process.env.DISPLAY) {
      return 'X11';
    }
    
    // Try to detect using loginctl
    try {
      const session = execSync('loginctl show-session $(loginctl | grep $(whoami) | awk \'{print $1}\') -p Type', 
                              { encoding: 'utf8' }).trim();
      if (session.includes('wayland')) {
        return 'Wayland';
      } else if (session.includes('x11')) {
        return 'X11';
      }
    } catch {}
  } catch (error) {
    console.error('Error detecting display server:', error);
  }
  
  return 'Unknown';
}

function getSystemInfo() {
  const platform = os.platform();
  
  if (platform !== 'linux') {
    return {
      platform,
      message: 'This script is designed for Linux systems only.'
    };
  }
  
  const distro = getLinuxDistro();
  const desktop = getDesktopEnvironment();
  const display = getDisplayServer();
  
  return {
    platform: 'linux',
    hostname: os.hostname(),
    arch: os.arch(),
    kernel: os.release(),
    distro: distro,
    desktop_environment: desktop,
    display_server: display,
    memory: {
      total: Math.round(os.totalmem() / 1024 / 1024 / 1024) + ' GB',
      free: Math.round(os.freemem() / 1024 / 1024 / 1024) + ' GB'
    },
    cpu: {
      model: os.cpus()[0].model,
      cores: os.cpus().length
    }
  };
}

// Export functions for use in other scripts
module.exports = {
  getLinuxDistro,
  getDesktopEnvironment,
  getDisplayServer,
  getSystemInfo
};

// If run directly, output system information
if (require.main === module) {
  const info = getSystemInfo();
  console.log('Linux System Information:');
  console.log(JSON.stringify(info, null, 2));
  
  // Additional recommendations based on display server
  if (info.display_server === 'Wayland') {
    console.log('\n⚠️  Wayland detected. Note:');
    console.log('  - Some Electron features may require XWayland');
    console.log('  - Screen capture may need additional permissions');
    console.log('  - Consider running with --enable-features=UseOzonePlatform --ozone-platform=wayland');
  }
}