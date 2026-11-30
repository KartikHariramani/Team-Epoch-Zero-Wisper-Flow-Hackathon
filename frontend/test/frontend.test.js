// Frontend verification: strict typecheck + production build + sanity checks on the output.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const run = (c) => execSync(c, { stdio: 'inherit', cwd: __dirname });
run('npx tsc --noEmit'); run('npx vite build');
const dist = path.join(__dirname, 'dist'); const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const fail = (m) => { console.error('FAIL:', m); process.exit(1); };
if (/<script(?![^>]*\bsrc=)/i.test(html)) fail('inline <script> would be blocked by the Content-Security-Policy');
if (/https?:\/\/(?!www\.w3\.org)/.test(html.replace(/<meta[^>]*>/g, ''))) fail('index.html references an external origin (hospital LAN may be offline)');
for (const f of ['sw.js', 'manifest.json']) if (!fs.existsSync(path.join(dist, f))) fail(`${f} missing from build`);
const css = fs.readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(path.join(dist, 'assets', f), 'utf8')).join('');
if (/https?:\/\/fonts\.(googleapis|gstatic)/.test(css)) fail('CSS still loads Google Fonts');
console.log('frontend OK');
