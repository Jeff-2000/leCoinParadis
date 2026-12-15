import {memberCheckout} from './account-helper';
import {PrismaClient, type PaymentMethod} from '@prisma/client';
import AxeBuilder from '@axe-core/playwright';
import {expect,test,type Page} from '@playwright/test';

const db=new PrismaClient();
const hair='balayage-soin-coiffage';
const nails='manucure-simple';
const click=(page:Page,intent:string)=>page.locator('button[name=intent][value="'+intent+'"]').click();
const state=(page:Page,name:string)=>expect(page.locator('main')).toHaveAttribute('data-stage',name);
const localePath=(locale:'fr'|'en')=>locale==='fr'?'/fr/esthetique-coiffure/creneau':'/en/beauty-hair/choose-a-time';

async function dateAt(skip:number) {
  const w=await db.availabilityWindow.findFirstOrThrow({
    where:{resource:{key:'salon-demonstration'}},orderBy:{startsAt:'asc'},skip,
  });
  return w.startsAt.toISOString().slice(0,10);
}

async function choose(page:Page,date:string,locale:'fr'|'en',treatment=hair,length='M',time='10:00'){
  await page.goto(localePath(locale)+'?'+new URLSearchParams({treatment,length,date}));
  await page.locator('main [data-time="'+time+'"]').click();
  await click(page,'reserve');
  await state(page,'checkout');
  return page.locator('input[name=holdId]').inputValue();
}

async function pay(page:Page,method:PaymentMethod,member=false){
  if(member)await memberCheckout(page);
  else{await click(page,'guest');await click(page,'details');}
  await click(page,'payment');
  await state(page,'payment');
  await expect(page.getByRole('radio')).toHaveCount(3);
  await page.locator('input[value="'+method+'"]').check();
  await click(page,'pay');
  await state(page,'pending');
}

async function scan(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  const small=await page.locator('main a, main button, main input:not([type=hidden]):not([type=radio])').evaluateAll(nodes=>
    nodes.filter(el=>{
      const rect=el.getBoundingClientRect();
      return rect.width>0 && rect.height>0 && (rect.width<44 || rect.height<44);
    }).map(el=>el.textContent||el.getAttribute('aria-label')));
  expect(small).toEqual([]);
  const {violations}=await new AxeBuilder({page}).analyze();
  expect(violations.filter(issue=>issue.impact==='serious'||issue.impact==='critical')).toEqual([]);
}

test.afterAll(async()=>db.$disconnect());

test('catalog entry retains hair variant and date while changing language, theme and selection',async({page})=>{
  await page.setViewportSize({width:1440,height:960});
  await page.goto('/fr/esthetique-coiffure/prestations/'+hair);
  await page.locator('input[name=length][value=M]').check();
  await page.getByRole('button',{name:'Choisir ce soin'}).click();
  await expect(page).toHaveURL(/length=M/);
  await expect(page.getByRole('main')).toContainText('120 min');
  const date=await dateAt(5);
  await page.goto(localePath('fr')+'?treatment='+hair+'&length=M&date='+date+'&time=10%3A00');
  await page.locator('[data-shell-dialog=language-dialog]').click();
  await page.locator('#language-dialog a[lang=en]').click();
  await expect(page).toHaveURL(new RegExp('treatment='+hair+'.*length=M'));
  await expect(page.locator('main a[data-time="10:00"]')).toHaveAttribute('aria-current','true');
  await page.locator('[data-shell-dialog=appearance-dialog]').click();
  await page.locator('#appearance-dialog [data-shell-mode=dark]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await click(page,'reserve');
  await state(page,'checkout');
  const deadline=await page.locator('[data-deadline]').getAttribute('data-deadline');
  await page.reload();
  await expect(page.locator('[data-deadline]')).toHaveAttribute('data-deadline',deadline!);
  await page.getByRole('link',{name:'Change selection'}).click();
  await expect(page.locator('main a[data-time="10:00"]')).toHaveAttribute('aria-current','true');
  await page.getByRole('navigation',{name:'Hair length'}).getByRole('link',{name:'Long',exact:true}).click();
  await expect(page.getByRole('main')).toContainText('150 min');
  await expect(page.locator('main a[data-time][aria-current]')).toHaveCount(0);
  await page.locator('main a[data-time="11:00"]').click();
  await click(page,'reserve');
  await state(page,'checkout');
  await expect(page.getByRole('main')).toContainText('150 min');
  await page.goBack();
  await expect(page.locator('main a[data-time="11:00"]')).toHaveAttribute('aria-current','true');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
});

test('closed dates recover within the chosen variant and bridal stays a quote',async({page})=>{
  const date=new Date((await dateAt(1))+'T00:00:00Z');
  date.setUTCDate(date.getUTCDate()+1);
  await page.goto(localePath('en')+'?treatment='+hair+'&length=L&date='+date.toISOString().slice(0,10));
  await expect(page.getByRole('status')).toContainText('No appointments on this date');
  await page.getByRole('link',{name:/Alternative date/}).click();
  await expect(page).toHaveURL(/length=L/);
  await expect(page.locator('main a[data-time]').first()).toBeVisible();
  const before=await db.bookingHold.count();
  const payments=await db.paymentAttempt.count();
  await page.goto(localePath('en')+'?treatment=maquillage-mariage');
  await expect(page).toHaveURL(/\/en\/quote\/request\?treatment=maquillage-mariage/);
  expect(await db.bookingHold.count()).toBe(before);
  expect(await db.paymentAttempt.count()).toBe(payments);
});

for(const [index,method] of (['card','wave','orange_money'] as const).entries()){
  test('Beauty simulated '+method+' issues a single verified appointment receipt',async({page})=>{
    const locale=index===1?'fr':'en';
    await page.setViewportSize({width:[1440,390,768][index]!,height:900});
    await page.emulateMedia({colorScheme:index===0?'light':'dark',reducedMotion:'reduce'});
    const hold=await choose(page,await dateAt(7+index),locale,nails,'');
    await pay(page,method,index===2);
    const attempt=await db.paymentAttempt.findFirstOrThrow({where:{holdId:hold}});
    expect(attempt).toMatchObject({method,expectedXof:3752,currency:'XOF'});
    await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},data:{status:'settled'}});
    await click(page,'refresh');
    await state(page,'confirmed');
    await expect(page.getByRole('main')).toContainText(locale==='fr'?'Manucure simple':'Classic manicure');
    await expect(page.getByRole('main')).toContainText(/3[\s,]752/);
    await page.reload();
    await state(page,'confirmed');
    expect(await db.booking.count({where:{holdId:hold}})).toBe(1);
    expect(await db.paymentAttempt.count({where:{holdId:hold}})).toBe(1);
    await scan(page);
  });
}

