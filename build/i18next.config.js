const i18n = require('i18next');
const isDev = require('electron-is-dev');
const i18nextBackend = require('i18next-fs-backend');
const config = require('./app.config');
const path = require('path');

const isMac = process.platform === 'darwin';
const prependPath = isMac && !isDev ? path.join(process.resourcesPath, '..') : '.';

const i18nextOptions = {
  backend: {
    loadPath: isDev
      ? './src/assets/locales/{{lng}}/{{ns}}.json'
      : prependPath + '/assets/locales/{{lng}}/{{ns}}.json',
    addPath: isDev ? './src/assets/locales/{{lng}}/{{ns}}.missing.json' : undefined,
    jsonIndent: 2,
  },
  interpolation: {
    escapeValue: false,
  },
  saveMissing: true,
  fallbackLng: config.fallbackLng,
  whitelist: config.languages,
  react: {
    wait: false,
  },
};

i18n.use(i18nextBackend);

if (!i18n.isInitialized) {
  i18n.init(i18nextOptions);
}

module.exports = i18n;
