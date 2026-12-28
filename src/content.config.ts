import { defineCollection, z } from 'astro:content';
import { glob, file } from 'astro/loaders';

/* ------------------------------------------------------------------
   Shared field groups
------------------------------------------------------------------ */

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Common fields for all Markdown entries.
 * `status` controls CMS publication visibility only.
 * It is not a privacy feature: never store confidential material here.
 */
const commonFields = {
  title: z.string().min(1),
  /** Optional stable slug override. Defaults to the entry file id. */
  slug: z.string().regex(slugPattern, 'Use lowercase letters, numbers, and hyphens.').optional(),
  description: z.string().optional(),
  status: z.enum(['draft', 'published']).default('draft'),
  featured: z.boolean().default(false),
  order: z.number().int().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).default([]),
  date: z.coerce.date().optional(),
  updatedDate: z.coerce.date().optional(),
  image: z.string().optional(),
  imageAlt: z.string().optional(),
  externalUrl: z.url().optional(),
  documentPath: z.string().optional(),
};

/* ------------------------------------------------------------------
   Entry collections (Markdown + YAML frontmatter)
------------------------------------------------------------------ */

const education = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/education' }),
  schema: z.object({
    ...commonFields,
    institution: z.string().min(1),
    program: z.string().min(1),
    fieldOfStudy: z.string().min(1),
    startDate: z.string().min(1),
    endDate: z.string().optional(),
    academicStatus: z.enum(['completed', 'in-progress', 'not-completed']),
    location: z.string().optional(),
    gpa: z.union([z.string(), z.number()]).optional(),
    achievements: z.array(z.string()).default([]),
    thesis: z
      .object({
        title: z.string().optional(),
        description: z.string().optional(),
        year: z.number().int().optional(),
      })
      .nullish(),
  }),
});

const professionalExperience = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/professional-experience' }),
  schema: z.object({
    ...commonFields,
    organization: z.string().min(1),
    role: z.string().min(1),
    location: z.string().optional(),
    startDate: z.string().min(1),
    endDate: z.string().optional(),
    responsibilities: z.array(z.string()).default([]),
    contributions: z.array(z.string()).default([]),
    achievements: z.array(z.string()).optional(),
  }),
});

const leadershipImpact = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/leadership-impact' }),
  schema: z.object({
    ...commonFields,
    organization: z.string().optional(),
    role: z.string().optional(),
    location: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    highlights: z.array(z.string()).default([]),
    metrics: z
      .array(
        z.object({
          value: z.string().min(1),
          label: z.string().min(1),
          note: z.string().optional(),
        }),
      )
      .default([]),
    gallery: z
      .array(
        z.object({
          src: z.string().min(1),
          alt: z.string().min(1),
          caption: z.string().optional(),
        }),
      )
      .default([]),
  }),
});

const researchInterests = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/research-interests' }),
  schema: z.object({
    ...commonFields,
  }),
});

const contentTypes = [
  'thesis',
  'course-paper',
  'methodological-reflection',
  'working-paper',
  'research-article',
  'book',
] as const;

const scholarlyStatuses = [
  'published',
  'forthcoming',
  'under-review',
  'in-preparation',
  'working-paper',
  'unpublished',
] as const;

const researchWriting = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/research-writing' }),
  schema: z.object({
    ...commonFields,
    author: z.string().min(1),
    year: z.number().int().optional(),
    contentType: z.enum(contentTypes),
    /** Scholarly publication status. Separate from CMS `status`. */
    scholarlyStatus: z.enum(scholarlyStatuses),
    abstract: z.string().min(1),
    keywords: z.array(z.string()).default([]),
    pdfPath: z.string().optional(),
    doi: z.string().optional(),
    externalSource: z.url().optional(),
  }),
});

const booksPublications = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/books-publications' }),
  schema: z.object({
    ...commonFields,
    publicationType: z
      .enum(['book', 'edited-volume', 'book-chapter', 'other'])
      .default('book'),
    authors: z.array(z.string()).default([]),
    year: z.number().int().optional(),
    publisher: z.string().optional(),
    isbn: z.string().optional(),
    doi: z.string().optional(),
    pdfPath: z.string().optional(),
    externalSource: z.url().optional(),
  }),
});

const honorsRecognition = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/honors-recognition' }),
  schema: z.object({
    ...commonFields,
    issuer: z.string().optional(),
  }),
});

const photoAlbums = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/photo-albums' }),
  schema: z.object({
    ...commonFields,
    albumTitle: z.string().optional(),
    coverImage: z.string().optional(),
    eventDate: z.coerce.date().optional(),
    location: z.string().optional(),
    professionalRole: z.string().optional(),
    images: z
      .array(
        z.object({
          src: z.string().min(1),
          alt: z.string().min(1),
          caption: z.string().optional(),
        }),
      )
      .default([]),
  }),
});

