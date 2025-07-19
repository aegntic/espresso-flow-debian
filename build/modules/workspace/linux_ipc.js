const { ipcMain } = require('electron');
const { store } = require('../store.js');
const { v4: uuidv4 } = require('uuid');
const { exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);
const fs = require('fs').promises;
const path = require('path');

// Linux-specific IPC communication using D-Bus where appropriate
// This is a basic implementation that can be extended with actual D-Bus integration

function initWorkspaceIPC(flowlib, mainWindow) {
  console.log('Initializing Linux workspace IPC...');

  // Store reference to the window
  let appWindow = mainWindow;
  
  // Track workspace state
  let workspaceEnabled = store.get('workspaceEnabled') || false;
  let allApps = store.get('allApps') || [];
  let shortcuts = store.get('shortcuts') || getDefaultShortcuts();

  // Initialize shortcuts if not present
  if (!store.get('shortcuts')) {
    store.set('shortcuts', shortcuts);
  }

  // Get available applications on Linux
  async function getLinuxApps() {
    let filteredAppList = [];
    
    try {
      // Read .desktop files from standard locations
      const appDirs = [
        '/usr/share/applications',
        '/usr/local/share/applications',
        path.join(process.env.HOME, '.local/share/applications')
      ];

      for (const dir of appDirs) {
        try {
          const files = await fs.readdir(dir);
          const desktopFiles = files.filter(f => f.endsWith('.desktop'));
          
          for (const file of desktopFiles) {
            try {
              const content = await fs.readFile(path.join(dir, file), 'utf8');
              const lines = content.split('\n');
              
              let name = '';
              let exec = '';
              let icon = '';
              
              for (const line of lines) {
                if (line.startsWith('Name=')) {
                  name = line.substring(5);
                } else if (line.startsWith('Exec=')) {
                  exec = line.substring(5);
                } else if (line.startsWith('Icon=')) {
                  icon = line.substring(5);
                }
              }
              
              if (name && exec) {
                filteredAppList.push({
                  id: uuidv4(),
                  name: name,
                  url: exec,
                  icon: icon || 'application-x-executable'
                });
              }
            } catch (e) {
              // Skip invalid desktop files
            }
          }
        } catch (e) {
          // Skip inaccessible directories
        }
      }
    } catch (err) {
      console.error('Error getting Linux apps:', err);
    }
    
    console.log('Linux apps count:', filteredAppList.length);
    store.set('allApps', filteredAppList);
    return filteredAppList;
  }

  // Get default shortcuts for Linux
  function getDefaultShortcuts() {
    return {
      leftHalf: {
        displayString: 'Ctrl+Alt+Left',
        keyCode: 'Left',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      rightHalf: {
        displayString: 'Ctrl+Alt+Right',
        keyCode: 'Right',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      topHalf: {
        displayString: 'Ctrl+Alt+Up',
        keyCode: 'Up',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      bottomHalf: {
        displayString: 'Ctrl+Alt+Down',
        keyCode: 'Down',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      maximize: {
        displayString: 'Ctrl+Alt+Return',
        keyCode: 'Return',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      nextDisplay: {
        displayString: 'Ctrl+Alt+Shift+Right',
        keyCode: 'Right',
        modifierFlag: ['Ctrl', 'Alt', 'Shift'],
      },
      previousDisplay: {
        displayString: 'Ctrl+Alt+Shift+Left',
        keyCode: 'Left',
        modifierFlag: ['Ctrl', 'Alt', 'Shift'],
      },
      topLeft: {
        displayString: 'Ctrl+Alt+U',
        keyCode: 'U',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      topRight: {
        displayString: 'Ctrl+Alt+I',
        keyCode: 'I',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      bottomLeft: {
        displayString: 'Ctrl+Alt+J',
        keyCode: 'J',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      bottomRight: {
        displayString: 'Ctrl+Alt+K',
        keyCode: 'K',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      firstThird: {
        displayString: 'Ctrl+Alt+D',
        keyCode: 'D',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      centeredThird: {
        displayString: 'Ctrl+Alt+F',
        keyCode: 'F',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      lastThird: {
        displayString: 'Ctrl+Alt+G',
        keyCode: 'G',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      firstTwoThirds: {
        displayString: 'Ctrl+Alt+E',
        keyCode: 'E',
        modifierFlag: ['Ctrl', 'Alt'],
      },
      lastTwoThirds: {
        displayString: 'Ctrl+Alt+T',
        keyCode: 'T',
        modifierFlag: ['Ctrl', 'Alt'],
      }
    };
  }

  // IPC handlers
  ipcMain.handle('getDefaultShortcuts', () => getDefaultShortcuts());

  ipcMain.handle('linux-getAllApps', async () => {
    const apps = await getLinuxApps();
    return apps;
  });

  ipcMain.handle('linux-getFrontmostApp', async () => {
    try {
      // Use xdotool to get the active window
      const { stdout } = await execAsync('xdotool getactivewindow getwindowname');
      return stdout.trim();
    } catch (e) {
      return 'Unknown';
    }
  });

  ipcMain.handle('linux-getWorkspaceEnabled', () => workspaceEnabled);

  ipcMain.handle('linux-setWorkspaceEnabled', (event, enabled) => {
    workspaceEnabled = enabled;
    store.set('workspaceEnabled', enabled);
    
    if (enabled) {
      console.log('Linux: Workspace features enabled (limited functionality)');
      // TODO: Implement workspace window management for Linux
    } else {
      console.log('Linux: Workspace features disabled');
    }
    
    return true;
  });

  ipcMain.handle('linux-getShortcuts', () => {
    return store.get('shortcuts') || getDefaultShortcuts();
  });

  ipcMain.handle('linux-setShortcuts', (event, newShortcuts) => {
    store.set('shortcuts', newShortcuts);
    return true;
  });

  ipcMain.handle('linux-getTagOptions', () => {
    return store.get('workspaceTagOptions') || [];
  });

  ipcMain.handle('linux-setTagOptions', (event, options) => {
    store.set('workspaceTagOptions', options);
    return true;
  });

  ipcMain.handle('linux-getNumOfApps', () => {
    return store.get('workspaceNumOfApps') || 5;
  });

  ipcMain.handle('linux-setNumOfApps', (event, num) => {
    store.set('workspaceNumOfApps', num);
    return true;
  });

  ipcMain.handle('linux-moveWindow', async (event, direction) => {
    try {
      // Use wmctrl or xdotool for window management
      let command = '';
      switch (direction) {
        case 'left':
          command = 'wmctrl -r :ACTIVE: -e 0,0,0,960,1080';
          break;
        case 'right':
          command = 'wmctrl -r :ACTIVE: -e 0,960,0,960,1080';
          break;
        case 'maximize':
          command = 'wmctrl -r :ACTIVE: -b toggle,maximized_vert,maximized_horz';
          break;
        default:
          break;
      }
      
      if (command) {
        await execAsync(command);
      }
    } catch (e) {
      console.error('Linux window management error:', e);
    }
  });

  // Monitor for display changes (basic implementation)
  let displayMonitorInterval;
  
  function startDisplayMonitor() {
    displayMonitorInterval = setInterval(async () => {
      try {
        // Check for display changes using xrandr
        const { stdout } = await execAsync('xrandr --query');
        // Parse and detect changes
        // This is a simplified version - real implementation would track state
      } catch (e) {
        // Handle error
      }
    }, 5000); // Check every 5 seconds
  }

  function stopDisplayMonitor() {
    if (displayMonitorInterval) {
      clearInterval(displayMonitorInterval);
      displayMonitorInterval = null;
    }
  }

  // Start monitoring if workspace is enabled
  if (workspaceEnabled) {
    startDisplayMonitor();
  }

  // Cleanup on app quit
  ipcMain.on('before-quit', () => {
    stopDisplayMonitor();
  });

  console.log('Linux workspace IPC initialized');
}

module.exports = { initWorkspaceIPC };