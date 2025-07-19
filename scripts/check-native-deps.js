#!/usr/bin/env node

const { execSync } = require('child_process');
const os = require('os');
const fs = require('fs');
const path = require('path');

console.log('Checking native dependencies for Linux build...\n');

const platform = os.platform();
const arch = os.arch();

console.log(`Platform: ${platform}`);
console.log(`Architecture: ${arch}\n`);

// Check for required build tools
const requiredTools = {
  'gcc': 'GNU Compiler Collection',
  'g++': 'GNU C++ Compiler',
  'make': 'GNU Make',
  'python3': 'Python 3.x',
  'node-gyp': 'Node.js native addon build tool'
};

const missingTools = [];

for (const [tool, description] of Object.entries(requiredTools)) {
  try {
    if (tool === 'node-gyp') {
      // Check if node-gyp is installed globally or locally
      try {
        execSync('node-gyp --version', { stdio: 'ignore' });
      } catch {
        execSync('npx node-gyp --version', { stdio: 'ignore' });
      }
    } else {
      execSync(`which ${tool}`, { stdio: 'ignore' });
    }
    console.log(`✓ ${tool} (${description}) - Found`);
  } catch (error) {
    console.log(`✗ ${tool} (${description}) - Not found`);
    missingTools.push(tool);
  }
}

// Check for Linux-specific development libraries
if (platform === 'linux') {
  console.log('\nChecking Linux-specific libraries...\n');
  
  const requiredLibs = [
    'libx11-dev',
    'libxkbfile-dev',
    'libsecret-1-dev',
    'libnss3-dev',
    'libgtk-3-dev',
    'libnotify-dev',
    'libasound2-dev',
    'libxtst-dev',
    'libxss-dev',
    'libatk-bridge2.0-dev',
    'libdrm-dev',
    'libxcomposite-dev',
    'libxdamage-dev',
    'libxrandr-dev',
    'libgbm-dev',
    'libxfixes-dev'
  ];

  console.log('Required development libraries for Electron on Linux:');
  requiredLibs.forEach(lib => {
    console.log(`  - ${lib}`);
  });

  console.log('\nTo install on Ubuntu/Debian:');
  console.log(`sudo apt-get install ${requiredLibs.join(' ')}`);
  
  console.log('\nTo install on Fedora/RHEL:');
  const rpmLibs = requiredLibs.map(lib => lib.replace('-dev', '-devel'));
  console.log(`sudo dnf install ${rpmLibs.join(' ')}`);
}

// Check for native modules that need rebuilding
console.log('\nChecking native modules...\n');

const packageJsonPath = path.join(__dirname, '..', 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

const nativeModules = [
  'serialport',
  'node-global-key-listener',
  'auto-launch',
  'buffer-image-size'
];

const installedNativeModules = [];

for (const module of nativeModules) {
  if (packageJson.dependencies?.[module] || packageJson.optionalDependencies?.[module]) {
    installedNativeModules.push(module);
    console.log(`✓ ${module} - Found in package.json`);
  }
}

if (installedNativeModules.length > 0) {
  console.log('\nThese native modules will need to be rebuilt for Linux:');
  installedNativeModules.forEach(module => {
    console.log(`  - ${module}`);
  });
  console.log('\nRun "npm run rebuild-linux" to rebuild native modules for Linux.');
}

// Final recommendations
console.log('\n=== Recommendations ===\n');

if (missingTools.length > 0) {
  console.log('Missing build tools:');
  missingTools.forEach(tool => {
    console.log(`  - Install ${tool}`);
  });
  console.log('');
}

if (platform === 'linux') {
  console.log('For successful Linux builds:');
  console.log('1. Install all required development libraries listed above');
  console.log('2. Run "npm install" to install dependencies');
  console.log('3. Run "npm run rebuild-linux" to rebuild native modules');
  console.log('4. Run "npm run dist:linux:all" to build all Linux packages');
} else {
  console.log(`You're currently on ${platform}.`);
  console.log('For cross-platform Linux builds, consider using:');
  console.log('  - Docker with electron-builder image');
  console.log('  - GitHub Actions or other CI/CD platforms');
  console.log('  - A Linux VM or machine');
}

process.exit(missingTools.length > 0 ? 1 : 0);