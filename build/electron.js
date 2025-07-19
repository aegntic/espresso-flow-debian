const {
  app,
  BrowserWindow,
  protocol,
  shell,
  ipcMain,
  Tray,
  Menu,
  MenuItem,
  globalShortcut,
  powerMonitor,
  systemPreferences,
} = require('electron');
const i18n = require('./i18next.config');
const config = require('./app.config');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const url = require('url');
const { initLib } = require('./modules/flowlib');
const { store } = require('./modules/store');

require('events').EventEmitter.defaultMaxListeners = 5;

const updateUrl = 'https://download.espres.so/release';
const appElements = {
  mainWindow: null,
  ipcToggleRunning: false,
  appPopupWindow: null,
  appPopupWindowVisible: false,
};
const appFolder = path.dirname(process.execPath);
const updateExe = path.resolve(appFolder, '..', 'Update.exe');
const exeName = path.basename(process.execPath);
const platform = process.platform;
const isMac = platform === 'darwin';
const isWin = platform === 'win32';
const isLinux = platform === 'linux';

let updateChannel = 'latest';
if (isMac) {
  updateChannel += process.arch == 'arm64' ? '-arm' : '-intel';
} else if (isLinux) {
  updateChannel += '-linux';
}

let mainWindow;
let tray;
let quitting = false;
let downloadedUpdate = false;

if ((isWin || isLinux) && app.isPackaged) {
  const AutoLaunch = require('auto-launch');
  const appLauncher = new AutoLaunch({
    name: 'espressoFlow',
    windowsHide: isWin,
    hidden: isLinux
  });
  appLauncher.enable();
  appLauncher
    .isEnabled()
    .then(isEnabled => console.log('Auto-launch enabled:', isEnabled))
    .catch(err => console.error(err));
}

process.env.NODE_ENV = app.isPackaged ? 'production' : 'development';

const ColorPalette = {
  espresso: 'rgba(48, 48, 48, 1)',
  white: 'rgba(240, 240, 240, 1)',
  grey: 'rgba(208, 208, 208, 1)',
  black: 'rgba(16, 24, 40, 1)',
  purple: 'rgba(96, 38, 158, 1)',
  orange: 'rgba(255, 92, 53, 1)',
  yellow: 'rgba(255, 200, 41, 1)',
  darkgrey: 'rgba(90, 90, 90, 1)',
  lilac: 'rgba(201, 157, 248, 1)',
  green: 'rgba(84, 230, 74, 1)',
};

const textLight = ColorPalette.white;
const textDark = ColorPalette.espresso;

const ColorCombinations = [
  { backgroundColor: ColorPalette.purple, textColor: textLight },
  { backgroundColor: ColorPalette.orange, textColor: textLight },
  { backgroundColor: ColorPalette.yellow, textColor: textDark },
  { backgroundColor: ColorPalette.black, textColor: textLight },
  { backgroundColor: ColorPalette.darkgrey, textColor: textLight },
  { backgroundColor: ColorPalette.grey, textColor: textDark },
  { backgroundColor: ColorPalette.lilac, textColor: textDark },
  { backgroundColor: ColorPalette.green, textColor: textDark },
];

const defaultTagOptions = [
  { id: 0, value: 'work', label: i18n.t('Work'), ...ColorCombinations[0] },
  { id: 1, value: 'home', label: i18n.t('Home'), ...ColorCombinations[1] },
  { id: 2, value: 'airport', label: i18n.t('Airport'), ...ColorCombinations[2] },
  { id: 3, value: 'library', label: i18n.t('Library'), ...ColorCombinations[3] },
  { id: 4, value: '1monitor', label: i18n.t('1 monitor'), ...ColorCombinations[4] },
  { id: 5, value: 'meetings', label: i18n.t('Meetings'), ...ColorCombinations[5] },
  { id: 6, value: 'cafe', label: i18n.t('Café'), ...ColorCombinations[6] },
  { id: 7, value: 'lounge', label: i18n.t('Lounge'), ...ColorCombinations[7] },
];

autoUpdater.setFeedURL({
  url: updateUrl,
  provider: 'generic',
  channel: updateChannel,
  useMultipleRangeRequest: false,
});

ipcMain.handle('get-version', () => app.getVersion());

ipcMain.handle('isOnBatteryPower', () => {
  return powerMonitor.isOnBatteryPower();
});

i18n.on('loaded', () => {
  let defaultLang = 'en';
  const locale = app.getLocale();

  switch (locale.split('-')[0]) {
    case 'fr':
      defaultLang = 'fr';
      break;
    case 'zh':
      defaultLang = 'zh';
      break;
    case 'jp':
      defaultLang = 'ja';
      break;
    default:
      break;
  }
  store.set('language', defaultLang);

  i18n.changeLanguage(defaultLang);
  i18n.off('loaded');
});

