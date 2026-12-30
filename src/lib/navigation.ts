/**
 * Central site configuration: identity, navigation, and base-path helpers.
 * Publish an entry only when its page exists. Hidden entries never render a link.
 * Content-driven availability is applied through `requires` keys (see src/lib/content.ts).
 *
 * Identity and contact values now live in src/data/*.yaml (content collections).
 */

export const site = {
  name: 'AMY NGUYEN',
  academicName: 'Thi Tra My Nguyen',
  monogram: 'AN',
  tagline: 'Education. Leadership. Research. Impact.',
  description:
    'Amy Nguyen (Thi Tra My Nguyen) — Academic & Professional Portfolio. Education. Leadership. Research. Impact.',
} as const;

/** Content sections that can gate navigation visibility. */
export type ContentKey =
  | 'education'
  | 'professionalExperience'
  | 'leadershipImpact'
  | 'researchInterests'
  | 'researchWriting'
  | 'booksPublications'
  | 'honorsRecognition'
  | 'credentialsCertifications'
  | 'photoAlbums'
  | 'videos'
  | 'newsUpdates'
  | 'media'
  | 'cvDocument'
  | 'ama'
  | 'teacherProfessionalDevelopment'
  | 'communityEngagement';

export type ContentAvailability = Partial<Record<ContentKey, boolean>>;

export interface NavRoute {
  id: string;
  label: string;
  /** Router path without the deploy base (for example "/about/"). */
  path: string;
  /** Set to true only when the page is implemented. */
  published: boolean;
}

export interface NavChild extends NavRoute {
  /** Optional content section that must have published entries. */
  requires?: ContentKey;
  /** Extra child route prefixes that keep this item active (for example detail pages). */
  matchPaths?: string[];
}

export interface NavItem extends NavRoute {
  /** Optional content section that must have published entries. */
  requires?: ContentKey;
  /** Extra route prefixes that keep this item active (for nested routes outside its path). */
  matchPaths?: string[];
  children?: NavChild[];
}

/**
 * Primary navigation.
 * Only Home exists today. Flip `published` to true as each page is built.
 */
export const navigation: NavItem[] = [
  { id: 'home', label: 'Home', path: '/', published: true },
  {
    id: 'about',
    label: 'About',
    path: '/about/',
    published: true,
    children: [
      { id: 'biography', label: 'Biography', path: '/about/', published: true },
      { id: 'education', label: 'Education', path: '/education/', published: true, requires: 'education' },
    ],
  },
  {
    id: 'research',
    label: 'Research',
    path: '/research/',
    published: false,
    children: [
      { id: 'research-interests', label: 'Research Interests', path: '/research/interests/', published: true, requires: 'researchInterests' },
      { id: 'research-writing', label: 'Research & Writing', path: '/research/writing/', published: true, requires: 'researchWriting' },
      { id: 'books-publications', label: 'Books & Publications', path: '/research/publications/', published: true, requires: 'booksPublications' },
    ],
  },
  {
    id: 'experience',
    label: 'Experience',
    path: '/experience/',
    published: true,
    requires: 'professionalExperience',
    matchPaths: ['/professional-experience/', '/teacher-professional-development/', '/community-engagement/'],
    children: [
      { id: 'professional-experience', label: 'Professional Experience', path: '/experience/', published: true, requires: 'professionalExperience' },
      { id: 'ama', label: 'AMA', path: '/professional-experience/ama/', published: true, requires: 'ama' },
      { id: 'teacher-professional-development', label: 'Teacher Professional Development', path: '/teacher-professional-development/', published: true, requires: 'teacherProfessionalDevelopment', matchPaths: ['/teacher-professional-development/workshops/'] },
      { id: 'leadership-impact', label: 'Leadership & Impact', path: '/experience/leadership/', published: true, requires: 'leadershipImpact' },
      { id: 'community-engagement', label: 'Community Engagement', path: '/community-engagement/uom-mam-xanh/', published: true, requires: 'communityEngagement' },
      { id: 'honors-recognition', label: 'Honors & Recognition', path: '/experience/honors/', published: true, requires: 'honorsRecognition' },
      { id: 'credentials-certifications', label: 'Credentials & Certifications', path: '/experience/credentials/', published: true, requires: 'credentialsCertifications' },
    ],
  },
  {
    id: 'media',
    label: 'Media',
    path: '/media/',
    published: true,
    requires: 'media',
    children: [
      { id: 'photo-albums', label: 'Photo Albums', path: '/media/', published: true, requires: 'photoAlbums' },
      { id: 'videos', label: 'Videos', path: '/media/videos/', published: true, requires: 'videos' },
      { id: 'news-updates', label: 'News & Updates', path: '/media/news/', published: true, requires: 'newsUpdates' },
    ],
  },
  { id: 'cv', label: 'CV', path: '/cv/', published: true, requires: 'cvDocument' },
  { id: 'contact', label: 'Contact', path: '/contact/', published: true },
];

