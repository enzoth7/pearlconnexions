import type { Metadata } from 'next';
import { HomeCard } from '@/components/HomeCard';
import { Circled } from '@/components/pc';
import { CtaCard, TintHero } from '@/components/pc-blocks';
import {
  HeadedColumns,
  HeroActions,
  Statement,
  TintSplit,
} from '@/components/service-blocks';
import { getHomesFor } from '@/lib/site-data';

export const metadata: Metadata = {
  title: 'Supported Accommodation',
  description:
    'Supported accommodation for young people aged 16–17 at Hematite House, with staff on hand to help them prepare for adult life.',
};

// Hematite House (Victoria Road) is confirmed and operating (Joel, 27/11/2026).
export default async function SupportedAccommodationPage() {
  const saHomes = await getHomesFor('supported-accommodation');
  return (
    <main id="content">
      <TintHero
        title="Supported accommodation."
        intro="Hematite House offers supported accommodation for young people aged 16 to 17, with staff on hand to help them prepare for adult life."
        photo={{
          src: '/images/services/sa-hero-own-room.webp',
          alt: 'A young person writing in a notebook on their bed',
          width: 1600,
          height: 1067,
          frame: { w: 480, h: 420 },
        }}
      >
        <HeroActions
          button={{ href: '/referrals', label: 'Discuss a referral' }}
          link={{ href: '/homes/hematite', label: 'See Hematite House' }}
        />
      </TintHero>

      <Statement title="A stable base at 16 and 17.">
        <p>
          Supported accommodation for looked after children and care leavers aged
          16–17 is regulated by Ofsted. At Hematite House each young person has
          their own room, a key worker and a plan for what comes next.
        </p>
        <p>
          We work with local authorities to agree the right support before a
          young person moves in.
        </p>
      </Statement>

      <section className="pc-homes pc-homes-compact" aria-labelledby="sa-home-heading">
        <div className="shell">
          <h2 className="pc-h2" id="sa-home-heading">Our home.</h2>
          <p className="pc-team-intro">
            Hematite House is our supported accommodation home for young people
            aged 16–17.
          </p>
          <div className="pc-home-cards pc-home-cards-3">
            {saHomes.map((home) => (
              <HomeCard home={home} key={home.slug} />
            ))}
          </div>
        </div>
      </section>

      <HeadedColumns
        title="How a placement starts."
        subtitle="Every placement starts with a conversation and a clear plan."
        items={[
          {
            icon: 'doc',
            w: 34,
            h: 40,
            title: 'Referral and assessment',
            text: 'We meet the young person and their social worker to understand their needs, risks and goals.',
          },
          {
            icon: 'checklist',
            w: 40,
            h: 40,
            title: 'Matching',
            text: 'We check that Hematite House is the right fit for the young person and for the young people already living there.',
          },
          {
            icon: 'navigation',
            w: 40,
            h: 40,
            title: 'Moving in',
            text: 'Moving in follows an agreed support and transition plan, reviewed regularly with the young person.',
            link: { href: '/referrals', label: 'Read the referral process' },
          },
        ]}
      />

      <TintSplit
        photo={{
          src: '/images/services/sa-studying-hd.webp',
          alt: 'Two teenagers studying together at a table',
          width: 2400,
          height: 1600,
          unoptimized: true,
        }}
        title="Building on what we already do."
        paragraphs={[
          'Our supported living homes already help young adults with education, life skills and preparing for adulthood. Hematite House brings the same approach to younger people.',
          'For 16 and 17 year olds, that means stability, a trusted adult and a clear plan for what comes next.',
        ]}
        link={{ href: '/supported-living', label: 'Explore supported living' }}
      />

      <CtaCard
        balancedSpacing
        title={
          <>
            Planning for a young person aged <Circled>16–17</Circled>?
          </>
        }
        text="Tell us about the young person and we will confirm whether Hematite House could be a good match."
        button={{ href: '/referrals', label: 'Discuss a referral' }}
        link={{ href: '/contact', label: 'Contact us' }}
      />
    </main>
  );
}
