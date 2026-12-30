#!/usr/bin/env node
// Syntax-checks every module in src/, test/ and scripts/ plus the dev server.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const files = ['serve.js'];
for (const dir of ['src', 'src/stages', 'test', 'scripts']) {
  for (const name of readdirSync(dir)) if (/\.(js|mjs)$/.test(name)) files.push(join(dir, name));
}
let failed = 0;
for (const file of files) {
  const res = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (res.status !== 0) failed++;
}
console.log(`${files.length - failed}/${files.length} files passed the syntax check`);
process.exit(failed ? 1 : 0);
