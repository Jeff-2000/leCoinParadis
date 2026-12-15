'use client';

import {usePathname} from 'next/navigation';
import {ScreenMessage} from '@/components/shell/ScreenMessage';
import {Button} from '@/components/controls/primitives';

export default function ErrorBoundary({reset}: {reset:()=>void}) {
  const french=!/^\/en(?:\/|$)/.test(usePathname());
  return <ScreenMessage kind="error" french={french} retry={<Button onClick={reset}>{french?'Réessayer':'Try again'}</Button>}/>;
}
