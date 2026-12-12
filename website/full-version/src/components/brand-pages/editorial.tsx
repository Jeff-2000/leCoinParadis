import type {ReactNode} from 'react';
import {ActionLink,Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import type {Locale} from '@/i18n/locales';
import {shellPath,type ShellRoute} from '@/i18n/shell-routes';
import {translator} from '@/i18n/locales';
import {business} from '@/config/business';
import {venueShell} from '@/config/venue-shell';
import {bilingual,type EditorialImage} from './content';
import s from './brand.module.css';

export function SectionTitle({label,title,children}: {label?:string; title:string; children?:ReactNode}) {
  return <div className={s.sectionTitle}>
    {label && <p className="cp-eyebrow">{label}</p>}
    <h2 className="cp-display-l">{title}</h2>
    {children && <p className="cp-body">{children}</p>}
  </div>;
}

export function Signature({word}: {word:string}) {
  return <span className={s.signature+' cp-display-xl'} aria-hidden="true">{[...word].map((letter,i)=><span key={i}>{letter}</span>)}</span>;
}

export function Visual({image,priority=false,className,position}: {
  image:EditorialImage; priority?:boolean; className?:string; position?:string;
}) {
  const source='/editorial/'+image.name;
  return <figure data-generated className={[s.visual,className].filter(Boolean).join(' ')}>
    <div className={s.media}>
      {/* Native image keeps editorial assets outside the client JS budget. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={source+'.webp'} srcSet={source+'-480.webp 480w, '+source+'.webp '+image.width+'w'}
        sizes="(min-width: 1024px) 44vw, (min-width: 768px) 84vw, 90vw" alt="" style={{objectPosition:position}}
        data-editorial-hero={priority || undefined} fetchPriority={priority?'high':undefined}
        loading={priority?'eager':'lazy'} decoding={priority?'auto':'async'}/>
    </div>
    <figcaption className="cp-small"><span lang="fr">Visuel généré</span> / <span lang="en">Generated visual</span></figcaption>
  </figure>;
}

export function Hero({label,title,description,signature,actions,media,context,home=false}: {
  label:string; title:string; description:string; signature:string; actions:ReactNode; media:ReactNode; context?:ReactNode; home?:boolean;
}) {
  return <div className={s.container}>
    <section className={[s.hero,home?s.homeHero:s.serviceHero].join(' ')}>
      <div className={s.heroCopy}>
        <Signature word={signature}/>
        {context}
        <p className="cp-eyebrow">{label}</p>
        <h1 className={home?'cp-display-xl':'cp-display-l'}>{title}</h1>
        <p className="cp-body-l">{description}</p>
        <div className={s.heroActions}>{actions}</div>
      </div>
      {media}
    </section>
  </div>;
}

export function Intro({label,title,description,signature,children,inverse=false}: {
  label:string; title:string; description:string; signature:string; children?:ReactNode; inverse?:boolean;
}) {
  return <section className={[s.intro,inverse?s.inverse:''].join(' ')}>
    <div className={[s.container,s.introCopy].join(' ')}>
      <Signature word={signature}/>
      <p className="cp-eyebrow">{label}</p>
      <h1 className="cp-display-xl">{title}</h1>
      <p className="cp-body-l">{description}</p>
      {children && <div className={s.actions}>{children}</div>}
    </div>
  </section>;
}

export function ActionBand({title,description,signature,children}: {
  title:string; description:string; signature:string; children:ReactNode;
}) {
  return <section className={[s.section,s.inverse,s.actionBand].join(' ')}>
      <div className={[s.container,s.bandCopy].join(' ')}>
        <Signature word={signature}/>
        <h2 className="cp-display-l">{title}</h2>
        <p className="cp-body">{description}</p>
        <div className={s.actions}>{children}</div>
      </div>
  </section>;
}

export function RouteAction({locale,route,children,kind}: {
  locale:Locale; route:ShellRoute; children:ReactNode; kind?:'primary'|'secondary'|'outline'|'glass';
}) {
  return <ActionLink href={shellPath(locale,route)} kind={kind}>{children}</ActionLink>;
}

export function MapCard({locale}: {locale:Locale}) {
  const t=translator(locale);
  return <a className={s.map} href={venueShell.directionsHref}>
    <span className={s.pin}><Icon name="map-pin" size={28}/></span>
    <span className={s.mapCaption}>
      <strong className="cp-label">Le Coin Paradis</strong>
      <span className="cp-small">{business.location}</span>
      <span className="cp-label">{t('t/363')} <Icon name="arrow-up-right" size={16}/></span>
    </span>
  </a>;
}

export function VenueFacts({locale,showDress=false}: {locale:Locale; showDress?:boolean}) {
  const t=translator(locale);
  const l=bilingual(locale);
  return <dl className={s.facts}>
    <div><dt className="cp-eyebrow"><Icon name="map-pin" size={18}/>{l('Adresse','Address')}</dt>
      <dd className="cp-body">{business.location}</dd></div>
    <div><dt className="cp-eyebrow"><Icon name="phone" size={18}/>{l('Téléphone','Phone')}</dt>
      <dd><Link href={venueShell.phoneHref} icon={null}>{venueShell.phone}</Link></dd></div>
    <div><dt className="cp-eyebrow"><Icon name="clock" size={18}/>{l('Horaires du lieu','Venue hours')}</dt>
      <dd className={s.hours+' cp-small'}>{venueShell.hours.map(([days,time])=><span key={days}>{t(days)} · {t(time)}</span>)}</dd></div>
    {showDress && <div><dt className="cp-eyebrow"><Icon name="shirt" size={18}/>{l('Tenue','Dress')}</dt>
      <dd className="cp-body">{t(venueShell.dressCode)}</dd></div>}
  </dl>;
}

export function Notes({title,items}: {
  title:string; items:readonly (readonly [question:string,answer:string])[];
}) {
  return <section className={[s.container,s.section,s.faq].join(' ')}>
    <SectionTitle title={title}/>
    <div>{items.map(([question,answer])=><details key={question} className={s.question}>
      <summary className="cp-body-strong">{question}<Icon name="plus" size={18}/></summary>
      <p className="cp-body">{answer}</p>
    </details>)}</div>
  </section>;
}
