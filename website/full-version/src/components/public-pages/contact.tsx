import {ActionLink,Link} from '@/components/controls/actions';
import {Hero,SectionTitle,VenueFacts} from '@/components/brand-pages/editorial';
import {bilingual} from '@/components/brand-pages/content';
import {business} from '@/config/business';
import {venueShell} from '@/config/venue-shell';
import {translator,type Locale} from '@/i18n/locales';
import {shellPath} from '@/i18n/shell-routes';
import {catalogue,firstValue,type Search} from '@/content/catalogue';
import {validDay} from '@/components/booking/calendar-dates';
import {ReviewSection} from './ReviewSection';
import {ContactMap} from './ContactMap';
import {QuoteRequest} from '@/components/journeys/QuoteRequest';
import {expandedEnabled} from '@/server/booking/expanded';
import s from '@/components/brand-pages/brand.module.css';

export function Contact({locale,entry='contact',search={}}: {locale:Locale;entry?:'contact'|'enquiry'|'quote';search?:Search}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const slug=firstValue(search,'treatment');
  const treatment=slug&&[...catalogue('treatment'),...catalogue('spa')].find(item=>item.slug===slug);
  const arrival=firstValue(search,'arrival'),departure=firstValue(search,'departure');
  const dateInfo=validDay(arrival)&&validDay(departure)&&departure>arrival?arrival+' → '+departure:null;
  const party=firstValue(search,'party'),day=firstValue(search,'date'),time=firstValue(search,'time');
  const group=entry==='quote'&&/^\d{1,3}$/.test(party)&&validDay(day)?'Restaurant · '+party+l(' convives',' guests')+' · '+day+(/^([01]\d|2[0-3]):[0-5]\d$/.test(time)?' · '+time:''):null;
  const lesson=firstValue(search,'lesson'),format=firstValue(search,'format');
  const lessonTitle=lesson==='piano'?'Piano':lesson==='singing'?l('Chant','Singing'):null;
  const lessonInfo=lessonTitle&&(format==='single'||format==='package')?lessonTitle+' · '+(format==='single'?
    l('Séance individuelle','Single lesson'):l('Forfait','Package')):null;
  const context=treatment?treatment[locale]:dateInfo??lessonInfo??group;
  const dateLabel=new Intl.DateTimeFormat(l('fr-FR','en-GB'),{dateStyle:'long',timeZone:'Africa/Abidjan'});
  const initialMessage=treatment?l('Prestation : ','Treatment: ')+treatment[locale]:dateInfo?
    [l('Arrivée : ','Arrival: ')+dateLabel.format(new Date(arrival)),l('Départ : ','Departure: ')+dateLabel.format(new Date(departure))].join('\n'):
    lessonInfo?l('Cours : ','Lesson: ')+lessonInfo:group??undefined;
  return <>
    <Hero label={t('t/015')} title={t('t/350')} signature={l('Accès','Visit')}
      description={business.location}
      actions={<>
        <ActionLink href={venueShell.directionsHref}>{t('t/363')}</ActionLink>
        <ActionLink href={venueShell.phoneHref} kind="secondary">{t('t/032')}</ActionLink>
      </>}
      media={<ContactMap locale={locale}/>}/>
    <section className={[s.container,s.listSection].join(' ')}>
      <SectionTitle title={l('Préparer votre visite','Plan your visit')}/>
      <VenueFacts locale={locale} showDress/>
    </section>
    <section id="demande" className={[s.container,s.section,s.visitGrid].join(' ')}>
      <div><SectionTitle label={t('t/382')} title={entry==='quote'?l('Demander un devis','Request a quote'):l('Une question, une demande ?', 'A question or a request?')}>
        {l('Pour préparer une visite ou découvrir les prestations, écrivez à l’équipe.', 'For help planning a visit or exploring the services, write to the team.')}
      </SectionTitle>
        <div className={s.actions}>
          <Link href={venueShell.phoneHref} icon="phone">{venueShell.phone}</Link>
          <Link href={venueShell.directionsHref} icon="arrow-up-right">{t('t/363')}</Link>
        </div>
      </div>
      <div>
        <p className="cp-small">{l('Formulaire de démonstration. Utilisez des coordonnées fictives.','Preview form. Use fictional contact details.')}</p>
        {context&&<p className="cp-label">{context}</p>}
        {entry==='quote'&&expandedEnabled()?<QuoteRequest locale={locale} issue={firstValue(search,'issue')||null}
          context={context}
          service={treatment?'beauty':dateInfo?'stay':lessonInfo?'lesson':group?'restaurant':firstValue(search,'service')||undefined}/>:
          <ReviewSection kind="contact" locale={locale} permalink={shellPath(locale,entry)} initialMessage={initialMessage}/>}
      </div>
    </section>
  </>;
}