const generateMenuTemplate = i18n => {
  let template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about', label: i18n.t('About espressoFlow') },
              { type: 'separator' },
              { role: 'hide', label: i18n.t('Hide espressoFlow') },
              { role: 'hideOthers', label: i18n.t('Hide Others') },
              { role: 'unhide', label: i18n.t('Show All') },
              { type: 'separator' },
              {
                label: i18n.t('Quit'),
                accelerator: 'CmdOrCtrl+Q',
                click: quit,
              },
            ],
          },
        ]
      : []),
    ...(isMac
      ? [
          {
            label: i18n.t('Edit'),
            submenu: [
              {
                label: i18n.t('Undo'),
                accelerator: 'CmdOrCtrl+Z',
                selector: 'undo:',
              },
              {
                label: i18n.t('Redo'),
                accelerator: 'Shift+CmdOrCtrl+Z',
                selector: 'redo:',
              },
              {
                type: 'separator',
              },
              {
                label: i18n.t('Cut'),
                accelerator: 'CmdOrCtrl+X',
                selector: 'cut:',
              },
              {
                label: i18n.t('Copy'),
                accelerator: 'CmdOrCtrl+C',
                selector: 'copy:',
              },
              {
                label: i18n.t('Paste'),
                accelerator: 'CmdOrCtrl+V',
                selector: 'paste:',
              },
              {
                label: i18n.t('Select All'),
                accelerator: 'CmdOrCtrl+A',
                selector: 'selectAll:',
              },
            ],
          },
        ]
      : []),
    {
      label: i18n.t('Window'),
      submenu: [
        { role: 'minimize', label: i18n.t('Minimise') },
        ...(isMac
          ? [
              { type: 'separator' },
              { role: 'front', label: i18n.t('Bring All to Front') },
              { type: 'separator' },
              { role: 'close', label: i18n.t('Close Window') },
            ]
          : [{ role: 'close', label: i18n.t('Close Window') }]),
      ],
    },
  ];

  if (!app.isPackaged) {
    template.push({
      label: i18n.t('Language'),
      submenu: config.languages.map(languageCode => {
        let label = '';
        switch (languageCode) {
          case 'en':
            label = 'English';
            break;
          case 'fr':
            label = 'Français';
            break;
          case 'zh':
            label = '中文';
            break;
          case 'ja':
            label = '日本語';
            break;
          default:
            break;
        }
        return {
          label: label,
          type: 'radio',
          checked: i18n.language === languageCode,
          click: () => {
            i18n.changeLanguage(languageCode);
            store.set('language', languageCode);
          },
        };
      }),
    });
  }

  return template;
};

i18n.on('languageChanged', () => {
  Menu.setApplicationMenu(Menu.buildFromTemplate(generateMenuTemplate(i18n)));
});

function quit() {
  quitting = true;
  app.quit();
}

function launchAtStartup() {
  try {
    let currentSettings = app.getLoginItemSettings();
    if (isMac && !currentSettings.openAtLogin) {
      app.setLoginItemSettings({
        openAtLogin: true,
        openAsHidden: true,
      });
    } else if (isWin) {
      app.setLoginItemSettings({
        openAtLogin: true,
        openAsHidden: true,
        path: updateExe,
        args: ['--processStart', `"${exeName}"`, '--process-start-args', `"--hidden"`],
      });
    } else if (isLinux) {
      // Linux uses XDG autostart specification
      const fs = require('fs');
      const os = require('os');
      const autostartDir = path.join(os.homedir(), '.config', 'autostart');
      const desktopFile = path.join(autostartDir, 'espressoFlow.desktop');
      
      try {
        if (!fs.existsSync(autostartDir)) {
          fs.mkdirSync(autostartDir, { recursive: true });
        }
        
        const desktopEntry = `[Desktop Entry]
Type=Application
Name=espressoFlow
Exec=${process.execPath} --hidden
Hidden=false
NoDisplay=false
X-GNOME-Autostart-enabled=true
Comment=espressoFlow startup`;
        
        fs.writeFileSync(desktopFile, desktopEntry);
        console.log('Linux autostart configured');
      } catch (e) {
        console.error('Failed to setup Linux autostart:', e);
      }
    }
  } catch (err) {
    console.log(err);
  }
}

