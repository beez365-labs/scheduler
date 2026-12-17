// Runs the core tests in time zones with and without daylight saving, so date
// maths that only breaks on a clock change is caught. Usage: npm run test:timezones
import { spawnSync } from 'node:child_process';

const zones = ['UTC', 'Australia/Melbourne', 'America/New_York', 'Asia/Kolkata'];
let failed = false;
for (const zone of zones) {
  console.log(`\n=== ${zone} ===`);
  const result = spawnSync('npx', ['vitest', 'run'], { stdio: 'inherit', env: { ...process.env, TZ: zone }, shell: process.platform === 'win32' });
  failed ||= result.status !== 0;
}
process.exit(failed ? 1 : 0);
