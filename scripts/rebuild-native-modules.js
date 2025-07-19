#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

console.log('Native Module Rebuild Script for Linux\n');

const electronVersion = require('../package.json').devDependencies.electron;
const platform = os.platform();
const arch = os.arch();

console.log(`Electron version: ${electronVersion}`);
console.log(`Platform: ${platform}`);
console.log(`Architecture: ${arch}\n`);

// Native modules that need rebuilding
const nativeModules = [
  'serialport',
  '@serialport/bindings',
  'node-global-key-listener',
  'auto-launch',
  'buffer-image-size'
];

// Function to check if module is installed
function isModuleInstalled(moduleName) {
  try {
    const modulePath = path.join(__dirname, '..', 'node_modules', moduleName);
    return fs.existsSync(modulePath);
  } catch {
    return false;
  }
}

// Function to rebuild a module
function rebuildModule(moduleName) {
  console.log(`Rebuilding ${moduleName}...`);
  try {
    execSync(
      `npx electron-rebuild -f -w ${moduleName} -a ${arch}`,
      { 
        stdio: 'inherit',
        cwd: path.join(__dirname, '..')
      }
    );
    console.log(`✓ ${moduleName} rebuilt successfully\n`);
    return true;
  } catch (error) {
    console.error(`✗ Failed to rebuild ${moduleName}`);
    console.error(error.message);
    return false;
  }
}

// Main rebuild process
async function main() {
  const installedModules = nativeModules.filter(isModuleInstalled);
  
  if (installedModules.length === 0) {
    console.log('No native modules found to rebuild.');
    return;
  }
  
  console.log('Found native modules to rebuild:');
  installedModules.forEach(module => console.log(`  - ${module}`));
  console.log('');
  
  // Set environment variables for Linux build
  if (platform === 'linux') {
    process.env.npm_config_target = electronVersion.replace('^', '');
    process.env.npm_config_arch = arch;
    process.env.npm_config_target_arch = arch;
    process.env.npm_config_disturl = 'https://electronjs.org/headers';
    process.env.npm_config_runtime = 'electron';
    process.env.npm_config_build_from_source = 'true';
    
    console.log('Linux-specific build environment configured.\n');
  }
  
  // Rebuild all modules
  console.log('Starting rebuild process...\n');
  
  const results = [];
  for (const module of installedModules) {
    const success = rebuildModule(module);
    results.push({ module, success });
  }
  
  // Summary
  console.log('\n=== Rebuild Summary ===\n');
  
  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);
  
  if (successful.length > 0) {
    console.log('Successfully rebuilt:');
    successful.forEach(r => console.log(`  ✓ ${r.module}`));
  }
  
  if (failed.length > 0) {
    console.log('\nFailed to rebuild:');
    failed.forEach(r => console.log(`  ✗ ${r.module}`));
    
    console.log('\nTroubleshooting tips:');
    console.log('1. Ensure all build dependencies are installed:');
    console.log('   sudo apt-get install build-essential python3');
    console.log('2. Clear npm cache: npm cache clean --force');
    console.log('3. Remove node_modules and reinstall: rm -rf node_modules && npm install');
    console.log('4. Check specific module documentation for Linux requirements');
    
    process.exit(1);
  }
  
  console.log('\nAll native modules rebuilt successfully!');
  
  // Additional checks for Linux
  if (platform === 'linux') {
    console.log('\nLinux-specific notes:');
    console.log('- Ensure you have the required system libraries installed');
    console.log('- If using serialport, you may need to add your user to the dialout group:');
    console.log('  sudo usermod -a -G dialout $USER');
    console.log('- Log out and back in for group changes to take effect');
  }
}

// Run the rebuild
main().catch(error => {
  console.error('Rebuild script failed:', error);
  process.exit(1);
});