'use client';

import { useId, useState } from 'react';
import type { Locale } from '@/i18n/locales';
import { Brand } from './Brand';
import { copy, type Label } from './labels';
import { Button, Link, NavLink, IconButton, Field, SearchField, FilterChip, Chip, Tabs } from './primitives';
import { AppearanceSwitch, AppearanceTrigger, DesignerCredit, Footer, FooterHours, Header, LanguageSwitch, MobileMenu, SocialLink,
  type Appearance, type NavigationProps } from './navigation';
import s from './controls.module.css';

export {Brand};
export * from './navigation';
export * from './primitives';

/** All destinations stay inside the specimen. No contact details or submissions are sent. */
export function ControlsGallery(props:{
  locale:Locale;
  onLocale?:(locale:Locale)=>void;
  appearance?:Appearance;
  onAppearance?:(appearance:Appearance)=>void;
}) {
  const [localLocale,setLocalLocale]=useState<Locale>();
  const [localTheme,setLocalTheme]=useState<Appearance>('system');
  const locale=props.onLocale ? props.locale : localLocale ?? props.locale;
  const appearance=props.appearance ?? localTheme;
  const onLocale=props.onLocale ?? setLocalLocale;
  const onAppearance=props.onAppearance ?? setLocalTheme;
  const [selected,setSelected]=useState(0);
  const [search,setSearch]=useState('');
  const [tab,onSelect]=useState(0);
  const [menu,setMenu]=useState(true);
  const [feedback,setFeedback]=useState<Label|null>(null);
  const [value,setValue]=useState('');
  const [compactFooter,setCompactFooter]=useState(true);
  const t=copy(locale);
  const fr=locale==='fr';
  const id=useId();
  const home='#'+id;
  const actions=home+'-actions';
  const footer=home+'-footer';
  const shared={locale,onLocale,appearance,onAppearance};
  const links:NavigationProps['links']=(['t/013','t/179','t/399','t/143','t/488','t/015','t/490'] as const)
    .map(label=>({label,href:label==='t/013'?home:label==='t/015'?footer:actions,active:label==='t/399'}));
  const legal=(['t/207','t/074','t/073','t/400'] as const).map(label=>({label,href:footer}));
  const onBook=()=>setFeedback('t/279');
  const booking=<><Button kind="secondary" onClick={()=>setFeedback('t/282')}>{t('t/282')}</Button>
    <Button kind="outline" onClick={()=>setFeedback('t/057')}>{t('t/057')}</Button></>;
  const visit=<>
    <p className="cp-label">{t('t/480')}</p>
    <Link href={footer} icon="arrow-up-right">{t('t/363')}</Link>
    <Link href={footer} icon="phone">{t('t/032')}</Link>
  </>;
  const nav={...shared,home,links,booking,visit,onBook};
  const hours=<FooterHours locale={locale} note={t('t/310')}
    rows={[[t('t/194'),t('t/002')],[t('t/348'),t('t/003')],[t('t/115'),t('t/004')]]}/>;
  const hint=fr?'Utilisé uniquement pour cette réservation.':'Used only for this booking.';
  const name={label:t('t/218'),placeholder:t('t/250'),hint,autoComplete:'off'};
  const choices=[t('t/066'),t('t/291'),t('t/048')];
  return <div id={id} lang={locale} className={s.gallery}>
    <h3 className="cp-heading-2">{fr?'Actions et choix':'Actions and choices'}</h3>
    <div data-master="72:98" id={id+'-actions'} className={s.stack}>
      {(['primary','secondary','outline','glass'] as const).map(kind=>
        <div key={kind} className={s.row}>
          <Button kind={kind} onClick={()=>setFeedback('t/282')}>{t('t/282')}</Button>
          <Button kind={kind} loading>{t('t/408')}</Button>
          <Button kind={kind} disabled>{t('t/282')}</Button>
        </div>)}
    </div>
    <div className={s.row}>
      <div data-master="74:50"><Link href={footer}>{t('t/363')}</Link></div>
      <div data-master="74:63"><NavLink href={actions} active>{t('t/399')}</NavLink><NavLink href={footer}>{t('t/015')}</NavLink></div>
      <div data-master="74:112" className={s.row}>{(['glass','plain','inverse'] as const).map(surface=>
        <IconButton key={surface} name="menu" label="Menu" surface={surface} onClick={()=>setMenu(!menu)} aria-expanded={menu}/>)}</div>
    </div>
    <div className={s.row} data-master="74:93">
      <Chip tone="open">{t('t/166')}</Chip><Chip>{t('t/298')}</Chip><Chip tone="sample">{t('t/117')}</Chip>
      <Chip tone="generated">{t('t/491')}</Chip><Chip tone="soon">{t('t/381')}</Chip><Chip tone="selected">{choices[selected]}</Chip>
    </div>
    <div data-master="105:1211"><Tabs label={t('t/488')} index={tab} onSelect={onSelect} items={[
      {title:t('t/399'),content:<Link href={actions}>{t('t/282')}</Link>},
      {title:t('t/143'),content:<Link href={actions}>{t('t/057')}</Link>}
    ]}/></div>
    <h3 className="cp-heading-2">{fr?'Recherche et saisie':'Search and input'}</h3>
    <div data-master="105:1126"><SearchField label={t('t/257')} value={search} onChange={e=>setSearch(e.target.value)}/></div>
    <div data-master="105:1201" className={s.row}>
      <output className="cp-small" aria-live="polite">{choices.filter(item=>item.toLowerCase().includes(search.toLowerCase().trim())).length} / {choices.length}</output>
      {choices.map((title,index)=>title.toLowerCase().includes(search.toLowerCase().trim()) &&
        <FilterChip key={title} selected={selected===index} onClick={()=>setSelected(index)} count={[30,12,8][index]}>{title}</FilterChip>)}
      {!choices.some(item=>item.toLowerCase().includes(search.toLowerCase().trim())) &&
        <Button kind="outline" onClick={()=>setSearch('')}>{fr?'Effacer la recherche':'Clear search'}</Button>}
    </div>
    <div className={s.grid}>
      <div data-master="75:87"><Field {...name}/></div>
      <div data-master="75:93"><Field {...name} hint={fr?'Utilisez Tab pour tester le focus.':'Press Tab to test focus.'}/></div>
    </div>
    <div data-master="75:120" className={s.grid}>
      <Field {...name} defaultValue={t('t/250')}/>
      <Field {...name} value={value} onChange={event=>setValue(event.target.value)} error={!value.trim()?t('t/409'):undefined}/>
      <Field {...name} disabled/>
    </div>
    <h3 className="cp-heading-2">{fr?'Identité et navigation':'Brand and navigation'}</h3>
    <div data-master="77:114" className={s.row}><Brand/><Brand mark/></div>
    <div className={s.row}>
      <div data-master="74:141"><LanguageSwitch {...shared}/></div>
      <div data-master="74:232"><AppearanceSwitch {...shared}/></div>
      <div data-master="79:131"><AppearanceTrigger {...shared}/></div>
    </div>
    <div data-master="79:309"><Header {...nav}/><Header {...nav} surface="glass"/></div>
    <div className={s.row}>
      <div className={s.menuPreview} data-master="81:578">
        {menu?<MobileMenu {...nav} onClose={()=>setMenu(false)}/>:<Button onClick={()=>setMenu(true)}>Menu</Button>}
      </div>
      <div className={s.stack}>
        <div data-master="103:760" className={s.row}>
          <SocialLink icon="instagram" label="Instagram" href={footer}/>
          <SocialLink icon="instagram" label="Instagram" labeled/>
        </div>
        <div data-master="182:21051" className={s.inverse}>{hours}</div>
      </div>
    </div>
    <h3 className="cp-heading-2" id={id+'-footer'}>{fr?'Pied de page':'Footer'}</h3>
    <label className={s.footerOption+' cp-label'}>
      {fr?'Variante mobile du pied de page':'Mobile footer variant'}
      <select value={compactFooter?'compact':'full'} onChange={event=>setCompactFooter(event.target.value==='compact')}>
        <option value="compact">{fr?'Compacte':'Compact'}</option>
        <option value="full">{fr?'Complète':'Full'}</option>
      </select>
    </label>
    <div data-master="80:572">
      <Footer {...shared} compact={compactFooter} links={links.slice(1)} legal={legal} visit={visit} booking={booking} hours={hours}
        notice={'© 2026 '+t('t/597')+' · '+t('t/117')} credit={<div data-master="108:1110"><DesignerCredit locale={locale}/></div>}/>
    </div>
    {feedback && <div className={s.feedback}><span role="status" className="cp-label">{t('t/117')} · {t(feedback)}</span>
      <IconButton label={t('t/447')} name="close" onClick={()=>setFeedback(null)}/></div>}
  </div>;
}
