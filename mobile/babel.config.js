module.exports = function (api) {
  // Bust any stale NativeWind/css-interop babel cache from earlier installs.
  api.cache.using(() => 'no-nativewind-v1');
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-reanimated/plugin'],
  };
};
