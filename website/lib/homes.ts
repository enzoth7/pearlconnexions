export type ProvisionKey =
  | 'supported-living'
  | 'supported-accommodation'
  | 'childrens-home';

export type Home = {
  slug: string;
  name: string;
  location: string;
  provision: ProvisionKey;
  provisionTitle: string;
  provisionHref: string;
  audience: string;
  overview: string;
  support: string[];
  /** Placement vacancies published from the dashboard. Hidden when unknown. */
  vacancies?: number | null;
  /** ISO date of the last vacancy update (shown as "Updated <month>"). */
  vacanciesUpdatedOn?: string | null;
};

// Five supported living homes for adults and one supported accommodation home
// for young people aged 16–17. Availability and suitability are confirmed at
// referral. Locations may name the street and area, never the house number,
// postcode or full address (Joel and Enzo, 27/11/2026). Slugs follow the house
// name. This list is the fallback when the dashboard data cannot be loaded.
export const homes: Home[] = [
  {
    slug: 'sapphire',
    name: 'Sapphire House',
    location: 'Vauxhall, Lambeth',
    provision: 'supported-living',
    provisionTitle: 'Supported Living',
    provisionHref: '/supported-living',
    audience: 'Men aged 18+',
    overview:
      'A three-bedroom shared setting in Vauxhall for adults who may benefit from access to transport, community, education and employment opportunities.',
    support: [
      'Three bedrooms and two shared bathrooms',
      'Support planned around assessed needs and independence goals',
      'Access to community, education and employment opportunities',
    ],
  },
  {
    slug: 'garnet',
    name: 'Garnet House',
    location: 'Coulsdon, Croydon',
    provision: 'supported-living',
    provisionTitle: 'Supported Living',
    provisionHref: '/supported-living',
    audience: 'Adults aged 18+, mixed',
    overview:
      'A three-bedroom shared setting for adults developing independence with support shaped around their assessed needs.',
    support: [
      'Three-bedroom shared provision',
      'Individual goals and support based on assessment',
      'A residential South London setting',
    ],
  },
  {
    slug: 'ruby',
    name: 'Ruby House',
    location: 'South Croydon',
    provision: 'supported-living',
    provisionTitle: 'Supported Living',
    provisionHref: '/supported-living',
    audience: 'Women aged 18+',
    overview:
      'A female-only setting for women whose preferences and needs include personal space and a quieter residential environment.',
    support: [
      'Female-only supported living',
      'Allocated bathroom arrangements',
      'Support planned around privacy, wellbeing and independence',
    ],
  },
  {
    slug: 'emerald',
    name: 'Emerald House',
    location: 'New Addington, Croydon',
    provision: 'supported-living',
    provisionTitle: 'Supported Living',
    provisionHref: '/supported-living',
    audience: 'Adults aged 18+, mixed',
    overview:
      'Supported living focused on preparation for adulthood and the practical skills needed for greater independence.',
    support: [
      'Everyday living, relationships and budgeting',
      'Community participation',
      'Education, employment and training goals where appropriate',
    ],
  },
  {
    slug: 'onyx',
    name: 'Onyx House',
    location: 'Mitcham, Merton',
    provision: 'supported-living',
    provisionTitle: 'Supported Living',
    provisionHref: '/supported-living',
    audience: 'Women aged 18+',
    overview:
      'A female-only home in Mitcham for women who want their own space, a calm shared home and good links to Tooting and Croydon.',
    support: [
      'Female-only supported living',
      'Own bedroom and a bathroom with bath',
      'Support planned around privacy, wellbeing and independence',
    ],
  },
  {
    slug: 'hematite',
    name: 'Hematite House',
    location: 'Mitcham, Merton',
    provision: 'supported-accommodation',
    provisionTitle: 'Supported Accommodation',
    provisionHref: '/supported-accommodation',
    audience: 'Young people aged 16–17',
    overview:
      'Supported accommodation for young people aged 16 to 17, with staff on hand to help them build the everyday skills they need for adult life.',
    support: [
      'Own bedroom and a key worker',
      'Support with education, training and independent living skills',
      'An agreed support and transition plan, reviewed regularly',
    ],
  },
];

/** Old URLs (street-based slugs and earlier names) and where they now live. */
export const legacyHomeSlugs: Record<string, string> = {
  crimsworth: 'sapphire',
  coulsdon: 'garnet',
  heathfields: 'ruby',
  'milne-park': 'emerald',
  'friday-road': 'onyx',
  'victoria-road': 'hematite',
};

/** Sentence-case label for the type of home, e.g. "Supported living". */
export function provisionLabel(home: Home) {
  const title = home.provisionTitle;
  return title.charAt(0) + title.slice(1).toLowerCase();
}

/** "1 vacancy", "2 vacancies" or "No current vacancies". Null when unknown. */
export function vacancyLabel(home: Home) {
  if (home.vacancies == null) return null;
  if (home.vacancies <= 0) return 'No current vacancies';
  return home.vacancies === 1 ? '1 vacancy' : `${home.vacancies} vacancies`;
}

/** "1 December 2026" for the vacancy update date, or null. */
export function vacanciesUpdatedLabel(home: Home) {
  if (!home.vacanciesUpdatedOn) return null;
  const date = new Date(`${home.vacanciesUpdatedOn}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });
}

export function homesFor(provision: ProvisionKey) {
  return homes.filter((home) => home.provision === provision);
}

export function homeBySlug(slug: string) {
  return homes.find((home) => home.slug === slug);
}
