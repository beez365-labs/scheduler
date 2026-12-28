// Packs a demo for the GitHub release: scheduler-demo-<version>.zip (Angular) or
// scheduler-demo-react-<version>.zip. The website downloads it, checks its SHA-256 and
// version.json, and serves it (decision 22). LICENSES.txt has the licence of everything in it.
//   npm run bundle:demo          npm run bundle:react-demo
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const demos = {
  angular: {
    dir: 'dist/angular-demo/browser',
    tool: 'scheduler',
    zip: 'scheduler-demo',
    // The first file comes from the build, for every npm package in the demo.
    licences: ['dist/angular-demo/3rdpartylicenses.txt', 'packages/core/THIRD_PARTY_NOTICES.md'],
    // A package that must be in the licences, to notice when the build stops writing them.
    expect: ['@angular/core', '@primeuix/themes'],
  },
  react: {
    dir: 'demos/react/dist',
    tool: 'scheduler-react',
    zip: 'scheduler-demo-react',
    licences: ['demos/react/dist/licences-of-packages.md', 'demos/react/INTER_FONT_LICENSE.md', 'packages/core/THIRD_PARTY_NOTICES.md'],
    expect: ['react-dom', '@mantle-ui/react', 'react-transition-group', 'SIL OPEN FONT LICENSE', '@primeuix/themes'],
  },
};

function stop(message) {
  console.error(message);
  process.exit(1);
}

const demo = demos[process.argv[2] ?? 'angular'];
if (!demo) {
  stop('Usage: node scripts/demo-bundle.mjs angular|react');
}
const { dir } = demo;
if (!existsSync(`${dir}/index.html`)) {
  stop(`No demo build in ${dir}.`);
}
if (/(?:src|href)="\/(?!\/)/.test(readFileSync(`${dir}/index.html`, 'utf8'))) {
  stop('The demo must be built with a relative base, so it works under any path.');
}

const version = JSON.parse(readFileSync('packages/core/package.json', 'utf8')).version;
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
writeFileSync(`${dir}/version.json`, JSON.stringify({ tool: demo.tool, version, tag: `v${version}`, commit }, null, 2) + '\n');

const licences = ['LICENSE', ...demo.licences].map(file => readFileSync(file, 'utf8').trim()).join('\n\n' + '='.repeat(80) + '\n\n');
const missing = demo.expect.filter(name => !licences.includes(name));
if (missing.length) {
  stop(`No licence text for: ${missing.join(', ')}`);
}
writeFileSync(`${dir}/LICENSES.txt`, licences + '\n');

const zip = `${demo.zip}-${version}.zip`;
rmSync(zip, { force: true });
execFileSync('zip', ['-qrX', resolve(zip), '.'], { cwd: dir, stdio: 'inherit' });
console.log(`${zip}: demo ${version} from ${commit.slice(0, 7)}`);
