/**
 * Forwards host:3000 into the Android emulator loopback so
 * http://127.0.0.1:3000 and http://10.0.2.2:3000 both reach the PMS API.
 * Safe to run when adb/emulator is missing — exits 0 either way.
 */
const { execSync } = require('child_process');

try {
  execSync('adb reverse tcp:3000 tcp:3000', { stdio: 'inherit' });
  console.log('[api:adb] tcp:3000 → host:3000');
} catch {
  console.warn(
    '[api:adb] skipped (adb missing or no device). Emulator may still use 10.0.2.2.',
  );
}
