import {UpcomingRoute,upcomingMetadata} from '@/components/public-pages/upcoming';

type Props=PageProps<'/[locale]/coming-soon/[[...alert]]'>;
export function generateMetadata({params}:Props) {
  return upcomingMetadata(params,'en');
}
export default function Page({params}:Props) {
  return <UpcomingRoute params={params} preferred="en"/>;
}
