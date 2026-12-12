import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { iconIds } from '../../src/components/icon-names';
import content from '../../src/components/content/specimens.json';
import booking from '../../src/components/booking/messages.json';
import fr from '../../src/i18n/generated/fr.json';
import en from '../../src/i18n/generated/en.json';

it('ships the two complete icon collections as passive original geometry',()=>{
  expect(new Set(Object.values(iconIds)).size).toBe(82);
  for(const name of Object.keys(iconIds)){
    const svg=readFileSync('public/icons/'+name+'.svg','utf8');
    expect(svg,name).toContain('viewBox="0 0 24 24"');
    expect(svg,name).toMatch(/<(path|line|rect|circle|ellipse|polyline|polygon)\b/);
    expect(svg,name).not.toMatch(/<script|<foreignObject|onload=|href="https?:/i);
  }
});

it('keeps catalogue message slices synchronized with Locale',()=>{
  for(const subset of [content,booking]){
    expect(fr).toMatchObject(subset.fr);
    expect(en).toMatchObject(subset.en);
  }
});

const css=readFileSync('src/styles/generated/figma.css','utf8');
function luminance(scope:string,role:string) {
  const match=scope.match(new RegExp('--cp-'+role+': rgb\\((\\d+) (\\d+) (\\d+) / 1\\)'));
  if(!match) throw Error('Expected solid role '+role);
  return match.slice(1).reduce((y,c,i)=>{
    const v=Number(c)/255;
    return y+[0.2126,0.7152,0.0722][i]!*(v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  },0);
}

for(const theme of ['light','dark'])it(theme+' semantic contrast on opaque surfaces',()=>{
  const scope=theme==='light'?css:css.split(':root[data-theme="dark"]')[1]!;
  const pairs=[
    ['action-primary-fg','action-primary-bg'],
    ['action-secondary-fg','action-secondary-bg'],
    ['fg-on-inverse','bg-inverse'],['fg-on-footer-muted','bg-footer'],
    ...['bg-page','bg-raised'].flatMap(bg=>['fg-primary','fg-secondary','fg-accent',
      'status-success','status-warning','status-error','border-strong','border-focus','icon-accent'].map(fg=>[fg,bg])),
  ];
  const minima={text:Infinity,control:Infinity};
  for(const pair of pairs) {
    const fg=pair[0]!,bg=pair[1]!;
    const a=luminance(scope,fg),b=luminance(scope,bg);
    const ratio=(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
    const type=/^(border|icon)/.test(fg)?'control':'text';
    minima[type]=Math.min(minima[type],ratio);
    expect(ratio,fg+' on '+bg).toBeGreaterThanOrEqual(type==='control'?3:4.5);
  }
  console.log(theme,pairs.length,'pairs',minima);
});