async function createMainWindow() {
  try {
    process.env.NODE_ENV = app.isPackaged ? 'production' : 'development';

    mainWindow = new BrowserWindow({
      width: 900,
      height: 500,
      resizable: false,
      alwaysOnTop: false,
      backgroundColor: '#fff',
      skipTaskbar: isMac,
      webPreferences: {
        devTools: !app.isPackaged,
        nodeIntegration: true,
        worldSafeExecuteJavaScript: true,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js'),
      },
      icon: isLinux ? path.join(__dirname, 'src/assets/images/icons/favicon.png') : 'src/assets/images/icons/favicon.png',
      backgroundThrottling: false,
      autoHideMenuBar: true,
      // Title bar options trigger the 'enableBlinkFeatures' warning
      titleBarStyle: isMac ? 'hiddenInset' : 'default',
      titleBarOverlay: !isLinux,
    });

    if (!app.isPackaged) {
      mainWindow.webContents.openDevTools();
    }

    if (isMac) {
      systemPreferences.postNotification('so.espres.kill', {}, true);
    } else if (isLinux) {
      // Linux doesn't have systemPreferences.postNotification
      console.log('Linux: System notification not supported');
    }

    appElements.mainWindow = mainWindow;

    mainWindow.setMenuBarVisibility(false);

    mainWindow.on('minimize', e => {
      e.preventDefault();
      if (isMac) {
        mainWindow.hide();
      } else {
        toggleDock(app, true);
        mainWindow.minimize();
      }
    });

    mainWindow.on('moved', () => {
      mainWindow.setSize(900, 500);
    });

    mainWindow.on('close', e => {
      if (!quitting) {
        e.preventDefault();
        toggleDock(app, false);
        mainWindow.hide();
      }
    });

    i18n.on('languageChanged', language => {
      mainWindow.webContents.send('languageChanged', {
        language: language,
        namespace: config.namespace,
        resource: i18n.getResourceBundle(language, config.namespace),
      });
    });

    ipcMain.on('getLanguage', () => {
      try {
        const language = store.get('language');
        mainWindow.webContents.send('languageChanged', {
          language: language,
          namespace: config.namespace,
          resource: i18n.getResourceBundle(language, config.namespace),
        });
      } catch (e) {
        console.log('main getLanguage error:', e);
      }
    });

    // In production, set the initial browser path to the local bundle generated
    // by the Create React App build process.
    // In development, set it to localhost to allow live/hot-reloading.
    const appURL = app.isPackaged
      ? url.format({
          pathname: path.join(__dirname, 'index.html'),
          protocol: 'file:',
          slashes: true,
        })
      : 'http://localhost:3000';

    mainWindow.loadURL(appURL);
  } catch (err) {
    console.log(err);
  }
}

// Setup a local proxy to adjust the paths of requested files when loading
// them from the local production bundle (e.g.: local fonts, etc...).
function setupLocalFilesNormalizerProxy() {
  try {
    protocol.registerHttpProtocol('file', (request, callback) => {
      const url = request.url.substr(8);
      callback({ path: path.normalize(`${__dirname}/${url}`) });
    });
  } catch (err) {
    console.log(err);
  }
}

function createTray() {
  try {
    // Use appropriate tray icon for each platform
    let trayIcon = 'tray16Template@2x.png';
    if (isLinux) {
      // Linux typically needs a non-template icon
      trayIcon = 'tray16@2x.png';
    }
    
    tray = new Tray(path.join(__dirname, trayIcon));
    tray.setToolTip('espressoFlow');
    
    // Linux doesn't support setIgnoreDoubleClickEvents
    if (!isLinux) {
      tray.setIgnoreDoubleClickEvents(true);
    }
    
    const contextMenu = new Menu();
    contextMenu.append(
      new MenuItem({
        icon: path.join(__dirname, 'tray16@2x.png'),
        label: 'Launch espressoFlow',
        click: function () {
          toggleDock(app, true);
          mainWindow.show();
        },
      }),
    );
    contextMenu.append(new MenuItem({ type: 'separator' }));
    contextMenu.append(
      new MenuItem({
        label: 'Quit espressoFlow',
        click: quit,
      }),
    );
    
    // Linux uses regular click for context menu
    if (isLinux) {
      tray.on('click', () => tray.popUpContextMenu(contextMenu));
    } else {
      tray.on('right-click', () => tray.popUpContextMenu(contextMenu));
      tray.on('click', () => {
        if (!isMac) {
          toggleDock(app, true);
        }
        mainWindow.show();
      });
    }
  } catch (err) {
    console.log(err);
  }
}

async function toggleDock(app, show) {
  if (appElements.ipcToggleRunning) return;

  appElements.ipcToggleRunning = true;
  if (!show) {
    if (isMac && app.dock) {
      app.dock.hide();
    } else if (!isMac) {
      appElements.mainWindow.setSkipTaskbar(true);
    }
  } else {
    if (isMac && app.dock) {
      await app.dock.show();
    } else if (!isMac) {
      await appElements.mainWindow.setSkipTaskbar(false);
    }
  }
  appElements.ipcToggleRunning = false;
}

