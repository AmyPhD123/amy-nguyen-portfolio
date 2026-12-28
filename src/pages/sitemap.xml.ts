import type { APIRoute } from 'astro';
import {
  getContentAvailability,
  getEntrySlug,
  getPublishedEntries,
} from '../lib/content';
import { getNavigation, resolveHref } from '../lib/navigation';

/**
 * Sitemap of published routes with available content.
 * Unpublished pages, empty content sections, and draft entries are excluded.
 */
export const GET: APIRoute = async ({ site }) => {
  const availability = await getContentAvailability();
  const items = getNavigation('/', availability);

  const paths = new Set<string>(['/']);
  for (const item of items) {
    if (item.published && item.href) paths.add(item.path);
    for (const child of item.children) {
      paths.add(child.path);
    }
  }

  if (availability.photoAlbums) {
    for (const album of await getPublishedEntries('photoAlbums')) {
      paths.add(`/media/albums/${getEntrySlug(album)}/`);
    }
  }

  if (availability.newsUpdates) {
    for (const entry of await getPublishedEntries('newsUpdates')) {
      paths.add(`/media/news/${getEntrySlug(entry)}/`);
    }
  }

  if (availability.teacherProfessionalDevelopment) {
    for (const workshop of await getPublishedEntries('workshops')) {
      paths.add(`/teacher-professional-development/workshops/${getEntrySlug(workshop)}/`);
    }
  }

  const origin = site ?? new URL('https://example.github.io');
  const urls = [...paths]
    .sort()
    .map((path) => `  <url><loc>${new URL(resolveHref(path), origin).toString()}</loc></url>`)
    .join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
