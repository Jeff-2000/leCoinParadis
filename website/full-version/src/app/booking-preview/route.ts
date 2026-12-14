import {expandedEnabled} from '@/server/booking/expanded';

export const dynamic='force-dynamic';

export function GET() {
  return new Response(null,{status:expandedEnabled()?204:200,headers:{'Cache-Control':'no-store'}});
}
