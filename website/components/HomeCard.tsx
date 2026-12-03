import Image from 'next/image';
import Link from 'next/link';
import { ArrowLink, Icon } from '@/components/pc';
import { provisionLabel, vacancyLabel } from '@/lib/homes';
import type { SiteHome } from '@/lib/site-data';

/** Home card used on Our homes and on the service pages: type tag, vacancies, photo, name and area. */
export function HomeCard({ home }: { home: SiteHome }) {
  const photo = home.detail.card ?? home.detail.gallery[0];
  const vacancies = home.vacancies && home.vacancies > 0 ? vacancyLabel(home) : null;
  return (
    <article className="pc-home-card">
      <div className="pc-home-tag">{provisionLabel(home)}</div>
      <Link className="pc-home-card-media" href={`/homes/${home.slug}`} tabIndex={-1} aria-hidden="true">
        {photo ? (
          <Image className="pc-photo" src={photo.src} alt="" fill sizes="(max-width: 900px) 100vw, 370px" />
        ) : (
          <div className="pc-photo-placeholder">
            <Icon name="home-navy" width={47} height={48} />
            Photos coming soon
          </div>
        )}
      </Link>
      <div className="pc-home-card-head">
        <h3>{home.name}</h3>
        {vacancies ? <strong className="pc-home-vacancy">{vacancies}</strong> : null}
      </div>
      <div className="pc-home-location">
        <Icon name="location-navy-11" width={11} height={18} />
        {home.detail.area} · {home.audience}
      </div>
      <ArrowLink href={`/homes/${home.slug}`}>View home and enquire</ArrowLink>
    </article>
  );
}
