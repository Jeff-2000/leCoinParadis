/**
 * No network credentials. Print bounded read-only queries for Figma MCP,
 * then assemble their JSON responses in a Git-ignored review directory.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const dir = 'raw-export/';
const baseline = JSON.parse(readFileSync('scripts/figma/reviewed.json','utf8'));
const ids = baseline.groups.map(group => group.id);
const load = file => JSON.parse(readFileSync(dir + file + '.json','utf8'));
mkdirSync(dir, {recursive:true});
const query = (name, source) => writeFileSync(dir + name + '.js',source + '\n');

query('collections', `const result = [];
for (const id of ${JSON.stringify(ids)}) {
  const c = await figma.variables.getVariableCollectionByIdAsync(id);
  if (!c) throw Error(id);
  result.push({id,name:c.name,modes:c.modes.map(m=>[m.modeId,m.name]),ids:c.variableIds});
}
return result`);
query('type-ids', `return (await figma.getLocalTextStylesAsync())
.filter(s=>s.name.startsWith("CP/")).map(s=>s.id)`);

if (!existsSync(dir+'collections.json') || !existsSync(dir+'type-ids.json')) {
  console.log('Read collections.js and type-ids.js through Figma MCP. Save JSON responses beside each query.');
  process.exit(0);
}
const groups = load('collections');
assert.deepEqual(groups.map(g=>g.id),ids);
const all = groups.flatMap(g=>g.ids);
const batch = 150;
const files = [];
for (let i=0; i<all.length; i+=batch) {
  const name = 'batch-' + i;
  files.push(name);
  query(name,`const rows=[];
for(const id of ${JSON.stringify(all.slice(i,i+batch))}) {
  const v=await figma.variables.getVariableByIdAsync(id);
  if(!v) throw Error(id);
  rows.push([id,v.name,v.valuesByMode]);
}
return rows`);
}
query('styles', `const out=[];
for(const id of ${JSON.stringify(load('type-ids'))}) {
  const s=await figma.getStyleByIdAsync(id);
  if(!s||s.type!=='TEXT') throw Error(id);
  out.push({name:s.name,font:s.fontName,size:s.fontSize,line:s.lineHeight,
    tracking:s.letterSpacing,casing:s.textCase,bindings:s.boundVariables});
}
return out`);
if (![...files,'styles'].every(file=>existsSync(dir+file+'.json'))) {
  console.log('Read the batch and styles queries through MCP. Save each JSON response, then rerun.');
  process.exit(0);
}
const rows = files.flatMap(load);
assert.deepEqual(rows.map(r=>r[0]),all);
const index = new Map(rows.map(r=>[r[0],r]));
const snapshot = {
  groups: groups.map(({id,name,modes,ids})=>({id,name,modes,rows:ids.map(i=>index.get(i))})),
  styles: load('styles'),
};
// Only known public-copy corrections. Review every new value manually before promotion.
const candidate = JSON.stringify(snapshot,null,2)
  .replace(/Palmeraie/gi,'Bonoumin')
  .replace(/\+225(?:\s\d{2}){5}(?!\d)/g, phone =>
    phone.endsWith('00 00 00 00') ? phone : '{phone}')
  .replace(/SARLU · RCCM [^"]+/g,'{legalIdentity}');
writeFileSync(dir + 'candidate.json',candidate+'\n');
console.log('Review raw-export/candidate.json for accuracy, data minimization and attribution before promotion.');
