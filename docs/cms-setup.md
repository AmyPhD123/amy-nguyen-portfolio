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

## Image uploads (supported formats, HEIC, size limit)

- **Supported formats for the website: JPG, JPEG, PNG, and WEBP.** Use one of these formats for every image field.
- **HEIC and HEIF photos from iPhone are not supported.** Many browsers cannot show HEIC files. The built-in Decap CMS image widget can still save a HEIC file, but the website image will not display.
- **Convert HEIC to JPG before upload.** On iPhone, open the photo in Photos and use **Share → Save to Files** or copy it to a computer and export it as JPG. On Windows or macOS, open the photo and export or save a copy as JPG (or PNG). Check that the new file name ends in `.jpg`, `.jpeg`, `.png`, or `.webp`.
- **5 MB size limit:** `public/admin/config.yml` sets `max_file_size: 5242880` (5 MB). Decap CMS blocks larger uploads in the media library.
- **Format filtering is not enforced by Decap CMS 3.17.0.** The built-in image widget has no file-type filter. The format and HEIC warnings are helper text only. Do not upload HEIC files. If a HEIC file is uploaded by mistake, delete it from the entry and upload a JPG copy instead. The file can stay in Git history, so remove it from the repository in a cleanup commit if it is not needed.
- **How to attach an image:**
  1. Open the entry in the CMS.
  2. Click the image field, then **Choose an image**.
  3. Upload a JPG, JPEG, PNG, or WEBP file that is 5 MB or smaller. You can also select an existing image from the media library.
  4. Add clear **Image Alt Text** for screen readers.
  5. Use **Save Draft** to keep working, or **Publish** when the entry is ready.

## Photo albums

1. Open **Photo Albums** in the CMS and create a new album.
2. Add the **Title**, **Website Visibility**, **Event Date**, and **Location** if available.
3. Optional: add a **Cover Image** (JPG, JPEG, PNG, or WEBP, max 5 MB). If you leave it empty, the first gallery image is the cover.
4. Under **Gallery Images**, click **Add** for each photo. Select the image and add **Alt Text** for every photo. Alt Text is required. Add a caption if useful.
5. Set **Website Visibility** to **Published** and click **Publish**. Only Published albums appear on the website.

## Videos (YouTube and Vimeo links only)

- The **Videos** collection stores external video links. Direct MP4 or MOV file uploads are not supported. Upload the video to YouTube or Vimeo first.
- **How to add a video:**
  1. Open **Videos** in the CMS and create a new entry.
  2. Add the **Title** and **Description**.
  3. Paste a full HTTPS link in **Video URL**. The CMS checks the link format. Supported links:
     - `https://www.youtube.com/watch?v=VIDEO_ID`
     - `https://youtu.be/VIDEO_ID`
     - `https://www.youtube.com/shorts/VIDEO_ID`
     - `https://vimeo.com/123456789`
     - `https://player.vimeo.com/video/123456789`
  4. Optional: add a **Thumbnail** image (JPG, JPEG, PNG, or WEBP, max 5 MB) and **Image Alt Text**.
  5. Set **Website Visibility** to **Published** and click **Publish**.
- Invalid links (for example `http://` links, shortened non-YouTube links, Vimeo passwords, or other video sites) are rejected by the CMS. The Astro content schema uses the same rules at build time. The site links to the external video; it does not load or play the video automatically.
- **Professional Experience video links:** the **Video Links** field in a Professional Experience entry shows links on the Experience page and on the AMA page when that entry is used for the AMA case study. For the public **Media > Videos** page, add the video in the **Videos** collection instead.

## Save Draft and Publish

- **Save Draft** saves your work to the CMS editorial workflow (a draft branch and pull request). The draft is not on the public website yet. Only entries with **Website Visibility** set to **Published** appear on the website after publishing.
- **Publish** moves the editorial workflow entry forward and, after the pull request is merged, triggers the GitHub Pages build. Publish does not change **Website Visibility**. Set **Website Visibility** to **Published** when the entry is ready to show on the site.
- **Draft image preview limitation:** when you select a new image while editing, the CMS shows a local preview from your computer. After you click **Save Draft** and reopen the entry, that new image preview can show as broken because the image file is on the draft branch, not on the public `main` branch. Existing published images preview normally. This is a Decap CMS limitation with GitHub Pages and editorial workflow; the CMS does not have a setting to fix it. Temporary guidance: check the image on your computer before upload, use an existing published image when possible, and check the image on the live site after **Publish** and the GitHub Pages build finish. Do not paste temporary preview links into content fields.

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

## Credentials and supporting documents (CMS V2)

- New collection: **Credentials & Certifications** (`src/content/credentials-certifications`). Published entries appear at `/experience/credentials/` and in the Experience navigation menu.
- Set **Website Visibility** to Published to show an entry on the website. CMS Publish does not change this field.
- Education, Professional Experience, and Credentials & Certifications have a **Supporting Documents** list. You can add more than one document to each entry.
- Every supporting document needs the **Public Sharing Acknowledgement** before the entry can be saved. Only acknowledged files appear on the public website.
- Supporting document files go to `public/documents/` and are stored as `/documents/...`. Everything in `public/` is public, including draft files.

## Untested until first deployment

- CMS login and save (needs the live admin URL and Turbo access).
- YAML round-trip and frontmatter round-trip on save (for example empty optional dates and `contact.email: null`).
- Actual CMS media upload behavior (image and PDF upload, filenames with spaces or Unicode characters).
- The GitHub Pages deployment workflow run.
