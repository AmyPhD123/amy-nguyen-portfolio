import { defineCollection, z } from 'astro:content';
import { glob, file } from 'astro/loaders';

/* ------------------------------------------------------------------
   Shared field groups
------------------------------------------------------------------ */

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Treat empty or whitespace-only CMS strings like an unset optional field. */
const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());
const optionalEmail = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
  z.email().nullable().optional(),
);
const optionalNullableDate = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
  z.coerce.date().nullable().optional(),
);

/** Optional text: missing, null, and blank values become undefined. */
const optionalText = z.preprocess(
  (value) =>
    value === null || value === undefined || (typeof value === 'string' && value.trim() === '')
      ? undefined
      : value,
  z.string().optional(),
);

/** Optional count: accepts a number or text; missing, null, and blank become undefined. */
const optionalCount = z.preprocess(
  (value) =>
    value === null || value === undefined || (typeof value === 'string' && value.trim() === '')
      ? undefined
      : value,
  z.union([z.number(), z.string()]).optional(),
);

/** List of non-empty strings; missing and null become an empty list. */
const stringList = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return [];
    if (!Array.isArray(value)) return value;
    return value.filter((item): item is string => typeof item === 'string' && item.trim() !== '');
  },
  z.array(z.string()).default([]),
);

const galleryItem = z.object({
  src: z.string().min(1),
  alt: z.string().min(1),
  caption: optionalText,
});

const galleryList = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return [];
    if (!Array.isArray(value)) return value;
    return value.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as { src?: unknown }).src === 'string' &&
        (item as { src: string }).src.trim() !== '' &&
        typeof (item as { alt?: unknown }).alt === 'string' &&
        (item as { alt: string }).alt.trim() !== '',
    );
  },
  z.array(galleryItem).default([]),
);

const materialItem = z.object({
  title: z.string().min(1),
  path: z.string().min(1),
});

const materialList = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return [];
    if (!Array.isArray(value)) return value;
    return value.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as { title?: unknown }).title === 'string' &&
        (item as { title: string }).title.trim() !== '' &&
        typeof (item as { path?: unknown }).path === 'string' &&
        (item as { path: string }).path.trim() !== '',
    );
  },
  z.array(materialItem).default([]),
);

/**
 * Supporting documents. Only rows with a file path and the explicit public
 * sharing acknowledgement render on the public site.
 */
const attachmentItem = z.object({
  title: z.string().min(1),
  path: z.string().min(1),
  description: optionalText,
  publicAcknowledged: z.literal('yes'),
});

const attachmentList = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return [];
    if (!Array.isArray(value)) return value;
    return value.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as { title?: unknown }).title === 'string' &&
        (item as { title: string }).title.trim() !== '' &&
        typeof (item as { path?: unknown }).path === 'string' &&
        (item as { path: string }).path.trim() !== '' &&
        (item as { publicAcknowledged?: unknown }).publicAcknowledged === 'yes',
    );
  },
  z.array(attachmentItem).default([]),
);

const partnerItem = z.object({
  name: z.string().min(1),
  description: optionalText,
  location: optionalText,
});

const partnerList = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return [];
    if (!Array.isArray(value)) return value;
    return value.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as { name?: unknown }).name === 'string' &&
        (item as { name: string }).name.trim() !== '',
    );
  },
  z.array(partnerItem).default([]),
);

/** Optional editable text section with a title and paragraphs. */
const pageSection = z
  .object({
    title: optionalText,
    paragraphs: stringList,
  })
  .nullable()
  .optional();

/** Optional expertise section; categories stay empty until the owner confirms them. */
const expertiseSection = z
  .object({
    title: optionalText,
    paragraphs: stringList,
    categories: stringList,
  })
  .nullable()
  .optional();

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
  externalUrl: optionalUrl,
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
    attachments: attachmentList,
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
    /** Mark the entry that supplies employment facts for the AMA case study. */
    caseStudy: z.preprocess(
      (value) => (value === null || value === undefined || value === '' ? 'none' : value),
      z.enum(['none', 'ama']),
    ),
    gallery: galleryList,
    videoLinks: stringList,
    attachments: attachmentList,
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
  'policy-analysis',
  'methodological-reflection',
  'working-paper',
  'research-article',
  'book',
  'other',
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
    externalSource: optionalUrl,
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
    externalSource: optionalUrl,
  }),
});

