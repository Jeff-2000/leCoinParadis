import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { Chip, Link } from "@/components/controls/primitives";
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

export function BookingSummary({ locale, sample, rows, amounts, note, depositLabel }: Local & {
  sample?:boolean; rows:Fact[]; amounts:Money; note?:string; depositLabel?:string;
}) {
  const t = messages[locale];
  return <div className={`${s.panel} ${s.summary}`}>
    <div className={s.row}><strong className="cp-heading-3">{t["t/368"]}</strong>
      {sample && <span className={`cp-small ${s.pill}`}>{t["t/117"]}</span>}
    </div>
    <Facts rows={rows} />
    <Amounts locale={locale} amounts={amounts} label={depositLabel ?? t["t/023"]} />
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

export function PaymentOption({ name, method, locale, checked, onChange, defaultChecked, value, hintText }: Local & {
  name:string; method:Method; value?:string; hintText?:string;
} & (
  | {checked:boolean; onChange:(method:Method)=>void; defaultChecked?:never}
  | {checked?:never; onChange?:never; defaultChecked:boolean}
)) {
  const copy = messages[locale];
  const hint = {card:copy["t/351"],wave:copy["t/344"],orange:copy["t/343"]};
  return <label className={`cp-body-strong ${s.payment}`}>
    <input type="radio" name={name} value={value ?? method} checked={checked} defaultChecked={defaultChecked}
      aria-labelledby={`${name}-${method}-name`} aria-describedby={`${name}-${method}-hint`}
      onChange={onChange ? ()=>onChange(method) : undefined} />
    <span className={s.optionCopy}>
      <span id={`${name}-${method}-name`}>{method === "card" ? copy["t/053"] : logos[method].alt}</span>
      <span id={`${name}-${method}-hint`} className="cp-small">{hintText ?? hint[method]}</span>
    </span>
    <span className={s.logos}>{method === "card" ?
      <><PaymentLogo brand="visa" decorative /><PaymentLogo brand="mastercard" decorative /></> :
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

export function StatusHero({ locale, tone, title, detail, reference, heading = "strong" }:Status & {heading?:"strong"|"h1"}) {
  const Heading = heading;
  return <div className={`${s.panel} ${s.hero}`} role="status" aria-atomic="true" data-tone={tone}>
    <span className={s.halo}><span className={s.disk}><Icon name={toneIcons[tone]}/></span></span>
    <Heading className="cp-heading-2">{title}</Heading>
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
    </span>
    <span className={s.details}><strong className="cp-body-strong">{title}</strong><span className="cp-small">{detail}</span></span>
  </li>;
}

export function Timeline({ locale, steps }:Local & { steps:Milestone[] }) {
  return <div className={s.panel}><strong className="cp-eyebrow">{messages[locale]["t/1005"]}</strong>
    <ol data-master="435:1167" className={s.timeline}>{steps.map((step,i)=><TimelineStep key={i} {...step} locale={locale}/>)}</ol>
  </div>;
}

export function Ticket({ locale, status, venue, service, rows, amounts, reference, depositLabel, statusLabel }: Local & {
  status:"confirmed"|"pending"|"closed"; venue:string; service:string; rows:Fact[]; amounts:Money; reference:string; depositLabel?:string; statusLabel?:string;
}) {
  const t = messages[locale];
  const labels = {confirmed:t["t/277"],pending:t["t/550"],closed:locale === "fr"?"Dossier clos":"Closed"};
  return <div className={`${s.panel} ${s.ticket}`} data-tone={status === "confirmed" ? "success" : status === "pending" ? "warning" : "info"}>
    <div className={s.row}><span className="cp-eyebrow">{venue}</span><span className={`cp-small ${s.pill}`}><Icon name={status==="confirmed"?"check-circle":status==="pending"?"hourglass":"info"} size={16}/> {statusLabel ?? labels[status]}</span></div>
    <strong className="cp-heading-2">{service}</strong><Facts rows={rows}/>
    <Amounts locale={locale} label={depositLabel ?? (status === "closed" ? t["t/017"] : status === "pending" ? t["t/1004"] : t["t/1003"])} amounts={amounts}/>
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

export function NextVisit({ locale, title, service, when, status, statusLabel, amounts, reference, image, manageHref, directionsHref }: Local & {
  title:string; service:string; when:string; status:PaymentState; statusLabel:string;
  amounts:Money; reference:string; image?:StaticImageData; manageHref:string; directionsHref:string;
}) {
  const copy = messages[locale];
  const paid = status === "confirmed";
  return <div className={`${s.panel} ${s.next}`}>
    {image && <div className={s.visitPhoto}><Image src={image} alt="" fill unoptimized
      sizes="(min-width: 1200px) 385px, (min-width: 740px) 50vw, 100vw" /></div>}
    <div className={s.visitCopy}>
      <div className={s.visitChips}>
        <Chip tone={paid ? "selected" : "info"}>{statusLabel}</Chip>
        <Chip tone="sample">{copy["t/117"]}</Chip>
        {image && <Chip tone="generated">{copy["t/491"]}</Chip>}
      </div>
      <span className="cp-eyebrow">{title}</span>
      <strong className="cp-heading-2">{service}</strong>
      <p className="cp-body">{when}</p>
      <dl className={`${s.stack} ${s.rule}`}>
        <div className={s.row}><dt className="cp-small">{paid ? copy["t/463"] : copy["t/023"]}</dt><dd className="cp-body-strong">{amounts.deposit}</dd></div>
        <div className={s.row}><dt className="cp-small">{copy["t/464"]}</dt><dd className="cp-body-strong">{amounts.balance}</dd></div>
      </dl>
      <p className="cp-small">{reference}</p>
      <div className={s.visitChips}>
        <Link icon={null} className={`cp-label ${s.action}`} href={manageHref}>{paid ? copy["t/466"] : copy["t/917"]}</Link>
        <Link icon={null} className={`cp-label ${s.outline}`} href={directionsHref}>{copy["t/467"]}</Link>
      </div>
    </div>
  </div>;
}

export function AccountTile({ title, metric, detail, href }: {
  title:string; metric:string; detail:string; href:string;
}) {
  return <a className={`${s.panel} ${s.tile}`} href={href}>
    <span className="cp-eyebrow">{title}</span>
    <strong className="cp-heading-3">{metric}</strong>
    <span className="cp-small">{detail}</span>
  </a>;
}
