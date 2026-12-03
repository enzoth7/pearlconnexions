// Website content for each house (Settings › Website homes) and the Careers roles (HR › Vacancies).
// The public website reads the published views public_website_homes and public_job_roles.

export type WebsiteListItem = { icon?: string; title?: string; text?: string; label?: string };
export type WebsitePhoto = { id: string; storage_path: string; alt: string; illustrative: boolean; sort_order: number };
export type WebsiteHomeForm = {
  slug: string; published: boolean; sort_order: number; location: string; area: string; audience: string; overview: string;
  facts: WebsiteListItem[]; offers: WebsiteListItem[]; living: WebsiteListItem[]; nearby: WebsiteListItem[];
  map_lat: number | null; map_lon: number | null; vacancies: number | null; vacancies_updated_on: string | null;
};

/** Icon names the website knows (website/lib/home-details.ts ICON). */
export const iconKeys = ["home", "water", "user", "heart", "tree", "piggy", "key", "cutlery", "sofa", "signal", "shield", "bus", "cart", "steth", "bulb"];

const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const supabaseUrl = (env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
const websiteUrl = (env.NEXT_PUBLIC_WEBSITE_URL ?? "https://pearlconnexions.vercel.app").replace(/\/$/, "");

export function blankWebsiteHome(slug: string): WebsiteHomeForm {
  return {
    slug, published: false, sort_order: 100, location: "", area: "", audience: "", overview: "",
    facts: [], offers: [], living: [], nearby: [], map_lat: null, map_lon: null, vacancies: null, vacancies_updated_on: null,
  };
}

export function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export function vacancyText(vacancies: number | null | undefined) {
  if (vacancies == null) return "Not shown";
  if (vacancies <= 0) return "No current vacancies";
  return vacancies === 1 ? "1 vacancy" : `${vacancies} vacancies`;
}

/**
 * The website may name the street and area ("Milne Park, New Addington") but never
 * the house number or postcode (Enzo, 27/11/2026). Both contain digits.
 */
export function hasHouseNumber(value: string) {
  return /\d/.test(value);
}

export function validateWebsiteHome(form: WebsiteHomeForm) {
  const errors: Record<string, string> = {};
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug)) errors.slug = "Use lower-case letters, numbers and hyphens, e.g. sapphire.";
  if (form.location.trim().length < 2) errors.location = "Enter the area, e.g. New Addington, Croydon.";
  else if (hasHouseNumber(form.location)) errors.location = "Leave out the house number and postcode.";
  if (form.published && form.audience.trim().length < 2) errors.audience = "Say who the home is for.";
  if (form.published && form.overview.trim().length < 20) errors.overview = "Write a short overview (at least 20 characters).";
  if (form.vacancies != null && (!Number.isInteger(form.vacancies) || form.vacancies < 0 || form.vacancies > 50)) errors.vacancies = "Enter a whole number between 0 and 50.";
  if ((form.map_lat == null) !== (form.map_lon == null)) errors.map = "Enter both latitude and longitude, or neither.";
  else if (form.map_lat != null && form.map_lon != null && (form.map_lat < 49 || form.map_lat > 61 || form.map_lon < -9 || form.map_lon > 3)) errors.map = "The map point must be in the UK.";
  return errors;
}

/** Public URL of a website photo: an uploaded object or a file shipped with the website. */
export function websiteMediaUrl(path: string) {
  if (path.startsWith("/")) return `${websiteUrl}${path}`;
  return `${supabaseUrl}/storage/v1/object/public/website-media/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** Public URL of a Careers file in the "website-files" bucket. */
export function websiteFileUrl(path: string) {
  return `${supabaseUrl}/storage/v1/object/public/website-files/${path.split("/").map(encodeURIComponent).join("/")}`;
}
