import Experience from "@/components/Experience";
import Emblem from "@/components/Emblem";
import Split from "@/components/Split";
import WoodToggle from "@/components/WoodToggle";
import WoodCompare from "@/components/WoodCompare";
import Countdown from "@/components/Countdown";
import CircleForm from "@/components/CircleForm";
import HeritageLockup from "@/components/HeritageLockup";
import HeroPhoto from "@/components/HeroPhoto";
import Gallery from "@/components/Gallery";
import MaterialBand from "@/components/MaterialBand";
import MalaCounter from "@/components/MalaCounter";
import SoundToggle from "@/components/SoundToggle";
import { withYear } from "@/components/WoodYear";
import {
  circle,
  craft,
  footer,
  founder,
  heritage,
  hero,
  intro,
  keepsake,
  scriptures,
  scripturesRed,
  site,
} from "@/lib/content";

export default function Home() {
  const { email, whatsapp, instagram, linkedin } = site.contact;
  const socials = [
    instagram && { label: "Instagram", href: instagram },
    linkedin && { label: "LinkedIn", href: linkedin },
    whatsapp && { label: "WhatsApp", href: `https://wa.me/${whatsapp}` },
    email && { label: "Email", href: `mailto:${email}` },
  ].filter(Boolean) as { label: string; href: string }[];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    description: site.description,
    foundingDate: "1985",
    logo: "/emblem.svg",
  };

  return (
    <Experience>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="site-header">
        <a href="#top" className="brand" aria-label="Santalum Aroma, back to top">
          <Emblem className="brand__emblem" />
          <span className="brand__word">Santalum Aroma</span>
        </a>
        <WoodToggle />
        <div className="site-header__end">
          <SoundToggle />
          <a href="#circle" className="site-header__cta">
            {hero.cta}
          </a>
        </div>
      </header>
      {/* outside the header: its backdrop blur would trap a fixed-position child */}
      <MalaCounter />

      <main id="top">
        {/* HERO: the product photo with the wordmark */}
        <section className="hero" data-pose="0,-3.8,0.85,0.3,-0.95" data-product="bracelet" data-shot="hero" aria-labelledby="hero-h">
          <div className="hero__photo" aria-hidden>
            <img className="piece__layer piece__layer--white" src="/hero/bg-white.webp" alt="" decoding="async" fetchPriority="high" />
            <img className="piece__layer piece__layer--red" src="/hero/bg-red.webp" alt="" decoding="async" />
          </div>
          <p className="hero__line">{hero.line}</p>
          <h1 id="hero-h" className="hero__word" aria-label="Santalum Aroma">
            {hero.word.split("").map((c, i) => (
              <span key={i} className="ch" aria-hidden>
                {c}
              </span>
            ))}
          </h1>
          <HeroPhoto />
          <div className="hero__foot">
            <p className="hero__status">
              <span className="pulse" aria-hidden /> {hero.status}
              <span className="hero__place">{withYear(hero.place)}</span>
            </p>
            <a href="#circle" className="link-arrow">
              {hero.cta}
            </a>
          </div>
          {site.launchDate ? <Countdown date={site.launchDate} /> : null}
        </section>

        {/* INTRO */}
        <section id="intro" className="section intro" data-pose="2.1,0,1,0.35" data-product="bracelet" data-shot="intro" data-enter-compact="0.08" aria-labelledby="intro-h">
          <div className="col col--left">
            {/* the origin tag and opening line follow the wood the page is showing */}
            <div className="by-wood" data-reveal>
              {([["white", intro.origin], ["red", intro.originRed]] as const).map(([w, o]) => (
                <p key={w} className={`origin-tag by-wood__${w}`}>
                  <span className="origin-tag__mark" aria-hidden />
                  <span className="origin-tag__text">
                    <strong>{o.title}</strong>
                    {/* places wrap between names, never inside one ("Andhra / Pradesh") */}
                    <span className="origin-tag__places">
                      {o.detail.split(" · ").map((place, i) => (
                        <span key={place}>
                          {i > 0 ? " · " : ""}
                          <span className="nowrap">{place}</span>
                        </span>
                      ))}
                    </span>
                  </span>
                </p>
              ))}
            </div>
            <h2 id="intro-h" className="h1" data-split>
              <Split text={intro.heading} />
            </h2>
            <div className="by-wood">
              <p className="lede by-wood__white">{withYear(intro.body[0])}</p>
              <p className="lede by-wood__red">{intro.ledeRed}</p>
            </div>
            {intro.body.slice(1).map((p) => (
              <p key={p} className="body">
                {withYear(p)}
              </p>
            ))}
            <dl className="facts" data-reveal>
              {intro.facts.map((f) => (
                <div key={f.label}>
                  <dt>{withYear(f.figure)}</dt>
                  <dd>{f.label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* TWO WOODS: scrolling moves the bracelet and the page from sandalwood to red sanders */}
        <WoodCompare />

        {/* WRITTEN INTO PRAYER: red sanders' history first (the page is still in Red Sanders after
            Two Woods), then sandalwood in scripture once the page has turned back */}
        {([["red", scripturesRed, "scriptures"], ["white", scriptures, "scriptures-sandalwood"]] as const).map(([w, sc, id]) => (
          <section
            key={w}
            id={id}
            className={`band scriptures scriptures--${w}`}
            data-pose="0,0,0.6,0.3,0.2"
            data-product="none"
            data-shot="scriptures"
            aria-labelledby={`${id}-h`}
          >
            <div className="band__inner">
              <header className="scriptures__head">
                <h2 id={`${id}-h`} className="h1" data-split>
                  <Split text={sc.heading} />
                </h2>
                <p className="body" data-reveal>
                  {sc.intro}
                </p>
              </header>
              <ol className="texts">
                {sc.items.map((s, i) => (
                  <li key={s.source} className="text" data-reveal data-delay={(i % 2) * 0.06}>
                    <p className="text__src">
                      <span className="text__trad">{s.tradition}</span>
                      {s.source}
                    </p>
                    {s.original ? (
                      <p className="text__orig" lang="sa">
                        {s.original}
                      </p>
                    ) : null}
                    <blockquote className="text__quote">{s.text}</blockquote>
                    {s.note ? <p className="text__note">{s.note}</p> : null}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        ))}

        {/* THE FIRST PIECES: the client's own photographs */}
        <Gallery />

        {/* MATERIAL · CRAFT · RESTRAINT, and how a piece is made */}
        <section id="craft" className="section craft" data-pose="2.1,-0.1,0.9,0.2" data-product="ring" data-shot="craft" aria-labelledby="craft-h">
          <div className="col col--left">
            <h2 id="craft-h" className="h1" data-split>
              <Split text={craft.heading} />
            </h2>
            <dl className="principles">
              {craft.items.map((p, i) => (
                <div key={p.label} data-reveal data-delay={i * 0.06}>
                  <dt>{p.label}</dt>
                  <dd>{p.body}</dd>
                </div>
              ))}
            </dl>
            <ol className="steps" data-steps aria-label="How a piece is made">
              {craft.steps.map((s) => (
                <li key={s} data-step>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* THE RAW MATERIAL: both grains, the cut wood and the powder */}
        <MaterialBand />

        {/* KEEPSAKE BOX + PROVENANCE */}
        <section id="keepsake" className="section keepsake" data-pose="-2.1,-0.1,0.95,0.3" data-product="box" data-shot="keepsake" aria-labelledby="keepsake-h">
          <div className="col col--right">
            <h2 id="keepsake-h" className="h1" data-split>
              <Split text={keepsake.heading} />
            </h2>
            <p className="body" data-reveal>
              {keepsake.body}
            </p>
            <div className="record" data-reveal>
              <p className="record__label">{keepsake.recordLabel}</p>
              <ul>
                {keepsake.records.map((r) => (
                  <li key={r}>
                    <span>{r}</span>
                    <span className="record__line" data-line />
                  </li>
                ))}
              </ul>
            </div>
            <p className="pull" data-reveal>
              {keepsake.science.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </p>
          </div>
        </section>

        {/* SINCE 1985: the logo replays, with the founder's words */}
        <section id="heritage" className="section heritage" data-pose="0,-0.4,0.6,0.6" data-product="none" data-shot="heritage" aria-labelledby="heritage-h">
          <div className="heritage__inner">
            <HeritageLockup />
            <h2 id="heritage-h" className="visually-hidden">
              {withYear(heritage.heading)}
            </h2>
            <p className="body heritage__body" data-reveal>
              {heritage.body}
            </p>
            <figure className="founder" data-reveal>
              <blockquote>{founder.quote}</blockquote>
              <figcaption>
                {founder.name}, <span>{founder.role}</span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* THE CIRCLE */}
        <section id="circle" className="section circle" data-pose="-2.6,-0.15,0.62,0.4" data-product="bracelet" data-shot="circle" aria-labelledby="circle-h">
          <div className="circle__card" data-reveal>
            <h2 id="circle-h" className="h2">
              {circle.heading}
            </h2>
            <p className="body">{circle.body}</p>
            <CircleForm />
            <p className="circle__coda">{circle.coda}</p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer__brand">
          <Emblem className="footer__emblem" />
          <div>
            <p className="footer__word">
              Santalum Aroma<sup>®</sup>
            </p>
            <p className="footer__desc">{site.descriptor}</p>
          </div>
        </div>
        <p className="footer__closing">
          {footer.closing.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </p>
        {socials.length > 0 && (
          <ul className="footer__links">
            {socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        )}
        <p className="footer__legal">
          {footer.legal} © {new Date().getFullYear()} Santalum Aroma. Estd. {withYear("1985")}, Channapatna.
        </p>
      </footer>
    </Experience>
  );
}
