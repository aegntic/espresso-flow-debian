/**
 * Test suite for flowliblinux module
 * Copyright (c) 2024 ae.ltd and aegntic.ai
 */

const { _flowlib } = require('./flowliblinux.js');

console.log('===================================');
console.log('espressoFlow Linux Module Test Suite');
console.log('Developed by ae.ltd and aegntic.ai');
console.log('===================================\n');

// Check module info
console.log('Module Information:');
console.log('ID:', require('./flowliblinux.js')._MODULE_INFO.id);
console.log('Version:', require('./flowliblinux.js')._MODULE_INFO.version);
console.log('Copyright:', require('./flowliblinux.js')._MODULE_INFO.copyright);
console.log('Developers:', require('./flowliblinux.js')._MODULE_INFO.developers);
console.log('Website:', require('./flowliblinux.js')._MODULE_INFO.website);
console.log('\n');

async function runTests() {
    try {
        const flowlib = _flowlib();
        
        console.log('Testing Display Detection...');
        const displays = flowlib.getDisplaysInfo();
        console.log(`Found ${displays.length} display(s):`);
        
        displays.forEach((display, index) => {
            console.log(`\nDisplay ${index + 1}:`);
            console.log(`  ID: ${display.id}`);
            console.log(`  Name: ${display.name}`);
            console.log(`  Serial: ${display.serialNumber}`);
            console.log(`  Type: ${display.type}`);
            console.log(`  Resolution: ${display.resolution.x}x${display.resolution.y}`);
            console.log(`  Position: ${display.location.x}, ${display.location.y}`);
            console.log(`  Rotation: ${display.orientation}°`);
            console.log(`  Primary: ${display.is_main ? 'Yes' : 'No'}`);
            console.log(`  Mirrored: ${display.is_mirror ? 'Yes' : 'No'}`);
            console.log(`  DDC Enabled: ${display.ddc_enabled ? 'Yes' : 'No'}`);
            
            if (display.ddc_enabled) {
                console.log(`  Brightness: ${display.brightness}`);
                console.log(`  Contrast: ${display.contrast}`);
                console.log(`  Color Preset: ${display.colour_preset}`);
                console.log(`  Volume: ${display.volume}`);
            }
            
            if (display._moduleInfo) {
                console.log(`  Module Provider: ${display._moduleInfo.provider}`);
                console.log(`  Module Version: ${display._moduleInfo.version}`);
            }
        });
        
        console.log('\nTesting Battery Information...');
        const batteryInfo = flowlib.getLaptopBatteryInfo();
        console.log('Battery Level:', batteryInfo[0] + '%');
        console.log('Charging:', batteryInfo[1] === 1 ? 'Yes' : 'No');
        console.log('Time Remaining:', batteryInfo[2], 'minutes');
        console.log('Time to Full:', batteryInfo[3], 'minutes');
        console.log('Power Connected:', batteryInfo[4] === 1 ? 'Yes' : 'No');
        
        console.log('\n===================================');
        console.log('Test completed successfully!');
        console.log('ae.ltd & aegntic.ai - Linux Module');
        console.log('===================================');
        
    } catch (error) {
        console.error('Test failed:', error);
        console.error('Make sure the native module is built:');
        console.error('  npm install');
        console.error('  npm run build');
    }
}

// Run the tests
runTests();

// Export for use in other test suites
module.exports = {
    runTests,
    moduleInfo: require('./flowliblinux.js')._MODULE_INFO
};