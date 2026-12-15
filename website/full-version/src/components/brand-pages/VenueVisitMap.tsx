import {Icon} from '@/components/Icon';
import {venueShell} from '@/config/venue-shell';
import type {Locale} from '@/i18n/locales';
import {bilingual} from './content';
import s from './venue-visit-map.module.css';

export function VenueVisitMap({locale}:{locale:Locale}) {
  const l=bilingual(locale);
  const destination='5.355662,-3.972913';
  const title=l('Le Coin Paradis sur Google Maps','Le Coin Paradis on Google Maps');
  const embed='https://maps.google.com/maps?'+new URLSearchParams({q:destination,z:'16',hl:locale,output:'embed'});
  const directions='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(destination);
  return <div className={s.card} data-venue-map data-map-embed={embed} data-map-title={title} data-map-key={process.env.NEXT_PUBLIC_CP_GOOGLE_MAPS_KEY}
    data-map-id={process.env.NEXT_PUBLIC_CP_GOOGLE_MAPS_ID} data-map-point={destination}
    data-map-location-error={l('Position indisponible. Vous pouvez ouvrir l’itinéraire dans Google Maps.','Location is unavailable. You can open directions in Google Maps.')}
    data-map-provider-error={l('Carte indisponible. Ouvrez Google Maps pour poursuivre.','Map unavailable. Open Google Maps to continue.')}
    data-map-locating={l('Recherche de votre position…','Finding your location…')}
    data-map-distance={l('à vol d’oiseau','straight-line')}>
    <div className={s.frame} data-venue-map-frame>
      <div className={s.placeholder} data-venue-map-placeholder>
        <Icon name="map-pin" size={42}/>
        <strong className="cp-heading-3">Le Coin Paradis</strong>
        <span className="cp-small">{l('Riviera Bonoumin · Abidjan','Riviera Bonoumin · Abidjan')}</span>
        <a href={venueShell.directionsHref} className="cp-label" data-venue-map-load>{l('Afficher Google Maps','Show Google Maps')}</a>
      </div>
    </div>
    <div className={s.actions}>
      <button className="cp-label" type="button" data-venue-locate hidden suppressHydrationWarning><Icon name="compass" size={18}/>{l('Utiliser ma position','Use my location')}</button>
      <a className="cp-label" href={directions}><Icon name="directions" size={18}/>{l('Itinéraire Google Maps','Google Maps directions')}</a>
    </div>
    <div className={s.distance} data-venue-distance hidden>
      <span className="cp-small"><Icon name="map-pin" size={18}/>{l('Votre position','Your location')}</span>
      <span className={'cp-label '+s.distanceLine}><span data-venue-distance-label/></span>
      <span className="cp-small"><Icon name="map-pin" size={18}/>Le Coin Paradis</span>
    </div>
    <p className="cp-small" role="status" data-venue-map-status/>
  </div>;
}
