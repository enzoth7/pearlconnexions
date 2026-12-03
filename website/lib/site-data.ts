// Houses, vacancies and Careers roles managed by Pearl in the dashboard
// (Settings › Website homes and HR › Vacancies). The site reads two published,
// read-only views with the public key and refreshes them every few minutes.
// If the dashboard is not configured or does not answer, the static data in
// lib/homes.ts and lib/home-details.ts is used, so the site never breaks.
import { ICON, homeDetails, type HomeDetail, type IconRef, type Photo } from '@/lib/home-details';
import { homes as staticHomes, type Home, type ProvisionKey } from '@/lib/homes';

export type SiteHome = Home & { detail: HomeDetail };
export type JobRole = {
  id: string;
  title: string;
  summary: string;
  location: string;
  hours: string;
  salary: string;
  closingOn: string | null;
  jobDescription: { url: string; name: string } | null;
  applicationForm: { url: string; name: string } | null;
};

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const REVALIDATE_SECONDS = 300;

type ListItem = { icon?: string; title?: string; text?: string; label?: string };
type HomeRow = {
  slug: string; name: string; provision: string; location: string; area: string; audience: string; overview: string;
  facts: ListItem[]; offers: ListItem[]; living: ListItem[]; nearby: ListItem[];
  map_lat: number | string | null; map_lon: number | string | null; vacancies: number | null; vacancies_updated_on: string | null;
  sort_order: number; photos: { path: string; alt: string; illustrative: boolean }[];
};
type RoleRow = {
  id: string; title: string; summary: string; location_text: string; hours_text: string; salary_text: string; closing_on: string | null;
  job_description_path: string | null; job_description_name: string | null; application_form_path: string | null; application_form_name: string | null;
};

async function readView<T>(view: string, query: string): Promise<T[] | null> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return null;
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${view}?${query}`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) return null;
    return (await response.json()) as T[];
  } catch {
    return null;
  }
}

const storageUrl = (bucket: string, path: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`;

const icon = (key?: string): IconRef => ICON[key ?? ''] ?? ICON.home;

const provisions: Record<string, { key: ProvisionKey; title: string; href: string }> = {
  'Supported Living': { key: 'supported-living', title: 'Supported Living', href: '/supported-living' },
  'Supported Accommodation': { key: 'supported-accommodation', title: 'Supported Accommodation', href: '/supported-accommodation' },
  "Children's Home": { key: 'childrens-home', title: 'Children’s Home', href: '/childrens-home' },
};

function fromRow(row: HomeRow): SiteHome {
  const provision = provisions[row.provision] ?? provisions['Supported Living'];
  const lat = row.map_lat == null ? null : Number(row.map_lat);
  const lon = row.map_lon == null ? null : Number(row.map_lon);
  const gallery: Photo[] = row.photos.map((photo) => ({
    src: photo.path.startsWith('/') ? photo.path : storageUrl('website-media', photo.path),
    alt: photo.alt,
    illustrative: photo.illustrative,
  }));
  return {
    slug: row.slug,
    name: row.name,
    location: row.location,
    provision: provision.key,
    provisionTitle: provision.title,
    provisionHref: provision.href,
    audience: row.audience,
    overview: row.overview,
    support: [],
    vacancies: row.vacancies,
    vacanciesUpdatedOn: row.vacancies_updated_on,
    detail: {
      area: row.area || row.location,
      gallery,
      facts: row.facts.map((item) => ({ icon: icon(item.icon), title: item.title ?? '', text: item.text ?? '' })),
      offers: row.offers.map((item) => ({ icon: icon(item.icon), label: item.label ?? item.text ?? '' })),
      living: row.living.map((item) => ({ title: item.title ?? '', text: item.text ?? '' })),
      mapCenter: lat != null && lon != null ? { lat, lon } : undefined,
      nearby: row.nearby.map((item) => ({ icon: icon(item.icon), title: item.title ?? '', text: item.text ?? '' })),
    },
  };
}

const fallbackHomes: SiteHome[] = staticHomes
  .filter((home) => homeDetails[home.slug])
  .map((home) => ({ ...home, detail: homeDetails[home.slug] }));

/** Every published home, in the order set in the dashboard. */
export async function getHomes(): Promise<SiteHome[]> {
  const rows = await readView<HomeRow>('public_website_homes', 'select=*&order=sort_order.asc,name.asc');
  return rows && rows.length ? rows.map(fromRow) : fallbackHomes;
}

export async function getHome(slug: string) {
  return (await getHomes()).find((home) => home.slug === slug);
}

export async function getHomesFor(provision: ProvisionKey) {
  return (await getHomes()).filter((home) => home.provision === provision);
}

/** Published Careers roles that have not closed. Empty when there are none or the dashboard is unavailable. */
export async function getJobRoles(): Promise<JobRole[]> {
  const rows = await readView<RoleRow>('public_job_roles', 'select=*&order=sort_order.asc,title.asc');
  return (rows ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    summary: row.summary,
    location: row.location_text,
    hours: row.hours_text,
    salary: row.salary_text,
    closingOn: row.closing_on,
    jobDescription: row.job_description_path
      ? { url: storageUrl('website-files', row.job_description_path), name: row.job_description_name ?? 'Job description' }
      : null,
    applicationForm: row.application_form_path
      ? { url: storageUrl('website-files', row.application_form_path), name: row.application_form_name ?? 'Application form' }
      : null,
  }));
}
