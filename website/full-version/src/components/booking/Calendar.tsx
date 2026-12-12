import { useId, useState, useRef, useLayoutEffect, type KeyboardEvent } from "react";
import { Icon } from "@/components/Icon";
import messages from "./messages.json";
import s from "./booking.module.css";

type Locale = keyof typeof messages;
type Option = {
  label: string;
  selected?: boolean;
  unavailable?: string;
  onSelect: () => void;
};

export function DateCell({ day, tabIndex, date, today, inRange, label, selected, unavailable, onSelect }: Option & {
  day: number;
  date?: string;
  tabIndex?: number;
  today?: boolean;
  inRange?: boolean;
}) {
  return <button type="button" className={`cp-label ${s.day}`} tabIndex={tabIndex} data-date={date}
    aria-current={today ? "date" : undefined}
    data-range={inRange || undefined} aria-pressed={!!selected}
    aria-label={unavailable ? `${label} · ${unavailable}` : label}
    aria-disabled={!!unavailable} onClick={unavailable ? undefined : onSelect}>{day}</button>;
}

export function TimeSlot({ label, selected, unavailable, onSelect }: Option) {
  return <button type="button" className={`cp-label ${s.slot}`} aria-pressed={!!selected}
    disabled={!!unavailable} aria-disabled={!!unavailable}
    aria-label={unavailable ? `${label} · ${unavailable}` : label}
    onClick={onSelect}>{selected && <Icon size={16} name="check" />}{label}</button>;
}

export function PartySizeStepper({ value, min, max, onChange, locale }: {
  value: number; min: number; max: number; onChange: (count: number) => void; locale: Locale;
}) {
  const title = messages[locale]["t/234"];
  return <div className={s.stepper} role="group" aria-label={title}>
    <Icon name="users" />
    <div className={s.details}>
      <span className="cp-small">{title}</span>
      <output className="cp-body-strong">{value} {locale === "fr"
      ? value === 1 ? "personne" : "personnes" : value === 1 ? "guest" : "guests"}</output>
    </div>
    <button className={s.round} type="button" aria-label={locale === "fr" ? "Une personne de moins" : "Remove one guest"}
      disabled={value <= min} onClick={() => onChange(value - 1)}><Icon name="minus" /></button>
    <button className={s.round} type="button" aria-label={locale === "fr" ? "Une personne de plus" : "Add one guest"}
      disabled={value >= max} onClick={() => onChange(value + 1)}><Icon name="plus" /></button>
  </div>;
}

// Date-only values use calendar days in Abidjan (UTC), never browser-local midnights.
export type Selection = { start?: string; end?: string; time?: string };
export type PickerMode = "single" | "time" | "range" | "month";
type CalendarProps = {
  locale: Locale;
  mode: PickerMode;
  today: string;
  selection: Selection;
  onChange: (next: Selection) => void;
  unavailable?: Readonly<Record<string, string>>;
  times?: { id: string; label: string; unavailable?: string }[];
  onConfirm?: (range: Selection) => void;
};

function shiftMonth(date: string, delta: number) {
  const month = new Date(date);
  month.setUTCDate(1);
  month.setUTCMonth(month.getUTCMonth() + delta);
  return month.toISOString().slice(0,10);
}