function initialMainApp() {
  try {
    createMainWindow();
    createTray();

    const { startDeviceListener, stopDeviceListener, quitApps, startFlowWindow } = initLib(
      store,
      mainWindow,
    );

    appElements.initDeviceListener = startDeviceListener;
    appElements.removeDeviceListener = stopDeviceListener;
    appElements.quitApps = quitApps;
    appElements.startFlowWindow = startFlowWindow;

    mainWindow.webContents.on('did-finish-load', () => {
      mainWindow.webContents.send('getVersion', app.getVersion());

      let loginSettings = app.getLoginItemSettings();
      if (loginSettings.wasOpenedAtLogin && isMac) {
        mainWindow.hide();
      } else if (isLinux && process.argv.includes('--hidden')) {
        mainWindow.hide();
      }
    });

    ipcMain.on('toggleDock', async (event, arg) => toggleDock(app, arg));

    ipcMain.on('restartFlow', () => {
      app.relaunch();
      quit();
    });

    ipcMain.on('updateSoftware', () => {
      console.log('updateSoftware');
      autoUpdater.checkForUpdatesAndNotify();
    });

    ipcMain.once('getUpdatedFlag', async () => {
      mainWindow.webContents.send('updatedFlag', store.get('updatedFlag'));
    });

    ipcMain.on('setUpdatedFlag', async (event, arg) => {
      try {
        store.set('updatedFlag', !!arg);
      } catch (err) {
        console.log('ERROR: ', err);
      }
    });
  } catch (error) {
    console.log(error);
  }
}

app.whenReady().then(async () => {
  try {
    if (process.env.NODE_ENV === 'production') {
      launchAtStartup();
    }
    setupLocalFilesNormalizerProxy();

    initialMainApp();

    if (store.get('workspaceTagOptions') == null || store.get('workspaceTagOptions').length == 0) {
      store.set('workspaceTagOptions', defaultTagOptions);
    }

    autoUpdater.on('before-quit-for-update', () => {
      store.set('updatedFlag', true);
    });

    autoUpdater.on('update-downloaded', updateInfo => {
      store.set('updatedFlag', true);
      downloadedUpdate = true;
      mainWindow.webContents.send('updateDownloaded', true);
    });

    ipcMain.on('quitAndInstall', () => {
      try {
        quitting = true;
        autoUpdater.quitAndInstall();
      } catch (error) {
        console.log('quitAndInstall failed:', error);
      }
    });

    if (process.env.NODE_ENV === 'development') {
      autoUpdater.checkForUpdates();
    } else {
      console.log('start auto update listener');
      autoUpdater.checkForUpdatesAndNotify();
      setInterval(() => {
        autoUpdater.checkForUpdatesAndNotify();
      }, 600000 * 24);
    }

    app.on('will-quit', async () => {
      if (downloadedUpdate) {
        store.set('updatedFlag', true);
      }
      globalShortcut.unregisterAll();
      appElements.quitApps();
      tray.destroy();
    });

    powerMonitor.on('shutdown', quit);

    app.on('activate', async () => {
      // On macOS it's common to re-create a window in the app when the
      // dock icon is clicked and there are no other windows open.
      try {
        if (BrowserWindow.getAllWindows().length === 0 && !appElements.mainWindow) {
          createMainWindow();
        } else {
          appElements.mainWindow.show();
        }
      } catch (error) {
        console.log(error.message);
      }
    });
  } catch (e) {
    console.log(e.message);
  }
});

// Quit when all windows are closed, except on macOS.
// There, it's common for applications and their menu bar to stay active until
// the user quits explicitly with Cmd + Q.
app.on('window-all-closed', function (e) {
  if (!isMac) {
    quit();
  }
});

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.exit();
} else {
  app.on('second-instance', async (event, commandLine, workingDirectory) => {
    if (!appElements.mainWindow) {
      return;
    }
    if (appElements.mainWindow.isMinimized()) {
      appElements.mainWindow.restore();
    }
    appElements.mainWindow.show();
    appElements.mainWindow.focus();
  });
}

// If your app has no need to navigate or only needs to navigate to known pages,
// it is a good idea to limit navigation outright to that known scope,
// disallowing any other kinds of navigation.
// const allowedNavigationDestinations = 'https://my-electron-app.com';
app.on('web-contents-created', (event, contents) => {
  try {
    contents.on('new-window', newEvent => newEvent.preventDefault());
    contents.on('will-navigate', newEvent => newEvent.preventDefault());

    contents.setWindowOpenHandler(({ url }) => {
      if (
        url.startsWith('https://support.espres.so/') ||
        url.startsWith('https://espres.so/') ||
        url.startsWith('https://trustpilot.com/review/espres.so')
      ) {
        setImmediate(() => shell.openExternal(url));
        return { action: 'allow' };
      } else {
        return { action: 'deny' };
      }
    });
  } catch (err) {
    console.log(err);
  }
});
