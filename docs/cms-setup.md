# CMS Setup and Owner Workflow (P04-T02)

CMS: Decap CMS `3.17.0` (pinned CDN script in `public/admin/index.html`) with the Decap Turbo Free `turbo-github` backend.

## Setup placeholders (not final)

| Item | Where to set |
| --- | --- |
| Turbo Site ID (UUID) | `public/admin/config.yml` → `backend.turbo_site_id` (currently `REPLACE_WITH_TURBO_SITE_ID`) |
| Repository `owner/name` | Turbo site settings, not `config.yml` (the `repo` value is ignored by `turbo-github`) |
| Branch | `main` in `config.yml` and in the Turbo site row |
| Config path | `public/admin/config.yml` in the repo (Turbo reads the built copy `admin/config.yml`; confirm the path recorded in Turbo matches the repo path) |
| Admin interface URL(s) | Turbo site Overview tab, for example `https://<owner>.github.io/<repo>/admin/` and `http://localhost:4321/admin/` |

Until `turbo_site_id` is replaced, `admin/index.html` shows a setup notice and does not load the CMS. This prevents an apparently working login.

## Owner workflow (prevents accidental public drafts)

1. Create or edit an entry in the CMS.
2. Leave **Website Visibility** (`status`) as **Draft** until the content is ready.
3. Save. The entry stays in the CMS editorial workflow (branch / pull request).
4. When ready, set **Website Visibility** to **Published**.
5. Click **Publish** in the CMS. The editorial workflow commits the entry and the site builds. Only entries with `status: published` appear on the website.

Three states are different and stored in different places:

- **CMS editorial workflow state** (Draft / In review / Ready): Decap/Turbo branch and pull request state. Not website visibility.
- **Website visibility** (`status: draft | published`): the entry field that controls what the public pages render. CMS Publish never changes it.
- **Scholarly publication status** (`scholarlyStatus` in Research & Writing): describes the work, not the website.

Drafts, branches and the editorial workflow are not privacy controls. Never commit confidential documents or private data.

## Media and documents (P04-T03)

Path mapping in `public/admin/config.yml`:

| Asset | Repository path | Public URL stored in content |
| --- | --- | --- |
| Images | `public/images/uploads/` | `/images/uploads/...` |
| PDFs (CV, Research & Writing, Books, Education, Experience, Leadership, Honors, Videos, News) | `public/documents/` | `/documents/...` |

The frontend applies the GitHub Pages base path once and percent-encodes spaces and Unicode characters in file names. Existing pages do not change when the owner replaces the CV PDF or other documents through the CMS.

The Decap `file` widget has no built-in PDF-only upload restriction. The PDF-only rule is guidance for the owner, not enforced validation. Keep PDFs small and optimized before upload.

### Media security

- Files in `public/` are published to the live website. A public asset is reachable by URL even when its entry is a CMS draft, hidden from navigation, or marked `noindex`.
- CMS drafts, branches, editorial workflow and `noindex` are not privacy controls.
- Never store confidential records, private documents or private photographs in `public/` or anywhere in this Git repository.
- The CMS does not delete old assets when a reference is removed. Removing a public reference also does not erase Git history. Treat anything committed or uploaded as permanently public.

## Untested until Turbo setup

- CMS login and save (needs a real Turbo site and admin URL).
- YAML round-trip and frontmatter round-trip on save (for example empty optional dates and `contact.email: null`).
- Actual CMS media upload behavior (image and PDF upload, filenames with spaces or Unicode characters).