const honorsRecognition = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/honors-recognition' }),
  schema: z.object({
    ...commonFields,
    issuer: z.string().optional(),
  }),
});

const credentialsCertifications = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/credentials-certifications' }),
  schema: z.object({
    ...commonFields,
    issuer: z.string().min(1),
    credentialType: z
      .enum(['certification', 'license', 'credential', 'other'])
      .default('certification'),
    credentialId: optionalText,
    issueDate: optionalNullableDate,
    expiryDate: optionalNullableDate,
    verificationUrl: optionalUrl,
    attachments: attachmentList,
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

const youtubeIdPattern = /^[A-Za-z0-9_-]{11}$/;

/**
 * HTTPS YouTube and Vimeo video URLs. Keep in sync with the videoUrl pattern
 * in public/admin/config.yml (watch, youtu.be, Shorts, Vimeo, and player URLs).
 */
function isSupportedVideoUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').replace(/\/$/, '');
      return youtubeIdPattern.test(id);
    }

    if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        return youtubeIdPattern.test(parsed.searchParams.get('v') ?? '');
      }
      const match = parsed.pathname.match(/^\/shorts\/([^/]+)\/?$/);
      return Boolean(match && youtubeIdPattern.test(match[1]));
    }

    if (host === 'vimeo.com' || host === 'www.vimeo.com') {
      return /^\/[0-9]+(?:\/[A-Za-z0-9]+)?\/?$/.test(parsed.pathname);
    }

    if (host === 'player.vimeo.com') {
      return /^\/video\/[0-9]+\/?$/.test(parsed.pathname);
    }

    return false;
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

const workshops = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/workshops' }),
  schema: z.object({
    ...commonFields,
    eventDate: optionalNullableDate,
    yearLabel: optionalText,
    provinceCity: optionalText,
    venueFormat: optionalText,
    organizingInstitution: optionalText,
    partnerInstitutions: stringList,
    targetAudience: optionalText,
    participantCount: optionalCount,
    participantCountType: z.preprocess(
      (value) =>
        value === null || value === undefined || (typeof value === 'string' && value.trim() === '')
          ? undefined
          : value,
      z.enum(['estimated', 'registered', 'actual']).nullable().optional(),
    ),
    role: optionalText,
    duration: optionalText,
    topics: stringList,
    keyHighlights: stringList,
    gallery: galleryList,
    videoLinks: stringList,
    materials: materialList,
  }),
});

const communityInitiatives = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/community-initiatives' }),
  schema: z.object({
    ...commonFields,
    eventDate: optionalNullableDate,
    yearLabel: optionalText,
    location: optionalText,
    communityServed: optionalText,
    objectives: stringList,
    activities: stringList,
    beneficiaryCount: optionalCount,
    volunteerCount: optionalCount,
    countType: z.preprocess(
      (value) =>
        value === null || value === undefined || (typeof value === 'string' && value.trim() === '')
          ? undefined
          : value,
      z.enum(['estimated', 'actual']).nullable().optional(),
    ),
    countNote: optionalText,
    partners: stringList,
    outcomes: stringList,
    gallery: galleryList,
    videoLinks: stringList,
    documents: materialList,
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
    /** Homepage-only concise introduction. Kept separate from the About page. */
    introduction: z
      .object({
        eyebrow: z.string().optional(),
        title: z.string().optional(),
        paragraphs: z.array(z.string()).default([]),
      })
      .nullish(),
    portraitImage: z.string().nullable().optional(),
    portraitAlt: z.string().nullable().optional(),
    /**
     * Legacy field. Metrics moved to the shared impact-statistics singleton.
     * Accepted for backward compatibility only; never rendered on the public site.
     */
    impactMetrics: z
      .array(
        z.object({
          value: z.string().min(1),
          label: z.string().min(1),
          note: z.string().optional(),
        }),
      )
      .optional(),
    primaryCta: z
      .object({ label: z.string().min(1), path: z.string().min(1) })
      .nullish(),
    secondaryCta: z
      .object({ label: z.string().min(1), path: z.string().min(1) })
      .nullish(),
  }),
});

