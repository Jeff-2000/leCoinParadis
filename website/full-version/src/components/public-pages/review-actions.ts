'use server';

import {processReview,type ReviewKind,type ReviewState} from '@/lib/review-form';
import {previewReviewAdapter} from '@/server/account/alerts';
import {expandedEnabled} from '@/server/booking/expanded';

export async function submitReview(kind:ReviewKind,_previous:ReviewState,form:FormData):Promise<ReviewState> {
  if(kind!=='contact'&&kind!=='studio'&&kind!=='vehicles') return {status:'failed',values:{},errors:[]};
  return expandedEnabled()?processReview(kind,form,previewReviewAdapter):processReview(kind,form);
}
