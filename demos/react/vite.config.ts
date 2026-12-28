import { defineConfig } from 'vite';

export default defineConfig({
  // A relative base, so the built demo works under any path.
  base: './',
  build: {
    // The licence of every package in the demo, for LICENSES.txt in the download.
    license: { fileName: 'licences-of-packages.md' },
    rolldownOptions: {
      // "use client" means nothing in a page without a server, so there is nothing to warn about.
      onwarn(warning, warn) {
        if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') {
          warn(warning);
        }
      },
    },
  },
});
