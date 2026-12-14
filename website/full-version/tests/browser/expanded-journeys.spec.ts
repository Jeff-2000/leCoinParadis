import {PrismaClient} from '@prisma/client';
import AxeBuilder from '@axe-core/playwright';
import {expect,test,type Browser,type Page} from '@playwright/test';
import {signIn} from './account-helper';
import limits from '../../budgets.json';

// P8–P11 private journeys from their real entry points, with the Fake provider only.
const db=new PrismaClient();
const click=(page:Page,intent:string)=>page.locator('button[name=intent][value="'+intent+'"]').first().click();
const stage=(page:Page,name:string)=>expect(page.locator('main')).toHaveAttribute('data-stage',name);
const day=(offset:number)=>new Date(Date.now()+offset*864e5).toISOString().slice(0,10);
test.afterAll(async()=>db.$disconnect());

async function settle(holdId:string) {
  const attempt=await db.paymentAttempt.findFirstOrThrow({where:{holdId,state:'pending'}});
  await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},data:{status:'settled'}});
}
async function guestPay(page:Page,method:'card'|'wave'|'orange_money',email:string) {
  const holdId=await page.locator('input[name=holdId]').inputValue();
  await click(page,'guest');
  await page.locator('#name').fill('Awa');
  await page.locator('#email').fill(email);
  await click(page,'details');
  await click(page,'payment');
  await stage(page,'payment');
  await expect(page.getByRole('radio')).toHaveCount(3);
  await page.locator('input[value="'+method+'"]').check();
  await click(page,'pay');
  await stage(page,'pending');
  await settle(holdId);
  await click(page,'refresh');
  await stage(page,'confirmed');
  return holdId;
}
async function recoverGuest(page:Page,reference:string,email:string){
  await page.goto('/fr/mon-espace/sans-compte');
  await page.locator('input[name=reference]').fill(reference);
  await page.locator('input[name=email]').fill(email);
  await page.locator('main button[type=submit]').click();
  await expect(page).toHaveURL(/sent=1/);
  await page.goto('/fr/mon-espace/apercu-prive/boite');
  const link=await page.locator('main section').filter({hasText:reference}).first().locator('a').getAttribute('href');
  await page.goto(link!);
  await click(page,'consume-link');
}

async function audit(page:Page) {
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  const small=await page.locator('main a:visible, main button:visible, main input:visible:not([type=hidden]):not([type=radio]):not([type=checkbox])')
    .evaluateAll(nodes=>nodes.filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&(r.height<44||r.width<44);})
      .map(el=>(el.textContent||el.getAttribute('aria-label')||el.outerHTML).trim().slice(0,60)));
  expect(small).toEqual([]);
  const {violations}=await new AxeBuilder({page}).analyze();
  expect(violations.filter(v=>v.impact==='serious'||v.impact==='critical').map(v=>v.id)).toEqual([]);
}

test('P8 stay: itemized nights, card deposit and every night claimed once',async({page})=>{
  await page.goto('/fr/reservation-action?service=stay');
  await stage(page,'stay');
  await page.goto('/fr/hebergement/apercu-prive?'+new URLSearchParams({room:'room-jardin',guests:'2',arrival:day(20),departure:day(23)}));
  await expect(page.getByRole('main')).toContainText('Nuit du');
  await click(page,'reserve');
  await stage(page,'checkout');
  await expect(page.getByRole('main')).toContainText('3 nuits');
  const holdId=await guestPay(page,'card','stay@example.test');
  const claims=await db.bookingClaim.findMany({where:{holdId}});
  expect(claims).toHaveLength(3);
  const hold=await db.bookingHold.findUniqueOrThrow({where:{id:holdId}});
  expect(hold.depositXof).toBe(Math.floor(hold.totalXof*0.3+0.5));
});

test('P8 stay without JavaScript at 320 px in dark mode',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:320,height:720},colorScheme:'dark'});
  await page.goto('/en/reservation-action?service=stay');
  await page.goto('/en/stays/private-preview?'+new URLSearchParams({room:'room-suite',guests:'3',arrival:day(30),departure:day(32)}));
  await click(page,'reserve');
  await stage(page,'checkout');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.close();
});

