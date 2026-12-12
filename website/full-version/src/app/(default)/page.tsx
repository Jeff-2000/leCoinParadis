import { redirect } from 'next/navigation';
import { paths } from '@/i18n/locales';

export default function Index() {
  redirect(paths.fr);
}
