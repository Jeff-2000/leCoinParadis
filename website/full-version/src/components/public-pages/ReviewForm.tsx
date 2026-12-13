'use client';

import {useActionState} from 'react';
import type {ReviewField,ReviewState} from '@/lib/review-form';

export type ReviewFormCopy={
  fields:{id:ReviewField;label:string;type?:string;error:string}[];
  messages:Record<ReviewState['status'],string>;
  submit:string; pending:string; retry:string;
};

export function ReviewForm({id,copy,action,permalink,initial,className}:{
  id:string; copy:ReviewFormCopy; action:(state:ReviewState,form:FormData)=>Promise<ReviewState>;
  permalink:string; initial:ReviewState; className:string;
}) {
  const [state,dispatch,pending]=useActionState(action,initial,permalink);
  const {status,errors,values}=state;
  return <form action={dispatch} noValidate className={className}>
    {status!=='idle'&&<div tabIndex={-1} role="status" ref={node=>{node?.focus();}}>{copy.messages[status]}</div>}
    <input type="hidden" name="company_site"/>
    {copy.fields.map(({id:key,label,type,error})=>{
      const invalid=errors.includes(key), note=id+key+'-error';
      const Field=type?'input':'textarea';
      return <label key={key}>{label}
        <Field name={key} type={type}
          aria-describedby={invalid?note:undefined} defaultValue={type==='checkbox'?'yes':values[key]}/>
        {invalid&&<span id={note}>{error}</span>}
      </label>;
    })}
    <button disabled={pending}>{pending?copy.pending:status==='failed'?copy.retry:copy.submit}</button>
  </form>;
}