test('P9 lessons: recurring plan, flexible package paid with Wave, then one credit used once',async({page,browser})=>{
  await page.goto('/fr/reservation-action?service=lesson');
  await page.goto('/fr/piano-chant/apercu-prive?discipline=singing&format=package&mode=recurring');
  await page.locator('main a[data-time]').first().click();
  await page.getByRole('link',{name:/Voir les 4 dates/}).click();
  await expect(page.getByRole('main')).toContainText('Planning hebdomadaire');
  await expect(page.locator('main ul li').filter({hasText:/Libre|Indisponible|Crédit/})).toHaveCount(4);
  await page.goto('/fr/piano-chant/apercu-prive?discipline=piano&format=package&mode=flexible');
  await page.locator('main a[data-time]').first().click();
  await page.getByRole('link',{name:/Continuer/}).click();
  await click(page,'reserve');
  await stage(page,'checkout');
  const holdId=await guestPay(page,'wave','lesson@example.test');
  const entitlement=await db.lessonEntitlement.findUniqueOrThrow({where:{sourceHoldId:holdId},include:{uses:true}});
  expect(entitlement.credits).toBe(4);
  expect(entitlement.uses).toHaveLength(1);
  await page.goto('/fr/mon-espace/cours');
  await expect(page.getByRole('meter')).toBeVisible();
  await page.locator('main a[data-time]').first().click();
  await page.locator('button[value=credit-book]').click();
  await expect(page.getByRole('main')).toContainText('Cours réservé avec un crédit');
  // A refresh does not resubmit: the action redirected after the single write.
  await page.reload();
  expect(await db.creditUse.count({where:{entitlementId:entitlement.id}})).toBe(2);
  const booking=await db.booking.findUniqueOrThrow({where:{holdId}});
  const guest=await browser.newPage();
  try {
    await recoverGuest(guest,booking.reference,'lesson@example.test');
    await expect(guest.getByRole('main')).toContainText(booking.reference);
    await guest.goto('/fr/mon-espace/cours');
    await expect(guest.getByRole('meter')).toHaveAttribute('aria-valuenow','2');
    await guest.locator('main a[data-time]').first().click();
    await guest.locator('button[value=credit-book]').click();
    await expect(guest.getByRole('main')).toContainText('Cours réservé avec un crédit');
    expect(await db.creditUse.count({where:{entitlementId:entitlement.id}})).toBe(3);
  }finally{await guest.close();}

});

async function requestAndIssue(page:Page,browser:Browser,summary:string,email:string,offset=6,room?:string,total=120_000) {
  await page.goto('/fr/devis/demande?service=beauty');
  await page.locator('textarea[name=summary]').fill(summary);
  await page.locator('input[name=email]').fill(email);
  await page.locator('input[name=consent]').check();
  await page.locator('#demande button[type=submit]').click();
  await stage(page,'quoteView');
  const quoteId=new URL(page.url()).searchParams.get('quote')!;
  expect(await db.bookingHold.count({where:{quoteRevision:{quoteId}}})).toBe(0);
  const desk=await browser.newPage();
  await desk.goto('/fr/mon-espace/apercu-prive/devis');
  const form=desk.locator('section').filter({hasText:summary}).first();
  await form.locator('input[name=total]').fill(String(total));
  await form.locator('input[name=date]').fill(day(offset));
  if(room){
    await form.locator('select[name=items]').selectOption('room');
    await form.locator('select[name=room]').selectOption(room);
    await form.locator('input[name=nights]').fill('1');
  }
  await form.locator('button[type=submit]').click();
  await expect(desk).toHaveURL(/issued=/);
  await desk.close();
  return quoteId;
}

