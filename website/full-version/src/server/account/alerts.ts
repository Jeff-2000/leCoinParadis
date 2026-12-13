import {Prisma} from '@prisma/client';
import type {ReviewAdapter} from '@/lib/review-form';
import {expandedDb} from '../booking/expanded';
import {deliver,emailHash} from './access';

const subjects={contact:['Message reçu','Message received'],studio:['Alerte Studio activée','Studio alert on'],
  vehicles:['Alerte Véhicules activée','Vehicles alert on']} as const;

// Private preview: alerts are stored once per list and address (keyed hash only), and every
// acknowledgement goes to the local outbox with a masked address. Nothing is sent.
export const previewReviewAdapter:ReviewAdapter={
  async submit(kind,values) {
    const email=values.email??'';
    if(email==='failed@example.invalid')return 'failed';
    if(kind!=='contact'&&email==='duplicate@example.invalid')return 'duplicate';
    const db=expandedDb();
    try {
      await db.$transaction(async tx=>{
        if(kind!=='contact')await tx.alertSubscription.create({data:{kind,emailHash:emailHash(email)}});
        await deliver(tx,{kind:kind==='contact'?'contact':'alert_'+kind,email,locale:'fr',subject:subjects[kind][0]+' / '+subjects[kind][1],
          body:kind==='contact'?'Aperçu privé : aucun message n’est transmis à l’équipe.':
            'Aperçu privé : vous serez prévenu à l’ouverture. Désinscription à tout moment.'});
      });
      return 'done';
    } catch(error) {
      if(error instanceof Prisma.PrismaClientKnownRequestError && error.code==='P2002')return 'duplicate';
      throw error;
    }
  },
};
