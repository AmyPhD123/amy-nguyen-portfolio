import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { resolveHref, type ContentAvailability, type ContentKey } from './navigation';

/* ------------------------------------------------------------------
   Collection maps
------------------------------------------------------------------ */

export interface CollectionMap {
  education: CollectionEntry<'education'>;
  professionalExperience: CollectionEntry<'professionalExperience'>;
  leadershipImpact: CollectionEntry<'leadershipImpact'>;
  researchInterests: CollectionEntry<'researchInterests'>;
  researchWriting: CollectionEntry<'researchWriting'>;
  booksPublications: CollectionEntry<'booksPublications'>;
  honorsRecognition: CollectionEntry<'honorsRecognition'>;
  credentialsCertifications: CollectionEntry<'credentialsCertifications'>;
  photoAlbums: CollectionEntry<'photoAlbums'>;
  videos: CollectionEntry<'videos'>;
  newsUpdates: CollectionEntry<'newsUpdates'>;
  workshops: CollectionEntry<'workshops'>;
  communityInitiatives: CollectionEntry<'communityInitiatives'>;
}

export type ContentCollectionName = keyof CollectionMap;

interface CommonEntryData {
  title?: string;
  slug?: string;
  status?: string;
  featured?: boolean;
  order?: number;
  category?: string;
  tags?: string[];
  date?: Date;
  updatedDate?: Date;
  image?: string;
  imageAlt?: string;
  documentPath?: string;
}

type CommonEntry = { id: string; data: CommonEntryData };

/* ------------------------------------------------------------------
   Filtering and ordering utilities
------------------------------------------------------------------ */

/** True when the entry is visible on the public site. */
export function isPublished<T extends CommonEntry>(entry: T): boolean {
  return entry.data.status === 'published';
}

/** Stable slug: explicit frontmatter slug, or the entry file id. */
export function getEntrySlug<T extends CommonEntry>(entry: T): string {
  return entry.data.slug ?? entry.id;
}

export function hasEntries<T>(entries: readonly T[]): boolean {
  return entries.length > 0;
}

export function isEmpty<T>(entries: readonly T[]): boolean {
  return entries.length === 0;
}

export function getFeatured<T extends CommonEntry>(entries: readonly T[]): T[] {
  return entries.filter((entry) => entry.data.featured === true);
}

export function filterByCategory<T extends CommonEntry>(
  entries: readonly T[],
  category: string,
): T[] {
  return entries.filter((entry) => entry.data.category === category);
}

export function filterByTag<T extends CommonEntry>(entries: readonly T[], tag: string): T[] {
  const needle = tag.toLowerCase();
  return entries.filter((entry) =>
    (entry.data.tags ?? []).some((value) => value.toLowerCase() === needle),
  );
}

function timeValue(value: Date | undefined): number | null {
  if (!(value instanceof Date)) return null;
  const time = value.getTime();
  return Number.isNaN(time) ? null : time;
}

/** Sort by `order` (ascending, unset last), then by `date` (newest first), then title. */
export function sortByDisplayOrder<T extends CommonEntry>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => {
    const orderA = a.data.order ?? Number.POSITIVE_INFINITY;
    const orderB = b.data.order ?? Number.POSITIVE_INFINITY;
    if (orderA !== orderB) return orderA - orderB;

    const dateA = timeValue(a.data.date) ?? Number.NEGATIVE_INFINITY;
    const dateB = timeValue(b.data.date) ?? Number.NEGATIVE_INFINITY;
    if (dateA !== dateB) return dateB - dateA;

    return (a.data.title ?? '').localeCompare(b.data.title ?? '');
  });
}

/** Sort by `date` (newest first). Undated entries go last. */
export function sortByDateDesc<T extends CommonEntry>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => {
    const dateA = timeValue(a.data.date) ?? Number.NEGATIVE_INFINITY;
    const dateB = timeValue(b.data.date) ?? Number.NEGATIVE_INFINITY;
    if (dateA !== dateB) return dateB - dateA;
    return (a.data.title ?? '').localeCompare(b.data.title ?? '');
  });
}

/** Sort by `date` (oldest first). Undated entries go last. */
export function sortByDateAsc<T extends CommonEntry>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => {
    const dateA = timeValue(a.data.date) ?? Number.POSITIVE_INFINITY;
    const dateB = timeValue(b.data.date) ?? Number.POSITIVE_INFINITY;
    if (dateA !== dateB) return dateA - dateB;
    return (a.data.title ?? '').localeCompare(b.data.title ?? '');
  });
}

