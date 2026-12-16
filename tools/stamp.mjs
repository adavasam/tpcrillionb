#!/usr/bin/env node
// Adds ?v=<version> to the site's own scripts and styles in a built copy, so browsers never mix old and new files.
// Usage: node tools/stamp.mjs <dir> <version>
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const [dir, version] = process.argv.slice(2); if (!dir || !/^[\w.-]+$/.test(version || '')) { console.error('Usage: stamp.mjs <dir> <version>'); process.exit(1); }
let n = 0; const add = (_, before, path, after) => { n++; return `${before}${path}?v=${version}${after}`; };
const html = dir + '/index.html'; writeFileSync(html, readFileSync(html, 'utf8').replace(/((?:href|src)=")((?:js\/[\w-]+\.mjs|style\.css))(")/g, add));
for (const f of readdirSync(dir + '/js')) if (f.endsWith('.mjs')) writeFileSync(`${dir}/js/${f}`, readFileSync(`${dir}/js/${f}`, 'utf8').replace(/(from ')(\.\/[\w-]+\.mjs)(')/g, add));
console.log(`Stamped ${n} references with ${version}`);
