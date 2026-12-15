import {memberCheckout} from './account-helper';
import {PrismaClient} from '@prisma/client';
import AxeBuilder from '@axe-core/playwright';
import {expect,test,type Page} from '@playwright/test';
import {bookingPath} from '../../src/i18n/restaurant-routes';

const db=new PrismaClient();
const preview=(locale:'fr'|'en',query?:URLSearchParams)=>bookingPath(locale,'wellness','wellness',query);
const click=(page:Page,intent:string)=>page.locator('button[name=intent][value="'+intent+'"]').click();
const state=(page:Page,name:string)=>expect(page.locator('main')).toHaveAttribute('data-stage',name);
const view=(page:Page)=>page.getByRole('main');

async function workshop(page:Page,locale:'fr'|'en',treatment:string,skip:number) {
  const window=await db.availabilityWindow.findFirstOrThrow({
    where:{resource:{key:'salon-demonstration'}},orderBy:{startsAt:'asc'},skip,
  });
  const date=window.startsAt.toISOString().slice(0,10);
  await page.goto(preview(locale,new URLSearchParams({treatment,date})));
  await page.locator('main [data-time="10:00"]').click();
  await click(page,'reserve');
  await state(page,'checkout');
  return page.locator('input[name=holdId]').inputValue();
}

async function pay(page:Page,method:string,guest=false) {
  if(guest){await click(page,'guest');await click(page,'details');}
  else await memberCheckout(page);
  await click(page,'payment');
  await state(page,'payment');
  await expect(page.getByRole('radio')).toHaveCount(3);
  await page.locator('input[value="'+method+'"]').check();
  await click(page,'pay');
  await state(page,'pending');
}

async function scan(page:Page) {
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  const {violations}=await new AxeBuilder({page}).analyze();
  expect(violations.filter(issue=>issue.impact==='serious'||issue.impact==='critical')).toEqual([]);
}

test.afterAll(async()=>db.$disconnect());

test('keeps the catalogue on enquiry and restricts the private chooser to three massages',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto(preview('en'));
  await expect(view(page).getByRole('heading',{name:'Choose your massage'})).toBeVisible();
  await expect(view(page).locator('a[href*="?treatment="]')).toHaveCount(3);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link',{name:'Skip to content'})).toBeFocused();
  await scan(page);
  const before=await db.bookingHold.count();
  const attempts=await db.paymentAttempt.count();
  for(const treatment of ['massage-relaxant','massage-tonique','massage-anti-stress','massage-4-mains','acces-jacuzzi']){
    await page.goto(preview('en',new URLSearchParams({treatment})));
    if(treatment==='massage-4-mains'||treatment==='acces-jacuzzi'){
      await expect(view(page)).toContainText('By enquiry, without online payment.');
    }else {
      await page.goBack();
      await expect(view(page).getByRole('heading',{name:'Choose your massage'})).toBeVisible();
    }
  }
  await page.goto('/fr/bien-etre/prestations/massage-relaxant');
  await expect(view(page)).toContainText('Sur demande, sans paiement en ligne.');
  await expect(view(page).getByRole('link',{name:'Demander une disponibilité'})).toBeVisible();
  expect(await db.bookingHold.count()).toBe(before);
  expect(await db.paymentAttempt.count()).toBe(attempts);
});

const fixtures=[
  {method:'card',slug:'massage-relaxant',locale:'en',width:1440,theme:'light',name:'Relaxing massage',deposit:5400},
  {method:'wave',slug:'massage-tonique',locale:'en',width:768,theme:'dark',name:'Invigorating massage',deposit:7800},
  {method:'orange_money',slug:'massage-anti-stress',locale:'fr',width:390,theme:'dark',name:'Massage anti-stress',deposit:9600},
] as const;

for(const [index,fixture] of fixtures.entries()){
  test('Wellness '+fixture.method+' confirms one '+fixture.slug+' receipt',async({page},info)=>{
    await page.setViewportSize({width:fixture.width,height:900});
    await page.emulateMedia({colorScheme:fixture.theme});
    const hold=await workshop(page,fixture.locale,fixture.slug,index+25);
    const deadline=await page.locator('[data-deadline]').getAttribute('data-deadline');
    if(index===0){
      await page.locator('[data-shell-dialog=language-dialog]').click();
      await page.locator('#language-dialog a[lang=fr]').click();
      await expect(page).toHaveURL(/\/fr\/reservation\/coordonnees\?service=wellness/);
      await expect(view(page)).toContainText('Massage relaxant');
      await page.goBack();
      await expect(page).toHaveURL(/\/en\/booking\/details\?service=wellness/);
      await expect(page.locator('[data-deadline]')).toHaveAttribute('data-deadline',deadline!);
      await page.locator('[data-shell-dialog=appearance-dialog]').click();
      await page.locator('#appearance-dialog [data-shell-mode=dark]').click();
      await page.keyboard.press('Escape');
      await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
      await expect(page.locator('input[name=holdId]')).toHaveValue(hold);
    }
    await scan(page);
    await pay(page,fixture.method,index===0);
    const attempt=await db.paymentAttempt.findFirstOrThrow({where:{holdId:hold}});
    expect(attempt).toMatchObject({method:fixture.method,expectedXof:fixture.deposit,currency:'XOF'});
    await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},data:{status:'settled'}});
    await click(page,'refresh');
    await state(page,'confirmed');
    await expect(view(page)).toContainText(fixture.name);
    await expect(view(page)).toContainText('Paiement simulé / Simulated payment');
    await scan(page);
    await page.screenshot({path:info.outputPath('wellness-receipt.png'),fullPage:true});
    expect(await db.booking.count({where:{holdId:hold}})).toBe(1);
    expect(await db.paymentAttempt.count({where:{holdId:hold}})).toBe(1);
  });
}

test('320 px with JavaScript disabled keeps an uncertain or conflicting payment reference',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,javaScriptEnabled:false,viewport:{width:320,height:568},colorScheme:'light'});
  try{
    const page=await context.newPage();
    const hold=await workshop(page,'en','massage-anti-stress',28);
    await pay(page,'card');
    const attempt=await db.paymentAttempt.findFirstOrThrow({where:{holdId:hold}});
    const count=await db.simulatedPayment.count();
    await db.bookingHold.update({where:{id:hold},data:{state:'expired'}});
    await page.reload();
    await state(page,'uncertain');
    await expect(view(page)).toContainText(attempt.providerReference);
    await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},
      data:{status:'settled',amountXof:attempt.expectedXof+1}});
    await click(page,'refresh');
    await state(page,'staff');
    await expect(view(page)).toContainText(attempt.providerReference);
    await page.goto(preview('en',new URLSearchParams({treatment:'massage-tonique'})));
    await state(page,'staff');
    await expect(page.locator('button[value=retry],button[value=pay]')).toHaveCount(0);
    expect(await db.booking.count({where:{holdId:hold}})).toBe(0);
    expect(await db.paymentAttempt.count({where:{holdId:hold}})).toBe(1);
    expect(await db.simulatedPayment.count()).toBe(count);
  }finally{
    await context.close();
  }
});