/* ------------------------------------------------------------------
   Safe links, images and documents
------------------------------------------------------------------ */

/**
 * Safe internal URL for an image or document: applies the deploy base once
 * and percent-encodes spaces and Unicode characters in file names.
 */
export function contentHref(path: string): string {
  return encodeURI(resolveHref(path));
}

/** Optional image with alt text. Returns null when no image is set. */
export function getOptionalImage<T extends CommonEntry>(
  entry: T,
): { src: string; alt: string } | null {
  const image = entry.data.image;
  if (!image) return null;
  return {
    src: contentHref(image),
    alt: entry.data.imageAlt ?? entry.data.title ?? '',
  };
}

/** Human-readable size of a file in public/, or null when missing. */
export function publicFileSizeLabel(path: string | null | undefined): string | null {
  if (!publicFileExists(path)) return null;
  try {
    const bytes = statSync(join(process.cwd(), 'public', (path as string).replace(/^\/+/, ''))).size;
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  } catch {
    return null;
  }
}

/** True when the file exists in the public folder of the project. */
export function publicFileExists(path: string | null | undefined): boolean {
  if (!path) return false;
  const clean = path.replace(/^\/+/, '');
  if (!clean) return false;
  return existsSync(join(process.cwd(), 'public', clean));
}

/** Absolute path inside public/, or null for empty or unsafe paths. */
function publicFilePath(path: string | null | undefined): string | null {
  if (!path) return null;
  const clean = path.replace(/^\/+/, '');
  if (!clean || clean.includes('\0')) return null;
  const publicRoot = resolve(process.cwd(), 'public');
  const fullPath = resolve(publicRoot, clean);
  if (fullPath === publicRoot || !fullPath.startsWith(`${publicRoot}${sep}`)) return null;
  return fullPath;
}

/** True when the path is an existing PDF file in public/ with a PDF header. */
export function publicFileIsPdf(path: string | null | undefined): boolean {
  const fullPath = publicFilePath(path);
  if (!fullPath || !/\.pdf$/i.test(fullPath)) return false;
  try {
    const fd = openSync(fullPath, 'r');
    try {
      const header = Buffer.alloc(5);
      return readSync(fd, header, 0, 5, 0) === 5 && header.toString('ascii') === '%PDF-';
    } finally {
      closeSync(fd);
    }
  } catch {
    return false;
  }
}

/**
 * Optional public document link. Returns null when no path is set
 * or the file is missing from public/.
 */
export function getOptionalDocument(path: string | null | undefined): string | null {
  if (!path || !publicFileExists(path)) return null;
  return contentHref(path);
}

/* ------------------------------------------------------------------
   Published entry queries
------------------------------------------------------------------ */

/* ------------------------------------------------------------------
   Media helpers
------------------------------------------------------------------ */

type MediaEntry = {
  id: string;
  data: {
    title?: string;
    slug?: string;
    coverImage?: string;
    albumTitle?: string;
    eventDate?: Date;
    date?: Date;
    images?: { src: string; alt: string; caption?: string }[];
  };
};

/** Cover image for a photo album: explicit cover, or the first gallery image. */
export function getAlbumCover(entry: MediaEntry): { src: string; alt: string } | null {
  const { coverImage, images = [], albumTitle, title } = entry.data;
  const first = images[0];
  const src = coverImage ?? first?.src;
  if (!src) return null;
  const matching = images.find((image) => image.src === src);
  return { src, alt: matching?.alt ?? first?.alt ?? `${albumTitle ?? title ?? 'Album'} cover` };
}

function mediaTime(data: { eventDate?: Date; date?: Date }): number {
  const value = data.eventDate ?? data.date;
  if (!(value instanceof Date)) return Number.NEGATIVE_INFINITY;
  const time = value.getTime();
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
}

/** Photo albums in reverse chronological order (eventDate, then date). */
export function sortAlbumsDesc<T extends { data: { eventDate?: Date; date?: Date; order?: number; title?: string; albumTitle?: string } }>(
  entries: readonly T[],
): T[] {
  return [...entries].sort((a, b) => {
    const diff = mediaTime(b.data) - mediaTime(a.data);
    if (diff !== 0) return diff;
    const orderA = a.data.order ?? Number.POSITIVE_INFINITY;
    const orderB = b.data.order ?? Number.POSITIVE_INFINITY;
    if (orderA !== orderB) return orderA - orderB;
    return (a.data.albumTitle ?? a.data.title ?? '').localeCompare(b.data.albumTitle ?? b.data.title ?? '');
  });
}

