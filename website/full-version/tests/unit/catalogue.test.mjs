import {expect,test} from 'vitest';
import {generateCatalogue,parseCsv} from '../../scripts/catalogue/generate.mjs';
import {catalogue,filterCatalogue} from '../../src/content/catalogue.ts';

test('CSV handles quoted commas, escapes and line breaks',()=>{
  expect(parseCsv('A,B\r\n"x,""y""\nz",not-public')).toEqual([{A:'x,"y"\nz',B:'not-public'}]);
});

test('known lengths become a single public item with no private fields',()=>{
  const rows=['C','M','L'].map((length,i)=>({
    Name:'Balayage + soin + coiffage ('+length+')',Category:'Femmes - Coloration',
    'Price [Le Coin Paradis]':String((i+1)*10000),SKU:'secret',Cost:99,
  }));
  const result=generateCatalogue(rows);
  expect(result.items).toHaveLength(1);
  expect(result.items[0]).toEqual({slug:'balayage-soin-coiffage',fr:'Balayage + soin + coiffage',en:'Balayage, treatment and styling',
    family:'colour',duration:null,price:null,variants:[{length:'C',price:10000},{length:'M',price:20000},{length:'L',price:30000}]});
  expect(result.notes).toHaveLength(3);
  expect(catalogue('treatment')).toHaveLength(70);
  expect(catalogue('spa')).toHaveLength(8);
});
test('quoted work and unknown durations respect filters',()=>{
  expect(filterCatalogue('treatment','en',{q:'bridal'})).toHaveLength(1);
  expect(filterCatalogue('treatment','en',{q:'bridal',max:'1000000'})).toHaveLength(0);
  expect(filterCatalogue('spa','fr',{minutes:'40'}).every(item=>item.duration!==null&&item.duration<=40)).toBe(true);
});
