// Writes dist/styles.css: the BEEZ theme from the core, then the component styles.
// An app loads this one file.
import { readFileSync, writeFileSync } from 'node:fs';
import { themeCss } from '@beez365/scheduler-core';

const components = readFileSync(new URL('./src/styles.css', import.meta.url), 'utf8');
writeFileSync(new URL('./dist/styles.css', import.meta.url), `${themeCss()}\n${components}`);
console.log('Wrote dist/styles.css');
