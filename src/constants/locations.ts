// The areas the service actually covers. Keep this in step with the home page title and JSON-LD
// (constants/seo.ts): the location pages and the sitemap are generated from this list.
export const LOCATIONS = [
  { name: 'Mira Road', slug: 'mira-road' },
  { name: 'Bhayandar', slug: 'bhayandar' },
  { name: 'Dahisar', slug: 'dahisar' },
] as const;

export const LOCATION_SLUGS: string[] = LOCATIONS.map((l) => l.slug);

export function locationNameFromSlug(slug: string): string | null {
  return LOCATIONS.find((l) => l.slug === slug)?.name ?? null;
}
