'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useState, useRef } from 'react';
import { Brand } from '@/components/controls/Brand';
import { Icon } from '@/components/Icon';
import { iconIds } from '@/components/icon-names';
import glass from '@/components/content/glass.gen.webp';
import type { Locale } from '@/i18n/locales';
import s from './catalogue.module.css';

const Controls = dynamic(() => import('@/components/controls').then(m => m.ControlsGallery));
const Content = dynamic(() => import('@/components/content').then(m => m.ContentGallery));
const Booking = dynamic(() => import('@/components/booking').then(m => m.BookingGallery));
const sections = [
  ['foundations','Fondations','Foundations','gem'],
  ['icons','Icônes','Icons','sparkle'],
  ['controls','Commandes','Controls','sliders'],
  ['content','Contenus','Content','image'],
  ['booking','Réservation','Booking','calendar-check'],
  ['motion','Mouvement','Motion','waves'],
] as const;
const styles = ['display-xl','display-l','heading-1','heading-2','heading-3','quote',
  'body-l','body','body-strong','small','label','eyebrow'];
const themes = [['system','monitor','Système','System'],['light','sun','Clair','Light'],['dark','moon','Sombre','Dark']] as const;
type Theme = typeof themes[number][0];
type PreviewMode = { type: 'cp-preview-mode' | 'cp-preview-change'; locale: Locale; theme: Theme };
const widths = [1440,768,390,320];

function Foundations({fr, explore}: {fr:boolean; explore:()=>void}) {
  const sample = fr ? 'Lumière' : 'Light';
  return <>
    <section className={s.cover}>
      <div className={s.intro}>
        <h1 className="cp-display-xl">{fr?'Système':'Design'}<br/><i>{fr?'de design':'system'}</i></h1>
        <button className={s.action+' cp-label'} onClick={explore}>{fr?'Explorer les composants':'Explore components'} <Icon name="arrow-right"/></button>
      </div>
      <figure>
        <Image src={glass} alt="" unoptimized loading="eager" fetchPriority="high" />
        <figcaption className="cp-small">Visuel généré / Generated visual</figcaption>
      </figure>
    </section>
    <div className={s.studies}>
      <section><h2 className="cp-heading-2">{fr?'Typographie':'Typography'}</h2>
        {styles.map((name,i)=><div key={name} className={s.face}>
          <span className="cp-label">{name.replaceAll('-',' ')}</span>
          <span data-style={name} className={'cp-'+name}>{i<6?sample:'Riviera Bonoumin'}</span>
        </div>)}
      </section>
      <section><h2 className="cp-heading-2">{fr?'Couleurs':'Colours'}</h2>
        <div className={s.swatches}>{['fg-primary','fg-secondary','fg-accent','bg-sunken','bg-raised','bg-inverse','status-success','status-warning','status-error'].map(role=>
          <div key={role}><div style={{background:'var(--cp-'+role+')'}}/><span className="cp-label">{role.replace('-','/')}</span></div>)}</div>
        <h2 className="cp-heading-2">{fr?'Élévation':'Elevation'}</h2>
        <div className={s.planes}>{['1','2','3'].map(level=><span className="cp-body" key={level} style={{boxShadow:'var(--cp-elevation-'+level+')'}}>0{level}</span>)}</div>
      </section>
    </div>
  </>;
}

function Icons({fr}:{fr:boolean}) {
  const [q,setQ]=useState('');
  const filtered=Object.entries(iconIds).filter(([name])=>name.includes(q.trim().toLowerCase()));
  return <>
    <label className="cp-label">{fr?'Filtrer par nom':'Filter by name'}
      <input className={s.filter+' cp-body'} type="search" value={q} onChange={e=>setQ(e.target.value)}/>
    </label>
    <p role="status" className="cp-small">{filtered.length} / {Object.keys(iconIds).length}</p>
    <div className={s.icons}>{filtered.map(([name,id])=>
      <div key={id} data-master={id} className="cp-label"><Icon name={name}/>{name}</div>
    )}</div>
  </>;
}

function Motion({fr}:{fr:boolean}) {
  const [take,replay]=useState(0);
  const [tier,select]=useState('full');
  useEffect(()=>{
    document.documentElement.dataset.motion=tier;
    return ()=>{delete document.documentElement.dataset.motion};
  },[tier]);
  return <>
    <div className={s.motionTools}>
      <select className="cp-label" value={tier} onChange={e=>select(e.target.value)} aria-label={fr?'Intensité':'Intensity'}>
        <option value="full">{fr?'Complet':'Full'}</option>
        <option value="lite">{fr?'Léger':'Lite'}</option>
        <option value="reduced">{fr?'Réduit':'Reduced'}</option>
      </select>
      <button className="cp-label" onClick={()=>replay(take+1)}><Icon name="refresh"/>{fr?'Rejouer':'Replay'}</button>
    </div>
    <div className={s.scene} key={take}>
      <Image src={glass} alt="" unoptimized/>
      <p role="img" className="cp-display-l" aria-label="Paradis">{Array.from('Paradis',(letter,i)=>
        <span key={i} aria-hidden style={{animationDelay:'calc('+i+' * var(--cp-stagger-item))'}}>{letter}</span>)}</p>
    </div>
    <p className="cp-small">Visuel généré / Generated visual</p>
    <p className="cp-body">{fr?'Le réglage de réduction des animations de votre appareil reste prioritaire.':'Your device’s reduced motion setting takes priority.'}</p>
  </>;
}

