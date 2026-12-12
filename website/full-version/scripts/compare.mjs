// Private local evidence. Place read-only Figma PNGs in .evidence/p1/refs/<id-id>.png.
import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {writeFileSync,mkdirSync,existsSync,readFileSync} from 'node:fs';
const root=process.env.CP_EVIDENCE_DIR ?? '.evidence/p1';
mkdirSync(root+'/renders',{recursive:true});
const browser=process.env.INDEX_ONLY?undefined:await chromium.launch({channel:process.env.PW_CHANNEL||undefined,args:['--disable-webgl']});
const results=[];
const base='http://127.0.0.1:'+(process.env.PORT || 3102)+'/design';
const sections=['foundations','icons','controls','content','booking','motion'];
const registry=['controls','booking','content'].flatMap(dir=>JSON.parse(readFileSync('src/components/'+dir+'/registry.json','utf8')));
const snapshot=JSON.parse(readFileSync('scripts/figma/reviewed.json','utf8'));
const jobs=[];
for (const width of [320,1440,768,390]) for(const lang of ['fr','en']) for(const theme of ['light','dark']) jobs.push({width,lang,theme});
async function worker(){
  while(jobs.length){
    const {width,lang,theme}=jobs.shift();
    if(process.env.QUICK && !((width===320&&lang==='fr'&&theme==='light')||(width===1440&&lang==='en'&&theme==='dark')))continue;
    const context=await browser.newContext({viewport:{width,height:width===320?568:960},reducedMotion:'reduce',colorScheme:theme});
    const page=await context.newPage();
    let errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
    await page.goto(base+'?lang='+lang+'&theme='+theme);
    for(const section of sections){
      const key=[width,lang,theme,section].join('-');
      if(width<768)await page.locator('[data-index]').selectOption(section);
      else await page.locator('[data-section='+section+']').click();
      await page.locator('[data-catalogue='+section+']').waitFor();
      if(!['foundations','motion'].includes(section))await page.locator('main [data-master]').first().waitFor({timeout:8000});
      await page.evaluate(async()=>{
        await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode().catch(()=>{})}));
        const icons = new Set([...document.querySelectorAll('[data-icon]')].map(el=>el.dataset.icon));
        await Promise.all([...icons].map(name=>{
          const icon=new Image();
          icon.src='/icons/'+name+'.svg';
          return icon.decode();
        }));
        await document.fonts.ready;window.scrollTo(0,0);
      });
      const result=await page.evaluate(()=>{
        const box=el=>{const {x,y,width,height}=el.getBoundingClientRect();return [x,y,width,height].map(Math.round)};
        const nodes=Object.fromEntries([...document.querySelectorAll('[data-master]')].reverse().map(el=>[el.dataset.master,box(el)]));
        const targets=[...document.querySelectorAll('button,a[href],select,input,textarea,summary,[role="button"]')].flatMap(el=>{
          const target=el.closest('label')??el;
          const [, ,w,h]=box(target);
          return w&&h&&(w<44||h<44)?[[el.outerHTML.slice(0,100),w,h]]:[];
        });
        return {nodes,targets,overflow:document.documentElement.scrollWidth-innerWidth, height:document.documentElement.scrollHeight};
      });
      if(section==='foundations'){
        const mode=width>=1024?'69:0':width>=768?'69:1':'69:2';
        result.type=await page.locator('[data-style]').evaluateAll(elements=>elements.map(el=>{
          const c=getComputedStyle(el);
          return [c.fontFamily.split(',')[0].replaceAll('"',''),Number(c.fontWeight),c.fontStyle,parseFloat(c.fontSize),parseFloat(c.lineHeight),parseFloat(c.letterSpacing)||0];
        }));
        for(const [i,style] of snapshot.styles.entries()){
          const read=key=>snapshot.groups[2].rows.find(([id])=>id===style.bindings[key].id)[2][mode];
          const expected=[style.font.family,style.font.variationSettings.wght,style.font.style==='Italic'?'italic':'normal',read('fontSize'),read('lineHeight'),Number(style.tracking.value.toFixed(5))];
          if(JSON.stringify(expected)!==JSON.stringify(result.type[i]))errors.push({name:style.name,expected,actual:result.type[i]});
        }
      }
      const path='renders/'+key+'.png';
      await page.screenshot({path:root+'/'+path,fullPage:true,animations:'disabled'});
      if(section==='content'){
        await page.locator('[data-master="108:977"] button[aria-haspopup=dialog]').first().click();
        const dialog=page.locator('dialog[open]');
        await dialog.evaluate(async el=>{
          await Promise.all([...el.querySelectorAll('[data-icon]')].map(node=>{
            const icon=new Image();
            icon.src='/icons/'+node.dataset.icon+'.svg';
            return icon.decode();
          }));
        });
        await dialog.screenshot({path:root+'/renders/'+key+'-drawer.png',animations:'disabled'});
        await page.keyboard.press('Escape');
      }
      const axe=(await new AxeBuilder({page}).analyze()).violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>[v.id,v.nodes.map(n=>[n.target,n.failureSummary])]);
      console.log(key,Object.keys(result.nodes).length,'overflow',result.overflow,'targets',result.targets.length,'axe',axe.map(v=>v[0]).join(','),'errors',errors.length);
      results.push({key,section,width,lang,theme,path,axe,errors,...result});
      errors=[];
    }
    await context.close();
  }
}
if(process.env.INDEX_ONLY){
  results.push(...JSON.parse(readFileSync(root+'/results.json','utf8')));
}else{
  try{await Promise.all([worker(),worker()])}finally{await browser.close();writeFileSync(root+'/results.json',JSON.stringify(results,null,2))}
}
const names=Object.fromEntries(registry.map(r=>[r.id,r.name]));
for(const row of results)for(const id of Object.keys(row.nodes)) {
  const path='refs/'+id.replace(':','-')+'.png';
  if(existsSync(root+'/'+path))(row.references??={})[id]=path;
}
writeFileSync(root+'/index.html',`<!doctype html><html lang=en><meta charset=utf-8><title>Le Coin Paradis · Phase 1</title>
<style>body{font:16px system-ui;margin:24px;background:#f6f0e6;color:#21251f}header{display:flex;flex-wrap:wrap;gap:12px;align-items:center}select,a{padding:10px;color:inherit;font:inherit}section{display:grid;grid-template-columns:40% 60%}article{overflow:auto;padding:12px}img{display:block}#crop{overflow:hidden;background:#fcf7eb}#source img{max-width:100%}</style>
<h1>Le Coin Paradis · Phase 1</h1>
<header><select id="view"></select><select id="master"></select><a id="full">Full screenshot</a><a id="fig">Figma</a></header>
<p id="counts"></p><section><article><h2>Figma · source mode</h2><div id="source"></div></article><article><h2>Chromium · specimen</h2><div id="crop"><img id="actual"></div></article></section>
<script>
const rows=${JSON.stringify(results.map(({key,path,nodes,references,axe,overflow,targets})=>({key,path,nodes,references,axe:axe.length,overflow,targets:targets.length})))},names=${JSON.stringify(names)};
rows.sort((a,b)=>b.key.localeCompare(a.key));
for(const r of rows)view.add(new Option(r.key,r.key));
function change(){
 const row=rows[view.selectedIndex];master.length=0;
 for(const id of Object.keys(row.nodes).reverse())master.add(new Option((names[id]||'Icon')+' · '+id,id));
 full.href=row.path;actual.src=row.path;counts.textContent='Serious/critical axe rules: '+row.axe+' · Page overflow: '+row.overflow+'px · Small target candidates: '+row.targets;show()
}
function show(){
 const row=rows[view.selectedIndex],id=master.value;
 const opened=id==='108:977';
 actual.src=opened?row.path.replace('.png','-drawer.png'):row.path;
 const [x,y,w,h]=opened?[0,0,0,0]:row.nodes[id]||[0,0,0,0];
 Object.assign(crop.style,{width:w?w+'px':'auto',height:h?h+'px':'auto'});
 actual.style.transform='translate('+(-x)+'px,'+(-y)+'px)';
 fig.href='https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id='+(id||'71:2').replace(':','-');
 source.textContent=id?'Reference unavailable':'See build specifications';
 if(row.references?.[id]){const img=new Image();img.src=row.references[id];source.replaceChildren(img)}
}
view.onchange=change;master.onchange=show;change()
</script></html>`);

if(results.some(r=>r.errors.length || r.axe.length || r.overflow || r.targets.length))process.exitCode=1;