test('P10 quote: request, revision, superseded acceptance, Orange Money and guest return',async({page,browser})=>{
  const summary='Mariage '+Date.now();
  const quoteId=await requestAndIssue(page,browser,summary,'quote@example.test');
  await page.reload();
  const stale=await page.locator('input[name=revision]').inputValue();
  // The team revises while the guest is looking: the old version is refused.
  const desk=await browser.newPage();
  await desk.goto('/fr/mon-espace/apercu-prive/devis');
  const form=desk.locator('section').filter({hasText:summary}).first();
  await form.locator('input[name=total]').fill('110000');
  await form.locator('input[name=date]').fill(day(6));
  await form.locator('button[type=submit]').click();
  await desk.close();
  await click(page,'quote-accept');
  await expect(page).toHaveURL(/issue=superseded/);
  expect(stale).toBe('1');
  await click(page,'quote-accept');
  await stage(page,'checkout');
  await expect(page.getByRole('main')).toContainText('110');
  const holdId=await guestPay(page,'orange_money','quote@example.test');
  const booking=await db.booking.findUniqueOrThrow({where:{holdId}});
  // Another browser: a reference alone shows nothing; the emailed link does.
  const guest=await browser.newPage();
  await guest.goto('/fr/devis/consulter?quote='+quoteId);
  await expect(guest.getByRole('main')).toContainText('Une référence seule ne donne aucun accès');
  await guest.goto('/fr/mon-espace/sans-compte');
  await guest.locator('input[name=reference]').fill(booking.reference);
  await guest.locator('input[name=email]').fill('quote@example.test');
  await guest.locator('main button[type=submit]').click();
  await expect(guest).toHaveURL(/sent=1/);
  await guest.goto('/fr/mon-espace/apercu-prive/boite');
  const link=await guest.locator('main section').filter({hasText:booking.reference}).first().locator('a').getAttribute('href');
  await guest.goto(link!);
  await guest.locator('button[value=consume-link]').click();
  await expect(guest.getByRole('main')).toContainText(booking.reference);
  await guest.goto(link!);
  await guest.locator('button[value=consume-link]').click();
  await expect(guest).toHaveURL(/issue=used/);
  await guest.close();
});

test('P10 resumes the selected quote after another is paid and after scoped recovery in a new browser',async({page,browser,request})=>{
  const email='two-quotes@example.test';
  // Use later salon dates so the earlier Beauty regressions cannot claim these slots.
  const first=await requestAndIssue(page,browser,'Première option de réservation',email,35,undefined,91_300);
  await page.reload();
  await click(page,'quote-accept');
  await stage(page,'checkout');
  const firstHold=await page.locator('input[name=holdId]').inputValue();
  const firstCheckout=page.url();
  expect((await request.get(firstCheckout)).status()).toBe(404);
  const second=await requestAndIssue(page,browser,'Deuxième option de réservation',email,36,undefined,127_400);
  await page.reload();
  await click(page,'quote-accept');
  const secondHold=await guestPay(page,'wave',email);
  expect(secondHold).not.toBe(firstHold);
  await page.goto('/fr/devis/consulter?quote='+first);
  await page.getByRole('link',{name:/Reprendre le paiement/}).click();
  await stage(page,'checkout');
  await expect(page.locator('input[name=holdId]')).toHaveValue(firstHold);
  await expect(page.getByRole('main')).toContainText(/91\s300/);
  const quote=await db.quote.findUniqueOrThrow({where:{id:first}});
  const guest=await browser.newPage();
  try {
    await recoverGuest(guest,quote.reference,email);
    await guest.getByRole('link',{name:/Reprendre le paiement/}).click();
    await stage(guest,'checkout');
    await expect(guest.locator('input[name=holdId]')).toHaveValue(firstHold);
    // This grant is limited to the first quote, even when opening a known URL.
    const wrong=new URL(guest.url());
    wrong.searchParams.set('quote',second);
    wrong.searchParams.set('hold',secondHold);
    expect((await guest.request.get(wrong.href)).status()).toBe(404);
    expect(await guestPay(guest,'orange_money',email)).toBe(firstHold);
  }finally{await guest.close();}
  expect(await db.paymentAttempt.count({where:{holdId:{in:[firstHold,secondHold]}}})).toBe(2);
});

