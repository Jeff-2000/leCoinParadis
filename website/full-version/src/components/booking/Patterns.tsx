import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import visa from "./visa-2021.svg";
import mastercard from "./mastercard-2019.svg";
import wave from "./wave.png";
import orange from "./orange.svg";
import messages from "./messages.json";
import s from "./booking.module.css";

type Locale = keyof typeof messages;
type Money = { total: string; deposit: string; balance: string };
type Fact = { icon: string; label: string; value: string };
type Local = { locale: Locale };

export function BookingSteps({ locale, current }: Local & { current: 1|2|3|4 }) {
  const t = messages[locale];
  return <ol className={`cp-label ${s.steps}`} aria-label={t["t/368"]}>
    {[t["t/097"], t["t/082"], t["t/017"], "Confirmation"].map((label,i) =>
      <li key={i} data-complete={current > i+1 || undefined} aria-current={current === i+1 ? "step" : undefined}>
        <span>{current > i+1 ? <Icon size={16} name="check" /> : i+1}</span>{label}
      </li>)}
  </ol>;
}

function Facts({ rows }: { rows: Fact[] }) {
  return <dl className={s.stack}>{rows.map(({ label,value,icon }) =>
    <div className={s.fact} key={label}>
      <dt className="cp-small"><Icon name={icon} />{label}</dt>
      <dd className="cp-body-strong">{value}</dd>
    </div>)}</dl>;
}

function Amounts({ locale, amounts, label }: Local & { amounts: Money; label:string }) {
  return <dl className={`${s.rule} ${s.stack}`}>
    {[["Total",amounts.total],[label,amounts.deposit],
      [messages[locale]["t/294"],amounts.balance]].map(([name,amount],i)=>
      <div className={`${s.row} ${i === 1 ? "cp-body-strong" : "cp-body"}`} key={name}>
        <dt>{name}</dt><dd>{amount}</dd>
      </div>)}
  </dl>;
}

export function BookingSummary({ locale, sample, rows, amounts, note }: Local & {
  sample?:boolean; rows:Fact[]; amounts:Money; note?:string;
}) {
  const t = messages[locale];
  return <div className={`${s.panel} ${s.summary}`}>
    <div className={s.row}><strong className="cp-heading-3">{t["t/368"]}</strong>
      {sample && <span className={`cp-small ${s.pill}`}>{t["t/117"]}</span>}
    </div>
    <Facts rows={rows} />
    <Amounts locale={locale} amounts={amounts} label={t["t/023"]} />
    {note && <p className={`cp-small ${s.note}`}><Icon name="lock"/>{note}</p>}
  </div>;
}

const logos = {
  visa: { src:visa, width:62, height:20, alt:"Visa" },
  mastercard: { src:mastercard, width:39, height:24, alt:"Mastercard" },
  wave: { src:wave, width:55, height:24, alt:"Wave" },
  orange: { src:orange, width:90, height:24, alt:"Orange Money" },
};

export function PaymentLogo({ brand, decorative }: { brand:keyof typeof logos; decorative?:boolean }) {
  const { src,width,height,alt } = logos[brand];
  return <Image data-master={({ visa:"181:1122",mastercard:"181:1127",orange:"181:1134",wave:"181:1136" })[brand]} unoptimized src={src} width={width} height={height} alt={decorative ? "" : alt} />;
}

export type Method = "card"|"wave"|"orange";

export function PaymentOption({ name, method, locale, checked, onChange }: Local & {
  name:string; method:Method; checked:boolean; onChange:(method:Method)=>void;
}) {
  return <label className={`cp-body-strong ${s.payment}`}>
    <input type="radio" name={name} value={method} checked={checked} onChange={()=>onChange(method)} />
    <span>{method === "card" ? messages[locale]["t/053"] : logos[method].alt}</span>
    <span className={s.logos}>{method === "card" ?
      <><PaymentLogo brand="visa" /><PaymentLogo brand="mastercard" /></> :
      <PaymentLogo brand={method} decorative />}</span>
  </label>;
}

export function ChoiceCard({ title, eyebrow, detail, icon, image, price, selected, unavailable, onSelect }: {
  title:string; eyebrow:string; detail:string; icon:string; image?:StaticImageData;
  price?:string; selected:boolean; unavailable?:string; onSelect:()=>void;
}) {
  return <button type="button" className={s.choice} disabled={!!unavailable} aria-disabled={!!unavailable}
    aria-pressed={selected} onClick={onSelect}>
    {image ? <Image className={s.thumbnail} src={image} alt="" unoptimized/> : <span className={s.disk}><Icon name={icon}/></span>}
    <span className={s.details}>
      <span className="cp-eyebrow">{eyebrow}</span>
      <span className="cp-heading-3">{title}</span>
      <span className="cp-small">{unavailable || detail}</span>
    </span>
    {price && <span className="cp-body-strong">{price}</span>}
    <Icon name={selected ? "check-circle" : "arrow-right"} />
  </button>;
}

type Tone = "success"|"pending"|"warning"|"error"|"info";
type Status = Local & { tone:Tone; title:string; detail:string; reference:string };
const toneIcons = {success:"check-circle",pending:"hourglass",warning:"info",error:"calendar-x",info:"info"};