const impactMetric = z.object({
  /** Stable metric identifier, for example years-in-education. */
  id: z.string().regex(slugPattern, 'Use lowercase letters, numbers, and hyphens.'),
  /** Display value kept as text so values such as 20+, ~3,000, or 120–150 stay intact. */
  value: z.string().min(1),
  label: z.string().min(1),
  note: z.string().nullable().optional(),
  period: z.string().nullable().optional(),
  /** Only verified metrics can appear on the public website. */
  verificationStatus: z.enum(['verified', 'unverified']).default('unverified'),
  visible: z.boolean().default(false),
  order: z.number().int().optional(),
  groups: z.array(z.string()).nullable().optional(),
});

const impactStatistics = defineCollection({
  loader: file('src/data/impact-statistics.yaml'),
  schema: z.object({
    metrics: z.array(impactMetric).default([]),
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
    biography: aboutChapter.nullish(),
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
      .nullish(),
    researchTransition: z
      .object({
        eyebrow: z.string().optional(),
        title: z.string().optional(),
        paragraphs: z.array(z.string()).default([]),
        ctaLabel: z.string().optional(),
      })
      .nullish(),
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
      .nullish(),
  }),
});

const cvSettings = defineCollection({
  loader: file('src/data/cv.yaml'),
  schema: z.object({
    documentTitle: z.string().min(1),
    pdfPath: z.string().nullable().optional(),
    updatedDate: optionalNullableDate,
  }),
});

const contactInfo = defineCollection({
  loader: file('src/data/contact.yaml'),
  schema: z.object({
    email: optionalEmail,
    profiles: z.preprocess(
      (value) => {
        if (value === undefined || value === null) return [];
        if (!Array.isArray(value)) return value;
        return value.filter(
          (item) =>
            item &&
            typeof item === 'object' &&
            typeof (item as { label?: unknown }).label === 'string' &&
            (item as { label: string }).label.trim() !== '' &&
            typeof (item as { url?: unknown }).url === 'string' &&
            (item as { url: string }).url.trim() !== '',
        );
      },
      z
        .array(
          z.object({
            label: z.string().min(1),
            url: z.url(),
            verified: z.boolean().default(false),
          }),
        )
        .default([]),
    ),
  }),
});

const ama = defineCollection({
  loader: file('src/data/ama.yaml'),
  schema: z.object({
    eyebrow: optionalText,
    title: z.string().min(1),
    introHeading: optionalText,
    introParagraphs: stringList,
    institutionalProfile: pageSection,
    leadershipManagement: pageSection,
    academicQuality: pageSection,
    peopleCulture: pageSection,
    institutionalDevelopment: pageSection,
    serviceExcellence: pageSection,
    communityEngagement: pageSection,
    selectedInitiatives: stringList,
    achievements: stringList,
    reflections: pageSection,
  }),
});

const teacherProfessionalDevelopment = defineCollection({
  loader: file('src/data/teacher-professional-development.yaml'),
  schema: z.object({
    eyebrow: optionalText,
    title: z.string().min(1),
    heading: optionalText,
    overview: pageSection,
    professionalImpact: pageSection,
    institutionalPartnerships: z
      .object({
        title: optionalText,
        paragraphs: stringList,
        partners: partnerList,
      })
      .nullable()
      .optional(),
    trainingExpertise: expertiseSection,
    gallery: galleryList,
    videoLinks: stringList,
    materials: materialList,
  }),
});

const uomMamXanh = defineCollection({
  loader: file('src/data/uom-mam-xanh.yaml'),
  schema: z.object({
    eyebrow: optionalText,
    title: z.string().min(1),
    subtitle: optionalText,
    overview: pageSection,
    foundingMission: pageSection,
    communityEngagement: pageSection,
    communityImpact: pageSection,
    founderReflections: pageSection,
    gallery: galleryList,
    videoLinks: stringList,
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
  credentialsCertifications,
  photoAlbums,
  videos,
  newsUpdates,
  workshops,
  communityInitiatives,
  siteSettings,
  profile,
  homepage,
  about,
  impactStatistics,
  cvSettings,
  contactInfo,
  ama,
  teacherProfessionalDevelopment,
  uomMamXanh,
};
