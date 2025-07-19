const { ipcMain } = require('electron');
const { store } = require('../store.js');
const flowlib = require('../flowlibwin.node');
const sizeOf = require('buffer-image-size');
const { v4: uuidv4 } = require('uuid');
const geticon = require('../getexeicon.node');
const { GlobalKeyboardListener } = require('node-global-key-listener');

const v = new GlobalKeyboardListener();

function getApps() {
  let filteredAppList = [];
  let appList = null;
  try {
    appList = flowlib.getAllApps();
  } catch (err) {
    console.log(err);
  }

  let buffer = null;
  let dimensions = null;
  let encoded_icon = null;
  for (const app of appList) {
    try {
      buffer = geticon.getIconFromFile(app);
      dimensions = sizeOf(buffer);
      encoded_icon = Buffer.from(buffer).toString('base64');
    } catch (err) {
      continue;
    }
    let start = app.lastIndexOf('\\');
    let end = app.lastIndexOf('.exe');
    if (end === -1) {
      end = app.lastIndexOf('.EXE');
    }
    let name = app.substring(start + 1, end);
    let item = {
      id: uuidv4(),
      name: name,
      url: app,
      icon: 'data:image/png;base64,' + encoded_icon,
    };
    filteredAppList.push(item);
  }
  console.log('apps count', filteredAppList.length);
  store.set('allApps', filteredAppList);
  return filteredAppList;
}

function setNumofApps(num) {
  flowlib.numOfAppstoLaunch(num);
}

function launchApplication(display_id, pos, path) {
  flowlib.launchApp(display_id, pos, path);
}

function launchWebBrowser(display_id, pos, urls) {
  flowlib.launchWebBrowser(display_id, pos, urls);
}

const initWorkspaceIPC = (flowlib, mainWindow) => {
  ipcMain.on('setWorkspaceArrangement', async (event, arg) => {
    let appsInDisplay = null;
    let numOfApps = 0;
    for (let i = 0; i < arg.displays.length; i++) {
      appsInDisplay = arg.displays[i].apps;
      for (let k = 0; k < appsInDisplay.length; k++) {
        if (appsInDisplay[k].name != '') {
          numOfApps = numOfApps + 1;
        }
      }
    }

    setNumofApps(numOfApps);
    for (let i = 0; i < arg.displays.length; i++) {
      appsInDisplay = arg.displays[i].apps;
      for (let j = 0; j < appsInDisplay.length; j++) {
        let pos = null;

        switch (appsInDisplay[j].action) {
          case 'leftHalf':
            pos = 0;
            break;
          case 'rightHalf':
            pos = 1;
            break;
          case 'topHalf':
            pos = 2;
            break;
          case 'bottomHalf':
            pos = 3;
            break;
          case 'maximize':
            pos = 4;
            break;
          case 'topLeft':
            pos = 5;
            break;
          case 'topRight':
            pos = 6;
            break;
          case 'bottomLeft':
            pos = 7;
            break;
          case 'bottomRight':
            pos = 8;
            break;
          case 'firstThird':
            pos = 9;
            break;
          case 'centerThird':
            pos = 10;
            break;
          case 'lastThird':
            pos = 11;
            break;
          case 'lastTwoThirds':
            pos = 12;
            break;
          case 'firstTwoThirds':
            pos = 13;
            break;
          default:
            break;
        }

        if (appsInDisplay[j].name != '') {
          if (appsInDisplay[j].hasOwnProperty('urls')) {
            launchWebBrowser(arg.displays[i].id, pos, appsInDisplay[j].urls);
          } else {
            launchApplication(arg.displays[i].id, pos, appsInDisplay[j].url);
          }
        }
      }
    }

    mainWindow.webContents.send('workspaceDone', 'Espresso workspace launcher is not running.');

    const workspace = arg;
    let trackingworkspace = JSON.parse(JSON.stringify(workspace));
    for (let i = 0; i < trackingworkspace.displays.length; i++) {
      for (let j = 0; j < trackingworkspace.displays[i].apps.length; j++) {
        delete trackingworkspace.displays[i].apps[j].icon;
      }
    }
  });

  ipcMain.on('getApps', (event, arg) => {
    const savedApps = store.get('savedApps');

    let allApps = getApps();

    store.set('allApps', allApps);
    const seenAppNames = {};
    allApps = allApps.filter(app => {
      const appName = app.name;

      if (!seenAppNames[appName]) {
        seenAppNames[appName] = true;
        return true;
      }

      return false;
    });

    let found = false;
    let newAppsList = [];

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
    });

    mainWindow.webContents.send('returnedApps', {
      workspace: newAppsList,
      context: [],
    });
  });

  ipcMain.on('getWorkspaces', (event, arg) => {
    try {
      mainWindow.webContents.send('workspaces', store.get('workspaces'));
    } catch (err) {
      console.log(err);
    }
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
        store.set('workspaces', [workspace]);
      } else {
        const workspaceIndex = workspacesStore.findIndex(ws => ws.id === workspace.id);
        if (workspaceIndex > -1) {
          let newWorkspaces = [
            ...workspacesStore.slice(0, workspaceIndex),
            workspace,
            ...workspacesStore.slice(workspaceIndex + 1),
          ];

          store.set('workspaces', newWorkspaces);
        } else {
          store.set('workspaces', [...workspacesStore, workspace]);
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
      store.set('workspaces', updatedWorkspaces);
      mainWindow.webContents.send('deletedWorkspace', workspaceId);
    } catch (error) {
      mainWindow.webContents.send('deletedWorkspace', { error: error.message });
    }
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
        store.set('savedWebpages', [...savedWebpages, webpageData]);
      } else {
        const updatedWebpages = [
          ...savedWebpages.slice(0, webpageIndex),
          webpageData,
          ...savedWebpages.slice(webpageIndex + 1),
        ];
        store.set('savedWebpages', updatedWebpages);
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

        store.set('workspaces', updatedWorkspaces);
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
      store.set(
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
      store.set('savedApps', workspace);
      store.set('contextApps', context);
    } catch (error) {
      console.log(error);
    }
  });

  ipcMain.on('getSavedApps', (event, arg) => {
    try {
      mainWindow.webContents.send('returnedSavedApps', store.get('savedApps'));
    } catch (error) {
      console.log(error);
    }
  });

  ipcMain.handle('getTagOptions', async event => {
    try {
      return store.get('workspaceTagOptions');
    } catch (error) {
      return error;
    }
  });

  ipcMain.on('setTagOptions', (event, arg) => {
    try {
      const { tagOptions } = arg;
      store.set('workspaceTagOptions', tagOptions);
    } catch (error) {
      console.log(error);
    }
  });
};

module.exports = { initWorkspaceIPC };
