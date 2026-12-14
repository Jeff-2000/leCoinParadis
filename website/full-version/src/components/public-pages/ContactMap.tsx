import {MapCard} from '@/components/brand-pages/editorial';
import {Icon} from '@/components/Icon';
import {venueShell} from '@/config/venue-shell';
import type {Locale} from '@/i18n/locales';
import s from './contact-map.module.css';

export function ContactMap({locale}: {locale:Locale}) {
  const fr=locale==='fr';
  return <div className={s.map} data-contact-map={venueShell.mapEmbedHref}
    data-map-title={fr?'Carte de Le Coin Paradis · OpenStreetMap':'Map of Le Coin Paradis · OpenStreetMap'}>
    <div className={s.toolbar} data-map-toolbar hidden suppressHydrationWarning>
      <button type="button" className="cp-label" data-map-load aria-controls="contact-map-live" aria-expanded={false}>
        <Icon name="map-pin" size={18}/>
        <span data-map-show>{fr?'Charger la carte interactive':'Load interactive map'}</span>
        <span data-map-hide hidden>{fr?'Fermer la carte interactive':'Close interactive map'}</span>
      </button>
      <span className="cp-small">OpenStreetMap</span>
    </div>
    <div className={s.stage}>
      <div data-map-fallback><MapCard locale={locale}/></div>
      <div id="contact-map-live" className={s.live} hidden/>
    </div>
    <div role="status">
      <p className="cp-small" data-map-unavailable hidden>{fr?
        'La carte interactive est indisponible sur cet appareil. Utilisez le lien d’itinéraire.' :
        'The interactive map is unavailable on this device. Use the directions link.'}</p>
    </div>
  </div>;
}
