const { contextBridge, ipcRenderer, shell } = require('electron');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { store } = require('./modules/store');

let syncCalled = false;
let port = null;
let listenerRef = null;
let chargeListenerRef = null;

contextBridge.exposeInMainWorld('electron', {
  version: async setVersion => setVersion(await ipcRenderer.invoke('get-version')),
  displays: callback => {
    ipcRenderer.on('displays', (event, arg) => {
      if (arg.length === 0) return;
      try {
        let found = false;
        ipcRenderer.send('setDisplay', arg);
        let displaySerialNumbers = store.get('displaySerialNumbers');

        for (let i = 0; i < arg.length; i++) {
          if (arg[i].type.startsWith('espresso')) {
            if (typeof displaySerialNumbers == 'undefined') {
              store.set('displaySerialNumbers', []);
              displaySerialNumbers = store.get('displaySerialNumbers');
              found = false;
            } else {
              for (let j = 0; j < displaySerialNumbers.length; j++) {
                if (
                  arg[i].name === displaySerialNumbers[j].name &&
                  arg[i].serialNumber === displaySerialNumbers[j].serialNumber
                ) {
                  found = true;
                  break;
                }
              }
            }
            if (!found) {
              let newDisplay = { name: arg[i].name, serialNumber: arg[i].serialNumber };
              store.set('displaySerialNumbers', [...displaySerialNumbers, newDisplay]);
            }
          }
        }
        callback(arg);
      } catch (e) {
        console.log('displays callback: ', e);
      }
    });
  },
  getDisplaysInfo: () => ipcRenderer.send('getDisplays'),
  setBrightness: (window, id, value) => {
    ipcRenderer.send('setBrightness', { window, id, value });
  },
  setContrast: (id, value) => {
    ipcRenderer.send('setContrast', { id, value });
  },
  setColourPreset: (id, value) => {
    ipcRenderer.send('setColourPreset', { id, value });
  },
  setVolume: (id, value) => {
    ipcRenderer.send('setVolume', { id, value });
  },
  setLockedRotation: (window, id, value, capture = true) => {
    ipcRenderer.send('setLockedRotation', { window, id, value });
    store.set('rotationLockEnabled', value);
    let lockedDisplays = store.get('lockedDisplays');
    let entryExists = false;
    for (let lockEntry of lockedDisplays) {
      if (lockEntry.id !== id) continue;
      lockEntry.locked = value;
      entryExists = true;
      break;
    }
    if (!entryExists) {
      lockedDisplays.push({ id: id, locked: value });
    }
    store.set('lockedDisplays', lockedDisplays);
  },
  setRotate: (window, id, value) => {
    ipcRenderer.send('setRotate', { window, id, value });
  },
  setMirrorMode: (id, value) => {
    ipcRenderer.send('setMirrorMode', { id, value });
  },
  setLocation: values => {
    ipcRenderer.send('setLocation', { values });
  },
  setResolution: values => {
    ipcRenderer.send('setResolution', { values });
  },
  checkFlowWindowPermissions: () => {
    if (process.platform === 'darwin') {
      ipcRenderer.send('checkFlowWindowPermissions');
    }
  },
  onConflictingApp: callback => {
    const unsubscribe = ipcRenderer.on('conflictingApp', (event, arg) => {
      if (arg) {
        callback(arg);
      }
    });
    return () => unsubscribe.removeAllListeners('conflictingApp');
  },
  reinitialise: () => ipcRenderer.send('reinitialise'),
  resetDisplays: () => ipcRenderer.send('resetDisplays'),
  openTabletSettings: () => ipcRenderer.send('openTabletSettings'),
  chargeInfo: callback => {
    const chargeInfoListener = (event, arg) => {
      callback(arg);
    };
    chargeInfoRef = ipcRenderer.on('chargeInfo', chargeInfoListener);
    return () => chargeInfoRef.removeAllListeners('chargeInfo');
  },
  flushSerial: () => port?.flush(),
  swapVoltaPowerRole: cmd => ipcRenderer.invoke('swapVoltaPowerRole', cmd),
  getChargeInfo: () => ipcRenderer.invoke('getChargeInfo'),
  getVoltaFWVersion: () => ipcRenderer.invoke('getVoltaFWVersion'),
  isOnBatteryPower: () => ipcRenderer.invoke('isOnBatteryPower'),
  getLaptopBatteryInfo: () => ipcRenderer.invoke('getLaptopBatteryInfo'),
  getChargeInfo: () => ipcRenderer.invoke('getChargeInfo'),
  laptopBatteryInfoListener: arg => ipcRenderer.invoke('laptopBatteryInfoListener', arg),
  chargeInfoListener: arg => ipcRenderer.send('chargeInfoListener', arg),
  setEspressoChargePopupClear: arg => ipcRenderer.send('setEspressoChargePopupClear', arg),
  getEspressoChargePopupClear: () => ipcRenderer.invoke('getEspressoChargePopupClear'),
  accessoryGranted: () => ipcRenderer.invoke('accessoryGranted'),
  getOSRelease: () => ipcRenderer.invoke('getOSRelease'),
  checkPortOpen: () => ipcRenderer.invoke('checkPortOpen'),
  updateLaptopBatteryInfo: callback => {
    const laptopListener = (event, arg) => {
      callback(arg);
    };

    try {
      listenerRef?.removeAllListeners('updateLaptopBatteryInfo');
    } catch (error) {
      console.log(error);
    }

    listenerRef = ipcRenderer.on('updateLaptopBatteryInfo', laptopListener);
  },
  updateChargeInfo: callback => {
    const chargeListener = (event, arg) => {
      callback(arg);
    };

    try {
      chargeListenerRef.removeAllListeners('updateChargeInfo');
    } catch (error) {
      console.log(error);
    }

    chargeListenerRef = ipcRenderer.on('updateChargeInfo', chargeListener);
  },
  updateDownloaded: callback => {
    const updateListener = (event, arg) => {
      callback(arg);
    };
    updateDownloadedRef = ipcRenderer.on('updateDownloaded', updateListener);
    return () => updateDownloadedRef.removeAllListeners('updateDownloaded');
  },
  snapShortcuts: callback => {
    const snapShortcutsListener = (event, arg) => {
      callback(arg);
    };
    snapShortcutsRef = ipcRenderer.on('snapShortcuts', snapShortcutsListener);
    return () => snapShortcutsRef.removeAllListeners('snapShortcuts');
  },
  rotationChanged: callback => ipcRenderer.on('rotationChanged', (event, arg) => callback(arg)),
  sync: callback => {
    if (syncCalled) return;
    ipcRenderer.on('sync', (event, arg) => callback(arg));
    syncCalled = true;
  },
  requestLocation: id => ipcRenderer.send('getLocation', { id }),
  getLocation: callback => ipcRenderer.on('location', (event, arg) => callback(arg)),
  openAuthUrl: platform => {
    let authUrl = '';
    let redirectUri = '';
    let scope = '';
    let state = '';
    let clientId = '';
    let response_type = '';
    switch (platform) {
      case 'google':
        let client_uri = '779382148399-t7gt4dvs0udpeqrbokfuvu5tdc1s1nib.apps.googleusercontent.com';
        redirectUri = 'https://my-api.espres.so/google/callback/desktop';
        scope = 'openid profile email';
        response_type = 'token id_token';
        authUrl = `https://accounts.google.com/o/oauth2/auth?client_id=${client_uri}&redirect_uri=${redirectUri}&response_type=${response_type}&scope=${scope}&prompt=consent&nonce=1234`;
        break;
      case 'facebook':
        redirectUri = 'https://my-api.espres.so/facebook/callback/desktop';
        clientId = '245771964228912';
        state = 'espressodesktop';
        response_type = 'code token';
        scope = 'public_profile email';
        authUrl = `https://www.facebook.com/v13.0/dialog/oauth?
        client_id=${clientId}
        &redirect_uri=${redirectUri}
        &state=${state}`;
        authUrl = `https://www.facebook.com/v12.0/dialog/oauth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=${response_type}&scope=${scope}&state=${state}`;
        break;
      case 'apple':
        clientId = 'so.espres.my.serviceid';
        scope = 'name email';
        response_type = 'code id_token';
        redirectUri = 'https://my-api.espres.so/apple/callback/desktop';
        let response_mode = 'form_post';
        state = 'espressodesktop';
        let nouce = uuidv4();
        authUrl = `https://appleid.apple.com/auth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=${response_type}&scope=${scope}&response_mode=${response_mode}&state=${state}&nouce=${nouce}`;
        break;
      default:
        return;
    }

    shell.openExternal(authUrl);
  },
  openEspressoUrl: url => {
    const safeUrls = ['https://espres.so/account/signup', 'https://espres.so/account/forgot'];

    if (safeUrls.includes(url)) {
      shell.openExternal(url);
    }
  },
  openShellUrl: url => {
    shell.openExternal(url);
  },
  setWorkspaceArrangement: workspace => {
    try {
      ipcRenderer.send('setWorkspaceArrangement', workspace);
    } catch (error) {
      console.log(error);
    }
  },
  returnedWorkspaces: callback => {
    const unsubscribe = ipcRenderer.on('workspaces', (event, arg) => callback(arg));
    return () => unsubscribe.removeAllListeners('workspaces');
  },
  onDeletedWorkspace: callback => {
    let eventTarget = ipcRenderer.on('deletedWorkspace', (event, arg) => callback(arg));
    return () => eventTarget.removeAllListeners('deletedWorkspace');
  },
  onWorkspaceDone: callback => {
    const unsubscribe = ipcRenderer.on('workspaceDone', (event, arg) => {
      callback(arg);
    });
    return () => unsubscribe.removeAllListeners('workspaceDone');
  },
  returnedApps: callback => {
    const unsubscribe = ipcRenderer.on('returnedApps', (event, arg) => callback(arg));
    return () => unsubscribe.removeAllListeners('returnedApps');
  },

  onFlowWindowPermissions: callback => {
    const unsubscribe = ipcRenderer.on('flowWindowAccessibility', (event, arg) => {
      callback(arg);
    });

    return () => unsubscribe.removeAllListeners('flowWindowAccessibility');
  },

  getPath: file_url => path.join(__dirname, '../../assets/images', file_url),

  getTutorial: callback => ipcRenderer.on('getTutorial', (event, arg) => callback(arg)),
  onWorkspaceEnabled: callback => ipcRenderer.on('workspaceEnabled', (event, arg) => callback(arg)),
  onUpdatedFlag: callback => ipcRenderer.on('updatedFlag', (event, arg) => callback(arg)),
  savedWorkspace: callback => ipcRenderer.on('savedWorkspace', (event, arg) => callback(arg)),

  getWebPages: () => ipcRenderer.invoke('getWebpages'),
  removeWebpage: id => ipcRenderer.invoke('removeWebpage', id),
  saveWebpages: webpageData => ipcRenderer.invoke('saveWebpages', webpageData),
  getOnboarding: () => ipcRenderer.invoke('getOnboarding'),
  getTagOptions: () => ipcRenderer.invoke('getTagOptions'),

  setSavedApps: apps => ipcRenderer.send('setSavedApps', apps),
  launchDriver: () => ipcRenderer.send('launchDriver'),
  createBorder: display => ipcRenderer.send('createBorder', display),
  removeBorder: () => ipcRenderer.send('removeBorder'),
  updateSoftware: () => ipcRenderer.send('updateSoftware'),
  quitAndInstall: () => ipcRenderer.send('quitAndInstall'),
  getUpdatedFlag: () => ipcRenderer.send('getUpdatedFlag'),
  setUpdatedFlag: arg => ipcRenderer.send('setUpdatedFlag', arg),
  setTutorialDone: arg => ipcRenderer.send('setTutorialDone', arg),
  setJotOnboardingDone: arg => ipcRenderer.send('setJotOnboardingDone', arg),
  promptFlowWindowAccessibility: () => ipcRenderer.send('promptFlowWindowAccessibility'),
  checkFlowWindowConflictingApp: () => ipcRenderer.send('checkFlowWindowConflictingApp'),
  reinitialise: () => ipcRenderer.send('reinitialise'),
  resetDisplays: () => ipcRenderer.send('resetDisplays'),
  setTouchEnabled: data => ipcRenderer.send('touchEnabled', data),
  setTouchSnappingEnabled: data => ipcRenderer.send('touchSnappingEnabled', data),
  setHideCursorEnabled: data => ipcRenderer.send('hideCursorEnabled', data),
  setJotPenEnabled: data => ipcRenderer.send('jotPenEnabled', data),
  setJotNotificationSent: data => ipcRenderer.send('jotNotificationSent', data),
  setJotPageSeen: data => ipcRenderer.send('jotPageSeen', data),
  setChargePageSeen: data => ipcRenderer.send('chargePageSeen', data),
  setJotOnboardingDone: data => ipcRenderer.send('jotOnboardingDone', data),
  setWorkspaceEnabled: data => ipcRenderer.send('setWorkspaceEnabled', data),
  startFlowWindow: () => ipcRenderer.send('startFlowWindow'),
  postSnapShortcuts: data => ipcRenderer.send('postSnapShortcuts', data),
  setSnapShortcut: data => ipcRenderer.send('setSnapShortcut', data),
  getWorkspaces: () => ipcRenderer.send('getWorkspaces'),
  saveWorkspace: workspace => ipcRenderer.send('saveWorkspace', workspace),
  deleteWorkspace: id => ipcRenderer.send('deleteWorkspace', id),
  getApps: () => ipcRenderer.send('getApps'),
  restartFlow: () => ipcRenderer.send('restartFlow'),
  setOnboarding: onboarding => ipcRenderer.send('setOnboarding', onboarding),
  setTagOptions: tagOptions => ipcRenderer.send('setTagOptions', tagOptions),
  requestDeviceState: () => ipcRenderer.send('requestDeviceState'),
  postMapping: mapping => ipcRenderer.send('postMapping', mapping),
  setMapping: mapping => ipcRenderer.send('setMapping', mapping),
  triggerAccess: () => ipcRenderer.send('triggerAccess'),
  triggerSysex: () => ipcRenderer.send('triggerSysex'),
  uninstallDriver: () => ipcRenderer.send('uninstallDriver'),
  reinstallDriver: () => ipcRenderer.send('reinstallDriver'),
  getLanguage: () => ipcRenderer.send('getLanguage'),

  getDeviceState: () => store.get('deviceState'),
  getMapping: () => store.get('mapping'),
  getWorkspaceEnabled: () => store.get('workspaceEnabled'),
  getTouchEnabled: () => store.get('touchEnabled'),
  getTouchSnappingEnabled: () => store.get('touchSnappingEnabled'),
  getHideCursorEnabled: () => store.get('hideCursorEnabled'),
  getJotPenEnabled: () => store.get('jotPenEnabled'),
  getJotNotificationSent: () => store.get('jotNotificationSent'),
  getJotPageSeen: () => store.get('jotPageSeen'),
  getChargePageSeen: () => store.get('chargePageSeen'),
  getJotOnboardingDone: () => store.get('jotOnboardingDone'),
  getRotationLockEnabled: () => store.get('rotationLockEnabled'),
  getLockedDisplays: () => store.get('lockedDisplays'),
  accessGranted: () => store.get('accessGranted'),
  sysexInstalled: () => store.get('sysexInstalled'),
  inAppsDir: () => store.get('inAppsDir'),
  displayConnected: () => store.get('displayConnected'),
  displayDriven: () => store.get('displayDriven'),
  needsApproval: () => store.get('needsApproval'),
  setGlideEnabled: value => store.set('glideEnabled', value),
  getGlideEnabled: () => store.get('glideEnabled'),
  getGlideValid: () => store.get('glideValid'),
  arch: () => process.arch,

  languageChanged: callback => {
    const unsubscribe = ipcRenderer.on('languageChanged', (event, arg) => {
      callback(arg);
    });
    return () => unsubscribe.removeAllListeners('languageChanged');
  },
});

window.ipcRenderer = require('electron').ipcRenderer;