test('expired pending appointment retains tracking for late settlement and blocks retry',async({page})=>{
  const hold=await choose(page,await dateAt(11),'en');
  await pay(page,'wave');
  const attempt=await db.paymentAttempt.findFirstOrThrow({where:{holdId:hold}});
  await db.bookingHold.update({where:{id:hold},data:{state:'expired'}});
  await page.reload();
  await state(page,'uncertain');
  await expect(page.getByRole('main')).toContainText(attempt.providerReference);
  await page.goto(localePath('en')+'?treatment='+nails);
  await state(page,'uncertain');
  await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},data:{status:'settled'}});
  await click(page,'refresh');
  await state(page,'late');
  await expect(page.getByRole('main')).toContainText(attempt.providerReference);
  await expect(page.locator('button[value=pay], button[value=retry]')).toHaveCount(0);
  expect(await db.paymentAttempt.count({where:{holdId:hold}})).toBe(1);
  expect(await db.booking.count({where:{holdId:hold}})).toBe(0);
});

test('a conflicting Beauty result keeps its reference and leaves the Restaurant hold separate',async({page})=>{
  await page.goto('/en/restaurant/book');
  await page.locator('main a[data-time="12:30"]').click();
  await click(page,'reserve');
  await state(page,'checkout');
  const dining=await page.locator('input[name=holdId]').inputValue();
  const hold=await choose(page,await dateAt(13),'en',nails,'');
  expect(hold).not.toBe(dining);
  await pay(page,'orange_money');
  const attempt=await db.paymentAttempt.findFirstOrThrow({where:{holdId:hold}});
  const providerCount=await db.simulatedPayment.count();
  await db.simulatedPayment.update({
    where:{transactionId:attempt.providerReference},
    data:{status:'settled',amountXof:attempt.expectedXof+1},
  });
  await click(page,'refresh');
  await state(page,'staff');
  await expect(page.getByRole('main')).toContainText(attempt.providerReference);
  await page.goto('/en/booking/deposit?service=beauty');
  await state(page,'staff');
  await expect(page.locator('button[value=pay], button[value=retry]')).toHaveCount(0);
  expect(await db.paymentAttempt.count({where:{holdId:hold}})).toBe(1);
  expect(await db.simulatedPayment.count()).toBe(providerCount);
  expect(await db.booking.count({where:{holdId:hold}})).toBe(0);
  await page.goto('/en/booking/details');
  await state(page,'checkout');
  await expect(page.locator('input[name=holdId]')).toHaveValue(dining);
});

test('320 px French appointment completes with JavaScript and WebGL disabled',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,javaScriptEnabled:false,viewport:{width:320,height:568},colorScheme:'dark'});
  try{
    const page=await context.newPage();
    const hold=await choose(page,await dateAt(12),'fr',nails,'');
    await pay(page,'card',true);
    const attempt=await db.paymentAttempt.findFirstOrThrow({where:{holdId:hold}});
    await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},data:{status:'settled'}});
    await click(page,'refresh');
    await state(page,'confirmed');
  }finally{
    await context.close();
  }
});
