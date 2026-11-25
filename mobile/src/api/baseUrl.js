import { Platform } from 'react-native';
import Constants from 'expo-constants';

const DEFAULT_API_PORT = '3000';

function isLoopbackHost(host) {
  if (!host) return true;
  const h = String(host).toLowerCase();
  return (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '10.0.2.2' ||
    h === '::1' ||
    h === '[::1]'
  );
}

function parseConfiguredUrl(raw) {
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

/** Host the phone/emulator already used to reach Metro (your PC). */
function getExpoDevMachineHost() {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants.manifest?.debuggerHost ||
    null;

  if (typeof hostUri !== 'string' || !hostUri.trim()) return null;
  // hostUri can be "192.168.1.34:8081" or include a path
  const hostPort = hostUri.split('/')[0];
  return hostPort.split(':')[0]?.trim() || null;
}

function isAndroidEmulator() {
  return Platform.OS === 'android' && Constants.isDevice === false;
}

/**
 * Resolve API base URL so the same .env works on:
 * - iOS simulator (loopback)
 * - Android emulator (10.0.2.2)
 * - Physical device (LAN IP from Expo/Metro)
 *
 * Non-loopback EXPO_PUBLIC_API_BASE_URL values are used as-is (staging / fixed LAN).
 */
export function resolveApiBaseUrl() {
  const raw = process.env.EXPO_PUBLIC_API_BASE_URL;
  const configured =
    typeof raw === 'string' && raw.trim() ? raw.trim().replace(/\/$/, '') : '';

  if (!configured) {
    throw new Error(
      'EXPO_PUBLIC_API_BASE_URL is not set. Copy mobile/.env.example to mobile/.env.',
    );
  }

  if (configured === 'auto') {
    return resolveDevBaseUrl(DEFAULT_API_PORT);
  }

  const parsed = parseConfiguredUrl(configured);
  if (!parsed) {
    throw new Error(`EXPO_PUBLIC_API_BASE_URL is invalid: ${configured}`);
  }

  // Staging / production / explicit LAN IP — leave alone.
  if (!isLoopbackHost(parsed.hostname)) {
    return configured;
  }

  // Local loopback in .env — rewrite per device class in development.
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    const port = parsed.port || DEFAULT_API_PORT;
    return resolveDevBaseUrl(port);
  }

  return configured;
}

function resolveDevBaseUrl(port) {
  // Android emulator: always use the host-loopback alias (most reliable on Windows).
  // Do this before Metro LAN — some emulator builds can't route to the host LAN IP.
  if (isAndroidEmulator()) {
    return `http://10.0.2.2:${port}`;
  }

  const metroHost = getExpoDevMachineHost();

  // Physical device (Expo Go / dev client): reuse the LAN IP Metro already used.
  if (metroHost && !isLoopbackHost(metroHost)) {
    return `http://${metroHost}:${port}`;
  }

  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${port}`;
  }

  return `http://127.0.0.1:${port}`;
}
