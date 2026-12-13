import {z} from 'zod';

export type ReviewKind='contact'|'studio'|'vehicles';
export type ReviewField='name'|'phone'|'email'|'message'|'consent';
export type ReviewState={
  status:'idle'|'invalid'|'failed'|'duplicate'|'done';
  values:Partial<Record<ReviewField,string>>;
  errors:ReviewField[];
};
export const initialReviewState:ReviewState={status:'idle',values:{},errors:[]};

const contact=z.object({
  name:z.string().trim().min(2).max(100),
  phone:z.string().trim().max(40).refine(value=>!value||/^[+\d().\s-]{7,40}$/.test(value)),
  email:z.email().max(254),
  message:z.string().trim().min(5).max(1600),
});
const subscriber=z.object({email:z.email().max(254),consent:z.literal('yes')});

export interface ReviewAdapter {
  submit(kind:ReviewKind,values:ReviewState['values']):Promise<'done'|'failed'|'duplicate'>;
}
export interface ReviewRateLimit {
  allow(kind:ReviewKind):Promise<boolean>;
}

export const reviewAdapter:ReviewAdapter={
  async submit(kind,values) {
    if(values.email==='failed@example.invalid')return 'failed';
    if(kind!=='contact'&&values.email==='duplicate@example.invalid')return 'duplicate';
    return 'done';
  },
};
// The stateless preview never retains an identifier, timestamp or submission.
export const reviewLimit:ReviewRateLimit={async allow(){return true;}};

export async function processReview(kind:ReviewKind,form:FormData,
  adapter:ReviewAdapter=reviewAdapter,limit:ReviewRateLimit=reviewLimit):Promise<ReviewState> {
  if(form.get('company_site'))return {...initialReviewState,status:'done'};
  const fields:ReviewField[]=kind==='contact'?['name','phone','email','message']:['email','consent'];
  const values=Object.fromEntries(fields.map(field=>{
    const value=form.get(field);
    return [field,typeof value==='string'?value.slice(0,2000):''];
  }));
  const checked=(kind==='contact'?contact:subscriber).safeParse(values);
  if(!checked.success){
    const errors=fields.filter(field=>checked.error.issues.some(issue=>issue.path[0]===field));
    return {status:'invalid',values,errors};
  }
  if(!await limit.allow(kind))return {status:'failed',values,errors:[]};
  let status:ReviewState['status'];
  try { status=await adapter.submit(kind,checked.data); }
  catch { status='failed'; }
  return {status,values:status==='done'?{}:values,errors:[]};
}
