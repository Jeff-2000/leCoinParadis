import {UpcomingRoute,upcomingMetadata} from '@/components/public-pages/upcoming';

type Props=PageProps<'/[locale]/a-venir/[[...alert]]'>;
export function generateMetadata({params}:Props) {
  return upcomingMetadata(params,'fr');
}
export default function Page({params}:Props) {
  return <UpcomingRoute params={params} preferred="fr"/>;
}