/** Videos in reverse chronological order (eventDate, then date). */
export function sortVideosDesc<T extends { data: { eventDate?: Date; date?: Date; order?: number; title?: string } }>(
  entries: readonly T[],
): T[] {
  return [...entries].sort((a, b) => {
    const diff = mediaTime(b.data) - mediaTime(a.data);
    if (diff !== 0) return diff;
    const orderA = a.data.order ?? Number.POSITIVE_INFINITY;
    const orderB = b.data.order ?? Number.POSITIVE_INFINITY;
    if (orderA !== orderB) return orderA - orderB;
    return (a.data.title ?? '').localeCompare(b.data.title ?? '');
  });
}

/** All published entries in a collection. Empty collections return []. */
export async function getPublishedEntries<K extends ContentCollectionName>(
  collection: K,
): Promise<CollectionMap[K][]> {
  const entries = (await getCollection(collection)) as unknown as CollectionMap[K][];
  return entries.filter(isPublished);
}

/** Published entries ordered by `order`, then `date`. */
export async function getOrderedPublished<K extends ContentCollectionName>(
  collection: K,
): Promise<CollectionMap[K][]> {
  return sortByDisplayOrder(await getPublishedEntries(collection));
}

/** Published entries grouped by category value. */
export function groupByCategory<T extends CommonEntry>(
  entries: readonly T[],
): Record<string, T[]> {
  const groups: Record<string, T[]> = {};
  for (const entry of entries) {
    const key = entry.data.category ?? 'uncategorized';
    const group = groups[key] ?? [];
    group.push(entry);
    groups[key] = group;
  }
  return groups;
}

/* ------------------------------------------------------------------
   Singleton content getters
------------------------------------------------------------------ */

export async function getSiteSettings(): Promise<CollectionEntry<'siteSettings'>['data'] | null> {
  const entry = await getEntry('siteSettings', 'site');
  return entry?.data ?? null;
}

export async function getProfile(): Promise<CollectionEntry<'profile'>['data'] | null> {
  const entry = await getEntry('profile', 'profile');
  return entry?.data ?? null;
}

export async function getHomepage(): Promise<CollectionEntry<'homepage'>['data'] | null> {
  const entry = await getEntry('homepage', 'homepage');
  return entry?.data ?? null;
}

export async function getAbout(): Promise<CollectionEntry<'about'>['data'] | null> {
  const entry = await getEntry('about', 'about');
  return entry?.data ?? null;
}

export async function getImpactStatistics(): Promise<
  CollectionEntry<'impactStatistics'>['data'] | null
> {
  const entry = await getEntry('impactStatistics', 'impactStatistics');
  return entry?.data ?? null;
}

export interface PublicImpactMetric {
  id: string;
  value: string;
  label: string;
  note?: string;
}

/**
 * Public impact metrics. Returns only metrics that are visible and owner-verified,
 * optionally filtered to one page or group, sorted by display order.
 * Legacy homepage impactMetrics are intentionally ignored so they cannot bypass
 * visibility or verification controls.
 */
export async function getPublicImpactMetrics(group?: string): Promise<PublicImpactMetric[]> {
  const data = await getImpactStatistics();
  const metrics = data?.metrics ?? [];
  return metrics
    .filter((metric) => metric.visible === true && metric.verificationStatus === 'verified')
    .filter((metric) => !group || (metric.groups ?? []).includes(group))
    .sort((a, b) => (a.order ?? Number.POSITIVE_INFINITY) - (b.order ?? Number.POSITIVE_INFINITY))
    .map((metric) => ({
      id: metric.id,
      value: metric.value,
      label: metric.label,
      note: metric.note?.trim() || undefined,
    }));
}

export async function getCvSettings(): Promise<CollectionEntry<'cvSettings'>['data'] | null> {
  const entry = await getEntry('cvSettings', 'cv');
  return entry?.data ?? null;
}

export async function getPublicContact(): Promise<CollectionEntry<'contactInfo'>['data'] | null> {
  const entry = await getEntry('contactInfo', 'contact');
  return entry?.data ?? null;
}

export async function getAmaContent(): Promise<CollectionEntry<'ama'>['data'] | null> {
  const entry = await getEntry('ama', 'ama');
  return entry?.data ?? null;
}

