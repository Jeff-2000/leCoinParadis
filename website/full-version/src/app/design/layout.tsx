import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import '@/styles/generated/figma.css';
import '@/styles/base.css';

export const metadata = {
  title: 'Le Coin Paradis · Design',
  robots: { index: false, follow: false },
};

export default async function DesignLayout({children}: LayoutProps<'/design'>) {
  const host = (await headers()).get('host') ?? '';
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
      (process.env.NODE_ENV !== 'development' && process.env.CP_DESIGN !== '1')) notFound();
  return <html lang="fr"><body>{children}</body></html>;
}
