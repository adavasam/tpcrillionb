#!/usr/bin/env node
// Usage: node tools/check-bank.mjs content/banks/topic.json [...]
import { readJson, checkBank } from './lib.mjs';
let bad = 0;
for (const path of process.argv.slice(2)) {
  let r, n = 0, mix = {};
  try { const b = readJson(path); r = checkBank(b); n = b.prompts?.length || 0; for (const p of b.prompts || []) mix[p.difficulty] = (mix[p.difficulty] || 0) + 1; } catch (e) { r = { errors: [e.message], warnings: [] }; }
  console.log(`${path}: ${n} prompts ${JSON.stringify(mix)}, ${r.errors.length} errors, ${r.warnings.length} warnings`);
  r.errors.forEach(e => console.log('  ERROR ' + e)); r.warnings.forEach(w => console.log('  warn  ' + w));
  bad += r.errors.length;
}
process.exit(bad ? 1 : 0);