/* ------------------------------------------------------------------
   Base-path helpers (GitHub Pages safe)
------------------------------------------------------------------ */

const BASE = import.meta.env.BASE_URL || '/';

function basePrefix(): string {
  return BASE.endsWith('/') ? BASE.slice(0, -1) : BASE;
}

/** Prefix an internal path with the deploy base. External URLs pass through. */
export function withBase(path: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) return path;
  const base = basePrefix();
  const clean = path.startsWith('/') ? path : `/${path}`;
  // Already prefixed with the deploy base: do not add it a second time.
  if (base && (clean === base || clean.startsWith(`${base}/`))) return clean;
  return `${base}${clean}` || '/';
}

/** Resolve any href (internal paths get the base prefix). */
export function resolveHref(path: string): string {
  return withBase(path);
}

/** Remove the deploy base from a pathname. */
function stripBase(pathname: string): string {
  const base = basePrefix();
  if (!base) return pathname;
  if (pathname === base) return '/';
  if (pathname.startsWith(`${base}/`)) return pathname.slice(base.length);
  return pathname;
}

/** Normalize to a leading and trailing slash form ("/about/"). */
export function normalizePath(path: string): string {
  let clean = path.split(/[?#]/)[0] ?? '/';
  if (!clean.startsWith('/')) clean = `/${clean}`;
  if (!clean.endsWith('/')) clean = `${clean}/`;
  return clean;
}

function stripExtension(path: string): string {
  return path.replace(/\/index\.html$/i, '/');
}

export function getCurrentPath(pathname: string): string {
  return normalizePath(stripExtension(stripBase(pathname)));
}

function isRouteActive(currentPath: string, targetPath: string): boolean {
  if (targetPath === '/') return currentPath === '/';
  return currentPath === targetPath || currentPath.startsWith(targetPath);
}

function isAvailable(
  route: { requires?: ContentKey },
  availability?: ContentAvailability,
): boolean {
  if (!route.requires || !availability) return true;
  return availability[route.requires] !== false;
}

/* ------------------------------------------------------------------
   Resolved navigation
------------------------------------------------------------------ */

export interface ResolvedNavChild {
  id: string;
  label: string;
  path: string;
  href: string;
  active: boolean;
}

export interface ResolvedNavItem {
  id: string;
  label: string;
  path: string;
  href: string | null;
  published: boolean;
  active: boolean;
  children: ResolvedNavChild[];
}

/**
 * Return visible navigation entries with resolved hrefs and active state.
 * Unpublished entries, unavailable content sections, and empty groups are removed.
 * `availability` is optional: without it, availability gating is skipped.
 */
export function getNavigation(
  pathname: string,
  availability?: ContentAvailability,
): ResolvedNavItem[] {
  const currentPath = getCurrentPath(pathname);

  return navigation.flatMap((item) => {
    const children: ResolvedNavChild[] = (item.children ?? [])
      .filter((child) => child.published && isAvailable(child, availability))
      .map((child) => ({
        id: child.id,
        label: child.label,
        path: child.path,
        href: resolveHref(child.path),
        active:
          child.path === currentPath ||
          (child.matchPaths ?? []).some((prefix) => isRouteActive(currentPath, prefix)),
      }));

    const itemVisible = item.published && isAvailable(item, availability);

    if (!itemVisible && children.length === 0) return [];

    const itemActive =
      itemVisible &&
      (isRouteActive(currentPath, item.path) ||
        (item.matchPaths ?? []).some((prefix) => isRouteActive(currentPath, prefix)));

    return [
      {
        id: item.id,
        label: item.label,
        path: item.path,
        href: itemVisible ? resolveHref(item.path) : null,
        published: itemVisible,
        active: itemActive || children.some((child) => child.active),
        children,
      },
    ];
  });
}

/** Top-level published links for the footer. */
export function getFooterLinks(
  pathname: string,
  availability?: ContentAvailability,
): ResolvedNavItem[] {
  return getNavigation(pathname, availability).filter((item) => item.href !== null);
}

/** True when a configured route exists and is published. */
export function isRoutePublished(path: string): boolean {
  const target = normalizePath(path);
  const routes = navigation.flatMap((item) => [item, ...(item.children ?? [])]);
  return routes.some((route) => route.published && normalizePath(route.path) === target);
}

/** True when a route is published and its required content section is available. */
export function isRouteAvailable(
  path: string,
  availability?: ContentAvailability,
): boolean {
  const target = normalizePath(path);
  const routes = navigation.flatMap((item) => [item, ...(item.children ?? [])]);
  const route = routes.find((item) => normalizePath(item.path) === target);
  if (!route || !route.published) return false;
  return isAvailable(route, availability);
}

/** Resolved Contact page href, or null when the page is unpublished. */
export function getContactPageHref(): string | null {
  const contactItem = navigation.find((item) => item.id === 'contact');
  if (!contactItem?.published) return null;
  return resolveHref(contactItem.path);
}
