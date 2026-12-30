# CMS Setup and Owner Workflow

CMS: Decap CMS `3.17.0` (pinned CDN script in `public/admin/index.html`) with the Decap Turbo Free `turbo-github` backend.

## Site values

| Item | Value |
| --- | --- |
| GitHub repository | `amynguyen1983/amy-nguyen-portfolio` |
| Branch | `main` |
| Config path (repo) | `public/admin/config.yml` (copied to `admin/config.yml` in the build; confirm this matches the path recorded in Turbo) |
| Turbo Site ID | `4fffef36-acbc-4c86-9d74-d5cc75eeb3fd` (in `public/admin/config.yml` → `backend.turbo_site_id`) |
| Production site URL | `https://amynguyen1983.github.io/amy-nguyen-portfolio/` |
| Production admin URL | `https://amynguyen1983.github.io/amy-nguyen-portfolio/admin/` |
| Local admin URL | `http://localhost:4321/admin/` |

The Turbo site row must use repo `amynguyen1983/amy-nguyen-portfolio`, branch `main`, and config path `public/admin/config.yml`. The `repo` value is not set in `config.yml`; the `turbo-github` backend ignores it.

Register the production admin URL (and the local admin URL if needed) as an Admin interface URL in the Turbo site Overview tab.

If `turbo_site_id` is ever set back to a placeholder, `admin/index.html` shows a setup notice and does not load the CMS.

## GitHub Pages activation (owner)

1. Open the repository on GitHub: **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Save. The workflow file `.github/workflows/deploy.yml` must be on `main` for the first deployment.
4. Push `main` or run the **Deploy to GitHub Pages** workflow with `workflow_dispatch`.
5. Open the **Actions** tab and wait for the run to finish.
6. Check the **github-pages** environment URL and open `https://amynguyen1983.github.io/amy-nguyen-portfolio/`.

The workflow uses only official GitHub Actions, Node.js 24, `npm ci`, `npm run build`, and uploads `dist/`. It needs no external secrets.

## Owner login and publishing workflow

1. Open the production admin URL.
2. Sign in with GitHub when Decap Turbo asks for access. The GitHub account must have write access to the repository.
3. Create or edit an entry in the CMS.
4. Leave **Website Visibility** (`status`) as **Draft** until the content is ready.
5. Save. The entry stays in the CMS editorial workflow (branch / pull request).
6. When ready, set **Website Visibility** to **Published**.
7. Click **Publish** in the CMS. The editorial workflow commits the entry and the site builds. Only entries with `status: published` appear on the website.

CMS login and save have not been tested yet. Test them after GitHub Pages and the first deployment are active.

Three states are different and stored in different places:

- **CMS editorial workflow state** (Draft / In review / Ready): Decap/Turbo branch and pull request state. Not website visibility.
- **Website visibility** (`status: draft | published`): the entry field that controls what the public pages render. CMS Publish never changes it.
- **Scholarly publication status** (`scholarlyStatus` in Research & Writing): describes the work, not the website.

## Free-plan limitations

- The site uses the Decap Turbo Free plan with the `turbo-github` backend. Check the current Turbo pricing page for limits on seats, sites, builds, or features; this file does not repeat plan numbers that may change.
- Turbo Free can show its own limits on editorial workflow use, build minutes, or team size. If a limit is reached, publishing may be blocked until the limit resets or the plan changes.
- No paid services are used by this repository. GitHub Pages on a public repository and GitHub Actions on the free tier are used within their published limits.
- The Decap CMS script loads from the jsDelivr CDN, so the admin page needs internet access.

## Media and documents (P04-T03)

Path mapping in `public/admin/config.yml`:

| Asset | Repository path | Public URL stored in content |
| --- | --- | --- |
| Images | `public/images/uploads/` | `/images/uploads/...` |
| PDFs (CV, Research & Writing, Books, Education, Experience, Leadership, Honors, Videos, News) | `public/documents/` | `/documents/...` |

Field-level `media_folder` values must start with a leading slash, for example `media_folder: /public/documents`. Without the leading slash, Decap CMS treats the folder as relative to the entry folder. An upload from `src/content/research-writing/` then goes to `src/content/research-writing/public/documents/` instead of `public/documents/`. With the leading slash, every CMS PDF upload goes to `public/documents/`.

Stored public document references use the root-relative form `/documents/<file-name>.pdf`. Do not put the site base path in stored references. The CMS admin preview adds the deploy base path to the preview link, and the public frontend adds the base path once with `contentHref()`.

The frontend applies the GitHub Pages base path once and percent-encodes spaces and Unicode characters in file names. Existing pages do not change when the owner replaces the CV PDF or other documents through the CMS.

The CMS admin page also applies the deploy base path to media previews (images and PDF links). Decap CMS uses stored root-relative paths as-is for previews, so the preview URL misses the base path without this rewrite. The rewrite is in `public/admin/index.html`. It changes only the admin preview, not the stored content values. External URLs pass through. Paths that already contain the base path are not changed.

The Decap `file` widget has no built-in PDF-only upload restriction. The PDF-only rule is guidance for the owner, not enforced validation. Keep PDFs small and optimized before upload.

### Public-content privacy warnings

- Everything committed to this repository is public. The repository is public and the site is public.
- Files in `public/` are published to the live website. A public asset is reachable by URL even when its entry is a CMS draft, hidden from navigation, or marked `noindex`.
- CMS drafts, branches, editorial workflow, pull requests, and `noindex` are not privacy controls.
- Never store confidential records, private documents, unapproved personal photographs, credentials, or tokens in `public/` or anywhere in this Git repository.
- The CMS does not delete old assets when a reference is removed. Removing a public reference also does not erase Git history. Treat anything committed or uploaded as permanently public.

## Untested until first deployment

- CMS login and save (needs the live admin URL and Turbo access).
- YAML round-trip and frontmatter round-trip on save (for example empty optional dates and `contact.email: null`).
- Actual CMS media upload behavior (image and PDF upload, filenames with spaces or Unicode characters).
- The GitHub Pages deployment workflow run.
