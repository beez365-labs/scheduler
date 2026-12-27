// Copies the component styles to dist/styles.css, the one file an app loads.
// The theme's colours are added by the component (src/theme.tsx says why).
import { copyFileSync } from 'node:fs';

copyFileSync(new URL('./src/styles.css', import.meta.url), new URL('./dist/styles.css', import.meta.url));
console.log('Wrote dist/styles.css');