export async function getTeacherProfessionalDevelopment(): Promise<
  CollectionEntry<'teacherProfessionalDevelopment'>['data'] | null
> {
  const entry = await getEntry('teacherProfessionalDevelopment', 'teacherProfessionalDevelopment');
  return entry?.data ?? null;
}

export async function getUomMamXanh(): Promise<CollectionEntry<'uomMamXanh'>['data'] | null> {
  const entry = await getEntry('uomMamXanh', 'uomMamXanh');
  return entry?.data ?? null;
}

/** Keep only plain https links for public video links. */
export function getSafeVideoLinks(links: readonly string[]): string[] {
  return links
    .map((link) => link.trim())
    .filter((link) => /^https:\/\//i.test(link));
}

/* ------------------------------------------------------------------
   CV document
------------------------------------------------------------------ */

/** Stable public address for the Academic CV PDF. */
export const ACADEMIC_CV_PUBLIC_PATH = '/documents/academic-cv.pdf';

/**
 * CV download link. Returns null when the CV is hidden, no PDF is configured,
 * or the selected file is missing or is not a valid PDF in public/.
 */
export async function getCvDocumentLink(): Promise<{
  href: string;
  documentTitle: string;
  updatedDate: Date | null;
} | null> {
  const cv = await getCvSettings();
  if (!cv || cv.visibility === 'hidden' || !publicFileIsPdf(cv.pdfPath)) return null;
  return {
    href: contentHref(ACADEMIC_CV_PUBLIC_PATH),
    documentTitle: cv.documentTitle,
    updatedDate: cv.updatedDate instanceof Date ? cv.updatedDate : null,
  };
}

/** Read the selected CV PDF for the build-time stable public alias. */
export async function getCvPdfFile(): Promise<{ data: Buffer; sourcePath: string } | null> {
  const cv = await getCvSettings();
  if (!cv || cv.visibility === 'hidden' || !publicFileIsPdf(cv.pdfPath)) return null;
  const fullPath = publicFilePath(cv.pdfPath);
  if (!fullPath) return null;
  try {
    return { data: readFileSync(fullPath), sourcePath: cv.pdfPath as string };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------
   Verified contact links
------------------------------------------------------------------ */

export interface VerifiedContactLink {
  label: string;
  href: string;
  kind: 'email' | 'profile';
}

/** Contact links that have real, verified values. Never returns placeholders. */
export async function getVerifiedContactLinks(): Promise<VerifiedContactLink[]> {
  const contact = await getPublicContact();
  if (!contact) return [];

  const links: VerifiedContactLink[] = [];

  if (contact.email) {
    links.push({ label: contact.email, href: `mailto:${contact.email}`, kind: 'email' });
  }
  for (const profileLink of contact.profiles) {
    if (profileLink.verified) {
      links.push({ label: profileLink.label, href: profileLink.url, kind: 'profile' });
    }
  }

  return links;
}

/* ------------------------------------------------------------------
   Content availability (drives navigation visibility)
------------------------------------------------------------------ */

const contentKeys: ContentKey[] = [
  'education',
  'professionalExperience',
  'leadershipImpact',
  'researchInterests',
  'researchWriting',
  'booksPublications',
  'honorsRecognition',
  'credentialsCertifications',
  'photoAlbums',
  'videos',
  'newsUpdates',
];

let availabilityPromise: Promise<ContentAvailability> | null = null;

async function computeAvailability(): Promise<ContentAvailability> {
  const availability: ContentAvailability = {};

  await Promise.all(
    contentKeys.map(async (key) => {
      const entries = await getPublishedEntries(key as ContentCollectionName);
      availability[key] = entries.length > 0;
    }),
  );

  availability.media = Boolean(
    availability.photoAlbums || availability.videos || availability.newsUpdates,
  );
  availability.cvDocument = (await getCvDocumentLink()) !== null;

  const [ama, teacherDevelopment, communityOutreach] = await Promise.all([
    getAmaContent(),
    getTeacherProfessionalDevelopment(),
    getUomMamXanh(),
  ]);
  availability.ama = ama !== null;
  availability.teacherProfessionalDevelopment = teacherDevelopment !== null;
  availability.communityEngagement = communityOutreach !== null;

  return availability;
}

/** Which content sections currently have published, available material. */
export function getContentAvailability(): Promise<ContentAvailability> {
  availabilityPromise ??= computeAvailability();
  return availabilityPromise;
}
