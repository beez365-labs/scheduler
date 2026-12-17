// Writes dist/theme.css and dist/mappings/primeng.css from the compiled theme
// module, so the stylesheets and the runtime injection always match.
import { mkdirSync, writeFileSync } from 'node:fs';
import { primengMappingCss, themeCss } from './dist/theme.js';

writeFileSync(new URL('./dist/theme.css', import.meta.url), themeCss());
mkdirSync(new URL('./dist/mappings/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/mappings/primeng.css', import.meta.url), primengMappingCss());
console.log('Wrote dist/theme.css and dist/mappings/primeng.css');
