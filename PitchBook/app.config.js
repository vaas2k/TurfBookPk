const app = require('./app.json');

module.exports = ({ config }) => {
  const base = { ...config, ...app.expo };
  const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  const plugins = [...(base.plugins ?? [])];
  const windowsCmakePlugin = './scripts/with-windows-android-cmake-paths';

  if (process.env.EXPO_PUBLIC_CLOSED_TEST_MODE === 'true' && process.env.EXPO_PUBLIC_CLOSED_TEST_STORE_BUILD === 'true') {
    for (const [name, value] of [
      ['EXPO_PUBLIC_API_URL', process.env.EXPO_PUBLIC_API_URL],
      ['EXPO_PUBLIC_PRIVACY_POLICY_URL', process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL],
    ]) {
      if (!value || !value.startsWith('https://')) throw new Error(`${name} must be a public HTTPS URL for closed-test store builds`);
    }
  }

  if (!plugins.includes(windowsCmakePlugin)) {
    plugins.push(windowsCmakePlugin);
  }

  return {
    ...base,
    plugins,
    android: {
      ...base.android,
      config: googleMapsApiKey ? { googleMaps: { apiKey: googleMapsApiKey } } : base.android.config,
    },
    ios: {
      ...base.ios,
      config: googleMapsApiKey ? { googleMapsApiKey } : base.ios.config,
    },
  };
};
