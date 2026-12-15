// Posted venue information for the shell. Bookable windows are separate
// operational inputs and stay unset in the booking configuration.
export const venueShell = {
  phone: '+225 07 18 28 44 43',
  phoneHref: 'tel:+2250718284443',
  directionsHref: 'https://maps.google.com/?q=5.355662,-3.972913',
  mapEmbedHref: 'https://www.openstreetmap.org/export/embed.html?bbox=-3.978913%2C5.351662%2C-3.966913%2C5.359662&layer=mapnik&marker=5.355662%2C-3.972913',
  hours: [
    ['t/194','t/002'],
    ['t/348','t/003'],
    ['t/115','t/004'],
  ],
  dressCode: 't/310',
} as const;


export const venueSocials:readonly {icon:string;label:string;href?:string}[]=[
  {icon:'instagram',label:'Instagram'},
  {icon:'facebook',label:'Facebook'},
  {icon:'tiktok',label:'TikTok'},
  {icon:'youtube',label:'YouTube'},
  {icon:'linkedin',label:'LinkedIn'},
  {icon:'whatsapp',label:'WhatsApp'},
];
