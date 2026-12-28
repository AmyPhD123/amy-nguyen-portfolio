import type { CollectionEntry } from 'astro:content';

/* ------------------------------------------------------------------
   Labels and display helpers for academic and professional content
------------------------------------------------------------------ */

export const academicStatusLabel: Record<string, string> = {
  completed: 'Completed',
  'in-progress': 'In Progress',
  'not-completed': 'Not Completed — No Degree Awarded',
};

export const academicStatusTone: Record<string, 'neutral' | 'gold' | 'muted'> = {
  completed: 'neutral',
  'in-progress': 'gold',
  'not-completed': 'muted',
};

/** Milestone marker classes for the academic timeline. */
export function educationMarkerClass(status: string): string {
  if (status === 'in-progress') return 'border-gold-dark bg-gold';
  if (status === 'completed') return 'border-navy bg-navy-light';
  return 'border-gold bg-ivory-light';
}

export const contentTypeLabel: Record<string, string> = {
  thesis: 'Thesis',
  'course-paper': 'Course Paper',
  'policy-analysis': 'Policy Analysis',
  'methodological-reflection': 'Methodological Reflection',
  'working-paper': 'Working Paper',
  'research-article': 'Research Article',
  book: 'Book',
  other: 'Other Academic Writing',
};

export const scholarlyStatusLabel: Record<string, string> = {
  published: 'Published',
  forthcoming: 'Forthcoming',
  'under-review': 'Under Review',
  'in-preparation': 'In Preparation',
  'working-paper': 'Working Paper',
  unpublished: 'Unpublished',
};

export const scholarlyStatusTone: Record<string, 'neutral' | 'gold' | 'muted'> = {
  published: 'neutral',
  forthcoming: 'gold',
  'under-review': 'gold',
  'in-preparation': 'muted',
  'working-paper': 'muted',
  unpublished: 'muted',
};

export const publicationTypeLabel: Record<string, string> = {
  book: 'Book',
  'edited-volume': 'Edited Volume',
  'book-chapter': 'Book Chapter',
  other: 'Publication',
};

export function doiHref(doi: string): string {
  const clean = doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '');
  return `https://doi.org/${encodeURI(clean)}`;
}

const longDateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

export function formatLongDate(value: Date | undefined | null): string {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return '';
  return longDateFormatter.format(value);
}

export interface EducationThesis {
  title?: string;
  description?: string;
  year?: number;
}

/** True only when the thesis has a non-empty, trimmed title. */
export function hasThesis(
  thesis: EducationThesis | null | undefined,
): thesis is EducationThesis & { title: string } {
  if (!thesis) return false;
  return Boolean(thesis.title?.trim());
}

export function formatEducationPeriod(data: {
  startDate: string;
  endDate?: string;
  academicStatus: string;
}): string {
  if (data.endDate) return `${data.startDate} – ${data.endDate}`;
  if (data.academicStatus === 'in-progress') return `${data.startDate} – Present`;
  return data.startDate;
}

export function formatExperiencePeriod(data: { startDate: string; endDate?: string }): string {
  return data.endDate ? `${data.startDate} – ${data.endDate}` : `${data.startDate} – Present`;
}

export function formatLeadershipPeriod(data: {
  startDate?: string;
  endDate?: string;
}): string {
  if (!data.startDate) return '';
  return data.endDate ? `${data.startDate} – ${data.endDate}` : `${data.startDate} – Present`;
}

/** Display label for a workshop or activity date: year label first, then full date. */
export function formatEventDateLabel(data: {
  eventDate?: Date | null;
  yearLabel?: string | null;
}): string {
  const label = data.yearLabel?.trim();
  if (label) return label;
  if (data.eventDate instanceof Date && !Number.isNaN(data.eventDate.getTime())) {
    return formatLongDate(data.eventDate);
  }
  return '';
}

/** Filter year value: a four-digit year from the year label or the event date. */
export function eventYearValue(data: {
  eventDate?: Date | null;
  yearLabel?: string | null;
}): string {
  const label = data.yearLabel?.trim();
  if (label) {
    const match = /\b(\d{4})\b/.exec(label);
    if (match) return match[1];
  }
  if (data.eventDate instanceof Date && !Number.isNaN(data.eventDate.getTime())) {
    return String(data.eventDate.getFullYear());
  }
  return '';
}

/* ------------------------------------------------------------------
   Ordering utilities
------------------------------------------------------------------ */

interface TimelineData {
  startDate?: string;
  date?: Date;
  order?: number;
  title?: string;
}

