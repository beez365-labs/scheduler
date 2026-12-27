// Writes dist/theme.css and the theme mappings from the compiled theme module,
// so the stylesheets and the runtime injection always match.
import { mkdirSync, writeFileSync } from 'node:fs';
import { mantleMappingCss, primengMappingCss, themeCss } from './dist/theme.js';

writeFileSync(new URL('./dist/theme.css', import.meta.url), themeCss());
mkdirSync(new URL('./dist/mappings/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/mappings/primeng.css', import.meta.url), primengMappingCss());
writeFileSync(new URL('./dist/mappings/mantle.css', import.meta.url), mantleMappingCss());
console.log('Wrote dist/theme.css, dist/mappings/primeng.css and dist/mappings/mantle.css');
