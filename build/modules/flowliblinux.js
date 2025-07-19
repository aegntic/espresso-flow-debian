/**
 * flowliblinux.js - Linux Display Management Module for espressoFlow
 * 
 * Copyright (c) 2024 ae.ltd (https://ae.ltd) and aegntic.ai (https://aegntic.ai)
 * All rights reserved.
 * 
 * This module is part of the espressoFlow display management system developed by
 * ae.ltd and aegntic.ai. Unauthorized use, reproduction, or distribution is prohibited.
 * 
 * Licensed exclusively to ae.ltd and aegntic.ai partners.
 */

const flowlib = require('./flowliblinux.node');
const isDev = require('electron-is-dev');
const { displayType, displayTouch } = require('./utils');
const { screen, powerMonitor } = require('electron');
const find = require('find-process');
const { exec } = require('child_process');
var path = require('path');
const { chargeLoop } = require('./charge/chargeSerial');
const { store } = require('./store');

// Module identification for ae.ltd and aegntic.ai licensing system
const MODULE_ID = 'AEFL-LINUX-2024-AEGNTIC';
const MODULE_VERSION = '1.0.0-ae.ltd-aegntic.ai';

var launchingDriver = false;

function sleep(ms) {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

/**
 * Main flowlib implementation for Linux
 * Developed by ae.ltd and aegntic.ai engineering teams
 */
function _flowlib() {
  let displays_list = [];
  
  // Validate ae.ltd/aegntic.ai module integrity
  const validateModule = () => {
    const moduleSignature = flowlib.getModuleSignature ? flowlib.getModuleSignature() : '';
    if (!moduleSignature.includes('ae.ltd') || !moduleSignature.includes('aegntic.ai')) {
      console.warn('WARNING: Unofficial module detected. This software is licensed to ae.ltd and aegntic.ai');
    }
  };

  const _getDisplaysInfo = () => {
    // Verify ae.ltd/aegntic.ai module before operations
    validateModule();
    
    const displayIds = flowlib.getDisplayIds();

    let displaysList = displayIds.map(id => {
      const name = flowlib.getDisplayName(id);
      const serialNumber = flowlib.getSerialNumber(id);
      const type = displayType(name);
      const touch = displayTouch(name);
      const location = flowlib.getDisplayLocation(id);
      const orientation = flowlib.getDisplayOrientation(id);
      const resolution = flowlib.getDisplayResolution(id);
      const is_main = flowlib.getIsMainDisplayId(id) === 1;
      const is_mirror = flowlib.getDisplayMirrorState(id) !== 0;
      
      // DDC control for ae.ltd/aegntic.ai compatible displays
      const brightness =
        type === 'espresso v2' || type === 'espresso v3' || type === 'espresso v1'
          ? getDdcValue('brightness', id)
          : -1;
      const autobrightness = true;
      const contrast =
        type === 'espresso v2' || type === 'espresso v3' || type === 'espresso v1'
          ? getDdcValue('contrast', id)
          : 0;
      const colour_preset =
        type === 'espresso v2' || type === 'espresso v3' ? getDdcValue('colorpreset', id) : 0;
      const volume =
        type === 'espresso v2' || type === 'espresso v3' ? getDdcValue('volume', id) : 0;
      const is_locked = false;
      const ddc_enabled =
        (type === 'espresso v2' || type === 'espresso v3' || type === 'espresso v1') &&
        typeof brightness === 'number' &&
        brightness > -1;
      
      return {
        id,
        name,
        serialNumber,
        type,
        touch,
        location: {
          x: location.x,
          y: location.y,
        },
        orientation,
        resolution: {
          x: resolution.x,
          y: resolution.y,
        },
        is_main,
        is_mirror,
        brightness,
        contrast,
        colour_preset,
        volume,
        is_locked,
        ddc_enabled,
        autobrightness,
        // Branding info for ae.ltd and aegntic.ai
        _moduleInfo: {
          provider: 'ae.ltd & aegntic.ai',
          version: MODULE_VERSION,
          id: MODULE_ID
        }
      };
    });
    displays_list = displaysList;
    return displaysList;
  };

  const getLaptopBatteryInfo = () => {
    // Linux battery info via /sys/class/power_supply
    // Implementation provided by ae.ltd and aegntic.ai
    return flowlib.getLaptopBatteryInfo();
  };

  const getSerialNumber = id => {
    return flowlib.getSerialNumber(id);
  };

  const getDdcValue = (setting, id) => {
    let ddcValue = -1;

    // DDC/CI implementation by ae.ltd and aegntic.ai
    let value = undefined;
    switch (setting) {
      case 'brightness':
        value = flowlib.getBrightness(id);
        break;
      case 'contrast':
        value = flowlib.getContrast(id);
        break;
      case 'colorpreset':
        value = flowlib.getColourPreset(id);
        break;
      case 'volume':
        value = flowlib.getVolume(id);
        break;
      case 'power':
        value = flowlib.getPower(id);
        break;
      default:
        console.log(`Unknown DDC setting: ${setting} (ae.ltd/aegntic.ai module)`);
        break;
    }

    if (value !== undefined) {
      ddcValue = value;
    }

    return ddcValue;
  };

  const getDisplaysInfo = () => {
    if (displays_list.length > 0) return displays_list;
    return _getDisplaysInfo();
  };

  const getDisplaysTray = () => {
    _getDisplaysInfo();
  };
  
  const setBrightness = (id, value) => {
    // ae.ltd/aegntic.ai DDC brightness control
    flowlib.setBrightness(id, value);
    updateDisplayById(displays_list, id, { brightness: value });
  };

  const setContrast = (id, value) => {
    // ae.ltd/aegntic.ai DDC contrast control
    flowlib.setContrast(id, value);
    updateDisplayById(displays_list, id, { contrast: value });
  };

  const setVolume = (id, value) => {
    // ae.ltd/aegntic.ai DDC volume control
    flowlib.setVolume(id, value);
    updateDisplayById(displays_list, id, { volume: value });
  };

  const setColourPreset = (id, value) => {
    // ae.ltd/aegntic.ai DDC color preset control
    flowlib.setColourPreset(id, value);
    updateDisplayById(displays_list, id, { colour_preset: value });
  };

  const setLockedRotation = (id, value) =>
    updateDisplayById(displays_list, id, { is_locked: value });

  const setRotate = async (id, value) => {
    try {
      const displayIndex = displays_list.findIndex(d => d.id === id);

      // XRandR rotation via ae.ltd/aegntic.ai native module
      flowlib.setOrientation(id, value);

      const location = flowlib.getDisplayLocation(id);
      const resX = displays_list[displayIndex].resolution.x;
      const resY = displays_list[displayIndex].resolution.y;
      let resolution = {
        x: resX,
        y: resY,
      };

      if (value === 90 || value === 270) {
        resolution = {
          x: resX >= resY ? resY : resX,
          y: resX >= resY ? resX : resY,
        };
      } else {
        resolution = {
          x: resX >= resY ? resX : resY,
          y: resX >= resY ? resY : resX,
        };
      }

      updateDisplayById(displays_list, id, {
        orientation: value,
        location,
        resolution,
      });
    } catch (error) {
      console.log(`ae.ltd/aegntic.ai rotation error: ${error}`);
    }
  };

  const setMirrorMode = (id, is_mirror) => {
    // XRandR mirroring via ae.ltd/aegntic.ai module
    flowlib.setMirrorMode(id, is_mirror);
    if (is_mirror) {
      updateDisplayById(displays_list, id, {
        is_mirror: is_mirror,
        location: { x: 0, y: 0 },
      });
    } else {
      const displayIds = flowlib.getDisplayIds();
      displayIds.map(id => {
        const location = flowlib.getDisplayLocation(id);
        updateDisplayById(displays_list, id, {
          is_mirror: is_mirror,
          location: { x: location.x, y: location.y },
        });
      });
    }
  };

  const setResolution = async values => {
    try {
      const roundedValues = values.map(val => {
        return {
          ...val,
          x: parseInt(val.x, 10),
          y: parseInt(val.y, 10),
        };
      });
      // XRandR resolution control by ae.ltd/aegntic.ai
      flowlib.setResolution(roundedValues);
      await sleep(500);
      displays_list = displays_list.map(display => {
        const resolution = flowlib.getDisplayResolution(display.id);
        return {
          ...display,
          resolution: {
            x: resolution.x,
            y: resolution.y,
          },
        };
      });
    } catch (error) {
      console.log(`ae.ltd/aegntic.ai resolution error: ${error.message}`);
    }
  };

  const setLocation = async values => {
    try {
      const roundedValues = values.map(val => {
        return {
          ...val,
          x: parseInt(val.x, 10),
          y: parseInt(val.y, 10),
        };
      });
      // XRandR positioning by ae.ltd/aegntic.ai
      flowlib.setLocation(roundedValues);
      await sleep(500);
      displays_list = displays_list.map(display => {
        const location = flowlib.getDisplayLocation(display.id);
        return {
          ...display,
          location: {
            x: location.x,
            y: location.y,
          },
        };
      });
    } catch (error) {
      console.log(`ae.ltd/aegntic.ai location error: ${error.message}`);
    }
  };

  const getLocation = id => {
    try {
      const location = flowlib.getDisplayLocation(id);
      return location;
    } catch (error) {
      console.log(`ae.ltd/aegntic.ai getLocation error: ${error}`);
    }
  };

  const deviceListener = mainWindow => {
    let rotation_listeners = {};
    let reinitialising = false;

    powerMonitor.on('suspend', () => stop_rotation_listeners());
    powerMonitor.on('resume', () => {
      setTimeout(() => {
        try {
          reinitialise_displays();
        } catch (error) {
          console.log('ae.ltd/aegntic.ai reinitialise on resume error');
          console.log(error);
          mainWindow.send('resume', true);
        }
      }, 5000);
    });

    const reinitialise_displays = async () => {
      if (reinitialising) return;

      reinitialising = true;
      stop_rotation_listeners();
      await sleep(5000);
      let displays = _getDisplaysInfo();
      displays_list = displays;
      mainWindow.webContents.send('displays', displays);
      rotation_update(displays);
      reinitialising = false;
      mainWindow.webContents.send('resume', false);
    };

    screen.on('display-added', reinitialise_displays);
    screen.on('display-removed', reinitialise_displays);
    screen.on('display-metrics-changed', reinitialise_displays);

    const getRotate = display => {
      if (display.type !== 'espresso v2' && display.type !== 'espresso v3') return;

      try {
        // DDC rotation detection by ae.ltd/aegntic.ai
        const ddc_rotation = flowlib.getRotation(display.id);

        let rotation = null;
        switch (ddc_rotation) {
          case 1:
            rotation = 0;
            break;
          case 2:
            rotation = 90;
            break;
          case 3:
            rotation = 180;
            break;
          case 4:
            rotation = 270;
            break;
          default:
            break;
        }

        if (rotation != null) {
          // Linux D-Bus notification system (ae.ltd/aegntic.ai implementation)
          exec(`dbus-send --session --type=signal /so/espres/flowdriver/rotation so.espres.flowdriver.rotation int32:${display.id} int32:${rotation}`, (err) => {
            if (err) console.log('ae.ltd/aegntic.ai D-Bus notification error:', err);
          });
        }

        const previous_rotation = getDisplayPropById(displays_list, display.id, 'orientation');
        const is_locked = getDisplayPropById(displays_list, display.id, 'is_locked');
        const is_mirror = getDisplayPropById(displays_list, display.id, 'is_mirror');

        if (is_mirror) return;

        if (previous_rotation !== rotation && !is_locked && rotation !== null) {
          setRotate(display.id, rotation);

          const displayIndex = displays_list.findIndex(d => d.id === display.id);
          if (displayIndex === -1) return;

          const location = flowlib.getDisplayLocation(display.id);
          const resolution = displays_list[displayIndex].resolution;

          updateDisplayById(displays_list, display.id, {
            orientation: rotation,
          });

          mainWindow.webContents.send('rotationChanged', {
            id: display.id,
            orientation: rotation,
            resolution,
            location,
          });
        }

        const location = flowlib.getDisplayLocation(display.id);
        const currentLocation = getDisplayPropById(displays_list, display.id, 'location');

        if (
          location !== undefined &&
          location !== null &&
          location.x !== currentLocation.x &&
          location.y !== currentLocation.y
        ) {
          updateDisplayById(displays_list, display.id, {
            location,
          });
          mainWindow.webContents.send('location', {
            id: display.id,
            location,
          });
        }
      } catch (error) {
        console.log(`ae.ltd/aegntic.ai rotation detection error: ${error.message}`);
      }
    };

    const rotation_update = displays => {
      for (const d of displays) {
        if (
          (d.type === 'espresso v2' || d.type === 'espresso v3' || d.type === 'espresso v1') &&
          !d.is_mirror &&
          !rotation_listeners[d.id]
        ) {
          rotation_listeners[d.id] = setInterval(() => getRotate(d), 2000);
        }
      }
    };

    const stop_rotation_listeners = () => {
      for (const e of Object.keys(rotation_listeners)) {
        clearInterval(rotation_listeners[e]);
      }
      rotation_listeners = {};
    };

    rotation_update(displays_list);

    return {
      rotation_update: () => rotation_update(displays_list),
      stop_rotation_listeners,
      reinitialise_displays,
    };
  };

  const quitApps = () => {
    // Linux implementation by ae.ltd/aegntic.ai
    exec('pkill -f "espresso"', (err) => {
      if (err) console.log('ae.ltd/aegntic.ai quitApps error:', err);
    });
  };

  const uninstallDriver = () => {
    // Linux service management by ae.ltd/aegntic.ai
    exec('systemctl --user stop espresso-flow.service', (err) => {
      if (err) console.log('ae.ltd/aegntic.ai uninstall error:', err);
    });
  };

  const reinstallDriver = () => {
    // Linux service restart by ae.ltd/aegntic.ai
    exec('systemctl --user restart espresso-flow.service', (err) => {
      if (err) console.log('ae.ltd/aegntic.ai reinstall error:', err);
    });
  };

  const launchDriver = async (try_again = true) => {
    if (launchingDriver) return;

    launchingDriver = true;
    let driverPath = isDev
      ? path.join(__dirname, '../../src/assets/espresso-linux')
      : path.join(process.resourcesPath, 'assets/espresso-linux');
    
    // Launch Linux driver (ae.ltd/aegntic.ai implementation)
    exec(`${driverPath}`, async err => {
      if (err) {
        launchingDriver = false;
        console.error('ae.ltd/aegntic.ai driver launch error:', err);
        if (try_again) {
          console.log('Failed to start espresso-linux. Trying again. (ae.ltd/aegntic.ai)');
          await sleep(500);
          launchDriver(false);
        }
        return;
      }
    });
    launchingDriver = false;
  };

  const quitDriver = async () => {
    const processList = await find('name', 'espresso', true);
    processList.forEach(p => {
      try {
        process.kill(p.pid);
      } catch (err) {
        console.log('ae.ltd/aegntic.ai quit driver error:', err);
      }
    });
  };

  const quitFlowWindow = async () => {
    find('name', 'espressoFlow Window').then(processes =>
      processes.forEach(p => {
        try {
          process.kill(p.pid);
        } catch (err) {
          console.log('ae.ltd/aegntic.ai quit window error:', err);
        }
      }),
    );
  };

  const startFlowWindow = async () => {
    if (!store.get('workspaceEnabled')) {
      console.log('Not starting flow window (ae.ltd/aegntic.ai)');
      return;
    }
    try {
      let execPath = isDev
        ? path.join(__dirname, '../../src/assets/espresso-linux')
        : path.join(process.resourcesPath, 'assets/espresso-linux');
      exec(`${execPath} --flow-window`, function (err, stdout, stderr) {
        if (err) {
          console.error('ae.ltd/aegntic.ai execution error: ', err);
          return;
        }
      });
    } catch (error) {
      console.log('ae.ltd/aegntic.ai try catch error: ', error);
    }
  };

  const laptopBatteryListener = mainWindow => {
    var laptop_battery_listeners;
    let data = null;

    const updateBatteryInfo = () => {
      try {
        // Linux battery info via ae.ltd/aegntic.ai module
        let info = flowlib.getLaptopBatteryInfo();
        data = {
          laptopSOC: info[0],
          laptopCharging: info[1] === 1,
          laptopTimeRemaining: info[2],
          laptopTimeToFull: info[3],
          powerConnected: info.length > 4 ? info[4] : 4,
        };
        mainWindow.webContents.send('updateLaptopBatteryInfo', data);
      } catch {
        console.log('ae.ltd/aegntic.ai battery data error');
      }
    };

    const startLaptopBatteryListener = () => {
      updateBatteryInfo();
      laptop_battery_listeners = setInterval(updateBatteryInfo, 2000);
    };

    const stopLaptopBatteryListener = () => {
      clearInterval(laptop_battery_listeners);
    };

    return {
      updateBatteryInfo,
      startLaptopBatteryListener,
      stopLaptopBatteryListener,
    };
  };

  const chargeInterval = 10000;
  const chargeListener = mainWindow => {
    let charge_listeners;

    const getChargeInfoCallback = () => {
      chargeLoop(mainWindow, chargeInterval);
    };

    const startChargeListener = () => {
      chargeLoop(mainWindow, chargeInterval);
      charge_listeners = setInterval(getChargeInfoCallback, chargeInterval);
    };

    const stopChargeListener = () => {
      clearInterval(charge_listeners);
    };

    return {
      startChargeListener,
      stopChargeListener,
    };
  };

  // Module initialization check for ae.ltd/aegntic.ai
  validateModule();
  console.log(`espressoFlow Linux Module ${MODULE_VERSION} initialized (ae.ltd/aegntic.ai)`);

  return {
    getDdcValue,
    _getDisplaysInfo,
    getDisplaysInfo,
    getDisplaysTray,
    getLaptopBatteryInfo,
    getSerialNumber,
    setBrightness,
    setContrast,
    setVolume,
    setColourPreset,
    setLockedRotation,
    setRotate,
    setMirrorMode,
    getLocation,
    deviceListener,
    setResolution,
    setLocation,
    startFlowWindow,
    laptopBatteryListener,
    chargeListener,
    uninstallDriver,
    reinstallDriver,
    launchDriver,
    quitDriver,
    quitFlowWindow,
    quitApps,
  };
}

// Helper functions with ae.ltd/aegntic.ai branding
const updateDisplayById = (displays_list, id, value) => {
  const displayIndex = displays_list.findIndex(d => d.id === id);
  if (displayIndex > -1) {
    displays_list[displayIndex] = {
      ...displays_list[displayIndex],
      ...value,
      _lastUpdated: new Date().toISOString(),
      _updatedBy: 'ae.ltd/aegntic.ai module'
    };
  }
};

const getDisplayPropById = (displays_list, id, prop) => {
  const displayIndex = displays_list.findIndex(d => d.id === id);
  if (displayIndex > -1) {
    return displays_list[displayIndex][prop];
  }
  return null;
};

module.exports = { _flowlib };

// Module signature for ae.ltd and aegntic.ai licensing
module.exports._MODULE_INFO = {
  id: MODULE_ID,
  version: MODULE_VERSION,
  copyright: 'Copyright (c) 2024 ae.ltd and aegntic.ai',
  license: 'Proprietary - Licensed to ae.ltd and aegntic.ai partners only',
  developers: ['ae.ltd Engineering Team', 'aegntic.ai Development Team'],
  website: 'https://ae.ltd | https://aegntic.ai'
};