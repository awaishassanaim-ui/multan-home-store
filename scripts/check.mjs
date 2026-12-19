// Site checks. CI runs this on every push and pull request; deploys only happen when it passes.
// No dependencies: run locally with `node scripts/check.mjs`.
import fs from 'node:fs';
import vm from 'node:vm';

const failures = [];
const ok = (m) => console.log('ok   ' + m);
const bad = (m) => { failures.push(m); console.error('FAIL ' + m); };
const read = (f) => fs.readFileSync(f, 'utf8');

const html = read('index.html');

// 1. Every inline script compiles.
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
scripts.forEach((src, i) => {
  try { new vm.Script(src, { filename: `inline-script-${i + 1}.js` }); ok(`inline script ${i + 1} compiles`); }
  catch (e) { bad(`inline script ${i + 1}: ${e.message}`); }
});

// 2. Page landmarks the store depends on.
for (const id of ['view', 'q', 'camBtn', 'cartBtn', 'drawer', 'vsModal', 'file', 'bnav']) {
  html.includes(`id="${id}"`) ? ok(`#${id} present`) : bad(`missing element #${id}`);
}
html.includes('<title>') ? ok('page has a title') : bad('missing <title>');

// 3. Local files the page loads exist.
const refs = new Set(['lib/tf.min.js', 'model/centernet.json', 'embeddings.json']);
for (const m of html.matchAll(/(?:src|href)="((?:img|lib|model)\/[^"$]+)"/g)) refs.add(m[1]);
for (let i = 1; i <= 4; i++) refs.add(`img/try/try${i}.jpg`);
const products = (html.match(/\{id:\d+,cat:'/g) || []).length;
for (let i = 1; i <= products; i++) refs.add(`img/p${String(i).padStart(2, '0')}.jpg`);
let missing = 0;
for (const r of refs) if (!fs.existsSync(r)) { missing++; bad(`missing file ${r}`); }
if (!missing) ok(`${refs.size} referenced files exist`);

// 4. Every product has a photo-search fingerprint.
const emb = JSON.parse(read('embeddings.json'));
emb.items.length === products ? ok(`${products} products have search fingerprints`) : bad(`${products} products but ${emb.items.length} fingerprints in embeddings.json`);
emb.items.every((it) => Buffer.from(it.v, 'base64').length === emb.dims) ? ok(`fingerprints are ${emb.dims}-dimensional`) : bad('a fingerprint has the wrong size');

// 5. Image model weights are complete.
const mj = JSON.parse(read('model/centernet.json'));
const weights = read('model/' + mj.weightsManifest[0].paths[0]).trim();
weights.length === mj.b64Length ? ok('model weights file complete') : bad(`model weights are ${weights.length} chars, expected ${mj.b64Length}`);
const bytes = Buffer.from(weights, 'base64').length;
const size = { float16: 2, uint8: 1, uint16: 2 };
const need = mj.weightsManifest[0].weights.reduce((a, w) => a + w.shape.reduce((p, d) => p * d, 1) * (size[w.quantization?.dtype] ?? 4), 0);
bytes === need ? ok(`model weights decode to ${bytes} bytes`) : bad(`model weights decode to ${bytes} bytes, expected ${need}`);

// 6. Config files parse.
for (const f of ['vercel.json']) { try { JSON.parse(read(f)); ok(`${f} is valid JSON`); } catch (e) { bad(`${f}: ${e.message}`); } }

console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nAll checks passed');
process.exit(failures.length ? 1 : 0);
