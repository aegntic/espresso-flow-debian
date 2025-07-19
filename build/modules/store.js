const Store = require('electron-store');

const schema = {
  user: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      email: { type: 'string' },
      token: { type: 'string' },
    },
    additionalProperties: { type: 'string' },
  },
  tutorial: { type: 'boolean' },
  updatedFlag: { type: 'boolean' },
  touchEnabled: { type: 'boolean', default: true },
  touchSnappingEnabled: { type: 'boolean', default: true },
  hideCursorEnabled: { type: 'boolean', default: true },
  jotPenEnabled: { type: 'boolean', default: true },
  jotNotificationSent: { type: 'boolean', default: false },
  jotPageSeen: { type: 'boolean', default: false },
  chargePageSeen: { type: 'boolean', default: false },
  jotOnboardingDone: { type: 'boolean', default: false },
  workspaceEnabled: { type: 'boolean', default: true },
  rotationLockEnabled: { type: 'boolean', default: false },
  lockedDisplays: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { anyOf: [{ type: 'number' }, { type: 'string' }] },
        locked: { type: 'boolean' },
      },
    },
    default: [],
  },
  releaseTutorial: {
    type: 'object',
    properties: {
      version: { type: 'string' },
      completed: { type: 'boolean' },
    },
    default: {
      version: '',
      completed: false,
    },
  },
  onboarding: {
    type: 'object',
    properties: {
      initial: { type: 'boolean' },
      display: { type: 'boolean' },
      workspace: { type: 'boolean' },
    },
    default: {
      initial: false,
      display: false,
      workspace: false,
    },
  },
  savedApps: {
    type: 'array',
    items: { type: 'string' },
    default: [],
  },
  contextApps: {
    type: 'array',
    // items: { type: 'string' },
    default: [],
  },
  savedWebpages: {
    type: 'array',
    default: [],
  },
  shortcuts: {
    type: 'object',
    properties: {
      leftHalf: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: {
            type: 'array',
            items: { type: 'string' },
          },
        },
      },
      rightHalf: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: {
            type: 'array',
            items: { type: 'string' },
          },
        },
      },
      topHalf: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      bottomHalf: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      maximize: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      nextDisplay: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      previousDisplay: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      topLeft: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      topRight: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      bottomLeft: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      bottomRight: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      firstThird: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      centerThird: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      lastThird: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      firstTwoThirds: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
      lastTwoThirds: {
        type: 'object',
        properties: {
          displayString: { type: 'string' },
          keyCode: { type: 'number' },
          modifierFlag: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
  contextShortcuts: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        shortcut: {
          type: 'object',
          properties: {
            keyCode: { type: 'string' },
            modifierFlag: { type: 'array', items: { type: 'string' } },
            displayString: { type: 'string' },
          },
        },
      },
    },
  },
  workspaces: {
    type: 'array',
    default: [],
    items: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        arrangement: { type: 'string' },
        starred: { type: 'boolean' },
        gradient: { type: 'string' },
        displays: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: {
                anyOf: [
                  {
                    type: 'integer',
                  },
                  {
                    type: 'string',
                  },
                ],
              },
              name: { type: 'string' },
              type: { type: 'string' },
              touch: { type: 'boolean' },
              location: {
                type: 'object',
                properties: {
                  x: { type: 'number' },
                  y: { type: 'number' },
                },
              },
              orientation: { type: 'number' },
              resolution: {
                type: 'object',
                properties: {
                  x: { type: 'number' },
                  y: { type: 'number' },
                },
              },
              is_main: { type: 'boolean' },
              is_mirror: { type: 'boolean' },
              brightness: { type: 'number' },
              contrast: { type: 'number' },
              colour_preset: { type: 'number' },
              volume: { type: 'number' },
              is_locked: { type: 'boolean' },
              ddc_enabled: { type: 'boolean' },
              autobrightness: { type: 'boolean' },
              apps: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    icon: { type: 'string' },
                  },
                },
              },
              arrangement: { type: 'string' },
            },
          },
        },
      },
    },
  },
  espressoChargePopupClear: { type: 'boolean', default: false },
  mapping: { type: 'object', default: {} },
  deviceState: { type: 'object' },
  displaySerialNumbers: {
    type: 'array',
    default: [],
    items: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        serialNumber: { type: 'number' },
      },
    },
  },
  glideEnabled: { type: 'boolean', default: true },
  glideValid: { type: 'boolean', default: false },
  accessGranted: { type: 'boolean', default: false },
  sysexInstalled: { type: 'boolean', default: false },
  displayConnected: { type: 'boolean', default: false },
  displayDriven: { type: 'boolean', default: false },
  inAppsDir: { type: 'boolean', default: false },
  needsApproval: { type: 'boolean', default: false },
};

// Store creation fails if the existing store doesn't match the schema
// electron-store doesn't appear to have any way of handling this,
// so we just wipe out conflicts

const tmpStore = new Store();
let badEntries = [];

Object.entries(tmpStore.store).forEach(([k, v]) => {
  if (!schema[k]) return;

  const expectedType = schema[k].type;
  const actualType = v instanceof Array ? 'array' : typeof v;

  if (expectedType !== actualType) {
    console.log(`Type mismatch for: ${k}, expected: ${expectedType}, actual: ${actualType}`);
    badEntries.push(k);
  }
});

for (const entry of badEntries) {
  tmpStore.delete(entry);
}

const store = new Store({ schema, clearInvalidConfig: true, watch: true });

module.exports = { store };
