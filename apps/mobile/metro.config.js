// Metro con soporte de monorepo (pnpm): Expo detecta la raíz del workspace automáticamente.
const { getDefaultConfig } = require('expo/metro-config');
module.exports = getDefaultConfig(__dirname);
