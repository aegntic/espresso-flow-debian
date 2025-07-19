module.exports = {
  platform: process.platform,
  port: process.env.PORT ? process.env.PORT : 3000,
  title: 'espresso Flow i18n',
  languages: ['en', 'fr'], //, 'zh', 'ja'],
  fallbackLng: 'en',
  namespace: 'translation',
};
