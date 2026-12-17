// Sets one version on every published package, so they always move in lockstep
// (decision 14, P6). Usage: npm run version:set -- 0.3.0
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const version = process.argv[2];
if (!version || !/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error('Usage: npm run version:set -- <version>, for example 0.3.0');
  process.exit(1);
}

const packages = ['packages/core', 'packages/angular', 'packages/react'];
for (const dir of packages) {
  const file = `${dir}/package.json`;
  if (!existsSync(file)) continue;
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  pkg.version = version;
  // The framework packages depend on exactly the same version of the core.
  if (pkg.dependencies?.['@beez365/scheduler-core']) {
    pkg.dependencies['@beez365/scheduler-core'] = version;
  }
  writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
  console.log(`${pkg.name} -> ${version}`);
}

// The core also states its version in code; keep it in step.
const index = 'packages/core/src/index.ts';
writeFileSync(index, readFileSync(index, 'utf8').replace(/CORE_VERSION = '[^']*'/, `CORE_VERSION = '${version}'`));
