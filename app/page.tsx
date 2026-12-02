import Experience from "@/components/Experience";
import Emblem from "@/components/Emblem";
import Split from "@/components/Split";
import WoodToggle from "@/components/WoodToggle";
import WoodCompare from "@/components/WoodCompare";
import Countdown from "@/components/Countdown";
import CircleForm from "@/components/CircleForm";
import HeritageLockup from "@/components/HeritageLockup";
import Marquee from "@/components/Marquee";
import {
  circle,
  collections,
  footer,
  founder,
  heritage,
  brandWords,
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
        <section className="hero" data-pose="2.1,0,1,0.35" aria-labelledby="hero-h">
          <div className="hero__inner" data-hero>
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
        <section className="section intro" data-pose="-1.9,0.1,0.9,0.6" aria-labelledby="intro-h">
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

        {/* PRINCIPLES */}
        <section className="section principles" data-pose="2.1,-0.2,0.7,0.2" aria-labelledby="principles-h">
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
        <section className="section collections" data-pose="-2.2,0.4,0.6,0.9" aria-labelledby="collections-h">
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

        {/* MAKING */}
        <section className="section making" data-pose="0,1.3,0.5,1.1" aria-labelledby="making-h">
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

        {/* PROVENANCE */}
        <section className="section provenance" data-pose="2,0,0.75,0.3" aria-labelledby="prov-h">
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
        <section className="section heritage" data-pose="0,-0.6,0,0.9" aria-labelledby="heritage-h">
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
        <section className="section founder" data-pose="-2.1,0,0.6,0.5" aria-label="A note from the founder">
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
        <section id="circle" className="section circle" data-pose="-2.75,-0.2,0.6,0.4" aria-labelledby="circle-h">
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