function timelineStart(data: TimelineData): number | null {
  if (data.startDate) {
    const match = /(\d{4})(?:[-/.](\d{1,2}))?/.exec(data.startDate);
    if (match) {
      return Number(match[1]) * 12 + (Number(match[2] ?? 1) - 1);
    }
  }
  if (data.date instanceof Date && !Number.isNaN(data.date.getTime())) {
    return data.date.getFullYear() * 12 + data.date.getMonth();
  }
  return null;
}

/** Reverse chronological order by startDate (or date). Undated entries go last. */
function compareByStartDesc<T extends { data: TimelineData }>(a: T, b: T): number {
  const startA = timelineStart(a.data);
  const startB = timelineStart(b.data);
  if (startA !== null && startB !== null && startA !== startB) return startB - startA;
  if (startA === null && startB !== null) return 1;
  if (startA !== null && startB === null) return -1;

  const orderA = a.data.order ?? Number.POSITIVE_INFINITY;
  const orderB = b.data.order ?? Number.POSITIVE_INFINITY;
  if (orderA !== orderB) return orderA - orderB;

  return (a.data.title ?? '').localeCompare(b.data.title ?? '');
}

export function sortTimelineDesc<T extends { data: TimelineData }>(entries: readonly T[]): T[] {
  return [...entries].sort(compareByStartDesc);
}

export function sortEducationDesc(
  entries: readonly CollectionEntry<'education'>[],
): CollectionEntry<'education'>[] {
  return sortTimelineDesc(entries);
}

export function sortProfessionalExperienceDesc(
  entries: readonly CollectionEntry<'professionalExperience'>[],
): CollectionEntry<'professionalExperience'>[] {
  return sortTimelineDesc(entries);
}

export function sortLeadershipDesc(
  entries: readonly CollectionEntry<'leadershipImpact'>[],
): CollectionEntry<'leadershipImpact'>[] {
  return sortTimelineDesc(entries);
}

export function sortResearchWritingDesc(
  entries: readonly CollectionEntry<'researchWriting'>[],
): CollectionEntry<'researchWriting'>[] {
  return [...entries].sort((a, b) => {
    const yearA = a.data.year ?? null;
    const yearB = b.data.year ?? null;
    if (yearA !== null && yearB !== null && yearA !== yearB) return yearB - yearA;
    if (yearA === null && yearB !== null) return 1;
    if (yearA !== null && yearB === null) return -1;

    const dateA = a.data.date instanceof Date ? a.data.date.getTime() : Number.NEGATIVE_INFINITY;
    const dateB = b.data.date instanceof Date ? b.data.date.getTime() : Number.NEGATIVE_INFINITY;
    if (dateA !== dateB) return dateB - dateA;

    const orderA = a.data.order ?? Number.POSITIVE_INFINITY;
    const orderB = b.data.order ?? Number.POSITIVE_INFINITY;
    if (orderA !== orderB) return orderA - orderB;

    return a.data.title.localeCompare(b.data.title);
  });
}

export function sortByYearDesc<
  T extends { data: { year?: number; order?: number; title?: string } },
>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => {
    const yearA = a.data.year ?? null;
    const yearB = b.data.year ?? null;
    if (yearA !== null && yearB !== null && yearA !== yearB) return yearB - yearA;
    if (yearA === null && yearB !== null) return 1;
    if (yearA !== null && yearB === null) return -1;

    const orderA = a.data.order ?? Number.POSITIVE_INFINITY;
    const orderB = b.data.order ?? Number.POSITIVE_INFINITY;
    if (orderA !== orderB) return orderA - orderB;

    return (a.data.title ?? '').localeCompare(b.data.title ?? '');
  });
}

export function sortHonorsDesc(
  entries: readonly CollectionEntry<'honorsRecognition'>[],
): CollectionEntry<'honorsRecognition'>[] {
  return [...entries].sort((a, b) => {
    const dateA = a.data.date instanceof Date ? a.data.date.getTime() : null;
    const dateB = b.data.date instanceof Date ? b.data.date.getTime() : null;
    if (dateA !== null && dateB !== null && dateA !== dateB) return dateB - dateA;
    if (dateA === null && dateB !== null) return 1;
    if (dateA !== null && dateB === null) return -1;

    const orderA = a.data.order ?? Number.POSITIVE_INFINITY;
    const orderB = b.data.order ?? Number.POSITIVE_INFINITY;
    if (orderA !== orderB) return orderA - orderB;

    return a.data.title.localeCompare(b.data.title);
  });
}
