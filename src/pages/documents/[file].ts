import type { APIRoute, GetStaticPaths } from 'astro';
import {
  ACADEMIC_CV_PUBLIC_PATH,
  getCvDocumentLink,
  getCvPdfFile,
} from '../../lib/content';

/**
 * Build-time stable public PDF alias for the Academic CV.
 * The alias is generated only when the CV is visible and the selected source
 * file exists as a valid PDF. The original file in public/documents is kept.
 */
export const getStaticPaths: GetStaticPaths = async () => {
  const cv = await getCvDocumentLink();
  if (!cv) return [];
  const file = ACADEMIC_CV_PUBLIC_PATH.split('/').pop();
  return file ? [{ params: { file } }] : [];
};

export const GET: APIRoute = async () => {
  const pdf = await getCvPdfFile();
  if (!pdf) {
    return new Response('Academic CV not available', { status: 404 });
  }

  return new Response(new Uint8Array(pdf.data), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="academic-cv.pdf"',
      'Cache-Control': 'no-cache',
    },
  });
};
