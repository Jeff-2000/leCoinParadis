"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/Icon";
import beauty from "@/components/content/beauty.gen.webp";
import visit from "./visit.gen.webp";
import { DatePicker, PartySizeStepper, type PickerMode, type Selection } from "./Calendar";
import {
  AccountTile, BookingSteps, BookingSummary, ChoiceCard, CreditMeter, NextVisit,
  PaymentOption, PaymentStatus, StatusHero, Ticket, Timeline,
  type Credit, type Method, type PaymentState,
} from "./Patterns";
import messages from "./messages.json";
import s from "./booking.module.css";
export * from "./Calendar";
export * from "./Patterns";

const states = ["confirmed","pending","expired","failed","review"] as const;
const methods = ["card","wave","orange"] as const;
const slots = ["19:00","19:30","20:00","20:30","21:00","21:30"];
const demo = { reference:"CP-DEMO-0812", today:"2026-12-10", date:"2026-12-18" };

export function BookingGallery({ locale }: { locale: keyof typeof messages }) {
  const fr = locale === "fr";
  const t = messages[locale];
  const group = useId();
  const [party,setParty] = useState(2);
  const [step,setStep] = useState<1|2|3|4>(2);
  const [picker,setPicker] = useState<PickerMode>("time");
  const [date,setDate] = useState<Selection>({start:demo.date,time:"19:30"});
  const [range,setRange] = useState<Selection>({start:"2026-12-23",end:"2027-01-02"});
  const [confirmed,setConfirmed] = useState(false);
  const [method,setMethod] = useState<Method>("card");
  const [choice,setChoice] = useState(1);
  const [status,setStatus] = useState<PaymentState>("pending");
  const [remaining,setRemaining] = useState<Credit>(3);
  const [outcomeNotice,setOutcomeNotice] = useState(false);
  const titles = { confirmed:t["t/277"],pending:t["t/228"],expired:t["t/497"],failed:t["t/512"],review:t["t/508"] };
  const details = { confirmed:t["t/552"],pending:t["t/498"],expired:t["t/502"],failed:t["t/513"],review:t["t/509"] };
  const tones = {confirmed:"success",pending:"pending",expired:"warning",failed:"error",review:"info"} as const;
  const ticket = status === "confirmed" ? "confirmed" : status === "failed" || status === "expired" ? "closed" : "pending";
  const stateActions = {confirmed:t["t/917"],pending:t["t/499"],expired:t["t/055"],failed:t["t/270"],review:t["t/500"]};
  const amounts = {total:"35 000 FCFA",deposit:"10 500 FCFA",balance:"24 500 FCFA"};
  const facts = [
    {icon:"calendar",label:t["t/102"],value:t["t/1042"]},
    {icon:"clock",label:t["t/1012"],value:t["t/1013"]},
  ];
  const times = slots.map((id,i)=>({id, label:fr ? id.replace(":"," h ") : id.replace(/^\d+/,h=>String(+h-12))+" pm",
    unavailable: i===3 ? t["t/834"] : undefined}));
  const options = { single:t["t/059"],time:t["t/102"],range:fr?"Séjour":"Stay",month:fr?"Mois":"Month" };
  return <div className={s.gallery}>
    <h3 className="cp-heading-2">{t["t/060"]}</h3>
    <span className={`cp-small ${s.pill}`}>{t["t/117"]}</span>
    <label className="cp-label">{fr?"Étape":"Step"} <select value={step} onChange={e=>setStep(Number(e.target.value) as typeof step)}>
      {[1,2,3,4].map(n=><option key={n}>{n}</option>)}
    </select></label>
    <div data-master="75:243"><BookingSteps locale={locale} current={step}/></div>
    <div data-master="75:143"><PartySizeStepper locale={locale} min={1} max={6} value={party} onChange={setParty}/></div>
    <div className={s.row}>{(Object.keys(options) as PickerMode[]).map(key=>
      <button type="button" key={key} onClick={()=>setPicker(key)} className={`cp-label ${s.slot}`} aria-pressed={picker===key}>{options[key]}</button>)}</div>
    <div tabIndex={-1} id={group+"-dates"} data-master="105:1053">
      <DatePicker key={picker} locale={locale} mode={picker} today={demo.today}
        selection={picker==="range" ? range : date} onChange={next=>{ setConfirmed(false); if (picker==="range") setRange(next); else setDate(next); }}
        onConfirm={()=>setConfirmed(true)} times={times} unavailable={{"2026-12-16":t["t/1011"],"2027-01-05":t["t/1011"]}}/>
      {picker==="range" && confirmed && <output className="cp-small">{fr?"Dates sélectionnées":"Dates selected"}</output>}
    </div>
    <h3 className="cp-heading-2">{t["t/368"]}</h3>
    <div className={s.columns}>
      <div data-master="77:148"><BookingSummary locale={locale} sample amounts={amounts}
        rows={[{icon:"lotus",label:t["t/245"],value:t["t/1041"]},...facts]} note={t["t/990"]}/></div>
      <div className={s.stack}>
        <div data-master="434:1199" className={s.stack}>
          <ChoiceCard title={fr?"Coiffure":"Hair styling"} detail={t["t/491"]} eyebrow={fr?"Beauté":"Beauty"}
            icon="scissors" image={beauty} price={t["t/306"]} selected={choice===0} onSelect={()=>setChoice(0)}/>
          <ChoiceCard title={fr?"Massage anti-stress":"Stress-relief massage"} detail={t["t/1013"]} eyebrow="CP-BIE-0002"
            icon="lotus" price={amounts.total} selected={choice===1} onSelect={()=>setChoice(1)}/>
          <ChoiceCard title="Jacuzzi" detail="" eyebrow={fr?"Bien-être":"Wellness"} icon="waves" unavailable={t["t/1011"]}
            selected={false} onSelect={()=>setChoice(2)}/>
        </div>
        <fieldset tabIndex={-1} id={group+"-payment"} data-master="181:1207" className={s.stack}>
          <legend className="cp-label">{t["t/213"]} · {t["t/990"]}</legend>
          {methods.map(m=><PaymentOption key={m} locale={locale} name={group} checked={m===method} method={m} onChange={setMethod}/>)}
        </fieldset>
      </div>
    </div>
    <h3 className="cp-heading-2">{t["t/1039"]}</h3>
    <label className="cp-label">{t["t/990"]} <select value={status} onChange={e=>{
      setOutcomeNotice(false);
      setStatus(e.target.value as PaymentState);
    }}>
      {states.map(key=><option key={key} value={key}>{titles[key]}</option>)}
    </select></label>
    <div className={s.columns}>
      <div data-master="434:1265"><StatusHero locale={locale} tone={tones[status]} title={titles[status]}
        detail={details[status]} reference={demo.reference}/></div>
      <div data-master="77:233"><PaymentStatus status={status} title={titles[status]} detail={details[status]}
        reference={t["t/273"] + " " + demo.reference}>
        {status === "pending" || status === "review" ?
          <button type="button" className={`cp-label ${s.textLink}`}
            onClick={()=>setOutcomeNotice(true)}>{stateActions[status]}<Icon name="arrow-right" size={16}/></button> :
          <a className={`cp-label ${s.textLink}`}
            href={"#"+group+(status === "expired" ? "-dates" : status === "failed" ? "-payment" : "-ticket")}>
            {stateActions[status]}<Icon name="arrow-right" size={16}/></a>}
        <span className="cp-small" aria-live="polite">{outcomeNotice ? details[status] : t["t/131"]}</span>
      </PaymentStatus></div>
    </div>
    <h3 className="cp-heading-2">{t["t/490"]}</h3>
    <div data-master="388:23066"><NextVisit locale={locale} title={t["t/460"]} service={t["t/461"]}
      when={t["t/1042"]} image={visit} amounts={amounts} status={status} statusLabel={titles[status]}
      reference={t["t/273"] + " " + demo.reference} manageHref={"#"+group+"-ticket"}
      directionsHref="https://maps.google.com/?q=5.355662,-3.972913"/></div>
    <div className={s.columns}>
      <div className={s.stack}>
        <div data-master="388:23115" className={s.tiles}>
          <AccountTile title={t["t/468"]} metric={t["t/469"]} detail={t["t/470"]} href={"#"+group+"-quote"}/>
          <AccountTile title={t["t/471"]} metric={t["t/472"]} detail={t["t/473"]} href={"#"+group+"-credits"}/>
        </div>
        <div tabIndex={-1} id={group+"-quote"} data-master="435:1168"><Timeline locale={locale} steps={[
          {state:"done",title:t["t/1034"],detail:t["t/1035"]},
          {state:status === "review" ? "issue" : "current",title:t["t/1029"],detail:t["t/1036"]},
          {state:"upcoming",title:t["t/1030"],detail:t["t/1037"]},
          {state:"upcoming",title:t["t/1031"],detail:t["t/1032"]},
        ]}/></div>
      </div>
      <div className={s.stack}>
        <div tabIndex={-1} id={group+"-ticket"} data-master="435:1353"><Ticket status={ticket} locale={locale} venue="Le Coin Paradis" service={t["t/461"]}
          rows={facts} amounts={amounts} reference={demo.reference}/></div>
        <label className="cp-label">{t["t/808"]} <select value={remaining} onChange={e=>setRemaining(Number(e.target.value) as Credit)}>
          {[4,3,2,1,0].map(n=><option key={n}>{n}</option>)}
        </select></label>
        <div tabIndex={-1} id={group+"-credits"} data-master="434:1311"><CreditMeter remaining={remaining} locale={locale} title={t["t/1025"]} validity={t["t/1026"]}/></div>
      </div>
    </div>
  </div>;
}
