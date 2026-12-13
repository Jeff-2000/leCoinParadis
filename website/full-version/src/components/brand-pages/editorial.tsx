import type {ReactNode} from 'react';
import {ActionLink,Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import type {Locale} from '@/i18n/locales';
import {shellPath,type ShellRoute} from '@/i18n/shell-routes';
import {translator} from '@/i18n/locales';
import {business} from '@/config/business';
import {venueShell} from '@/config/venue-shell';
import {bilingual,type EditorialImage} from './content';
import {Signature} from './Signature';
import s from './brand.module.css';

export function SectionTitle({label,title,children}: {label?:string; title:string; children?:ReactNode}) {
  return <div className={s.sectionTitle} data-reveal>
    {label && <p className="cp-eyebrow">{label}</p>}
    <h2 className="cp-display-l">{title}</h2>
    {children && <p className="cp-body">{children}</p>}
  </div>;
}

export function Visual({image,priority=false,className,position,signature}: {
  image:EditorialImage; priority?:boolean; className?:string; position?:string; signature?:string;
}) {
  const source='/editorial/'+image.name;
  const files=source+'-480.webp 480w, '+source+'.webp '+image.width+'w';
  const sizes='(min-width: 1024px) 44vw, (min-width: 768px) 84vw, 90vw';
  return <figure data-generated className={[s.visual,className].filter(Boolean).join(' ')}>
    {signature && <>
      <Signature word={signature} kind="home"/>
      {/* The same file, cut to the glass, so the word reads behind it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className={s.glassDome} aria-hidden="true"><img src={source+'.webp'} srcSet={files} sizes={sizes} alt=""/></div>
    </>}
    <div className={s.media}>
      {/* Native image keeps editorial assets outside the client JS budget. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={source+'.webp'} srcSet={files} sizes={sizes} alt="" style={{objectPosition:position}}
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
        {!home && <Signature word={signature}/>}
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
  return <section data-inverse={inverse||undefined} className={[s.intro,inverse?s.inverse:''].join(' ')}>
    <div className={[s.container,s.introCopy].join(' ')}>
      <p className="cp-eyebrow">{label}</p>
      <h1 className="cp-display-xl">{title}</h1>
      <p className="cp-body-l">{description}</p>
      {children && <div className={s.actions}>{children}</div>}
      <Signature word={signature} kind="intro"/>
    </div>
  </section>;
}

export function ActionBand({title,description,signature,children}: {
  title:string; description:string; signature?:string; children:ReactNode;
}) {
  return <section className={[s.section,s.inverse,s.actionBand].join(' ')}>
      <div className={[s.container,s.bandCopy].join(' ')}>
        {signature && <Signature word={signature} kind="band"/>}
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
  return <a data-reveal className={s.map} href={venueShell.directionsHref}>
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
  return <dl className={s.facts} data-reveal>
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
    <div>{items.map(([question,answer])=><details data-reveal key={question} className={s.question}>
      <summary className="cp-body-strong">{question}<Icon name="plus" size={18}/></summary>
      <p className="cp-body">{answer}</p>
    </details>)}</div>
  </section>;
}
