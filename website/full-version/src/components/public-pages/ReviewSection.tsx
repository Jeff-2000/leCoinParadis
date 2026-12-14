import {initialReviewState,type ReviewKind} from '@/lib/review-form';
import type {Locale} from '@/i18n/locales';
import {reviewCopy} from './form-copy';
import {submitReview} from './review-actions';
import {ReviewForm} from './ReviewForm';
import s from './review-form.module.css';

export function ReviewSection({kind,locale,permalink,id=kind,initialMessage}:{
  kind:ReviewKind; locale:Locale; permalink:string; id?:string; initialMessage?:string;
}) {
  const initial=initialMessage ? {...initialReviewState,values:{message:initialMessage}} : initialReviewState;
  return <ReviewForm className={s.form!} id={id} copy={reviewCopy(locale,kind)} permalink={permalink} initial={initial}
    action={submitReview.bind(null,kind)}/>;
}