type Props = {initialSection:string; initialLocale:Locale; initialTheme:Theme; embedded:boolean};
export function Catalogue({initialSection,initialLocale,initialTheme,embedded}:Props) {
  const [section,go]=useState(initialSection);
  const [locale,setLocale]=useState(initialLocale);
  const [theme,setTheme]=useState(initialTheme);
  const [width,resize]=useState(0);
  const top=useRef<HTMLElement>(null);
  const frame=useRef<HTMLIFrameElement>(null);
  const fr=locale==='fr', lang=fr?1:2;
  const current=sections.find(item=>item[0]===section)??sections[0];
  const active=current[0];
  useEffect(()=>{
    if (!embedded) return;
    function receive(event: MessageEvent<Partial<PreviewMode> | null>) {
      if(event.origin!==location.origin || event.source!==window.parent || event.data?.type!=='cp-preview-mode') return;
      const {locale,theme}=event.data;
      if(locale==='fr'||locale==='en') setLocale(locale);
      if(theme==='light'||theme==='dark'||theme==='system') setTheme(theme);
    }
    window.addEventListener('message',receive);
    if(window.parent!==window) window.parent.postMessage('cp-preview-ready',location.origin);
    return ()=>window.removeEventListener('message',receive);
  },[embedded]);
  useEffect(()=>{
    if(embedded||!width) return;
    const preview=frame.current;
    function send() {
      const settings: PreviewMode={type:'cp-preview-mode',locale,theme};
      preview?.contentWindow?.postMessage(settings,location.origin);
    }
    function receive(event: MessageEvent<PreviewMode | 'cp-preview-ready' | null>) {
      if(event.origin!==location.origin || event.source!==preview?.contentWindow) return;
      if(event.data==='cp-preview-ready') {
        send();
        return;
      }
      if(event.data?.type!=='cp-preview-change') return;
      const {locale,theme}=event.data;
      if(locale==='fr'||locale==='en') setLocale(locale);
      if(theme==='light'||theme==='dark'||theme==='system') setTheme(theme);
    }
    window.addEventListener('message',receive);
    preview?.addEventListener('load',send);
    send();
    return ()=>{
      window.removeEventListener('message',receive);
      preview?.removeEventListener('load',send);
    };
  },[active,embedded,locale,theme,width]);
  function changePreviewMode(nextLocale: Locale, nextTheme: Theme) {
    setLocale(nextLocale);
    setTheme(nextTheme);
    if(!embedded || window.parent===window) return;
    const mode: PreviewMode={type:'cp-preview-change',locale:nextLocale,theme:nextTheme};
    window.parent.postMessage(mode,location.origin);
  }
  useEffect(()=>{
    document.documentElement.lang=locale;
    document.documentElement.dataset.theme=theme;
    const url = new URL(location.href);
    url.searchParams.set('section',active);
    url.searchParams.set('lang',locale);
    url.searchParams.set('theme',theme);
    window.history.replaceState(null,'',url);
  },[active,locale,theme]);
  const gallery=<>
    {active!=='foundations' && <h1 className="cp-heading-1">{current[lang]}</h1>}
    {active==='foundations' && <Foundations fr={fr} explore={()=>{go('controls');top.current?.focus();window.scrollTo(0,0)}}/>}
    {active==='icons' && <Icons fr={fr}/>}
    {active==='controls' && <Controls locale={locale} onLocale={next=>changePreviewMode(next,theme)}
      appearance={theme} onAppearance={next=>changePreviewMode(locale,next)}/>}
    {active==='content' && <Content locale={locale}/>}
    {active==='booking' && <Booking locale={locale}/>}
    {active==='motion' && <Motion fr={fr}/>}
  </>;
  return <div className={s.book} lang={locale}>
    {!embedded && <header className={s.head}>
      <div className={s.bar}>
        <Brand compact/>
        <div className={s.tools}>
          <button className="cp-label" data-language onClick={()=>setLocale(fr?'en':'fr')} aria-label={fr?'EN · Switch to English':'FR · Passer en français'}><Icon name="globe" size={18}/>{fr?'EN':'FR'}</button>
          <div role="group" aria-label={fr?'Apparence':'Appearance'}>
            {themes.map(([key,icon,f,e])=><button key={key} title={fr?f:e} aria-label={fr?f:e} data-appearance={key}
              aria-pressed={theme===key} onClick={()=>setTheme(key)}><Icon name={icon} size={20}/></button>)}
          </div>
        </div>
      </div>
      <div className={s.index}>
        <select className={s.compact+' cp-label'} data-index aria-label="Catalogue" value={active} onChange={e=>go(e.target.value)}>
          {sections.map(item=><option key={item[0]} value={item[0]}>{item[lang]}</option>)}
        </select>
        <nav aria-label="Catalogue">{sections.map(([key,f,e,icon])=>
          <button data-section={key} className="cp-label" key={key} aria-current={key===active?'page':undefined}
            onClick={()=>go(key)}><Icon name={icon} size={18}/>{fr?f:e}</button>)}</nav>
        <select aria-label={fr?'Largeur de l’aperçu':'Preview width'} className="cp-label" value={width} onChange={e=>resize(Number(e.target.value))}>
          <option value="0">{fr?'Fluide':'Fluid'}</option>
          {widths.map(w=><option value={w} key={w}>{w} px</option>)}
        </select>
      </div>
    </header>}
    <main ref={top} tabIndex={-1} data-catalogue={active} className={s.main}>
      <div hidden={width!==0} data-fluid>{gallery}</div>
      {width>0 && <div className={s.preview}><iframe ref={frame} title={current[lang]} width={width} src={'/design?preview=1&section='+active}/></div>}
    </main>
  </div>;
}
