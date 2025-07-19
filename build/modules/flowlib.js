const { app, ipcMain, powerMonitor, systemPreferences } = require('electron');
const { store } = require('./store.js');
const os = require('os');
const { ChargeInterface, XORChecksum, checkPortOpen, SendData } = require('./charge/chargeSerial');
const chargeCMD = require('./charge/chargeCommands');
const cobs = require('cobs');
const util = require('util');
const exec = util.promisify(require('child_process').exec);

var listenerFlag = false;

const os_version = os.version();
const os_type = os.type();
const os_release = os.release();
const os_platform = os.platform();
const app_version = app.getVersion();

async function sleep(ms) {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

async function syncShortcuts() {
  await sleep(5000);
  if (os.platform() === 'darwin') {
    systemPreferences.postNotification(
      'com.espresso.flow.FlowWindow.sync',
      {
        method: 'POST',
        shortcuts: store.get('shortcuts'),
      },
      true,
    );
  } else if (os.platform() === 'linux') {
    // Linux shortcut sync would be handled differently
    // For now, just log the action
    console.log('Linux: Syncing shortcuts:', store.get('shortcuts'));
  }
}

const initLib = (store, mainWindow) => {
  try {
    const platform = process.platform;
    const isMac = platform === 'darwin';
    const isWin = platform === 'win32';
    const isLinux = platform === 'linux';
    
    let flowlibPath;
    let ipcPath;
    
    if (isMac) {
      flowlibPath = './flowlibmac';
      ipcPath = './workspace/mac_ipc';
    } else if (isWin) {
      flowlibPath = './flowlibwin';
      ipcPath = './workspace/win_ipc';
    } else if (isLinux) {
      // Linux uses a stub module for now
      flowlibPath = './flowliblinux';
      ipcPath = './workspace/linux_ipc';
    } else {
      throw new Error(`Unsupported platform: ${platform}`);
    }

    let flowlib;
    let initWorkspaceIPC;
    
    try {
      if (isLinux) {
        // Linux doesn't have native flowlib yet, create a stub
        flowlib = require('./flowliblinux')._flowlib();
      } else {
        flowlib = require(flowlibPath)._flowlib();
      }
      const ipcModule = require(ipcPath);
      initWorkspaceIPC = ipcModule.initWorkspaceIPC;
      initWorkspaceIPC(flowlib, mainWindow);
    } catch (error) {
      console.error(`Failed to load platform modules: ${error.message}`);
      // Create minimal stub for unsupported features
      if (isLinux) {
        flowlib = createLinuxStub();
        initWorkspaceIPC = () => {};
      } else {
        throw error;
      }
    }

    let startDeviceListener = () => {};
    let stopDeviceListener = () => {};
    let deviceListener = null;

    let startLaptopBatteryListener = () => {};
    let stopLaptopBatteryListener = () => {};
    let laptopBatteryListener = null;

    let startChargeListener = () => {};
    let stopChargeListener = () => {};
    let chargeListener = null;

    const syncSettings = async (setting, id, value) => {
      try {
        mainWindow.webContents.send('sync', { setting, id, value });
      } catch (error) {
        console.log(error);
      }
    };

    mainWindow.webContents.on('dom-ready', () => {
      if (!flowlib) return;

      let tutorial_check = store.get('releaseTutorial');

      try {
        if (isMac) {
          if (store.get('workspaceEnabled')) {
            flowlib.startFlowWindow();
            syncShortcuts();
          } else {
            flowlib.quitFlowWindow();
          }
          flowlib.launchDriver();
        } else if (isLinux) {
          // Linux-specific initialization
          if (store.get('workspaceEnabled')) {
            console.log('Workspace features not yet available on Linux');
          }
        }
      } catch (e) {
        console.log(e);
      }

      const displays = flowlib.getDisplaysInfo();
      if (deviceListener) return;
      deviceListener = flowlib.deviceListener(mainWindow);

      startDeviceListener = deviceListener.rotation_update;
      stopDeviceListener = deviceListener.stop_rotation_listeners;

      if (!laptopBatteryListener) {
        laptopBatteryListener = flowlib.laptopBatteryListener(mainWindow);
        chargeListener = flowlib.chargeListener(mainWindow);
        startLaptopBatteryListener = laptopBatteryListener.startLaptopBatteryListener;
        stopLaptopBatteryListener = laptopBatteryListener.stopLaptopBatteryListener;
        startChargeListener = chargeListener.startChargeListener;
        stopChargeListener = chargeListener.stopChargeListener;
      }

      mainWindow.webContents.send('displays', displays);
      mainWindow.webContents.send('getTutorial', tutorial_check);
    });

    powerMonitor.on('suspend', () => stopLaptopBatteryListener());

    powerMonitor.on('resume', () => {
      if (listenerFlag) {
        startLaptopBatteryListener();
      }
    });

    ipcMain.handle('laptopBatteryInfoListener', async (event, arg) => {
      if (arg === 'start') {
        listenerFlag = true;
        startLaptopBatteryListener();
      } else {
        listenerFlag = false;
        stopLaptopBatteryListener();
      }
      return true;
    });

    ipcMain.handle('getLaptopBatteryInfo', async (event, arg) => {
      let info = flowlib.getLaptopBatteryInfo();
      let data = {
        laptopSOC: info[0],
        laptopCharging: info[1] === 1,
        laptopTimeRemaining: info[2],
        laptopTimeToFull: info.length > 3 ? info[3] : 0,
        powerConnected: info.length > 4 ? info[4] : 4,
      };
      return data;
    });

    ipcMain.handle('checkPortOpen', () => checkPortOpen());

    ipcMain.handle('swapVoltaPowerRole', async (event, arg) => {
      try {
        let data;
        let dataChecksum;
        if (arg === 'swapToSRC') {
          dataChecksum = XORChecksum(chargeCMD.swapToSRC);
          data = cobs.encode(
            Buffer.concat([Buffer.from(chargeCMD.swapToSRC), Buffer.from([dataChecksum])]),
          );
          data = Buffer.concat([data, Buffer.from([0x00])]);
        } else if (arg === 'swapToSINK') {
          dataChecksum = XORChecksum(chargeCMD.swapToSINK);
          data = cobs.encode(
            Buffer.concat([Buffer.from(chargeCMD.swapToSINK), Buffer.from([dataChecksum])]),
          );
          data = Buffer.concat([data, Buffer.from([0x00])]);
        }

        await SendData(data);

        return true;
      } catch (err) {
        console.error('Error in getVoltaFWVersion IPC handler:', err);
        return { error: 'An error occurred during data retrieval.' };
      }
    });

    ipcMain.on('chargeInfoListener', async (event, arg) => {
      if (arg === 'start') {
        startChargeListener();
      } else {
        stopChargeListener();
      }
    });

    ipcMain.on('chargePageSeen', async (_, value) => {
      store.set('chargePageSeen', value);
    });

    ipcMain.on('jotPageSeen', async (_, value) => {
      store.set('jotPageSeen', value);
    });

    ipcMain.on('jotNotificationSent', async (_, value) => {
      store.set('jotNotificationSent', value);
    });

    ipcMain.handle('getVoltaFWVersion', async (event, arg) => {
      try {
        let dataChecksum = XORChecksum(chargeCMD.getChargeFWVersion);
        let data = cobs.encode(
          Buffer.concat([Buffer.from(chargeCMD.getChargeFWVersion), Buffer.from([dataChecksum])]),
        );
        data = Buffer.concat([data, Buffer.from([0x00])]);
        const receivedData = await ChargeInterface('R', data);
        let receivedDataDec = cobs.decode(receivedData);
        const checksumByte = receivedDataDec[receivedDataDec.length - 2];
        const calculatedChecksum = XORChecksum(
          receivedDataDec.slice(0, receivedDataDec.length - 2),
        );
        if (checksumByte === calculatedChecksum) {
          const versionString = `${receivedDataDec[1]}.${receivedDataDec[2]}.${receivedDataDec[3]}.`;
          console.log('Volta Version: ', versionString);
        } else {
          //console.log("Checksum is invalid.");
          return false;
        }
        return true;
      } catch (err) {
        console.error('Error in getVoltaFWVersion IPC handler:', err);
        return { error: 'An error occurred during data retrieval.' };
      }
    });

    ipcMain.on('getDisplays', () => {
      const displays = flowlib.getDisplaysInfo();
      mainWindow.webContents.send('displays', displays);
    });

    ipcMain.on('resetDisplays', async () => await deviceListener.reinitialise_displays());

    ipcMain.on('setWorkspaceEnabled', (event, arg) => {
      if (!isMac && !isLinux) {
        return;
      }

      store.set('workspaceEnabled', arg);

      if (arg) {
        flowlib
          .startFlowWindow()
          .then(() => {
            syncShortcuts();
          })
          .catch(error => {
            console.error('Error starting flow window:', error);
          });
      } else {
        flowlib
          .quitFlowWindow()
          .then(() => {
            console.log('Flow window quit successfully');
          })
          .catch(error => {
            console.error('Error quitting flow window:', error);
          });
      }
    });

    ipcMain.on('reinitialise', async () => deviceListener?.reinitialise_displays());

    ipcMain.on('setBrightness', (event, arg) => {
      const { id, value } = arg;
      flowlib.setBrightness(id, value);
      syncSettings('brightness', id, value);
    });

    ipcMain.on('setContrast', (event, arg) => {
      const { id, value } = arg;
      flowlib.setContrast(id, value);
    });

    ipcMain.on('setVolume', (event, arg) => {
      const { id, value } = arg;
      flowlib.setVolume(id, value);
    });

    ipcMain.on('setColourPreset', (event, arg) => {
      const { id, value } = arg;
      flowlib.setColourPreset(id, value);
    });

    ipcMain.on('setLockedRotation', (event, arg) => {
      const { id, value } = arg;
      flowlib.setLockedRotation(id, value);
      syncSettings('is_locked', id, value);
    });

    ipcMain.on('setRotate', (event, arg) => {
      const { id, value } = arg;
      flowlib.setRotate(id, value);
      syncSettings('orientation', id, value);
      setTimeout(() => {
        const displays = flowlib.getDisplaysInfo();
        mainWindow.webContents.send('displays', displays);
      }, 500);
    });

    ipcMain.on('setMirrorMode', (event, arg) => {
      const { id, value } = arg;
      flowlib.setMirrorMode(id, value);
    });

    ipcMain.on('openTabletSettings', (event, arg) => {
      if (isWin) {
        flowlib.openTabletSettings();
      } else if (isLinux) {
        // TODO: Implement Linux tablet settings
        console.log('Tablet settings not yet implemented for Linux');
      }
    }),
      ipcMain.on('setLocation', (event, arg) => {
        const { values } = arg;
        flowlib.setLocation(values);
        setTimeout(() => {
          const displays = flowlib.getDisplaysInfo();
          mainWindow.webContents.send('displays', displays);
        }, 500);
      });

    ipcMain.on('setResolution', (event, arg) => {
      const { values } = arg;
      flowlib.setResolution(values);
      setTimeout(() => {
        const displays = flowlib.getDisplaysInfo();
        mainWindow.webContents.send('displays', displays);
      }, 500);
    });

    ipcMain.on('getLocation', (event, arg) => {
      const { id } = arg;
      const location = flowlib.getLocation(id);
      mainWindow.webContents.send('location', { id, location });
    });

    ipcMain.on('setTutorialDone', (event, arg) => {
      store.set('releaseTutorial', {
        version: app.getVersion(),
        completed: arg === true,
      });
    });

    ipcMain.on('setJotOnboardingDone', (_, arg) => {
      store.set('jotOnboardingDone', arg);
    });

    ipcMain.handle('getOnboarding', () => store.get('onboarding'));

    ipcMain.on('setOnboarding', (event, arg) => {
      store.set('onboarding', arg);
    });

    ipcMain.on('setEspressoChargePopupClear', (event, arg) => {
      store.set('espressoChargePopupClear', arg);
    });

    ipcMain.handle('getEspressoChargePopupClear', () => store.get('espressoChargePopupClear'));

    ipcMain.handle('getOSRelease', () => os_release);

    ipcMain.handle('accessoryGranted', async () => {
      if (isMac) {
        try {
          const { stdout, stderr } = await exec('ioreg | grep -c TouchScreen');
          return parseInt(stdout);
        } catch (error) {
          // grep exit code is non-zero on a failed match
          // this causes exec to throw an error
          return 0;
        }
      } else if (isLinux) {
        try {
          // Check for touchscreen devices on Linux
          const { stdout } = await exec('xinput list | grep -i touchscreen | wc -l');
          return parseInt(stdout);
        } catch (error) {
          return 0;
        }
      }
      return 0;
    });

    return {
      startDeviceListener,
      stopDeviceListener,
      startChargeListener,
      stopChargeListener,
      startLaptopBatteryListener,
      stopLaptopBatteryListener,
      quitApps: flowlib.quitApps,
      launchDriver: flowlib.launchDriver,
      quitDriver: flowlib.quitDriver,
      startFlowWindow: flowlib.startFlowWindow,
    };
  } catch (error) {
    console.log(error);
  }
};

// Linux stub implementation
function createLinuxStub() {
  return {
    getDisplaysInfo: () => {
      // Return basic display info for Linux
      const displays = [];
      try {
        // This is a basic stub - real implementation would use X11/Wayland APIs
        displays.push({
          id: 'primary',
          name: 'Primary Display',
          width: 1920,
          height: 1080,
          rotation: 0,
          is_locked: false,
          brightness: 100,
          contrast: 50,
          volume: 50,
          colour_preset: 'standard',
          mirror_mode: false
        });
      } catch (e) {
        console.error('Error getting Linux display info:', e);
      }
      return displays;
    },
    deviceListener: (mainWindow) => ({
      rotation_update: () => {},
      stop_rotation_listeners: () => {},
      reinitialise_displays: async () => {}
    }),
    laptopBatteryListener: (mainWindow) => ({
      startLaptopBatteryListener: () => {},
      stopLaptopBatteryListener: () => {}
    }),
    chargeListener: (mainWindow) => ({
      startChargeListener: () => {},
      stopChargeListener: () => {}
    }),
    getLaptopBatteryInfo: () => [0, 0, 0, 0, 0],
    setBrightness: (id, value) => console.log(`Linux: setBrightness ${id} to ${value}`),
    setContrast: (id, value) => console.log(`Linux: setContrast ${id} to ${value}`),
    setVolume: (id, value) => console.log(`Linux: setVolume ${id} to ${value}`),
    setColourPreset: (id, value) => console.log(`Linux: setColourPreset ${id} to ${value}`),
    setLockedRotation: (id, value) => console.log(`Linux: setLockedRotation ${id} to ${value}`),
    setRotate: (id, value) => console.log(`Linux: setRotate ${id} to ${value}`),
    setMirrorMode: (id, value) => console.log(`Linux: setMirrorMode ${id} to ${value}`),
    openTabletSettings: () => console.log('Linux: openTabletSettings not implemented'),
    setLocation: (values) => console.log('Linux: setLocation', values),
    setResolution: (values) => console.log('Linux: setResolution', values),
    getLocation: (id) => ({ x: 0, y: 0 }),
    quitApps: () => {},
    launchDriver: () => {},
    quitDriver: () => {},
    startFlowWindow: async () => {},
    quitFlowWindow: async () => {}
  };
}

module.exports = { initLib };