function Reference({ locale, reference }:Local & {reference:string}) {
  return <div className={`${s.rule} ${s.note}`}><span className="cp-eyebrow">{messages[locale]["t/273"]}</span>
    <strong className="cp-body-strong">{reference}</strong></div>;
}

export function StatusHero({ locale, tone, title, detail, reference }:Status) {
  return <div className={`${s.panel} ${s.hero}`} role="status" aria-atomic="true" data-tone={tone}>
    <span className={s.halo}><span className={s.disk}><Icon name={toneIcons[tone]}/></span></span>
    <strong className="cp-heading-2">{title}</strong>
    <p className="cp-body">{detail}</p>
    <Reference locale={locale} reference={reference}/>
  </div>;
}

const paymentTones = {pending:"pending",failed:"error",expired:"warning",review:"info",confirmed:"success"} as const;
export type PaymentState = keyof typeof paymentTones;

// The caller supplies a server-verified outcome. No payment or redirect logic lives here.
export function PaymentStatus({ status, title, detail, reference, children }: {
  status:PaymentState; title:string; detail:string; reference?:string; children?:ReactNode;
}) {
  const tone = paymentTones[status];
  return <div className={`${s.panel} ${s.paymentStatus}`} data-tone={tone}>
    <div role="status" className={s.stack}>
      <span className={s.disk}><Icon name={toneIcons[tone]}/></span>
      <strong className="cp-heading-3">{title}</strong><p className="cp-body">{detail}</p>
      {reference && <span className="cp-body">{reference}</span>}
    </div>
    {children}
  </div>;
}

export type Milestone = { state:"done"|"current"|"upcoming"|"issue"; title:string; detail:string };
export function TimelineStep({ state,title,detail,locale }: Milestone & Local) {
  const labels = locale === "fr" ? {done:"Terminé",current:"En cours",upcoming:"À venir",issue:"Problème"}
    : {done:"Done",current:"Current",upcoming:"Upcoming",issue:"Issue"};
  return <li data-state={state} aria-current={state === "current" ? "step" : undefined}>
    <span className={s.dot} role="img" aria-label={labels[state]}>
      {state === "done" && <Icon size={16} name="check"/>}
      {state === "issue" && <Icon size={16} name="alert"/>}
    </span>
    <span className={s.details}><strong className="cp-body-strong">{title}</strong><span className="cp-small">{detail}</span></span>
  </li>;
}

export function Timeline({ locale, steps }:Local & { steps:Milestone[] }) {
  return <div className={s.panel}><strong className="cp-eyebrow">{messages[locale]["t/1005"]}</strong>
    <ol data-master="435:1167" className={s.timeline}>{steps.map((step,i)=><TimelineStep key={i} {...step} locale={locale}/>)}</ol>
  </div>;
}

export function Ticket({ locale, status, venue, service, rows, amounts, reference }: Local & {
  status:"confirmed"|"pending"|"closed"; venue:string; service:string; rows:Fact[]; amounts:Money; reference:string;
}) {
  const t = messages[locale];
  const labels = {confirmed:t["t/277"],pending:t["t/550"],closed:locale === "fr"?"Dossier clos":"Closed"};
  return <div className={`${s.panel} ${s.ticket}`} data-tone={status === "confirmed" ? "success" : status === "pending" ? "warning" : "info"}>
    <div className={s.row}><span className="cp-eyebrow">{venue}</span><span className={`cp-small ${s.pill}`}><Icon name={status==="confirmed"?"check-circle":status==="pending"?"hourglass":"info"} size={16}/> {labels[status]}</span></div>
    <strong className="cp-heading-2">{service}</strong><Facts rows={rows}/>
    <Amounts locale={locale} label={status === "closed" ? t["t/017"] : status === "pending" ? t["t/1004"] : t["t/1003"]} amounts={amounts}/>
    <Reference locale={locale} reference={reference}/>
  </div>;
}

export type Credit = 0|1|2|3|4;
export function CreditMeter({ locale, remaining, title, validity }:Local & {
  remaining:Credit; title:string; validity:string;
}) {
  const t = messages[locale];
  const label = [t["t/1010"],t["t/1009"],t["t/1008"],t["t/1007"],t["t/1006"]][remaining];
  return <div className={s.panel}>
    <strong className="cp-eyebrow">{title}</strong>
    <div className={s.credits} role="meter" aria-label={title} aria-valuetext={label}
      aria-valuemin={0} aria-valuenow={remaining} aria-valuemax={4}>
      {[1,2,3,4].map(n=><span key={n} data-active={n>4-remaining}/>)}
    </div>
    <output className="cp-heading-3">{label}</output><p className="cp-small">{validity}</p>
  </div>;
}

export function NextVisit({ title, service, rows, children }: {
  title:string; service:string; rows:Fact[]; children:ReactNode;
}) {
  return <div className={`${s.panel} ${s.next}`}>
    <span className="cp-eyebrow">{title}</span>
    <strong className="cp-heading-2">{service}</strong><Facts rows={rows}/>
    <div className={s.rule}>{children}</div>
  </div>;
}

export function AccountTile({ title, detail, href, icon }: {
  title:string; detail:string; href:string; icon:string;
}) {
  return <a className={`${s.panel} ${s.tile}`} href={href}>
    <span className={s.row}><Icon name={icon}/><Icon name="arrow-up-right"/></span>
    <strong className="cp-body-strong">{title}</strong><span className="cp-small">{detail}</span>
  </a>;
}
