"use client";

import Image, { type StaticImageData } from "next/image";
import { useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import type { Locale } from "@/i18n/locales";
import beauty from "./beauty.gen.webp";
import glass from "./glass.gen.webp";
import table from "./table.gen.webp";
import labels from "./specimens.json";
import mapGlow from "./map-glow.svg";
import s from "./content.module.css";

type Picture = { src: StaticImageData; alt: string; caption?: string };
type Action = { label: string; onSelect: () => void };
type Story = { title: string; description: string };
type Offer = { title: string; detail: string; rate: string; priceNote: string; photo?: Picture; icon: string };
type Choice = { title: string; onSelect: () => void };
type SignatureStage = "hidden" | "revealing" | "revealed";

function Caption({ text }: { text: string }) {
  return <span className={s.caption + " cp-small"}><Icon name="sparkle" size={14} />{text}</span>;
}

export function Media({ photo, className = "" }: { photo: Picture; className?: string }) {
  return (
    <span className={s.media + " " + className}>
      <Image src={photo.src} alt={photo.alt} sizes="(max-width: 520px) 100vw, 480px" />
      {photo.caption && <Caption text={photo.caption} />}
    </span>
  );
}

function Eyebrow({ icon, children }: { icon: string; children: ReactNode }) {
  return <span className={s.eyebrow + " cp-eyebrow"}><Icon name={icon} size={18} />{children}</span>;
}

export function ServiceCard({ service, photo, title, description, label, onSelect, icon }:
  Story & Action & { service: string; photo: Picture; icon: string }) {
  return (
    <button type="button" className={s.service} onClick={onSelect}>
      <Media photo={photo} className={s.serviceImage} />
      <span className={s.copy}>
        <Eyebrow icon={icon}>{service}</Eyebrow>
        <span className="cp-heading-2">{title}</span>
        <span className={s.secondary + " cp-body"}>{description}</span>
        <span className={s.link + " cp-label"}>{label}<Icon name="arrow-right" /></span>
      </span>
    </button>
  );
}

export function ActivityCard({ title, description, icon, action, status }:
  Story & { icon: string; action?: Action; status: string }) {
  return (
    <article className={s.activity} data-preparing={!action}>
      <SymbolWell icon={icon} />
      <span className={s.badge + " cp-small"}><Icon name={action ? "clock" : "hourglass"} size={14} />{status}</span>
      <h3 className="cp-heading-3">{title}</h3>
      <p className={s.secondary + " cp-body"}>{description}</p>
      {action && <button type="button" className={s.link + " cp-label"} onClick={action.onSelect}>
        {action.label}<Icon name="message" size={18} />
      </button>}
    </article>
  );
}

export function AccordionItem({ title, children, defaultOpen = false }: {
  title: string; children: ReactNode; defaultOpen?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={s.accordion} data-expanded={open}>
      <h3><button type="button" aria-expanded={open} aria-controls={id} className="cp-body-strong"
        onClick={() => setOpen(!open)}>{title}<Icon name={open ? "minus" : "plus"} /></button></h3>
      <div id={id} hidden={!open} className={s.secondary + " cp-body"}>{children}</div>
    </div>
  );
}

export function ServiceFamilyRow({ number, title, detail, reveal, onSelect }: Choice & {
  number: string; detail: string; reveal: string;
}) {
  return (
    <button type="button" className={s.family} onClick={onSelect}>
      <span className={s.accent + " cp-label"}>{number}</span>
      <span className={s.familyLabel}>
        <span className="cp-heading-2">{title}</span>
        <span className={s.secondary + " cp-small"}>{detail}</span>
      </span>
      <span className={s.hoverAction + " cp-label"}>{reveal}<Icon name="arrow-right" /></span>
      <Icon name="chevron-right" />
    </button>
  );
}

function SymbolWell({ icon }: { icon: string }) {
  return <span className={s.well}><Icon name={icon} /></span>;
}

export function PrestationCard({ item, category, index, onSelect }: {
  item: Offer; category: string; index?: string; onSelect: () => void;
}) {
  return (
    <button type="button" className={s.prestation} onClick={onSelect} aria-haspopup="dialog">
      {item.photo && <Media photo={item.photo} className={s.thumb} />}
      <span className={s.offerCopy}>
        {!item.photo && <span className={s.offerGlyphs} aria-hidden>
          <SymbolWell icon={item.icon} />{index && <span className="cp-display-l">{index}</span>}
        </span>}
        <span className={s.accent + " cp-eyebrow"}>{category}</span>
        <span className="cp-heading-3">{item.title}</span>
        <span className={s.secondary + " cp-small"}>{item.detail}</span>
        <span className={s.offerPrice + " " + s.line}>
          <span><span className="cp-body-strong">{item.rate}</span>
            <span className={s.secondary + " cp-small"}>{item.priceNote}</span></span>
          <Icon name="chevron-right" />
        </span>
      </span>
    </button>
  );
}

export function PrestationRow({ item, onSelect, size = "regular" }: {
  item: Offer; onSelect: () => void; size?: "regular" | "compact";
}) {
  return (
    <button className={s.row} data-size={size} type="button" onClick={onSelect} aria-haspopup="dialog">
      {item.photo ? <Image src={item.photo.src} alt={item.photo.alt} width={64} height={64} /> :
        <SymbolWell icon={item.icon} />}
      <span className="cp-body-strong">{item.title}
        <span className={s.secondary + " cp-small"}>{item.detail}</span>
      </span>
      <span className={s.rowRate + " cp-body-strong"}>{item.rate}
        <span className={s.secondary + " cp-small"}>{item.priceNote}</span>
      </span>
      <Icon name="chevron-right" />
      {item.photo?.caption && <span className={s.rowCaption + " cp-small"}>{item.photo.caption}</span>}
    </button>
  );
}

type DrawerProps = {
  item: Offer; category: string; close: string; description: string; sample?: string;
  facts: { icon: string; name: string; value: string }[];
  alternativesLabel?: string; alternatives?: Choice[]; actions: Action[];
};

/** Native modal supplies an inert background, keyboard containment and focus return. */
export function PrestationDrawer({ dialogRef, item, category, close, sample, description, facts,
  alternativesLabel, alternatives, actions }: DrawerProps & {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
}) {
  const heading = useId();
  return (
    <dialog ref={dialogRef} className={s.drawer} aria-labelledby={heading}>
      <div className={s.panel}>
        <div className={s.line}>
          <span className={s.accent + " cp-eyebrow"}>{category}</span>
          <button type="button" aria-label={close} className={s.close} onClick={() => dialogRef.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        <div className={s.scroll}>
          {item.photo ? <Media photo={item.photo} /> :
            <div className={s.placeholder}><SymbolWell icon={item.icon} /></div>}
          <h2 id={heading} className="cp-heading-2">{item.title}</h2>
          {sample && <p className="cp-small">{sample}</p>}
          <div className={s.price + " cp-heading-3"}>
            {item.rate}<span className="cp-small">{item.priceNote}</span>
          </div>
          <dl className={s.facts}>{facts.map(f => (
            <div key={f.name} className={s.line}>
              <dt className="cp-small"><Icon name={f.icon} size={18} />{f.name}</dt>
              <dd className="cp-body-strong">{f.value}</dd>
            </div>
          ))}</dl>
          <p className={s.secondary + " cp-body"}>{description}</p>
          {alternatives?.length ? <div className={s.options}>
            <span className={s.accent + " cp-eyebrow"}>{alternativesLabel}</span>
            {alternatives.map(choice =>
              <button key={choice.title} type="button" onClick={() => {
                choice.onSelect();
                dialogRef.current?.querySelector("button")?.focus();
                dialogRef.current?.querySelector("." + s.scroll)?.scrollTo(0, 0);
              }} className="cp-label">{choice.title}</button>)}
          </div> : null}
        </div>
        <div className={s.actions}>
          {actions.map(a => <button type="button" key={a.label} className="cp-label" onClick={a.onSelect}>{a.label}</button>)}
        </div>
      </div>
    </dialog>
  );
}

export function StoryChapter({ title, number, state, progress, onSelect }: Choice & {
  number: string; state: "past" | "current" | "next"; progress?: string;
}) {
  return (
    <button type="button" data-state={state} aria-current={state === "current" ? "step" : undefined}
      className={s.chapter} onClick={onSelect}>
      <span className={s.chapterMarker} aria-hidden />
      <span className={s.chapterLabel}>
        <span className="cp-eyebrow">{number}</span>
        <span className="cp-heading-3">{title}</span>
        {state === "current" && progress && <span className={s.secondary + " cp-small"}>{progress}</span>}
      </span>
    </button>
  );
}

export function TeamCard({ photo, title, description, role, portraitPending, status }: Story & {
  photo?: Picture; role: string; portraitPending?: string; status?: string;
}) {
  return (
    <article className={s.team}>
      {photo ? <Media photo={photo} /> : portraitPending ?
        <div className={s.teamPlaceholder}>
          <Icon name="image" size={40} /><span className={s.secondary + " cp-small"}>{portraitPending}</span>
        </div> :
        <div className={s.teamMonogram} aria-hidden>
          <span className="cp-display-xl">CP</span><span className="cp-eyebrow">{role}</span>
        </div>}
      <h3 className="cp-heading-3">{title}</h3>
      <span className={s.accent + " cp-label"}>{role}</span>
      <p className={s.secondary + " cp-body"}>{description}</p>
      {status && <span className={s.badge + " cp-small"}><Icon name="info" size={14} />{status}</span>}
    </article>
  );
}

export function ValueFlipCard({ index, icon, title, description, flip, returnLabel }: Story & {
  index: string; icon: string; flip: string; returnLabel: string;
}) {
  const [back, setBack] = useState(false);
  const faceMark = <span className={s.faceMark} aria-hidden>
    <span className={s.ordinal + " cp-display-l"}>{index}</span><SymbolWell icon={icon} />
  </span>;
  return (
    <button type="button" className={s.value} aria-pressed={back}
      onClick={() => setBack(!back)}>
      <span className={s.faces}>
        <span className={s.front} aria-hidden={back}>
          {faceMark}
          <span className="cp-heading-2">{title}</span>
          <span className={s.flipLabel + " cp-label"}><Icon name="flip" />{flip}</span>
        </span>
        <span className={s.back} aria-hidden={!back}>
          {faceMark}
          <span className="cp-heading-3">{title}</span>
          <span className="cp-body">{description}</span>
          <span className={s.flipLabel + " cp-label"}><Icon name="flip" />{returnLabel}</span>
        </span>
      </span>
    </button>
  );
}

export function VideoBlock({ poster, title, unavailable, media }: {
  poster?: Picture; title: string; unavailable: string;
  media?: { source: string; captions: string; locale: Locale };
}) {
  return (
    <figure className={s.video}>
      {media ? <video controls playsInline preload="none" poster={poster?.src.src} aria-label={title} src={media.source}>
        <track kind="captions" src={media.captions} srcLang={media.locale} default />
      </video> : <>
        {poster && <Image src={poster.src} alt={poster.alt} sizes="(max-width: 960px) 100vw, 960px" />}
        <div className={s.notice}><Icon name="image" /><span className="cp-heading-3">{title}</span>
          <span className="cp-small">{unavailable}</span>
        </div>
      </>}
      {poster?.caption && <figcaption><Caption text={poster.caption} /></figcaption>}
    </figure>
  );
}

export function LocationCard({ address, caption, action, href }: {
  address: string; caption: string; action: string; href: string;
}) {
  return (
    <a href={href} className={s.map}>
      <span className={s.mapGlow}><Image unoptimized src={mapGlow} alt="" /></span>
      <span className={s.mapPin}><Icon name="map-pin" size={28} /></span>
      <span className={s.mapLabel}><strong className="cp-heading-3">{address}</strong>
        <span className="cp-small">{caption}</span>
        <span className={s.mapAction + " cp-label"}>{action}<Icon name="arrow-up-right" size={18} /></span>
      </span>
    </a>
  );
}

export function InfoRow({ icon, label, children }: { icon: string; label: string; children: ReactNode }) {
  return <div className={s.info}><SymbolWell icon={icon} />
    <div><span className={s.accent + " cp-eyebrow"}>{label}</span><div className="cp-body">{children}</div></div>
  </div>;
}

export function MenuRow({ title, price, note }: { title: string; price: string; note?: string }) {
  return (
    <div className={s.menu}><div className={s.line}><span className="cp-heading-3">{title}</span>
      <span className={s.rule} /><span className="cp-body-strong">{price}</span></div>
      {note && <p className={s.secondary + " cp-small"}>{note}</p>}
    </div>
  );
}

export function SignatureWord({ word, decorative = true, stage = "revealing" }: {
  word: string; decorative?: boolean; stage?: SignatureStage;
}) {
  return (
    <span className={s.signature + " cp-display-xl"} role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : word} aria-hidden={decorative || undefined}
      data-decorative={decorative} data-stage={stage}>
      {Array.from(word.normalize()).map((letter, i) =>
        <span key={i} aria-hidden style={{ animationDelay: "calc(" + i + " * var(--cp-stagger-item))" }}>{letter}</span>)}
    </span>
  );
}

type SpecimenKey = keyof (typeof labels)["fr"];
function Study({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section data-master={id} className={s.study}>
      <h2 className={s.accent + " cp-eyebrow"}>{title} · {id}</h2>
      {children}
    </section>
  );
}

/** Isolated interactions only. No customer data, booking or payment calls. */
export function ContentGallery({ locale }: { locale: Locale }) {
  const t = (key: SpecimenKey) => labels[locale][key];
  const inFrench = locale === "fr";
  const caption = t("t/491");
  const homeImage = { src: glass, alt: "", caption };
  const hairImage = { src: beauty, alt: "", caption };
  const dinnerImage = { src: table, alt: "", caption };
  const massage = { icon: "heart", title: t("t/201"), detail: t("t/485"),
    rate: t("t/723"), priceNote: t("t/306") };
  const salon = { icon: "scissors", title: t("t/437"), detail: t("t/094"),
    rate: t("t/675"), priceNote: t("t/306"), photo: hairImage };
  const offers: Record<string, Offer> = {
    massage, salon,
    relax: { ...massage, title: t("t/202"), rate: t("t/722"), detail: t("t/734") },
    tonic: { ...massage, title: t("t/203"), rate: t("t/724"), detail: t("t/741") },
    duo: { ...massage, title: t("t/725"), rate: t("t/726"), detail: t("t/743") },
  };
  const [selected, setSelected] = useState("massage");
  const [chapter, setChapter] = useState(1);
  const [signatureStage, setSignatureStage] = useState<SignatureStage>("revealed");
  const [replay, setReplay] = useState(0);
  const drawer = useRef<HTMLDialogElement>(null);
  const response = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<SpecimenKey>("t/762");
  function show(key: SpecimenKey) {
    setPreview(key);
    response.current?.showModal();
  }
  function open(key: string) {
    setSelected(key);
    drawer.current?.showModal();
  }
  const current = offers[selected] ?? massage;
  const chapters = [
    [t("t/197"), t("t/599")],
    [t("t/600"), t("t/605")],
    [t("t/219"), t("t/326")],
  ];
  const facts = [
    { icon: "info", name: selected === "salon" ? t("t/191") : t("t/273"), value: current.detail },
  ];
  if (selected === "massage") facts.push({ icon: "card", name: t("t/024"), value: t("t/475") });
  return (
    <div className={s.gallery}>
      <Study id="77:133" title={inFrench ? "Photographie" : "Photography"}>
        <div className={s.flow}><Media photo={homeImage} /><Media photo={dinnerImage} /><Media photo={hairImage} /></div>
      </Study>
      <Study id="81:500" title={t("t/219")}>
        <div className={s.flow}>
          <ServiceCard service={t("t/399")} photo={dinnerImage} title={t("t/380")} icon="utensils"
            description={t("t/076")} label={t("t/358")} onSelect={() => show("t/611")} />
          <ServiceCard service={t("t/143")} photo={hairImage} title={t("t/323")} icon="scissors"
            description={t("t/124")} label={t("t/362")} onSelect={() => open("salon")} />
        </div>
      </Study>
      <Study id="81:548" title={t("t/027")}>
        <div className={s.flow}>
          <ActivityCard title={t("t/168")} description={t("t/174")} icon="bed"
            status={t("t/226")} action={{ label: t("t/284"), onSelect: () => show("t/631") }} />
          <ActivityCard title={t("t/091")} description={t("t/259")} icon="music"
            status={t("t/226")} action={{ label: t("t/284"), onSelect: () => show("t/638") }} />
          <ActivityCard title={t("t/297")} description={t("t/138")} icon="hourglass" status={t("t/136")} />
        </div>
      </Study>
      <Study id="81:577" title={t("t/653")}>
        <ServiceFamilyRow number="02" title={t("t/066")} detail={t("t/191")}
          reveal={t("t/108")} onSelect={() => show("t/183")} />
      </Study>
      <Study id="103:650" title={t("t/739")}>
        <p className="cp-small">{t("t/117")}</p>
        <div className={s.flow}>
          <PrestationCard item={salon} category={t("t/066")} onSelect={() => open("salon")} />
          <PrestationCard item={massage} category={t("t/050")} index="07" onSelect={() => open("massage")} />
        </div>
      </Study>
      <Study id="103:723" title={t("t/623")}>
        <p className="cp-small">{t("t/117")}</p>
        <PrestationRow item={salon} onSelect={() => open("salon")} />
        <PrestationRow item={massage} onSelect={() => open("massage")} />
        <PrestationRow item={salon} size="compact" onSelect={() => open("salon")} />
        <PrestationRow item={massage} size="compact" onSelect={() => open("massage")} />
      </Study>
      <Study id="108:977" title={t("t/050")}>
        <button type="button" className={s.link + " cp-body-strong"} aria-haspopup="dialog" onClick={() => open("massage")}>
          {t("t/201")}<Icon name="arrow-right" />
        </button>
        <PrestationDrawer dialogRef={drawer} category={selected === "salon" ? t("t/143") : t("t/050")}
          close={t("t/447")} sample={t("t/117")} item={current}
          description={selected === "salon" ? t("t/040") : selected === "massage" ? t("t/322") : t("t/105")}
          facts={facts} alternativesLabel={t("t/037")}
          alternatives={selected === "salon" ? [] : Object.entries(offers)
            .filter(([key]) => key !== selected && key !== "salon")
            .map(([key, offer]) => ({ title: offer.title + " · " + offer.rate, onSelect: () => setSelected(key) }))}
          actions={[
            { label: selected === "salon" ? t("t/280") : t("t/109"), onSelect: () => show("t/762") },
            { label: t("t/238"), onSelect: () => show("t/198") },
          ]} />
      </Study>
      <Study id="108:1000" title={t("t/220")}>
        <div className={s.flow}>
          <div>{chapters.map(([title], i) =>
            <StoryChapter key={i} title={title ?? ""} number={(inFrench ? "Chapitre" : "Chapter") + " 0" + (i + 1)}
              progress={inFrench ? "En cours · 40 %" : "In progress · 40%"}
              state={i < chapter ? "past" : i === chapter ? "current" : "next"} onSelect={() => setChapter(i)} />)}
          </div>
          <p aria-live="polite" className={s.chapterBody + " cp-body-l"}>{chapters[chapter]?.[1]}</p>
        </div>
      </Study>
      <Study id="103:790" title={inFrench ? "Équipe" : "Team"}>
        <div className={s.flow}>
          <TeamCard status={t("t/117")} role={inFrench ? "Fondatrice · Fondateur" : "Founders"}
            title={inFrench ? "Nom à fournir" : "Name to supply"}
            description={inFrench ? "Présentation à valider avec la direction." : "Biography for management review."} />
          <TeamCard status={t("t/117")} role={inFrench ? "Rôle à fournir" : "Role to supply"}
            title={inFrench ? "Nom à fournir" : "Name to supply"}
            description={inFrench ? "Présentation à valider avec la direction." : "Biography for management review."}
            portraitPending={inFrench ? "Portrait à fournir" : "Portrait to supply"} />
        </div>
      </Study>
      <Study id="103:849" title={t("t/600")}>
        <div className={s.flow}>
          <ValueFlipCard index="01" title={t("t/604")} description={t("t/605")} icon="leaf" flip={t("t/268")} returnLabel={t("t/269")} />
          <ValueFlipCard index="02" title={t("t/608")} description={t("t/609")} icon="music" flip={t("t/268")} returnLabel={t("t/269")} />
        </div>
      </Study>
      <Study id="105:1228" title={t("t/255")}>
        <AccordionItem title={t("t/328")}>{t("t/636")}</AccordionItem>
        <AccordionItem title={t("t/329")} defaultOpen>{t("t/174")}</AccordionItem>
      </Study>
      <Study id="108:853" title={inFrench ? "Vidéo" : "Video"}>
        <VideoBlock title={t("t/179")} unavailable={inFrench ? "Vidéo à fournir" : "Video to supply"} />
        <VideoBlock poster={homeImage} title={t("t/179")} unavailable={inFrench ? "Aperçu fixe" : "Still preview"} />
      </Study>
      <Study id="82:531" title={t("t/014")}>
        <LocationCard address={t("t/480")} caption={t("t/283")} action={t("t/363")}
          href="https://maps.google.com/?q=5.355662,-3.972913" />
      </Study>
      <Study id="77:140" title={t("t/077")}>
        <InfoRow label={t("t/029")} icon="map-pin">{t("t/480")}</InfoRow>
      </Study>
      <Study id="77:134" title={t("t/612")}>
        <p className="cp-small">{t("t/117")}</p>
        <MenuRow title={t("t/096")} price={t("t/614")} note={t("t/306")} />
      </Study>
      <Study id="108:1025" title={inFrench ? "Mot signature" : "Signature word"}>
        <SignatureWord key={replay} stage={signatureStage} word="Paradis" />
        <div className={s.line}>
          <select className={s.signatureStage + " cp-label"}
            aria-label={inFrench ? "Stade du mot signature" : "Signature word stage"}
            value={signatureStage}
            onChange={event => setSignatureStage(event.currentTarget.value as SignatureStage)}>
            <option value="hidden">{inFrench ? "Voilé" : "Veiled"}</option>
            <option value="revealing">{inFrench ? "Révélation" : "Revealing"}</option>
            <option value="revealed">{inFrench ? "Révélé" : "Revealed"}</option>
          </select>
          <button type="button" className={s.link + " cp-label"} onClick={() => {
            setSignatureStage("revealing");
            setReplay(value => value + 1);
          }}>
            <Icon name="play" />{inFrench ? "Rejouer" : "Replay"}
          </button>
        </div>
      </Study>
      <dialog ref={response} className={s.response} aria-label={t("t/117")}>
        <span className="cp-small">{t("t/117")}</span>
        <p className="cp-body-l">{t(preview)}</p>
        <button type="button" className={s.link + " cp-label"} onClick={() => response.current?.close()}>
          <Icon name="close" />{t("t/447")}
        </button>
      </dialog>
    </div>
  );
}