for(const [discipline,labelFR,labelEN,offset] of [
  ['singing','Chant','Singing',18],['piano','Piano','Piano',19],
] as const){
  test('P9 single '+discipline+' keeps its identity in both locales and on the account receipt',async({page})=>{
    const initial=discipline==='singing'?'en':'fr';
    const alternate=initial==='en'?'fr':'en';
    const label=initial==='en'?labelEN:labelFR;
    const translated=alternate==='en'?labelEN:labelFR;
    const email=discipline+'-receipt@example.test';
    const path=initial==='en'?'/en/piano-singing/private-preview':'/fr/piano-chant/apercu-prive';
    await page.goto(path+'?'+new URLSearchParams({discipline,format:'single',date:day(offset)}));
    await page.locator('main a[data-time]').first().click();
    await click(page,'reserve');
    await stage(page,'checkout');
    await expect(page.locator('main form')).toContainText(label+' ·');
    const edit=page.getByRole('link',{name:initial==='en'?'Change selection':'Modifier la sélection'});
    await expect(edit).toHaveAttribute('href',new RegExp('discipline='+discipline));
    const holdId=await guestPay(page,'card',email);
    await expect(page.locator('#booking-summary')).toContainText(label+' ·');
    await page.locator('[data-shell-footer] a[data-shell-language]').click();
    await stage(page,'confirmed');
    await expect(page.locator('#booking-summary')).toContainText(translated+' ·');
    const booking=await db.booking.findUniqueOrThrow({where:{holdId}});
    await recoverGuest(page,booking.reference,email);
    await expect(page.getByRole('heading',{name:new RegExp(labelFR+' · cours individuel')})).toBeVisible();
  });
}

test('P11 and P13 preserve the localized checkout, selected method and deadline with native forms',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:390,height:844}});
  try {
    await page.goto('/en/stays/private-preview?room=room-jardin&guests=2&arrival='+day(31)+'&departure='+day(33));
    await click(page,'reserve');
    await stage(page,'checkout');
    const holdId=await page.locator('input[name=holdId]').inputValue();
    const deadline=await page.locator('[data-deadline]').getAttribute('data-deadline');
    await click(page,'member');
    await expect(page).toHaveURL(/\/en\/my-bookings\/sign-in/);
    await page.locator('[data-shell-footer] a[data-shell-language]').click();
    const next=new URL(page.url()).searchParams.get('next')!;
    expect(next).toContain('/fr/reservation/coordonnees');
    expect(next).toContain(holdId);
    await signIn(page,'localized-return@example.test');
    await stage(page,'checkout');
    await expect(page).toHaveURL(/\/fr\/reservation\/coordonnees/);
    await click(page,'member');
    await click(page,'payment');
    await stage(page,'payment');
    await page.locator('input[value=orange_money]').check();
    await click(page,'terms');
    await expect(page).toHaveURL(/\/fr\/conditions/);
    await page.locator('[data-shell-footer] a[data-shell-language]').click();
    await expect(page).toHaveURL(/\/en\/booking-terms/);
    await page.getByRole('link',{name:'Back to where I was'}).click();
    await stage(page,'payment');
    await expect(page).toHaveURL(/\/en\/booking\/deposit/);
    await expect(page.locator('input[name=holdId]')).toHaveValue(holdId);
    await expect(page.locator('[data-deadline]')).toHaveAttribute('data-deadline',deadline!);
    await expect(page.locator('input[value=orange_money]')).toBeChecked();
    await click(page,'privacy');
    await page.getByRole('link',{name:'Back to where I was'}).click();
    await stage(page,'payment');
    await expect(page.locator('input[value=orange_money]')).toBeChecked();
    expect(await db.paymentAttempt.count({where:{holdId}})).toBe(0);
  }finally{await page.close();}
});

