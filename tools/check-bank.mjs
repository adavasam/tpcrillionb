#!/usr/bin/env node
// Usage: node tools/check-bank.mjs [--final] content/banks/topic.json [...]
// --final holds every prompt to the standard for approved ones: exactly one answer worth 100.
import { readJson, checkBank } from './lib.mjs';
let bad = 0;
const ready = new Set(readJson(new URL('../content/ready.json', import.meta.url).pathname).ids);
const final = process.argv.includes('--final');
for (const path of process.argv.slice(2).filter(a => a !== '--final')) {
  let r, n = 0, mix = {};
  try { const b = readJson(path); r = checkBank(b, final ? new Set(b.prompts.map(p => p.id)) : ready); n = b.prompts?.length || 0; for (const p of b.prompts || []) mix[p.difficulty] = (mix[p.difficulty] || 0) + 1; } catch (e) { r = { errors: [e.message], warnings: [] }; }
  console.log(`${path}: ${n} prompts ${JSON.stringify(mix)}, ${r.errors.length} errors, ${r.warnings.length} warnings`);
  r.errors.forEach(e => console.log('  ERROR ' + e)); r.warnings.forEach(w => console.log('  warn  ' + w));
  bad += r.errors.length;
}
process.exit(bad ? 1 : 0);
