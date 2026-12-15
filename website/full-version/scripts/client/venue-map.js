(() => {
  const card = document.querySelector('[data-venue-map]');
  if (!card) return;
  const load = card.querySelector('[data-venue-map-load]'), frame = card.querySelector('[data-venue-map-frame]');
  const placeholder = card.querySelector('[data-venue-map-placeholder]'), locate = card.querySelector('[data-venue-locate]');
  const distance = card.querySelector('[data-venue-distance]'), label = distance.querySelector('[data-venue-distance-label]');
  const status = card.querySelector('[role=status]');
  const {mapKey, mapId, mapTitle, mapEmbed, mapPoint, mapDistance, mapLocating, mapLocationError, mapProviderError} = card.dataset;
  const [lat, lng] = mapPoint.split(',').map(Number);
  const venue = {lat, lng};
  const system = matchMedia('(prefers-color-scheme: dark)');
  let surface, visitor, pending, maps, markers;
  const theme = () => document.documentElement.dataset.theme ?? (system.matches ? 'dark':'light');
  const lang = document.documentElement.lang === 'fr' ? 'fr' : 'en';

  function straightLine(from) {
    const rad = n => n * Math.PI / 180;
    const a = Math.sin(rad(from.lat - lat) / 2) ** 2 +
      Math.cos(rad(lat)) * Math.cos(rad(from.lat)) * Math.sin(rad(from.lng - lng) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
  }

  function showProvider() {
    surface?.remove();
    if (!maps || !markers) {
      surface = document.createElement('iframe');
      surface.title = mapTitle;
      surface.referrerPolicy = 'no-referrer';
      surface.src = mapEmbed;
      frame.append(surface);
      placeholder.hidden = true;
      return;
    }
    surface = document.createElement('div');
    surface.dataset.googleSurface = '';
    frame.append(surface);
    placeholder.hidden = true;
    const dark = theme() === 'dark';
    const map = new maps.Map(surface, {center:venue, zoom:16, colorScheme:dark?'DARK':'LIGHT',
      mapId:mapId||'DEMO_MAP_ID', mapTypeControl:false, streetViewControl:false, gestureHandling:'cooperative'});
    const {AdvancedMarkerElement, PinElement} = markers;
    const pin = (position, title, background, glyphText) => {
      const marker = new AdvancedMarkerElement({map, position, title});
      marker.append(new PinElement({background, borderColor:dark?'#f6e5c0':'#183127',glyphColor:'#15281e',glyphText}));
      return marker;
    };
    pin(venue,'Le Coin Paradis','#ddb97a','CP');
    if (!visitor) return;
    pin(visitor,lang==='fr'?'Votre position':'Your location','#93d7c9','•');
    const strokeColor = dark?'#f9d287':'#36554a';
    new google.maps.Polyline({map,path:[venue,visitor],geodesic:true,strokeColor,strokeOpacity:1,strokeWeight:3});
    const midpoint = google.maps.geometry.spherical.interpolate(venue, visitor, .5);
    const mapLabel = document.createElement('span');
    mapLabel.style.cssText = 'display:block;white-space:nowrap;padding:5px 8px;border-radius:24px;font:600 13px system-ui;text-align:center';
    mapLabel.style.background = dark?'#192c24':'#fff8eb';
    mapLabel.style.color = dark?'#fff8eb':'#192c24';
    mapLabel.textContent = label.textContent;
    new AdvancedMarkerElement({map,position:midpoint,anchorTop:'-50%',zIndex:10}).append(mapLabel);
    const bounds = new google.maps.LatLngBounds();
    bounds.extend(venue);
    bounds.extend(visitor);
    map.fitBounds(bounds, 54);
    google.maps.event.addListenerOnce(map,'idle',()=>{
      if (map.getZoom() > 17) map.setZoom(17);
    });
  }

  function activate() {
    if (pending || surface) return pending;
    if (!mapKey) return showProvider();
    pending = new Promise(resolve => {
      const sdk = document.createElement('script');
      const ready = '__cpVenueMapsReady';
      const params = new URLSearchParams({key:mapKey,language:lang,loading:'async',v:'weekly',callback:ready,libraries:'geometry'});
      let finished = false;
      async function complete(ok) {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        // Retain a no-op for a provider callback arriving after the timeout.
        window[ready] = () => {};
        if (ok) {
          try {
            const libraries = await Promise.all(['maps','marker'].map(name=>google.maps.importLibrary(name)));
            [maps,markers] = libraries;
          } catch { status.textContent = mapProviderError; }
        }
        try { showProvider(); }
        catch {
          maps = markers = undefined;
          status.textContent = mapProviderError;
          showProvider();
        }
        resolve();
      }
      const timeout = setTimeout(() => complete(false), 8000);
      window[ready] = () => complete(true);
      sdk.onerror = () => complete(false);
      sdk.async = true;
      sdk.src = 'https://maps.googleapis.com/maps/api/js?' + params;
      document.head.append(sdk);
    }).finally(() => { pending = undefined; });
    return pending;
  }

  load.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    activate();
    locate.focus({preventScroll:true});
  });
  locate.hidden = !navigator.geolocation;
  locate.addEventListener('click', () => {
    status.textContent = mapLocating;
    locate.disabled = true;
    navigator.geolocation.getCurrentPosition(async ({coords}) => {
      visitor = {lat:coords.latitude,lng:coords.longitude};
      const km = straightLine(visitor);
      const formatted = new Intl.NumberFormat(lang,{maximumFractionDigits:1,style:'unit',unit:km < 1 ? 'meter':'kilometer'}).format(km < 1 ? Math.round(km * 1000):km);
      label.textContent = formatted;
      distance.hidden = false;
      status.textContent = formatted + ' · ' + mapDistance;
      if (maps) showProvider();
      else await activate();
      locate.disabled = false;
    }, () => {
      status.textContent = mapLocationError;
      locate.disabled = false;
    }, {enableHighAccuracy:false,timeout:8000,maximumAge:60_000});
  });
  const updateTheme = () => { if (maps && surface) showProvider(); };
  new MutationObserver(updateTheme).observe(document.documentElement,{attributeFilter:['data-theme']});
  system.addEventListener('change', updateTheme);
})();
