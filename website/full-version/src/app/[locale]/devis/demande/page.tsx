import {QuoteRoute} from '@/components/public-pages/quote';
import {shellAlternates} from '@/i18n/shell-routes';

export const metadata={title:'Demander un devis · Le Coin Paradis',alternates:shellAlternates('quote')};
export default function Page(props:PageProps<'/[locale]/devis/demande'>) {
  return <QuoteRoute {...props} preferred="fr"/>;
}
