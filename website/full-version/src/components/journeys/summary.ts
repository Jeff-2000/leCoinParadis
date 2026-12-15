import type {BookingHold} from '@prisma/client';
import type {IconName} from '@/components/Icon';
import {lessonFixtures,stayRoom,type Discipline} from '@/content/expanded-fixtures';
import {bookingPath,type ServiceKind} from '@/i18n/restaurant-routes';
import type {Locale} from '@/i18n/locales';
import {dayLabel,fullDate,money,timeLabel,when} from './format';

export type JourneySummary={
  title:string;rows:{icon:IconName;label:string;value:string}[];editHref:string;reselectHref:string;
  held:{fr:string;en:string};
};
type StayDetails={kind:'stay';room:string;arrival:string;departure:string;guests:number;nights:{date:string;priceXof:number}[]};
type LessonDetails={kind:'lesson';format:'package'|'credit'|'single';discipline:Discipline;minutes?:number;mode?:string;sessions?:number;scheduled?:string[]};
type QuoteDetails={kind:'quote';quoteId:string;reference:string;revision:number;lines:{label:string;amountXof:number}[];
  items:{label:string;startsAt:string;units:number}[]};
export type HoldDetails=StayDetails|LessonDetails|QuoteDetails;

export function holdDetails(hold:Pick<BookingHold,'details'>) {
  return (hold.details??null) as HoldDetails|null;
}

// Server-built rows for the shared checkout and receipts. Amounts come from the hold snapshot.
export function expandedSummary(locale:Locale,kind:ServiceKind,hold:BookingHold,variantKey?:string):JourneySummary {
  const fr=locale==='fr';
  const details=holdDetails(hold);
  if(kind==='stay' && details?.kind==='stay'){
    const room=stayRoom(details.room);
    const params=new URLSearchParams({room:details.room,arrival:details.arrival,departure:details.departure,guests:String(details.guests)});
    const reselect=new URLSearchParams({room:details.room,guests:String(details.guests)});
    return {
      title:room?room[locale]:details.room,held:{fr:'Séjour retenu',en:'Stay held'},
      rows:[
        {icon:'calendar',label:fr?'Arrivée et départ':'Arrival and departure',
          value:fullDate(locale,details.arrival)+' → '+fullDate(locale,details.departure)+' · '+details.nights.length+(fr?' nuits':' nights')},
        {icon:'users',label:fr?'Voyageurs':'Guests',value:String(details.guests)},
        ...details.nights.map(night=>({icon:'bed' as const,label:(fr?'Nuit du ':'Night of ')+dayLabel(locale,night.date,'short'),
          value:money(locale,night.priceXof)})),
      ],
      editHref:bookingPath(locale,'stay','stay',params),reselectHref:bookingPath(locale,'stay','stay',reselect),
    };
  }
  if(kind==='lesson'){
    const lesson=details?.kind==='lesson'?details:null;
    const discipline=lesson?.discipline??(variantKey==='lesson-singing-single'?'singing':'piano');
    const name=lessonFixtures[discipline][locale];
    if(lesson?.format==='package'){
      const scheduled=lesson.scheduled??[];
      const params=new URLSearchParams({discipline,format:'package',mode:lesson.mode??'flexible'});
      return {
        title:fr?'Forfait '+name.toLowerCase()+' · '+lesson.sessions+' cours':name+' package · '+lesson.sessions+' lessons',
        held:{fr:'Cours retenus',en:'Lessons held'},
        rows:[
          ...scheduled.map((iso,i)=>({icon:'piano' as const,label:(fr?'Cours ':'Lesson ')+(i+1),value:when(locale,iso)})),
          {icon:'ticket',label:fr?'À planifier plus tard':'To schedule later',value:String((lesson.sessions??0)-scheduled.length)},
          {icon:'clock',label:fr?'Durée':'Duration',value:'45 min'},
        ],
        editHref:bookingPath(locale,'lesson','lesson',params),reselectHref:bookingPath(locale,'lesson','lesson',params),
      };
    }
    const start=hold.startsAt.toISOString();
    const params=new URLSearchParams({discipline,format:'single',date:start.slice(0,10),time:start.slice(11,16)});
    const reselect=new URLSearchParams({discipline,format:'single',date:start.slice(0,10)});
    return {
      title:name+(fr?' · cours individuel':' · single lesson'),held:{fr:'Cours retenu',en:'Lesson held'},
      rows:[{icon:'calendar',label:fr?'Date et heure':'Date and time',value:fullDate(locale,hold.startsAt)+' · '+timeLabel(locale,hold.startsAt)},
        {icon:'clock',label:fr?'Durée':'Duration',value:(lesson?.minutes??(+hold.serviceEndsAt-+hold.startsAt)/60_000)+' min'}],
      editHref:bookingPath(locale,'lesson','lesson',params),reselectHref:bookingPath(locale,'lesson','lesson',reselect),
    };
  }
  const quote=details?.kind==='quote'?details:null;
  const view=bookingPath(locale,'quoteView','quote',quote?new URLSearchParams({quote:quote.quoteId}):undefined);
  return {
    title:(fr?'Devis ':'Quote ')+(quote?quote.reference+' · '+String(quote.revision).padStart(2,'0'):''),
    held:{fr:'Devis accepté',en:'Quote accepted'},
    rows:[
      ...(quote?.lines??[]).map(line=>({icon:'receipt' as const,label:line.label,value:money(locale,line.amountXof)})),
      ...(quote?.items??[]).slice(0,6).map(item=>({icon:'calendar' as const,label:item.label,
        value:when(locale,item.startsAt)+(item.units>1?' · ×'+item.units:'')})),
    ],
    editHref:view,reselectHref:view,
  };
}
