import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import assert from 'node:assert/strict';

const snapshot = JSON.parse(readFileSync(new URL('reviewed.json', import.meta.url), 'utf8'));
const { groups, styles } = snapshot;
const [primitives, roles, type, layout, space, motion, locale] = groups;
const byId = new Map();
assert.deepEqual(groups.map(g => g.name.split(' · ').pop()),
  ['Primitives','Roles','Type','Layout','Space & Radius','Motion','Locale']);
for (const group of groups) {
  const keys = new Set();
  for (const [id, key, values] of group.rows) {
    assert(!keys.has(key) && !byId.has(id), 'Duplicate variable ' + key);
    keys.add(key);
    byId.set(id, { key, values, group });
    for (const [mode] of group.modes) assert(values[mode] != null, 'Missing mode for ' + key);
  }
}
function resolve(id, mode, trail = []) {
  const variable = byId.get(id);
  assert(variable && !trail.includes(id), 'Broken or cyclic reference ' + id);
  const { group, values } = variable;
  const value = values[mode] ?? (group.modes.length === 1 ? values[group.modes[0][0]] : undefined);
  assert(value != null, 'Missing mode ' + mode);
  return value.type === 'VARIABLE_ALIAS' ? resolve(value.id, mode, [...trail, id]) : value;
}
function emit(file, text) {
  if (process.argv.includes('--check')) {
    assert(readFileSync(file, 'utf8') === text, 'Generated file differs: ' + file);
  } else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
}
const slug = name => name.toLowerCase().replace(/[ /]+/g, '-');
const number = n => Number(n.toFixed(5));
function cssValue(key, v) {
  if (typeof v === 'boolean') return Number(v);
  if (typeof v === 'string') {
    if (key.startsWith('font/')) return JSON.stringify(v);
    assert(/^linear \(scroll-linked\)$|^cubic-bezier\([\d., ]+\)$/.test(v), key);
    return v.startsWith('linear') ? 'linear' : v;
  }
  if (typeof v === 'number') {
    if (/^(parallax|scale)\/|^layout\/columns$/.test(key)) return number(v);
    return number(v) + (/^(duration|stagger)\//.test(key) ? 'ms' : 'px');
  }
  const rgb = [v.r,v.g,v.b].map(x => Math.round(x * 255)).join(' ');
  assert(!rgb.includes('NaN') && Number.isFinite(v.a), key);
  return 'rgb(' + rgb + ' / ' + number(v.a) + ')';
}
function vars(group, mode) {
  const modeId = group.modes.find(([,label]) => label === mode)?.[0];
  assert(modeId, mode);
  return group.rows.map(([id,key]) => {
    // A color role and a numeric stroke both use stroke/focus in Figma.
    const prefix = group === roles && /^(space|stroke)\//.test(key) ? 'role-' : '';
    return '  --cp-' + prefix + slug(key) + ': ' + cssValue(key,resolve(id,modeId)) + ';';
  }).join('\n');
}
const block = (selector, content) => selector + ' {\n' + content + '\n}';
const responsive = mode => vars(type,mode) + '\n' + vars(layout,mode);
const css = [
  '/* Generated. Edit the reviewed export and regenerate. */',
  block(':root',[vars(primitives,'Mode 1'),vars(space,'Value'),responsive('Mobile'),
    vars(roles,'Light'),vars(motion,'Full'),'  color-scheme: light;'].join('\n')),
  '@media (min-width: 768px) {\n' + block(':root',responsive('Tablet')) + '\n}',
  '@media (min-width: 1024px) {\n' + block(':root',responsive('Desktop')) + '\n}',
  block(':root[data-theme="dark"]',vars(roles,'Dark') + '\n  color-scheme: dark;'),
  '@media (prefers-color-scheme: dark) {\n' +
    block(':root:not([data-theme="light"])',vars(roles,'Dark') + '\n  color-scheme: dark;') + '\n}',
  block(':root[data-motion="lite"]',vars(motion,'Lite')),
  block(':root[data-motion="reduced"]',vars(motion,'Reduced')),
  '@media (prefers-reduced-motion: reduce) {\n' +
    block(':root, :root[data-motion]',vars(motion,'Reduced')) + '\n}',
];
const effects = JSON.parse(readFileSync(new URL('effects.json', import.meta.url), 'utf8'));
const shadows = effects.map(([name, layers], i) => {
  const key = i < 3 ? 'elevation-' + (i + 1) : 'glass-shadow';
  const values = layers.filter(l => l.visible && l.type.endsWith('SHADOW')).map(l => {
    const {color, offset, radius, spread} = l;
    const rgb = [color.r, color.g, color.b].map(c => Math.round(c * 255)).join(' ');
    return (l.type === 'INNER_SHADOW' ? 'inset ' : '') +
      [offset.x, offset.y, radius, spread].map(v => v + 'px').join(' ') +
      ' rgb(' + rgb + ' / ' + number(color.a) + ')';
  });
  if (name === 'CP/Light/Warm glow') return '  --cp-warm-glow-blur: ' + layers[0].radius + 'px;';
  assert(values.length, name);
  return '  --cp-' + key + ': ' + values.join(', ') + ';';
});
css.push(block(':root',shadows.join('\n')));
// Interaction overrides from Motion 118:5083. Reduced always wins over manual settings.
css.push(block(':root', [
  '  --cp-duration-signature: 900ms;',
  '  --cp-duration-flip: 500ms;',
  '  --cp-scale-entry: 1.04;'
].join('\n')));
css.push(block(':root[data-motion="lite"]','  --cp-duration-signature: var(--cp-duration-slow);'));
css.push(block(':root[data-motion="reduced"]','  --cp-duration-signature: 0ms;\n  --cp-duration-flip: 0ms;'));
css.push('@media (prefers-reduced-motion: reduce) {\n' +
  block(':root, :root[data-motion]','  --cp-duration-signature: 0ms;\n  --cp-duration-flip: 0ms;') + '\n}');
assert.equal(styles.length,12);
for (const style of styles) {
  function ref(prop) {
    const v = byId.get(style.bindings[prop]?.id);
    assert(v?.group === type, 'Unresolved text style ' + style.name);
    return 'var(--cp-' + slug(v.key) + ')';
  }
  assert.equal(style.tracking.unit, 'PIXELS');
  css.push(block('.' + slug(style.name), [
    '  font-family: ' + ref('fontFamily') + (style.font.family === 'DM Sans' ? ', sans-serif;' : ', serif;'),
    '  font-size: ' + ref('fontSize') + ';',
    '  font-weight: ' + style.font.variationSettings.wght + ';',
    '  font-style: ' + (style.font.style === 'Italic' ? 'italic' : 'normal') + ';',
    '  line-height: ' + ref('lineHeight') + ';',
    '  letter-spacing: ' + number(style.tracking.value) + 'px;',
    '  text-transform: ' + (style.casing === 'UPPER' ? 'uppercase' : 'none') + ';'
  ].join('\n')));
}
emit('src/styles/generated/figma.css', css.join('\n\n') + '\n');

const messages = {fr:{},en:{}};
const flags = {fr:{},en:{}};
for (const [id,key] of locale.rows) {
  const fr = resolve(id,'182:4'), en = resolve(id,'182:5');
  assert.equal(typeof fr,typeof en,key);
  const bucket = typeof fr === 'string' ? messages : flags;
  if (bucket === messages) {
    assert(fr.trim() && en.trim() && !/palmeraie/i.test(fr+en), key);
    assert.deepEqual(fr.match(/\{\w+\}/g)?.sort(),en.match(/\{\w+\}/g)?.sort(),key);
  }
  bucket.fr[key] = fr;
  bucket.en[key] = en;
}
for (const [name,content] of Object.entries({...messages,flags})) {
  emit('src/i18n/generated/' + name + '.json',JSON.stringify(content,null,2) + '\n');
}
console.log(byId.size, 'variables,', styles.length, 'styles,', Object.keys(messages.fr).length,'message pairs');
