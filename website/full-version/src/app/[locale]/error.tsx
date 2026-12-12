'use client';

import {ScreenMessage} from '@/components/shell/ScreenMessage';

export default function ErrorBoundary({reset}: {reset:()=>void}) {
  return <ScreenMessage kind="error" retry={reset}/>;
}
