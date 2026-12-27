import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// The tests run in a real Chrome, like the Angular tests: focus and the native
// <dialog> can't be trusted in a simulated browser. It uses the Chrome that is
// installed; set CHROME_BIN when it is in an unusual place.
const executablePath = process.env['CHROME_BIN'];

export default defineConfig({
  test: {
    include: ['src/**/*.spec.{ts,tsx}'],
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright({ launchOptions: executablePath ? { executablePath } : { channel: 'chrome' } }),
      instances: [{ browser: 'chromium' }],
    },
  },
});