export function DatePicker({ locale, mode, today, selection, onChange, unavailable = {}, times, onConfirm }: CalendarProps) {
  const [anchor, setAnchor] = useState(() => shiftMonth(selection.start ?? today, 0));
  const [months, setMonths] = useState(mode === "month");
  const [error, setError] = useState<string>();
  const uid = useId();
  const { start, end } = selection;
  const fr = locale === "fr";
  const copy = messages[locale];
  const range = mode === "range";
  const calendars = useRef<HTMLDivElement>(null);
  const monthChoices = useRef<HTMLDivElement>(null);
  const [returnMonth, setReturnMonth] = useState<{ month: string; anchor: string }>();
  const [focusRequest, setFocusRequest] = useState<{ kind: "date" | "month" | "heading"; value: string }>();
  const [cursor, setCursor] = useState<string>();
  useLayoutEffect(() => {
    if (!focusRequest) return;
    const container = focusRequest.kind === "month" ? monthChoices.current : calendars.current;
    const target = container?.querySelector<HTMLButtonElement>(`[data-${focusRequest.kind}="${focusRequest.value}"]`);
    target?.focus();
  }, [focusRequest]);
  const format = (value: string | Date, options: Intl.DateTimeFormatOptions) =>
    new Date(value).toLocaleDateString(fr ? "fr-FR" : "en-GB", { ...options, timeZone: "UTC" });
  const display = (value: string) => format(value, { day: "numeric", month: "short" });
  const title = range ? fr ? "Séjour · arrivée et départ" : "Stay · arrival and departure" : copy["t/059"];
  const nights = start && end ? (Date.parse(end) - Date.parse(start)) / 86_400_000 : undefined;

  function openMonths(month: string) {
    setReturnMonth({ month, anchor });
    setFocusRequest({ kind: "month", value: month });
    setAnchor(month);
    setMonths(true);
  }

  function selectMonth(month: string) {
    const nextFocus = start?.slice(0, 7) === month.slice(0, 7) ? start : month;
    setFocusRequest({ kind: "date", value: nextFocus });
    setAnchor(month);
    setCursor(nextFocus);
    setMonths(false);
  }

  function choose(value: string) {
    setError(undefined);
    if (!range || !start || end || value <= start) {
      onChange({ start: value });
      return;
    }
    const conflict = Object.keys(unavailable).find(date => start < date && date < value);
    if (conflict) {
      setError(conflict);
      return;
    }
    onChange({ start, end: value });
  }

  function arrow(direction: -1 | 1) {
    const text = months ? fr ? ["Année précédente","Année suivante"] : ["Previous year","Next year"]
      : fr ? ["Mois précédent","Mois suivant"] : ["Previous month","Next month"];
    return <button type="button" className={s.round} aria-label={text[direction < 0 ? 0 : 1]}
      onClick={() => setAnchor(shiftMonth(anchor, direction * (months ? 12 : 1)))}>
      <Icon name={direction < 0 ? "chevron-left" : "chevron-right"} />
    </button>;
  }

  function move(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.target instanceof HTMLButtonElement)) return;
    const from = event.target.dataset.date;
    if (!from) return;
    const date = new Date(from);
    const jumps: Record<string,number> = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7 };
    if (event.key === "PageUp" || event.key === "PageDown") {
      const amount = event.key === "PageUp" ? -1 : 1;
      const endOfMonth = new Date(shiftMonth(from,amount+1));
      endOfMonth.setUTCDate(0);
      date.setUTCMonth(date.getUTCMonth()+amount, Math.min(date.getUTCDate(),endOfMonth.getUTCDate()));
    } else if (event.key === "Home" || event.key === "End") {
      const weekday = (date.getUTCDay() + 6) % 7;
      date.setUTCDate(date.getUTCDate() + (event.key === "Home" ? -weekday : 6 - weekday));
    } else if (Object.hasOwn(jumps,event.key)) {
      date.setUTCDate(date.getUTCDate()+jumps[event.key]!);
    } else return;
    event.preventDefault();
    const target = date.toISOString().slice(0,10);
    if (target < anchor || target >= shiftMonth(anchor,range ? 2 : 1)) setAnchor(shiftMonth(target,0));
    setFocusRequest({ kind: "date", value: target });
    setCursor(target);
  }

  function calendar(offset: number) {
    const first = shiftMonth(anchor, offset);
    const pad = (new Date(first).getUTCDay() + 6) % 7;
    const last = new Date(shiftMonth(first, 1));
    last.setUTCDate(0);
    const month = format(first, { month: "long", year: "numeric" });
    return <div data-master={offset === 0 ? "75:131" : undefined} className={s.month}>
      <div className={s.monthHead}>
        {!offset && arrow(-1)}
        <button className={`cp-body-strong ${s.monthName}`} data-heading={first} type="button" onClick={() => openMonths(first)}>{month}</button>
        {(!range || offset === 1) && arrow(1)}
      </div>
      <div className={s.days} role="grid" aria-label={month} onKeyDown={move}>
        <div role="row">{Array.from({length:7}, (_,i) => <span role="columnheader" aria-label={format(new Date(Date.UTC(2024,0,i+1)), {weekday:"long"})} className="cp-eyebrow" key={i}>
          {format(new Date(Date.UTC(2024,0,i+1)), {weekday:"narrow"})}
        </span>)}</div>
        {Array.from({length:Math.ceil((pad+last.getUTCDate())/7)}, (_,week) =>
          <div role="row" key={week}>{Array.from({length:7},(_,column)=>{
            const day=week*7+column-pad+1;
            if(day<1 || day>last.getUTCDate())return <span key={column} role="gridcell"/>;
            const date=first.slice(0,8)+String(day).padStart(2,"0");
            const active=[cursor,start,today].find(d=>d?.slice(0,7)===first.slice(0,7)) ?? first;
            return <span key={date} role="gridcell" aria-selected={date === start || date === end || !!(start && end && date > start && date < end)}>
              <DateCell date={date} tabIndex={active===date?0:-1} label={format(date,{dateStyle:"full"})}
                day={day} selected={date === start || date === end} today={date === today}
                inRange={!!(start && end && date > start && date < end)}
                unavailable={unavailable[date]} onSelect={() => {setCursor(date);choose(date)}}/>
            </span>;
          })}</div>)}
      </div>
    </div>;
  }

  return <div className={`${s.panel} ${s.picker}`} role="group" aria-labelledby={uid} data-mode={months ? "month" : mode}
    onKeyDown={event => {
      if (event.key !== "Escape" || !months || !returnMonth) return;
      event.preventDefault();
      setFocusRequest({ kind: "heading", value: returnMonth.month });
      setAnchor(returnMonth.anchor);
      setMonths(false);
    }}>
    <div className="cp-eyebrow" id={uid}>{months ? fr ? "Aller à un mois" : "Go to month" : title}</div>
    {months ? <>
      <div className={s.monthHead}>{arrow(-1)}<strong className="cp-body-strong">{anchor.slice(0,4)}</strong>{arrow(1)}</div>
      <div ref={monthChoices} className={s.months}>{Array.from({length:12}, (_,i) => {
        const month = shiftMonth(anchor, i - new Date(anchor).getUTCMonth());
        const short = format(month, {month:"short"});
        return <button type="button" key={month} data-month={month} className={`cp-label ${s.slot}`}
          aria-pressed={month === anchor} aria-label={`${short} · ${format(month, {month:"long",year:"numeric"})}`}
          onClick={() => selectMonth(month)}>{month === anchor && <Icon size={16} name="check"/>}{short}</button>;
      })}</div>
    </> : <>
      <div ref={calendars} className={s.calendars}>
        {calendar(0)}{range && calendar(1)}
        {mode === "time" && <div data-master="75:142" className={s.slots}>
          <span className="cp-eyebrow">{start ? format(start, {weekday:"long",day:"numeric"}) : copy["t/097"]}</span>
          {times?.map(slot => <TimeSlot key={slot.id} label={slot.label} selected={slot.id === selection.time}
            unavailable={!start ? copy["t/059"] : slot.unavailable} onSelect={() => onChange({start,time:slot.id})}/>)}
        </div>}
      </div>
      {range ? <div className={s.row}>
        <output className="cp-small" data-range-error={!!error}>{error ? `${display(error)} · ${unavailable[error]}` : start && end ? `${display(start)} – ${display(end)} · ${nights} ${fr ? nights === 1 ? "nuit" : "nuits" : nights === 1 ? "night" : "nights"}` : start ? display(start) : copy["t/059"]}</output>
        <button type="button" className={`cp-label ${s.slot}`} onClick={() => { onChange({}); setError(undefined); }}>{fr?"Effacer":"Clear"}</button>
        {onConfirm && <button className={`cp-label ${s.action}`} type="button" disabled={!start || !end}
          onClick={() => onConfirm(selection)}>{fr?"Valider les dates":"Confirm dates"}<Icon size={16} name="check"/></button>}
      </div> : <span className="cp-small">{copy["t/044"]}</span>}
    </>}
  </div>;
}
