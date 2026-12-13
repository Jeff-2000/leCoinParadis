import { expect, it } from 'vitest';
import { business, businessSchema, sample } from '../../src/config/business';
import { FakeProvider, fixtureDeposit } from '../../src/server/payments/fake';
import { paymentMethods, type PaymentEvidence } from '../../src/server/payments/provider';
import { isLocale, locales, translator } from '../../src/i18n/locales';
import fr from '../../src/i18n/generated/fr.json';
import en from '../../src/i18n/generated/en.json';

const request = { attemptId: 'demo-1', amountXof: fixtureDeposit(sample.totalXof), currency: 'XOF', method: 'card' } as const;

it.each([[35000,10500],[12500,3750],[15,5],[14,4],[16,5]])('rounds %i XOF to %i', (total,due) => {
  expect(fixtureDeposit(total!)).toBe(due);
});
it.each([0,-1,NaN,1.5,Infinity,Number.MAX_SAFE_INTEGER+1])('rejects invalid total %s', total => {
  expect(() => fixtureDeposit(total)).toThrow();
});
it('rejects any live provider, unknown config or active feature', () => {
  expect(business.prices).toBeNull();
  expect(business.holdMinutes).toBeNull();
  for (const change of [{provider:'live'}, {secret:'x'}, {flags:{...business.flags,house:true}}]) {
    expect(businessSchema.safeParse({...business,...change}).success).toBe(false);
  }
});
it('keeps retries idempotent and rejects conflicting or private inputs', async () => {
  const fake = new FakeProvider();
  const initial = await fake.create(request);
  expect(initial.status).toBe('pending');
  expect(await fake.create(request)).toEqual(initial);
  await expect(fake.create({...request,amountXof:1})).rejects.toThrow();
  await expect(fake.create({...request,method:'wave'})).rejects.toThrow();
  await expect(fake.create(Object.assign({}, request, {customer:'x'}))).rejects.toThrow();
  await expect(fake.verify('missing')).rejects.toThrow();
  expect(await fake.create({...request,attemptId:'demo-2'})).not.toEqual(initial);
});
it.each(paymentMethods)('creates pending simulated %s evidence', async method => {
  const fake = new FakeProvider();
  const pending = await fake.create({...request, method});
  expect(pending).toEqual({...request,method,transactionId:'fake-demo-1',status:'pending'});
});
it.each(['declined','expired','settled'] as const)('reads stored %s evidence without confirming a booking', async status => {
  let recorded: PaymentEvidence | null = null;
  const fake = new FakeProvider({
    async initialize(record) { recorded = record; return record; },
    async find() { return recorded; },
  });
  const { transactionId } = await fake.create(request);
  recorded = {...request,transactionId,status};
  expect(await fake.verify(transactionId)).toEqual(recorded);
});
it('matches keys, corrected address and required disclosures', () => {
  expect(Object.keys(fr)).toEqual(Object.keys(en));
  expect(isLocale('de')).toBe(false);
  for (const locale of locales) {
    const t = translator(locale);
    expect(t('t/480')).toBe(business.location);
    expect(t('t/117')).toBe(locale === 'fr' ? 'Données fictives' : 'Sample data');
    expect(t('t/306')).toBeTruthy();
    expect(t('t/354')).toBeTruthy();
  }
});