const supportedVideoHosts = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'vimeo.com',
  'www.vimeo.com',
  'player.vimeo.com',
]);

function isSupportedVideoUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && supportedVideoHosts.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

const videos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/videos' }),
  schema: z.object({
    ...commonFields,
    thumbnail: z.string().optional(),
    videoUrl: z.url().refine(isSupportedVideoUrl, {
      message: 'Use an HTTPS YouTube or Vimeo video URL.',
    }),
    eventDate: z.coerce.date().optional(),
  }),
});

const newsUpdates = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news-updates' }),
  schema: z.object({
    ...commonFields,
  }),
});

/* ------------------------------------------------------------------
   Singleton content (YAML in src/data/, one wrapper key per file)
------------------------------------------------------------------ */

const roleList = z.array(z.string()).default([]);

const siteSettings = defineCollection({
  loader: file('src/data/site-settings.yaml'),
  schema: z.object({
    brand: z.string().min(1),
    academicName: z.string().min(1),
    monogram: z.string().min(1),
    identity: z.string().min(1),
    roles: roleList,
    tagline: z.string().min(1),
    description: z.string().min(1),
    language: z.string().default('en'),
  }),
});

const profile = defineCollection({
  loader: file('src/data/profile.yaml'),
  schema: z.object({
    brand: z.string().min(1),
    name: z.string().min(1),
    academicName: z.string().min(1),
    monogram: z.string().min(1),
    roles: roleList,
    tagline: z.string().min(1),
    location: z.string().nullable().optional(),
    biography: z.string().optional(),
  }),
});

const homepage = defineCollection({
  loader: file('src/data/homepage.yaml'),
  schema: z.object({
    eyebrow: z.string().min(1),
    heading: z.string().min(1),
    subheading: z.string().min(1),
    identity: z.string().min(1),
    tagline: z.string().min(1),
    intro: z.string().optional(),
    portraitImage: z.string().nullable().optional(),
    portraitAlt: z.string().nullable().optional(),
    impactMetrics: z
      .array(
        z.object({
          value: z.string().min(1),
          label: z.string().min(1),
          note: z.string().optional(),
        }),
      )
      .default([]),
    primaryCta: z
      .object({ label: z.string().min(1), path: z.string().min(1) })
      .optional(),
    secondaryCta: z
      .object({ label: z.string().min(1), path: z.string().min(1) })
      .optional(),
  }),
});

const aboutChapter = z.object({
  eyebrow: z.string().optional(),
  title: z.string().optional(),
  paragraphs: z.array(z.string()).default([]),
  image: z.string().optional(),
  imageAlt: z.string().optional(),
  imageCaption: z.string().optional(),
  imageLabel: z.string().optional(),
});

const about = defineCollection({
  loader: file('src/data/about.yaml'),
  schema: z.object({
    eyebrow: z.string().optional(),
    headline: z.string().optional(),
    paragraphs: z.array(z.string()).default([]),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    biography: aboutChapter.optional(),
    journey: aboutChapter
      .extend({
        milestones: z
          .array(
            z.object({
              label: z.string().optional(),
              title: z.string().min(1),
              description: z.string().optional(),
            }),
          )
          .default([]),
      })
      .optional(),
    researchTransition: z
      .object({
        eyebrow: z.string().optional(),
        title: z.string().optional(),
        paragraphs: z.array(z.string()).default([]),
        ctaLabel: z.string().optional(),
      })
      .optional(),
    philosophy: z
      .object({
        eyebrow: z.string().optional(),
        title: z.string().optional(),
        pillars: z
          .array(
            z.object({
              label: z.string().optional(),
              title: z.string().min(1),
              description: z.string().optional(),
            }),
          )
          .default([]),
      })
      .optional(),
  }),
});

const cvSettings = defineCollection({
  loader: file('src/data/cv.yaml'),
  schema: z.object({
    documentTitle: z.string().min(1),
    pdfPath: z.string().nullable().optional(),
    updatedDate: z.coerce.date().nullable().optional(),
  }),
});

const contactInfo = defineCollection({
  loader: file('src/data/contact.yaml'),
  schema: z.object({
    email: z.email().nullable().optional(),
    phone: z.string().nullable().optional(),
    location: z.string().nullable().optional(),
    profiles: z
      .array(
        z.object({
          label: z.string().min(1),
          url: z.url(),
          verified: z.boolean().default(false),
        }),
      )
      .default([]),
  }),
});

export const collections = {
  education,
  professionalExperience,
  leadershipImpact,
  researchInterests,
  researchWriting,
  booksPublications,
  honorsRecognition,
  photoAlbums,
  videos,
  newsUpdates,
  siteSettings,
  profile,
  homepage,
  about,
  cvSettings,
  contactInfo,
};
