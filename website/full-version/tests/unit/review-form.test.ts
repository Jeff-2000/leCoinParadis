import {expect,test} from 'vitest';
import {processReview} from '../../src/lib/review-form';

function form(values:Record<string,string>){
  const data=new FormData();
  for(const [key,value] of Object.entries(values)) data.set(key,value);
  return data;
}
const example={name:'Awa Exemple',phone:'',email:'awa@example.invalid',message:'Message de démonstration.'};

test('validates values and preserves the message during review failure',async()=>{
  const invalid=await processReview('contact',form({...example,email:'bad'}));
  expect(invalid.errors).toEqual(['email']);
  const failed=await processReview('contact',form({...example,email:'failed@example.invalid'}));
  expect(failed.status).toBe('failed');
  expect(failed.values.message).toBe(example.message);
  expect((await processReview('contact',form(example))).values).toEqual({});
});
test('honeypot and rate limit bypass the adapter',async()=>{
  const adapter={async submit():Promise<'done'>{throw new Error('Unexpected submit');}};
  expect((await processReview('contact',form({...example,company_site:'robot'}),adapter)).status).toBe('done');
  expect((await processReview('contact',form(example),adapter,{async allow(){return false;}})).status).toBe('failed');
});

test('alert consent and duplicate scenarios are channel-specific',async()=>{
  const invalid=await processReview('vehicles',form({email:'guest@example.invalid'}));
  expect(invalid.errors).toEqual(['consent']);
  for(const channel of ['studio','vehicles'] as const){
    expect((await processReview(channel,form({email:'duplicate@example.invalid',consent:'yes'}))).status).toBe('duplicate');
  }
});
