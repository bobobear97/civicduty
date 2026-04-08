const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Tell Metro to watch the whole monorepo for file changes
config.watchFolders = [monorepoRoot];

// Tell Metro where to look for packages — check local first, then root
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Force react and react-native to always resolve from one place.
// Without this, Metro can load two separate copies of these packages,
// which breaks native module registration and causes PlatformConstants errors.
config.resolver.extraNodeModules = {
  'react': path.resolve(monorepoRoot, 'node_modules/react'),
  'react-native': path.resolve(monorepoRoot, 'node_modules/react-native'),
};

// Required for web: allows Metro to handle import.meta syntax used by Expo Router
config.transformer.unstable_allowRequireContext = true;
config.resolver.unstable_enablePackageExports = true;

module.exports = config;
