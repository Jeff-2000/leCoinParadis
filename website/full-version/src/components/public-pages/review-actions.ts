'use server';

import {processReview,type ReviewKind,type ReviewState} from '@/lib/review-form';

export async function submitReview(kind:ReviewKind,_previous:ReviewState,form:FormData):Promise<ReviewState> {
  if(kind!=='contact'&&kind!=='studio'&&kind!=='vehicles') return {status:'failed',values:{},errors:[]};
  return processReview(kind,form);
}
