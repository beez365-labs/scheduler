// Packs the Angular demo as scheduler-demo-<version>.zip for the GitHub release (decision 22).
// The website downloads it, checks its SHA-256 and version.json, and serves it at /tools/scheduler/demo/.
// Run after `ng build angular-demo --base-href ./` (a relative base, so it works under any path):
//   npm run bundle:demo
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const dir = 'dist/angular-demo/browser';
if (!existsSync(`${dir}/index.html`)) {
  console.error(`No demo build in ${dir}. Run: npx ng build angular-demo --base-href ./`);
  process.exit(1);
}
if (!readFileSync(`${dir}/index.html`, 'utf8').includes('<base href="./">')) {
  console.error('The demo must be built with --base-href ./ so it works under any path.');
  process.exit(1);
}

const version = JSON.parse(readFileSync('packages/angular/package.json', 'utf8')).version;
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
writeFileSync(`${dir}/version.json`, JSON.stringify({ tool: 'scheduler', version, tag: `v${version}`, commit }, null, 2) + '\n');

const zip = `scheduler-demo-${version}.zip`;
rmSync(zip, { force: true });
execFileSync('zip', ['-qrX', `../../../${zip}`, '.'], { cwd: dir, stdio: 'inherit' });
console.log(`${zip}: demo ${version} from ${commit.slice(0, 7)}`);
