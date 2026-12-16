#!/usr/bin/env node
// Compares a bank with its last committed version and refuses edits that trade a playable question for a
// provable one: too many answers removed, prompts that cite a source, changed or missing ids.
// Usage: node tools/guard.mjs <topic> [...]            compare with the last commit
//        node tools/guard.mjs <topic> --base old.json  compare with a saved copy
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readJson, checkBank, overreach } from './lib.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), args = process.argv.slice(2), at = args.indexOf('--base'), base = at < 0 ? null : args.splice(at, 2)[1]; let bad = 0;
for (const topic of args) {
  const path = `content/banks/${topic}.json`, now = readJson(root + path), out = checkBank(now).errors;
  const old = base ? readJson(base) : JSON.parse(execFileSync('git', ['show', `HEAD:${path}`], { cwd: root, maxBuffer: 1 << 28 }));
  const ids = old.prompts.map(p => p.id), left = now.prompts.map(p => p.id);
  if (left.some(i => !ids.includes(i))) out.push('new ids appeared'); if (left.length < ids.length - 3) out.push(`only ${left.length} of ${ids.length} prompts left`);
  out.push(...overreach(old, now)); bad += out.length;
  console.log(`${topic}: ${out.length ? 'REFUSED' : 'ok'}`); out.forEach(o => console.log('  ' + o));
}
process.exit(bad ? 1 : 0);
