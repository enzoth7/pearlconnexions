import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { HomeGallery } from '@/components/HomeGallery';
import { ArrowLink, Icon } from '@/components/pc';
import { legacyHomeSlugs, vacanciesUpdatedLabel, vacancyLabel } from '@/lib/homes';
import type { IconRef } from '@/lib/home-details';
import { getHome, getHomes } from '@/lib/site-data';
import { referralPhone, referralPhoneHref } from '@/lib/contact';

type HomePageProps = {
  params: Promise<{ slug: string }>;
};

// Pages are built for the known homes and refreshed from the dashboard; a home
// added later in the dashboard is rendered on first visit.
export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getHomes()).map((home) => ({ slug: home.slug }));
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { slug } = await params;
  const home = await getHome(slug);
  if (!home) return {};
  return {
    title: home.name,
    description: `${home.name}, ${home.location}. ${home.overview}`,
  };
}

/** Icon scaled so its longest side matches `size`. */
function SizedIcon({ icon, size }: { icon: IconRef; size: number }) {
  const w = icon.ratio >= 1 ? size : Math.round(size * icon.ratio);
  const h = icon.ratio >= 1 ? Math.round(size / icon.ratio) : size;
  return <Icon name={icon.name} width={w} height={h} />;
}

export default async function HomePage({ params }: HomePageProps) {
  const { slug } = await params;

  if (legacyHomeSlugs[slug]) redirect(`/homes/${legacyHomeSlugs[slug]}`);
  if (slug === 'brambles-acre') redirect('/childrens-home');

  const homes = await getHomes();
  const home = homes.find((item) => item.slug === slug);
  if (!home) notFound();
  const detail = home.detail;

  // Homes of the same kind first, then the rest.
  const sameKind = homes.filter((other) => other.slug !== home.slug && other.provision === home.provision);
  const others = [
    ...sameKind,
    ...homes.filter((other) => other.slug !== home.slug && other.provision !== home.provision),
  ].slice(0, 3);
  const othersTitle = sameKind.length >= 3 ? `Other ${home.provisionTitle.toLowerCase()} homes` : 'Our other homes';
  const vacancies = vacancyLabel(home);
  const vacanciesUpdated = vacanciesUpdatedLabel(home);
  const map = detail.mapCenter
    ? (() => {
        const { lat, lon } = detail.mapCenter;
        const bounds = [lon - 0.02, lat - 0.012, lon + 0.02, lat + 0.012]
          .map((coordinate) => coordinate.toFixed(4))
          .join(',');
        return {
          embed: `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bounds)}&layer=mapnik`,
          google: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${detail.area}, London, UK`)}`,
        };
      })()
    : null;

  return (
    <main id="content">
      <section className="pc-home-intro">
        <div className="shell">
          <Link className="pc-back-link" href={home.provisionHref}>
            Back to {home.provisionTitle}
          </Link>
          <h1>{home.name}</h1>
          <div className="pc-home-meta">
            <div className="pc-home-meta-location">
              <Icon name="location-navy-11" width={11} height={18} />
              {home.location}
            </div>
            <div>{home.provisionTitle}, {home.audience}</div>
          </div>
          <HomeGallery name={home.name} photos={detail.gallery} />
        </div>
      </section>

      <section className="pc-home-body">
        <div className="shell pc-home-body-grid">
          <div className="pc-home-details">
            <section>
              <h2>About this home</h2>
              <p className="pc-home-overview">{home.overview}</p>
              <ul className="pc-home-facts">
                {detail.facts.map((fact) => (
                  <li key={fact.title}>
                    <SizedIcon icon={fact.icon} size={30} />
                    <strong>{fact.title}</strong>
                    <span>{fact.text}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2>What this home offers</h2>
              <ul className="pc-home-offers">
                {detail.offers.map((offer) => (
                  <li key={offer.label}>
                    <span className="pc-home-offer-icon">
                      <SizedIcon icon={offer.icon} size={26} />
                    </span>
                    {offer.label}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2>Living at {home.name}</h2>
              <div className="pc-home-living">
                {detail.living.map((block) => (
                  <div key={block.title}>
                    <h3>{block.title}</h3>
                    <p>{block.text}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Handbooks hold full addresses and photos, so they are shared on request only (GDPR, 27/11/2026). */}
            <section className="pc-home-guide" aria-labelledby="home-guide-heading">
              <h2 id="home-guide-heading">Home handbook</h2>
              <p className="pc-home-overview">
                Handbooks are available on request. Ask our team and we will
                share the {home.name} handbook with you.
              </p>
              <div className="pc-home-guide-actions">
                <ArrowLink href="/contact">Request the handbook</ArrowLink>
              </div>
            </section>

            <section>
              <h2>Where you’ll be</h2>
              {map ? (
                <>
                  <iframe
                    className="pc-home-map"
                    src={map.embed}
                    title={`Interactive map of the approximate ${detail.area} area`}
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                  <p className="pc-home-map-note">Approximate area.</p>
                  <a className="pc-home-map-link" href={map.google} target="_blank" rel="noopener noreferrer">
                    Open {detail.area} in Google Maps
                  </a>
                </>
              ) : null}
              <ul className="pc-home-nearby">
                {detail.nearby.map((item) => (
                  <li key={item.title}>
                    <SizedIcon icon={item.icon} size={28} />
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="pc-enquiry-sticky" aria-labelledby="ask-heading">
            <h2 id="ask-heading">Ask about this home</h2>
            <p>
              Tell us about the person you support and we will confirm whether
              this home could be a good match.
            </p>
            <dl>
              <div>
                <dt>Provision</dt>
                <dd>{home.provisionTitle}</dd>
              </div>
              <div>
                <dt>Who it is for</dt>
                <dd>{home.audience}</dd>
              </div>
              <div>
                <dt>Area</dt>
                <dd>{home.location}</dd>
              </div>
              {vacancies ? (
                <div>
                  <dt>Vacancies</dt>
                  <dd className={home.vacancies && home.vacancies > 0 ? 'pc-vacancy-value' : 'pc-vacancy-value-none'}>
                    {vacancies}
                  </dd>
                </div>
              ) : null}
            </dl>
            {vacanciesUpdated ? (
              <small className="pc-vacancy-updated">Vacancies updated {vacanciesUpdated}</small>
            ) : null}
            <Link className="pc-button pc-button-block" href="/referrals">
              Discuss a referral
            </Link>
            <a className="pc-call-line" href={referralPhoneHref}>
              Or call {referralPhone}
            </a>
          </aside>
        </div>
      </section>

      <section className="pc-other-homes">
        <div className="shell">
          <h2>{othersTitle}</h2>
          <div className="pc-other-grid">
            {others.map((other) => {
              const photo = other.detail.card ?? other.detail.gallery[0];
              return (
                <article key={other.slug}>
                  <Link className="pc-other-media" href={`/homes/${other.slug}`} tabIndex={-1} aria-hidden="true">
                    {photo ? (
                      <Image
                        className={photo.illustrative ? 'pc-photo' : undefined}
                        src={photo.src}
                        alt=""
                        fill
                        sizes="(max-width: 900px) 120px, 370px"
                      />
                    ) : null}
                  </Link>
                  <div>
                    <h3>{other.name}</h3>
                    <p>{other.location}</p>
                    <ArrowLink href={`/homes/${other.slug}`}>View {other.name}</ArrowLink>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
