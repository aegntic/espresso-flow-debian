const { ipcMain, systemPreferences } = require('electron');
const { store } = require('../store.js');
const find = require('find-process');

function sleep(ms) {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

const defaultShortcuts = {
  leftHalf: {
    displayString: '⌃⌥←',
    keyCode: 123,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  rightHalf: {
    displayString: '⌃⌥→',
    keyCode: 124,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  topHalf: {
    displayString: '⌃⌥↑',
    keyCode: 126,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  bottomHalf: {
    displayString: '⌃⌥↓',
    keyCode: 125,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  maximize: {
    displayString: '⌃⌥↩',
    keyCode: 36,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  nextDisplay: {
    displayString: '⌃⌥⌘→',
    keyCode: 124,
    modifierFlag: ['Cmd', 'Ctrl', 'Opt'],
  },
  previousDisplay: {
    displayString: '⌃⌥⌘←',
    keyCode: 123,
    modifierFlag: ['Cmd', 'Ctrl', 'Opt'],
  },
  topLeft: {
    displayString: '⌃⌥U',
    keyCode: 32,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  topRight: {
    displayString: '⌃⌥I',
    keyCode: 32,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  bottomLeft: {
    displayString: '⌃⌥J',
    keyCode: 32,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  bottomRight: {
    displayString: '⌃⌥K',
    keyCode: 32,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  firstThird: {
    displayString: '⌃⌥D',
    keyCode: 32,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  centerThird: {
    displayString: '⌃⌥F',
    keyCode: 32,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  lastThird: {
    displayString: '⌃⌥G',
    keyCode: 32,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  firstTwoThirds: {
    displayString: '⌃⌥E',
    keyCode: 32,
    modifierFlag: ['Ctrl', 'Opt'],
  },
  lastTwoThirds: {
    displayString: '⌃⌥T',
    keyCode: 32,
    modifierFlag: ['Ctrl', 'Opt'],
  },
};

var heartbeatMaxWaitMs = 3000;
var heartbeatTime = null;
var heartbeatHeard = false;

let store_state = {};

// electron-store writes the config file if you call set(), even if the values match.
// This is a slightly hacky fix to stop the app constantly writing to disk.
// Ideally we wouldn't use electron-store for frequently updated data.
function setIfChanged(key, newValue) {
  if (store_state[key] === newValue) return;
  store_state[key] = newValue;
  store.set(key, newValue);
}

const initWorkspaceIPC = (flowlib, mainWindow) => {
  try {
    flowlib.deviceListener(mainWindow);

    ipcMain.on('uninstallDriver', () => {
      flowlib.uninstallDriver();
    });

    ipcMain.on('reinstallDriver', () => {
      flowlib.reinstallDriver();
    });

    ipcMain.on('launchDriver', () => {
      flowlib.launchDriver();
    });

    var touchInterval = 0;
    ipcMain.on('touchEnabled', (event, value) => {
      if (![true, false].includes(value)) return;
      setIfChanged('touchEnabled', value);
      systemPreferences.postNotification(
        'so.espres.flowdriver.toggle',
        { touchEnabled: value },
        true,
      );
      clearInterval(touchInterval);
      touchInterval = setInterval(
        () =>
          systemPreferences.postNotification(
            'so.espres.flowdriver.toggle',
            { touchEnabled: value },
            true,
          ),
        1000,
      );
    });

    var touchSnappingInterval = 0;
    ipcMain.on('touchSnappingEnabled', async (event, value) => {
      if (![true, false].includes(value)) return;
      setIfChanged('touchSnappingEnabled', value);
      systemPreferences.postNotification(
        'so.espres.flowdriver.snap',
        { touchSnappingEnabled: value },
        true,
      );
      clearInterval(touchSnappingInterval);
      touchSnappingInterval = setInterval(
        () =>
          systemPreferences.postNotification(
            'so.espres.flowdriver.snap',
            { touchSnappingEnabled: value },
            true,
          ),
        1000,
      );
    });

    var intervalIdCursor = 0;
    ipcMain.on('hideCursorEnabled', async (event, value) => {
      if (![true, false].includes(value)) return;
      setIfChanged('hideCursorEnabled', value);
      systemPreferences.postNotification(
        'so.espres.flowdriver.cursor',
        { hideCursorEnabled: value },
        true,
      );
      clearInterval(intervalIdCursor);
      intervalIdCursor = setInterval(
        () =>
          systemPreferences.postNotification(
            'so.espres.flowdriver.cursor',
            { hideCursorEnabled: value },
            true,
          ),
        1000,
      );
    });

    ipcMain.on('requestDeviceState', () => {
      systemPreferences.postNotification('so.espres.flowdriver.device.state', {}, true);
    });

    ipcMain.on('postMapping', (_, mapping) => {
      systemPreferences.postNotification('so.espres.flowdriver.mapping', mapping, true);
    });

    ipcMain.on('setMapping', (_, mapping) => setIfChanged('mapping', mapping));

    ipcMain.on('triggerAccess', () => {
      systemPreferences.postNotification('so.espres.flowdriver.trigger.access', {}, true);
    });

    ipcMain.on('triggerSysex', () => {
      systemPreferences.postNotification('so.espres.flowdriver.trigger.sysex', {}, true);
    });

    setInterval(() => {
      systemPreferences.postNotification(
        'so.espres.flowdriver.glide.enable',
        { enabled: store.get('glideEnabled') },
        true,
      );
    }, 300);

    systemPreferences.subscribeNotification(
      'so.espres.flowdriver.device.state.post',
      (_, userInfo) => {
        setIfChanged('deviceState', userInfo);
      },
    );

    systemPreferences.subscribeNotification('so.espres.flowdriver.uninstall.complete', () => {
      setIfChanged('uninstallComplete', true);
    });

    systemPreferences.subscribeNotification('so.espres.flowdriver.status', (_, userInfo) => {
      setIfChanged('accessGranted', !!userInfo['trusted']);
      setIfChanged('sysexInstalled', !!userInfo['sysexInstalled']);
      setIfChanged('displayConnected', !!userInfo['displayConnected']);
      setIfChanged('displayDriven', !!userInfo['displayDriven']);
      setIfChanged('inAppsDir', !!userInfo['inAppsDir']);
      setIfChanged('needsApproval', !!userInfo['needsApproval']);
    });

    systemPreferences.subscribeNotification('so.espres.flowdriver.glide.valid', (_, userInfo) => {
      setIfChanged('glideValid', !!userInfo['valid']);
    });

    var jotIntervalId = 0;
    ipcMain.on('jotPenEnabled', async (_, value) => {
      if (![true, false].includes(value)) return;

      setIfChanged('jotPenEnabled', value);
      systemPreferences.postNotification(
        'so.espres.flowdriver.pen.behavior',
        { jotPen: value },
        true,
      );
      clearInterval(jotIntervalId);
      jotIntervalId = setInterval(
        () =>
          systemPreferences.postNotification(
            'so.espres.flowdriver.pen.behavior',
            { jotPen: value },
            true,
          ),
        1000,
      );
    });

    ipcMain.on('jotNotificationSent', async (_, value) => {
      setIfChanged('jotNotificationSent', value);
    });

    ipcMain.on('jotPageSeen', async (_, value) => {
      setIfChanged('jotPageSeen', value);
    });

    ipcMain.on('jotOnboardingDone', async (_, value) => {
      setIfChanged('jotOnboardingDone', value);
    });

    systemPreferences.subscribeNotification('so.espres.flowdriver.heartbeat', () => {
      heartbeatHeard = true;
      heartbeatTime = Date.now();
    });

    heartbeatInterval = setInterval(async () => {
      if (!store.get('user') || !heartbeatHeard) {
        return;
      }

      const timeSinceHeartbeat = Date.now() - heartbeatTime;

      if (timeSinceHeartbeat > heartbeatMaxWaitMs + 1000) {
        console.log('need to restart driver');
        setIfChanged('displayDriven', false);
        await flowlib.quitDriver();
        setTimeout(() => {
          flowlib.launchDriver();
          if (store.get('workspaceEnabled')) {
            flowlib.startFlowWindow();
          }
        }, 500);
      }
    }, 3000);

    let flowPermissions = false;
    let conflictingApp = '';
    ipcMain.on('startFlowWindow', async () => {
      if (store.get('workspaceEnabled')) {
        await flowlib.startFlowWindow();
        sleep(5000);
        systemPreferences.postNotification(
          'com.espresso.flow.FlowWindow.sync',
          {
            method: 'POST',
            shortcuts: store.get('shortcuts'),
          },
          true,
        );
      }
    });

    ipcMain.on('quitFlowWindow', async () => {
      await flowlib.quitFlowWindow();
    });

    ipcMain.on('promptFlowWindowAccessibility', () =>
      systemPreferences.postNotification(
        'com.espresso.flow.FlowWindow.openAccessibility',
        {},
        true,
      ),
    );

    ipcMain.on('quitDriver', async () => {
      await flowlib.quitDriver();
    });

    systemPreferences.subscribeNotification(
      'com.espresso.flow.FlowWindow.accessibility',
      (event, userInfo) => {
        const trusted = !!userInfo.trusted;
        if (trusted) {
          flowPermissions = true;
        }

        mainWindow.webContents.send('flowWindowAccessibility', trusted);
      },
    );

    ipcMain.on('checkFlowWindowPermissions', () => {
      if (!flowPermissions) {
        systemPreferences.postNotification(
          'com.espresso.flow.FlowWindow.requestPermissions',
          {},
          true,
        );
      } else {
        mainWindow.webContents.send('flowWindowAccessibility', 1);
      }
    });

    ipcMain.on('checkFlowWindowConflictingApp', () => {
      if (conflictingApp === '') {
        mainWindow.webContents.send('conflictingApp', 'none');
      } else {
        mainWindow.webContents.send('conflictingApp', conflictingApp);
      }
    });

    ipcMain.on('setSnapShortcut', (event, arg) => {
      const { action, modifierFlag, keyCode, displayString } = arg;
      const shortcuts = store.get('shortcuts');

      if (!modifierFlag.length) {
        return;
      }

      if (!shortcuts) {
        setIfChanged('shortcuts', {
          ...defaultShortcuts,
          [action]: {
            displayString,
            keyCode,
            modifierFlag,
          },
        });
      } else {
        const updatedShortcuts = {
          ...shortcuts,
          [action]: {
            displayString,
            keyCode,
            modifierFlag,
          },
        };

        setIfChanged('shortcuts', updatedShortcuts);
      }

      systemPreferences.postNotification(
        'com.espresso.flow.FlowWindow.sync',
        {
          method: 'POST',
          shortcuts: store.get('shortcuts'),
        },
        true,
      );
    });

    ipcMain.on('postSnapShortcuts', (event, arg) => {
      const { method } = arg;
      if (method === 'GET') {
        if (store.get('shortcuts')) {
          mainWindow.webContents.send('snapShortcuts', store.get('shortcuts'));
          return;
        }
      } else if (method === 'RESET') {
        setIfChanged('shortcuts', defaultShortcuts);
        mainWindow.webContents.send('snapShortcuts', defaultShortcuts);
      }

      systemPreferences.postNotification(
        'com.espresso.flow.FlowWindow.sync',
        {
          method,
        },
        true,
      );
    });

    systemPreferences.subscribeNotification(
      'com.espresso.flow.FlowWindow.sync-shortcuts',
      () => {},
    );

    systemPreferences.subscribeNotification('com.espresso.flow.FlowWindow.snap', () => {});

    systemPreferences.subscribeNotification('so.espres.jot.user-email-request', () => {});

    ipcMain.on('setWorkspaceArrangement', async (event, arg) => {
      var processList = await find('name', 'espressoFlow Window');

      try {
        if (!processList || processList.length === 0) {
          await flowlib.startFlowWindow();
          await sleep(2000);
          processList = await find('name', 'espressoFlow Window');
        }
      } catch (e) {
        console.log('Error: ', e);
        console.log('Failed to start Flow Window');
      }

      if (processList && processList.length > 0) {
        const workspace = arg;
        systemPreferences.postNotification(
          'com.espresso.flow.FlowWindow.workspace',
          workspace,
          true,
        );

        const filteredWorkspace = arg;
        let trackingworkspace = JSON.parse(JSON.stringify(filteredWorkspace));
        for (let i = 0; i < trackingworkspace.displays.length; i++) {
          for (let j = 0; j < trackingworkspace.displays[i].apps.length; j++) {
            delete trackingworkspace.displays[i].apps[j].icon;
          }
        }

        return;
      } else if (processList.length === 0) {
        mainWindow.webContents.send('workspaceDone', 'Espresso workspace launcher is not running.');
      }
    });

    systemPreferences.subscribeNotification(
      'com.espresso.flow.FlowWindow.workspace',
      (event, userInfo) => {
        const { message } = userInfo;

        if (message) {
          mainWindow.webContents.send('workspaceDone', message);
        }
      },
      true,
    );

    systemPreferences.subscribeNotification(
      'com.espresso.flow.FlowWindow.apps',
      (event, userInfo) => {
        const savedApps = store.get('savedApps');
        const contextApps = store.get('contextApps');
        const allApps = Object.values(userInfo) || [];
        setIfChanged('allApps', allApps);

        let found = false;
        let newAppsList = [];
        let newContextAppsList = [];

        allApps.map(app => {
          found = false;
          savedApps.every(_app => {
            if (_app === app.name) {
              found = true;
              return false;
            }
            return true;
          });
          if (found) {
            newAppsList.push({ ...app, checked: 'true' });
          } else {
            newAppsList.push({ ...app, checked: 'false' });
          }

          found = false;

          contextApps.every(_app => {
            if (_app === app.name) {
              found = true;
              return false;
            }
            return true;
          });

          if (found) {
            newContextAppsList.push({ ...app, checked: 'true' });
          } else {
            newContextAppsList.push({ ...app, checked: 'false' });
          }
        });

        if (savedApps.length === 0) {
          newAppsList.forEach(app => {
            if (['Calendar', 'Mail', 'Notes', 'Safari'].includes(app.name)) {
              app.checked = 'true';
            }
          });
        }

        mainWindow.webContents.send('returnedApps', {
          workspace: newAppsList,
          context: newContextAppsList,
        });
      },
    );

    ipcMain.on('getWorkspaces', (event, arg) => {
      let workspaces = store.get('workspaces');
      mainWindow.webContents.send('workspaces', workspaces);
    });

    ipcMain.on('saveWorkspace', (event, arg) => {
      try {
        const workspace = arg;
        const workspacesStore = store.get('workspaces');
        let trackingworkspace = JSON.parse(JSON.stringify(workspace));
        for (let i = 0; i < trackingworkspace.displays.length; i++) {
          for (let j = 0; j < trackingworkspace.displays[i].apps.length; j++) {
            delete trackingworkspace.displays[i].apps[j].icon;
          }
        }

        if (!workspacesStore) {
          setIfChanged('workspaces', [workspace]);
        } else {
          const workspaceIndex = workspacesStore.findIndex(ws => ws.id === workspace.id);
          if (workspaceIndex > -1) {
            let newWorkspaces = [
              ...workspacesStore.slice(0, workspaceIndex),
              workspace,
              ...workspacesStore.slice(workspaceIndex + 1),
            ];

            setIfChanged('workspaces', newWorkspaces);
          } else {
            setIfChanged('workspaces', [...workspacesStore, workspace]);
          }
        }

        mainWindow.webContents.send('savedWorkspace', workspace);
      } catch (error) {
        mainWindow.webContents.send('savedWorkspace', error.message);
      }
    });

    ipcMain.on('deleteWorkspace', (event, arg) => {
      try {
        const workspaceId = arg;
        const workspaces = store.get('workspaces');
        const updatedWorkspaces = workspaces.filter(ws => ws.id !== workspaceId);
        setIfChanged('workspaces', updatedWorkspaces);
        mainWindow.webContents.send('deletedWorkspace', workspaceId);
      } catch (error) {
        mainWindow.webContents.send('deletedWorkspace', {
          error: error.message,
        });
      }
    });

    ipcMain.on('getApps', (event, arg) => {
      systemPreferences.postNotification('com.espresso.flow.FlowWindow.get-apps', {}, true);
    });

    ipcMain.handle('getWebpages', async (event, data) => {
      try {
        const webpagesList = store.get('savedWebpages');
        return webpagesList;
      } catch (error) {
        return error;
      }
    });

    ipcMain.handle('saveWebpages', async (event, webpageData) => {
      try {
        const savedWebpages = store.get('savedWebpages');
        const webpageIndex = savedWebpages.findIndex(page => page.id === webpageData.id);
        if (webpageIndex === -1) {
          setIfChanged('savedWebpages', [...savedWebpages, webpageData]);
        } else {
          const updatedWebpages = [
            ...savedWebpages.slice(0, webpageIndex),
            webpageData,
            ...savedWebpages.slice(webpageIndex + 1),
          ];
          setIfChanged('savedWebpages', updatedWebpages);
          // update all saved workspaces
          const workspaces = store.get('workspaces');
          const updatedWorkspaces = workspaces.map(workspace => {
            let displays = [];

            for (const display of workspace.displays) {
              let apps = [];
              for (const app of display.apps) {
                if (app.id === webpageData.id) {
                  apps.push({
                    ...app,
                    urls: webpageData.urls,
                  });
                } else {
                  apps.push(app);
                }
              }
              displays.push({
                ...display,
                apps,
              });
            }

            return {
              ...workspace,
              displays,
            };
          });

          setIfChanged('workspaces', updatedWorkspaces);
        }

        return true;
      } catch (error) {
        console.log(error);
        return false;
      }
    });

    ipcMain.handle('removeWebpage', async (event, id) => {
      try {
        const savedWebpages = store.get('savedWebpages');
        setIfChanged(
          'savedWebpages',
          savedWebpages.filter(page => page.id !== id),
        );
        return true;
      } catch (error) {
        return false;
      }
    });

    ipcMain.on('setSavedApps', (event, arg) => {
      try {
        const { workspace, context } = arg;
        setIfChanged('savedApps', workspace);
        setIfChanged('contextApps', context);
      } catch (error) {
        console.log(error);
      }
    });

    ipcMain.handle('getTagOptions', async () => {
      try {
        return store.get('workspaceTagOptions');
      } catch (error) {
        console.log(error);
      }
    });

    ipcMain.on('setTagOptions', (event, arg) => {
      try {
        const { tagOptions } = arg;
        setIfChanged('workspaceTagOptions', tagOptions);
      } catch (error) {
        console.log(error);
      }
    });
  } catch (err) {
    console.log('ipc error', err);
  }
};

module.exports = { initWorkspaceIPC };
