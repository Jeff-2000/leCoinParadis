export function shiftMonth(date:string,delta:number) {
  const month=new Date(date);
  month.setUTCDate(1);
  month.setUTCMonth(month.getUTCMonth()+delta);
  return month.toISOString().slice(0,10);
}

export function calendarDays(first:string) {
  const pad=(new Date(first).getUTCDay()+6)%7;
  const end=new Date(shiftMonth(first,1));
  end.setUTCDate(0);
  const count=end.getUTCDate();
  return Array.from({length:Math.ceil((pad+count)/7)},(_,week)=>
    Array.from({length:7},(_,column)=>{
      const day=week*7+column-pad+1;
      return day<1||day>count?null:{day,date:first.slice(0,8)+String(day).padStart(2,'0')};
    }));
}

export function validDay(value:string) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  if(value<'2000-01-01'||value>'2099-12-31')return false;
  const date=new Date(value);
  return Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===value;
}
