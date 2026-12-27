// Fails when a component has a hard-coded colour (decision 17): every colour
// must come from a --beez-scheduler-* theme variable. A line can opt out with
// a "theme-check: allow" comment that says why. Usage: npm run check:theme
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const roots = ['packages/angular/src/lib', 'packages/react/src'];
const colour = /#[0-9a-f]{3}(?:[0-9a-f]{3})?\b|\brgba?\(|\bhsla?\(|:\s*(?:white|black)\b/i;
const problems = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      walk(path);
    } else if (/\.(tsx?|scss|css|html)$/.test(name) && !/\.spec\.tsx?$/.test(name)) {
      readFileSync(path, 'utf8').split('\n').forEach((line, i) => {
        // Skip comments that only describe colours, and lines that opt out.
        if (line.includes('theme-check: allow') || /^\s*(\/\/|\*|\/\*)/.test(line)) return;
        if (/white-space/.test(line) && !/#|rgb|hsl/.test(line)) return;
        if (colour.test(line)) problems.push(`${path}:${i + 1}: ${line.trim()}`);
      });
    }
  }
}

roots.forEach(walk);
if (problems.length) {
  console.error(`Hard-coded colours found; use a --beez-scheduler-* variable instead (decision 17):\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('No hard-coded colours in the components.');
