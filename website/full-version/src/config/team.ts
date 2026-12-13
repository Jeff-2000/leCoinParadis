import type {Locale} from '@/i18n/locales';

type Localized = Record<Locale,string>;
export type TeamMember = {
  name:string;
  role:Localized;
  portrait:string|null;
  biography:Localized|null;
  consent:boolean;
};

const team:readonly TeamMember[]=[
  {name:'Florence Gourdet',role:{fr:'Directrice générale',en:'Managing Director'},portrait:null,biography:null,consent:false},
  {name:'John Laborde',role:{fr:'Directeur général adjoint',en:'Deputy Managing Director'},portrait:null,biography:null,consent:false},
];

export function visibleTeam(review:boolean) {
  return team.filter(person=>review||person.consent);
}
