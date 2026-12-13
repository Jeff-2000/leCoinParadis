import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {english,families} from './labels.mjs';

export function parseCsv(csv) {
  const text=csv.replace(/^\uFEFF/,'');
  const rows=[];
  let row=[], value='', quoted=false;
  for(let i=0;i<text.length;i++){
    const char=text[i];
    if(char==='"'){
      if(quoted&&text[i+1]==='"'){value+='"';i++;}
      else quoted=!quoted;
    }else if(!quoted&&char===','){row.push(value);value='';}
    else if(!quoted&&(char==='\n'||char==='\r')){
      if(char==='\r'&&text[i+1]==='\n')i++;
      row.push(value);rows.push(row);row=[];value='';
    }else value+=char;
  }
  if(quoted)throw new Error('Unclosed quoted cell');
  if(row.length||value)rows.push([...row,value]);
  const headers=rows.shift();
  return rows.filter(row=>row.some(Boolean)).map(row=>{
    if(row.length!==headers?.length)throw new Error('Unexpected column count');
    return Object.fromEntries(headers.map((key,index)=>[key,row[index]]));
  });
}

function slug(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function price(value) {
  return /^\d+$/.test(value.trim())&&Number.isSafeInteger(Number(value)) ? Number(value) : null;
}

export function generateCatalogue(rows){
  const entries=new Map(), notes=[];
  for(const [index,row] of rows.entries()){
    const name=row.Name.normalize('NFC').trim();
    const category=row.Category.normalize('NFC').trim();
    if(category==='Restauration – Desserts'){
      notes.push([index+1,name,'restaurant menu']);
      continue;
    }
    const family=families[category];
    const variant=name.match(/\s+\((C|M|L|[^)]*palier[^)]*)\)$/i);
    const plain=variant?name.slice(0,variant.index):name;
    const time=plain.match(/ - (\d+) (min|h)$/);
    const base=time?plain.slice(0,time.index):plain;
    const en=english[base];
    if(!family||!en)throw new Error('Unmapped catalogue label: '+category+' / '+base);
    const id=slug(base.replace(/ \(sur devis\)$/,''));
    const rate=price(row['Price [Le Coin Paradis]']);
    const item=entries.get(id)??{slug:id,fr:base,en,family,duration:time?Number(time[1])*(time[2]==='h'?60:1):null,price:variant?null:rate,variants:[]};
    if(item.family!==family||item.fr!==base||entries.has(id)&&!variant)throw new Error('Duplicate catalogue slug: '+id);
    if(variant){
      const length=['C','M','L'].includes(variant[1])?variant[1]:null;
      if(item.variants.some(choice=>choice.length===length))throw new Error('Duplicate length: '+id);
      item.variants.push({length,price:rate});
      notes.push([index+1,name,'merged under '+id+(length?' ('+length+')':' (length to confirm)')]);
    }else if(name!==base)notes.push([index+1,name,'duration extracted as '+item.duration+' min']);
    entries.set(id,item);
  }
  const lengths=['C','M','L',null];
  for(const item of entries.values())item.variants.sort((a,b)=>lengths.indexOf(a.length)-lengths.indexOf(b.length));
  return {items:[...entries.values()].sort((a,b)=>a.slug.localeCompare(b.slug)),notes};
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const csv=await readFile(process.argv[2]??new URL('../../../../export_items.csv',import.meta.url),'utf8');
  const {items,notes}=generateCatalogue(parseCsv(csv));
  await writeFile(new URL('../../src/content/catalogue.gen.json',import.meta.url),JSON.stringify(items,null,2)+'\n');
  console.log('Input row\tPublic label\tTransformation');
  for(const row of notes)console.log(row.join('\t'));
  console.log(items.length+' public items');
}
