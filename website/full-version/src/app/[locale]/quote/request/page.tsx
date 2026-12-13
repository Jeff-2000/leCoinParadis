import {QuoteRoute} from '@/components/public-pages/quote';
import {shellAlternates} from '@/i18n/shell-routes';

export const metadata={title:'Request a quote · Le Coin Paradis',alternates:shellAlternates('quote')};
export default function Page(props:PageProps<'/[locale]/quote/request'>) {
  return <QuoteRoute {...props} preferred="en"/>;
}
