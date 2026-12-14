import type { Metadata } from "next";
import Link from "next/link";

import { PageFrame } from "@/components/chrome/PageFrame";
import { JsonLd } from "@/components/JsonLd";
import { Lines, Paragraphs } from "@/components/Paragraphs";
import { getSiteContent } from "@/lib/content/store";
import { servicesWithWords } from "@/lib/copy/services";
import { wordsFor } from "@/lib/copy/slots";
import { SERVICES_SLOTS } from "@/lib/copy/surfaces";
import { fillIn } from "@/lib/copy/reader";
import { breadcrumbJsonLd, servicesJsonLd } from "@/lib/seo/jsonld";
import { sitePageMetadata } from "@/lib/seo/metadata";
import { PERSON } from "@/lib/site/person";
import { findProject, workUrl } from "@/lib/site/projects";
import { ReadingList } from "./ReadingList";
import { EXAMPLE_WORK, SERVICES_PATH, runIn, splitNames, type Offer } from "@/lib/site/services";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "services", SERVICES_PATH);
}

/** An offer's example, each piece of work it names a link to its case study. */
function Example({ text }: { text: string }) {
  return (
    <>
      {splitNames(text, Object.keys(EXAMPLE_WORK)).map((part, i) => {
        const project = part.name ? findProject(EXAMPLE_WORK[part.name]) : undefined;
        return project ? (
          <Link key={i} href={workUrl(project)}>
            {part.text}
          </Link>
        ) : (
          part.text
        );
      })}
    </>
  );
}

/** A list item, its opening sentence set as its name when it has more than one. */
function RunIn({ item, className }: { item: string; className: string }) {
  const { name, text } = runIn(item);
  return (
    <li className={className}>
      {name ? <span className="sv-item-name">{name}</span> : null}
      <span className="sv-item-text">
        <Lines text={text} />
      </span>
    </li>
  );
}

/**
 * One of the three offers, in two columns where there is room: its title,
 * who it is for and what it is; beside them its price, timeline and what is
 * needed, and the small print. What you get, and the work it points to, are folded shut
 * behind a button (a native <details>, so it opens by keyboard and a screen
 * reader says whether it is open, and a search engine still reads it).
 */
function OfferChapter({ offer, who, get }: { offer: Offer; who: string; get: string }) {
  const id = offer.id;
  return (
    <li className="sv-offer" id={id} data-enter="">
      <div className="sv-offer-main">
        <h2 className="pg-h2 sv-offer-title" id={`${id}-title`}>
          {offer.title}
        </h2>
        {offer.who ? <p className="pg-card-tagline sv-offer-who">{fillIn(who, { who: offer.who })}</p> : null}
        <div className="sv-offer-body">
          <Paragraphs className="pg-body" text={offer.body} />
          {offer.more ? <Paragraphs className="pg-body" text={offer.more} /> : null}
        </div>
      </div>
      <div className="sv-offer-side">
        {offer.facts.length ? (
          <dl className="sv-facts">
            {offer.facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>
                  <Lines text={fact.value} />
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {offer.note ? <Paragraphs className="sv-note" text={offer.note} /> : null}
        {offer.get.length || offer.example ? (
          <details className="sv-fold">
            <summary className="sv-fold-button">
              <span className="sv-fold-words">{get}</span>
              <span className="sv-fold-mark" aria-hidden="true" />
            </summary>
            <div className="sv-fold-inner">
              {offer.example ? (
                <p className="pg-body sv-example">
                  <span className="sv-label">{offer.exampleLabel}</span>
                  <Example text={offer.example} />
                </p>
              ) : null}
              {offer.get.length ? (
                <ul className="sv-get">
                  {offer.get.map((item, i) => (
                    <li key={i}>
                      {/* one flex item, so a line break in Notion's words stays a line break */}
                      <span>
                        <Lines text={item} />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </details>
        ) : null}
      </div>
    </li>
  );
}

/**
 * Services: what Denot makes for clients. Three offers, each with what you
 * get and what it costs; smaller places to start; the other ways to help; how
 * a project goes; why Denot; and the way to start one, an email (a click is
 * contact_clicked, src/lib/analytics). Every word is a Site Copy slot
 * (`services.*`, src/lib/copy/services.ts), the code's words the fallback.
 */
export default async function ServicesPage() {
  const { copy } = await getSiteContent();
  const t = wordsFor(copy, SERVICES_SLOTS);
  const words = servicesWithWords(t);

  return (
    <PageFrame location="services">
      <header className="container pg-header sv-header">
        <h1 className="text-display page-title" data-enter="">
          {words.title}
        </h1>
        <div data-enter="">
          <Paragraphs className="page-intro" text={words.intro} />
        </div>
      </header>

      <div className="container pg-section">
        <ol className="sv-offers">
          {words.offers.map((offer) => (
            <OfferChapter key={offer.id} offer={offer} who={words.who} get={words.get} />
          ))}
        </ol>
      </div>

      {words.small.items.length ? (
        <section className="container pg-section sv-small" aria-labelledby="start-small">
          <span className="orn-flourish" aria-hidden="true" />
          <h2 id="start-small" className="pg-h2" data-enter="">
            {words.small.heading}
          </h2>
          <Paragraphs className="pg-body" data-enter="" text={words.small.intro} />
          <ul className="sv-cards" data-enter="">
            {words.small.items.map((item, i) => (
              <RunIn key={i} item={item} className="sv-card" />
            ))}
          </ul>
        </section>
      ) : null}

      {words.other.items.length ? (
        <section className="container pg-section" aria-labelledby="other-ways">
          <h2 id="other-ways" className="pg-h2" data-enter="">
            {words.other.heading}
          </h2>
          <ReadingList items={words.other.items} />
        </section>
      ) : null}

      {words.steps.items.length ? (
        <section className="container pg-section" aria-labelledby="how-it-goes">
          <h2 id="how-it-goes" className="pg-h2" data-enter="">
            {words.steps.heading}
          </h2>
          <ol className="sv-steps" data-enter="">
            {words.steps.items.map((item, i) => (
              <RunIn key={i} item={item} className="sv-step" />
            ))}
          </ol>
        </section>
      ) : null}

      <section className="container pg-section" aria-labelledby="why-me">
        <h2 id="why-me" className="pg-h2" data-enter="">
          {words.why.heading}
        </h2>
        <div className="sv-why" data-enter="">
          <Paragraphs className="pg-body" text={words.why.body} />
        </div>
      </section>

      <section className="container pg-section sv-start" aria-labelledby="start-a-project" data-track-location="services">
        <span className="orn-flourish" aria-hidden="true" />
        <h2 id="start-a-project" className="pg-h2" data-enter="">
          {words.start.heading}
        </h2>
        <Paragraphs className="pg-body" data-enter="" text={words.start.intro} />
        <p className="pg-actions" data-enter="">
          <a href={`mailto:${PERSON.email}`} className="btn btn-primary btn-arrow">
            {words.start.button}
          </a>
        </p>
      </section>

      <JsonLd data={breadcrumbJsonLd(copy, [{ name: t("jsonld.crumb.services"), path: SERVICES_PATH }])} />
      <JsonLd data={servicesJsonLd(copy)} />
    </PageFrame>
  );
}
