import {bilingual} from '@/components/brand-pages/content';
import type {Locale} from '@/i18n/locales';
import type {ReviewKind} from '@/lib/review-form';
import type {ReviewFormCopy} from './ReviewForm';

export function reviewCopy(locale:Locale,kind:ReviewKind):ReviewFormCopy {
  const l=bilingual(locale);
  const isContact=kind==='contact';
  const email={id:'email',label:l('Adresse e-mail','Email address'),type:'email',error:l('Saisissez une adresse e-mail valide.','Enter a valid email address.')} as const;
  return {
    fields:isContact?[
      {id:'name',label:l('Nom complet','Full name'),type:'text',error:l('Indiquez votre nom.','Enter your name.')},
      {id:'phone',label:l('Téléphone (facultatif)','Phone (optional)'),type:'tel',error:l('Vérifiez le numéro de téléphone.','Check the phone number.')},
      email,
      {id:'message',label:l('Votre message','Your message'),error:l('Écrivez votre message.','Enter your message.')},
    ]:[email,{id:'consent',label:l('J’accepte de recevoir une alerte par e-mail pour cette activité.','I agree to receive an email alert about this activity.'),
      type:'checkbox',error:l('Confirmez votre accord pour continuer.','Confirm your consent to continue.')}],
    messages:{
      idle:'',
      invalid:l('Vérifiez les champs ci-dessous.','Check the fields below.'),
      failed:l('L’aperçu a échoué. Réessayez.','The preview failed. Please try again.'),
      duplicate:l('Aperçu · Cette adresse est déjà inscrite à cette alerte.','Preview · This address is already subscribed to this alert.'),
      done:isContact?l('Aperçu · Votre demande a été validée.','Preview · Your enquiry was validated.'):
        l('Aperçu · Votre demande d’alerte a été validée.','Preview · Your alert request was validated.'),
    },
    submit:isContact?l('Envoyer la demande','Submit enquiry'):l('Me tenir informé','Keep me informed'),
    pending:l('Validation en cours…','Validating…'),
    retry:l('Réessayer','Try again'),
  };
}
