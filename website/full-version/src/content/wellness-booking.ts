import {catalogue} from './catalogue';
import fixtures from './wellness-fixtures.json';

export const wellnessSlugs = fixtures.map(fixture=>fixture.slug);
export const wellnessOffer = (slug:string) => catalogue('spa').find(item=>item.slug===slug);
export const wellnessPilotOffer = (slug:string) => wellnessSlugs.includes(slug) ? wellnessOffer(slug) : undefined;

// Offsets from the fictional practitioner shift, including buffer boundaries.
export const wellnessStartMinutes = [0,45,60,75,105,180,240,330,390] as const;
