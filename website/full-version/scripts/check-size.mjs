import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

const budgets = JSON.parse(readFileSync('budgets.json', 'utf8'));
for (const locale of ['fr','en']) {
  const html = readFileSync('.next/server/app/' + locale + '.html','utf8');
  const assets = new Set([...html.matchAll(/(?:href|src)="\/_next\/(static\/[^"?]+\.(?:js|css))/g)].map(m => m[1]));
  const size = path => gzipSync(readFileSync('.next/' + path)).length;
  const sum = paths => paths.reduce((n,p) => n + size(p),0);
  const js = sum([...assets].filter(p => p.endsWith('.js')));
  const shell = sum([...assets]) + gzipSync(html).length;
  console.log({ locale, jsGzipBytes: js, htmlCssJsGzipBytes: shell });
  assert(js > 0 && js <= budgets.jsKiB * 1024, 'Initial JS budget');
  assert(shell <= budgets.viewKiB * 1024, 'Static shell budget');
}
