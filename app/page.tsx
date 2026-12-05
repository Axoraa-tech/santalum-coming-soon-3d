import Experience from "@/components/Experience";
import Emblem from "@/components/Emblem";
import Split from "@/components/Split";
import WoodToggle from "@/components/WoodToggle";
import WoodCompare from "@/components/WoodCompare";
import Countdown from "@/components/Countdown";
import CircleForm from "@/components/CircleForm";
import HeritageLockup from "@/components/HeritageLockup";
import Marquee from "@/components/Marquee";
import { faithPhotos } from "@/lib/gallery";
import {
  circle,
  collections,
  footer,
  founder,
  heritage,
  brandWords,
  manifesto,
  faiths,
  philosophy,
  packaging,
  hero,
  intro,
  making,
  principles,
  provenance,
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
        <div className="site-header__right">
          <span className="status-dot" aria-hidden />
          <span className="site-header__status">Opening soon</span>
          <a href="#circle" className="btn btn--ghost btn--sm">
            {hero.cta}
          </a>
        </div>
      </header>

      <main id="top">
        {/* HERO */}
        <section className="hero" data-pose="2.1,0,1,0.35" data-product="hero" aria-labelledby="hero-h">
          <div className="hero__inner" data-hero>
            <p className="origin-line">
              <span className="origin-line__rule" aria-hidden />
              {hero.origin}
            </p>
            <p className="eyebrow">{hero.eyebrow}</p>
            <p className="soon" aria-label="Coming soon">
              <span className="soon__word">Coming</span> <span className="soon__word">Soon</span>
            </p>
            <h1 id="hero-h" className="display display--hero">
              {hero.headline.map((l) => (
                <span key={l} className="line">
                  {l}
                </span>
              ))}
            </h1>
            <p className="lede">{hero.sub}</p>
            <div className="hero__actions">
              <a href="#circle" className="btn btn--solid">
                {hero.cta}
              </a>
              <a href="#material" className="btn btn--text">
                {hero.secondary} <span aria-hidden>→</span>
              </a>
            </div>
            {site.launchDate ? <Countdown date={site.launchDate} /> : null}
          </div>
          <div className="hero__foot">
            <WoodToggle />
            <span className="scroll-cue" aria-hidden>
              <span />
              Scroll
            </span>
          </div>
        </section>

        <Marquee words={brandWords} />

        {/* INTRO */}
        <section className="section intro" data-pose="-1.9,0.1,0.9,0.6" data-product="intro" aria-labelledby="intro-h">
          <div className="col col--right">
            <p className="kicker" data-reveal>
              {intro.kicker}
            </p>
            <h2 id="intro-h" className="display" data-split>
              <Split text={intro.heading} />
            </h2>
            <span className="rule" data-line />
            {intro.body.map((p) => (
              <p key={p} className="body" data-reveal>
                {p}
              </p>
            ))}
            <p className="coda" data-reveal>
              {intro.coda.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </p>
          </div>
        </section>

        {/* RED vs WHITE */}
        <WoodCompare />

        {/* SACRED ACROSS FAITHS */}
        <section className="section faiths" data-pose="2.2,0,0.8,0.3" data-product="faiths" aria-labelledby="faiths-h">
          <div className="col col--left col--wide">
            <p className="eyebrow" data-reveal>
              {faiths.eyebrow}
            </p>
            <h2 id="faiths-h" className="display" data-split>
              <Split text={faiths.heading} />
            </h2>
            <p className="body body--lead" data-reveal>
              {faiths.intro}
            </p>
            <ul className="faith-grid">
              {faiths.items.map((f, i) => (
                <li key={f.faith} className="faith" data-reveal data-delay={i * 0.07}>
                  <span className="faith__name">{f.faith}</span>
                  <span className="faith__title">{f.title}</span>
                  <span className="faith__body">{f.body}</span>
                </li>
              ))}
            </ul>
            <ul className="faith-photos">
              {faithPhotos.map((f, i) => (
                <li key={f.src} className="faith-photo" data-reveal data-delay={i * 0.08}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.src} alt={f.caption} loading="lazy" width={480} height={600} />
                  <span>{f.caption}</span>
                </li>
              ))}
            </ul>
            <p className="coda" data-reveal>
              {faiths.coda.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </p>
          </div>
        </section>

        {/* VISION · MISSION · CORE PRINCIPLES (brand building document) */}
        <section className="section manifesto" data-pose="-2.2,0,0.78,0.3" data-product="manifesto" aria-labelledby="vision-h">
          <div className="col col--right col--wide">
            <p className="eyebrow" data-reveal>
              {manifesto.visionLabel}
            </p>
            <h2 id="vision-h" className="display display--statement" data-split>
              <Split text={manifesto.vision} />
            </h2>
            <span className="rule" data-line />
            <div className="pillars">
              <div className="pillar" data-reveal>
                <p className="pillar__label">{manifesto.missionLabel}</p>
                {manifesto.mission.map((m) => (
                  <p key={m} className="pillar__text">
                    {m}
                  </p>
                ))}
              </div>
              <div className="pillar" data-reveal data-delay="0.08">
                <p className="pillar__label">{manifesto.principlesLabel}</p>
                {manifesto.principles.map((m) => (
                  <p key={m} className="pillar__text pillar__text--serif">
                    {m}
                  </p>
                ))}
              </div>
              <div className="pillar" data-reveal data-delay="0.16">
                <p className="pillar__label">{manifesto.positioningLabel}</p>
                {manifesto.positioning.map((m) => (
                  <p key={m} className="pillar__text pillar__text--serif">
                    {m}
                  </p>
                ))}
              </div>
              <div className="pillar" data-reveal data-delay="0.24">
                <p className="pillar__label">{manifesto.narrativeLabel}</p>
                {manifesto.narrative.map((m) => (
                  <p key={m} className="pillar__text pillar__text--serif">
                    {m}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* PRINCIPLES */}
        <section className="section principles" data-pose="2.1,-0.1,0.9,0.2" data-product="principles" aria-labelledby="principles-h">
          <div className="col col--left col--wide">
            <p className="eyebrow" data-reveal>
              Our principles
            </p>
            <h2 id="principles-h" className="display" data-split>
              <Split text={principles.heading} />
            </h2>
            <ol className="chapters">
              {principles.items.map((p, i) => (
                <li key={p.n} className="chapter" data-reveal data-delay={i * 0.08}>
                  <span className="chapter__n" data-parallax="-30">
                    {p.n}
                  </span>
                  <div>
                    <p className="chapter__label">{p.label}</p>
                    <h3 className="chapter__title">{p.title}</h3>
                    <p className="body">{p.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* COLLECTIONS */}
        <section className="section collections" data-pose="-2.2,0.1,0.95,0.9" data-product="collections" aria-labelledby="collections-h">
          <div className="col col--right col--wide">
            <p className="eyebrow" data-reveal>
              The collections
            </p>
            <h2 id="collections-h" className="display" data-split>
              <Split text={collections.heading} />
            </h2>
            <p className="body body--lead" data-reveal>
              {collections.intro}
            </p>
            <ul className="cards">
              {collections.items.map((c, i) => (
                <li key={c.title} className={`card ${i === 0 ? "card--feature" : ""}`} data-reveal data-delay={i * 0.06}>
                  <span className="card__no">{String(i + 1).padStart(2, "0")}</span>
                  <span className="card__title">{c.title}</span>
                  <span className="card__body">{c.body}</span>
                  <span className="card__soon">Coming soon</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* DESIGN PHILOSOPHY + PRODUCT ARCHITECTURE */}
        <section className="section philosophy" data-pose="2.2,0,0.78,0.3" data-product="philosophy" aria-labelledby="philo-h">
          <div className="col col--left col--wide">
            <p className="eyebrow" data-reveal>
              {philosophy.label}
            </p>
            <h2 id="philo-h" className="display display--xl2" data-split>
              <Split text={philosophy.words.join(" ")} />
            </h2>
            <p className="inspired" data-reveal>
              <span className="inspired__label">{philosophy.inspiredLabel}</span>
              {philosophy.inspired.map((w) => (
                <span key={w} className="inspired__item">
                  {w}
                </span>
              ))}
            </p>
            <div className="ladder" data-reveal>
              <p className="pillar__label">{philosophy.architectureLabel}</p>
              <h3 className="ladder__heading">{philosophy.architectureHeading}</h3>
              <ol className="ladder__steps">
                {philosophy.levels.map((l, i) => (
                  <li key={l} style={{ "--lv": i } as React.CSSProperties}>
                    <span className="ladder__lv">Level {i + 1}</span>
                    <span className="ladder__name">{l}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* MAKING */}
        <section className="section making" data-pose="0,1.3,0.5,1.1" data-product="making" aria-labelledby="making-h">
          <div className="col col--center">
            <h2 id="making-h" className="display" data-split>
              <Split text={making.heading} />
            </h2>
            <p className="body" data-reveal>
              {making.body}
            </p>
            <ol className="steps" data-steps>
              {making.steps.map((s, i) => (
                <li key={s} data-step>
                  <span className="steps__n">{String(i + 1).padStart(2, "0")}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* PACKAGING — keepsake box */}
        <section className="section packaging" data-pose="2.1,-0.1,0.95,0.3" data-product="packaging" aria-labelledby="pack-h">
          <div className="col col--left col--wide">
            <p className="eyebrow" data-reveal>
              {packaging.label}
            </p>
            <h2 id="pack-h" className="display" data-split>
              <Split text={packaging.heading} />
            </h2>
            <p className="body body--lead" data-reveal>
              {packaging.body}
            </p>
            <p className="pillar__label" data-reveal>
              {packaging.materialsLabel}
            </p>
            <ul className="chips" data-reveal>
              {packaging.materials.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            <ul className="chips chips--soft" data-reveal>
              {packaging.features.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* PROVENANCE */}
        <section className="section provenance" data-pose="2,0,0.8,0.3" data-product="provenance" aria-labelledby="prov-h">
          <div className="col col--left col--wide">
            <p className="eyebrow" data-reveal>
              Provenance
            </p>
            <h2 id="prov-h" className="display" data-split>
              <Split text={provenance.heading} />
            </h2>
            <p className="body body--lead" data-reveal>
              {provenance.body}
            </p>
            <div className="record" data-reveal>
              <p className="record__seal">Record of material</p>
              <dl>
                {provenance.records.map((r, i) => (
                  <div key={r}>
                    <dt>{r}</dt>
                    <dd>
                      <span className="record__line" data-line />
                      <span className="record__no">{String(i + 1).padStart(2, "0")}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="pull" data-reveal>
              {provenance.science.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </p>
            <p className="body body--muted" data-reveal>
              {provenance.responsibility}
            </p>
          </div>
        </section>

        {/* HERITAGE — animated logo with Estd. 1985 */}
        <section className="section heritage" data-pose="0,-0.6,0,0.9" data-product="none" aria-labelledby="heritage-h">
          <div className="heritage__inner">
            <HeritageLockup />
            <div className="heritage__copy">
              <p className="eyebrow" data-reveal>
                {heritage.eyebrow}
              </p>
              <h2 id="heritage-h" className="display" data-split>
                <Split text={heritage.heading} />
              </h2>
              {heritage.body.map((b) => (
                <p key={b} className="body" data-reveal>
                  {b}
                </p>
              ))}
              <p className="coda coda--center" data-reveal>
                {heritage.coda.map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </p>
            </div>
          </div>
        </section>

        {/* FOUNDER */}
        <section className="section founder" data-pose="-2.1,0,0.85,0.5" data-product="founder" aria-label="A note from the founder">
          <figure className="col col--right" data-reveal>
            <span className="quote__mark" aria-hidden>
              “
            </span>
            <blockquote className="quote">{founder.quote}</blockquote>
            <figcaption>
              <span className="quote__name">{founder.name}</span>
              <span className="quote__role">{founder.role}</span>
            </figcaption>
          </figure>
        </section>

        {/* CIRCLE */}
        <section id="circle" className="section circle" data-pose="-2.75,-0.2,0.6,0.4" data-product="circle" aria-labelledby="circle-h">
          <div className="circle__card" data-reveal>
            <Emblem className="circle__emblem" />
            <h2 id="circle-h" className="display">
              {circle.heading}
            </h2>
            <p className="body">{circle.body}</p>
            <p className="coda coda--small">
              {circle.coda.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </p>
            <CircleForm />
          </div>
        </section>
      </main>

      <Marquee words={brandWords} reverse />

      <footer className="footer">
        <p className="footer__origin">
          <span className="footer__origin-rule" aria-hidden />
          <span className="footer__origin-text">
            From the Land of Toys <span className="footer__origin-dot">·</span> <strong>Channapatna</strong>
          </span>
          <span className="footer__origin-rule" aria-hidden />
        </p>
        <div className="footer__brand">
          <Emblem className="footer__emblem" />
          <div>
            <p className="footer__word">Santalum Aroma<sup>®</sup></p>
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
          {footer.legal} © {new Date().getFullYear()} Santalum Aroma. Estd. 1985.
        </p>
      </footer>
    </Experience>
  );
}