test('P9 mobile checkout stays within the CLS budget with late fonts',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/fr/piano-chant/apercu-prive?discipline=singing&format=single&date='+day(37));
  await page.locator('main a[data-time]').first().click();
  await click(page,'reserve');
  await stage(page,'checkout');
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:limits.rttMs,
    downloadThroughput:limits.downKbps*1000/8,uploadThroughput:limits.upKbps*1000/8});
  await page.route('**/*.woff2',async route=>{
    await new Promise(resolve=>setTimeout(resolve,350));
    await route.continue();
  });
  await page.addInitScript(()=>{
    const vitals={cls:0};
    Object.assign(window,{checkoutVitals:vitals});
    new PerformanceObserver(list=>{for(const entry of list.getEntries()){
      const shift=entry as PerformanceEntry&{hadRecentInput:boolean;value:number};
      if(!shift.hadRecentInput)vitals.cls+=shift.value;
    }}).observe({type:'layout-shift',buffered:true});
  });
  await page.reload();
  await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('[data-deadline]')).toContainText(/\d+:\d{2}/);
  const {cls}=await page.evaluate(()=>(window as unknown as {checkoutVitals:{cls:number}}).checkoutVitals);
  console.log({journey:'single-lesson-checkout',fontDelayMs:350,cls});
  expect(cls).toBeLessThanOrEqual(limits.cls);
});

test('P11 account: one-time link, association and policy-gated requests',async({page,browser})=>{
  const email='owner-'+Date.now()+'@example.test';
  const summary='Soin duo '+Date.now();
  const quoteId=await requestAndIssue(page,browser,summary,email,48,'room-suite');
  await page.reload();
  await click(page,'quote-accept');
  const holdId=await guestPay(page,'card',email);
  const booking=await db.booking.findUniqueOrThrow({where:{holdId}});
  await page.goto('/fr/mon-espace/sans-compte');
  await page.locator('input[name=reference]').fill(booking.reference);
  await page.locator('input[name=email]').fill(email);
  await page.locator('main button[type=submit]').click();
  await page.goto('/fr/mon-espace/apercu-prive/boite');
  const link=await page.locator('main section').filter({hasText:booking.reference}).first().locator('a').getAttribute('href');
  await page.goto(link!);
  await page.locator('button[value=consume-link]').click();
  await signIn(page,email);
  await page.goto('/fr/mon-espace');
  await page.locator('button[value=link-account]').click();
  await expect(page).toHaveURL(/linked=linked/);
  await expect(page.locator('#devis')).toContainText(/CP-DEVIS/);
  expect((await db.quote.findUniqueOrThrow({where:{id:quoteId}})).accountId).not.toBeNull();
  await page.locator('#reservations a').first().click();
  await page.locator('button[name=kind][value=refund_review]').click();
  await expect(page.getByRole('main')).toContainText('non disponible');
  await page.locator('button[name=kind][value=cancel]').click();
  await expect(page.getByRole('main')).toContainText('demande reçue');
  expect(await db.customerRequest.count({where:{holdId}})).toBe(1);
  await page.locator('main a[href*="conditions?from"]').click();
  await page.getByRole('link',{name:'Revenir à ma démarche'}).click();
  await expect(page).toHaveURL(new RegExp('id='+holdId));
});

for(const width of [1440,768,390,320]){
  for(const [locale,scheme] of [['fr','light'],['en','dark']] as const){
    test(`private journeys at ${width} px · ${locale} · ${scheme}`,async({browser,baseURL})=>{
      const context=await browser.newContext({baseURL,viewport:{width,height:900},colorScheme:scheme});
      const page=await context.newPage();
      const fr=locale==='fr';
      await page.goto('/'+locale+'/reservation-action?service=stay');
      for(const path of [
        fr?'/fr/hebergement/apercu-prive?room=room-jardin&guests=2&arrival='+day(40)+'&departure='+day(42):
          '/en/stays/private-preview?room=room-jardin&guests=2&arrival='+day(40)+'&departure='+day(42),
        fr?'/fr/piano-chant/apercu-prive?discipline=piano&format=single':'/en/piano-singing/private-preview?discipline=piano&format=single',
        fr?'/fr/devis/demande':'/en/quote/request',
        fr?'/fr/mon-espace':'/en/my-bookings',
        fr?'/fr/mon-espace/connexion':'/en/my-bookings/sign-in',
        fr?'/fr/mon-espace/sans-compte':'/en/my-bookings/guest-access',
        fr?'/fr/cookies':'/en/cookies',
      ]){
        await page.goto(path);
        await audit(page);
      }
      await context.close();
    });
  }
}
