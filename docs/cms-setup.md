# CMS Setup and Owner Workflow

CMS: Decap CMS `3.20.0` (pinned CDN script in `public/admin/index.html`) with the Decap Turbo Free `turbo-github` backend.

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
- **HEIC and HEIF photos from iPhone are converted to JPG in the browser before upload.** `public/admin/heic-upload.js` uses the local converter in `public/admin/vendor/` (heic-to `1.6.7`, WebAssembly). The photo is not sent to an external service. The original HEIC file is not uploaded. The CMS shows a message while it converts and changes the file name to `.jpg` (for example `img_5657.heic` → `img_5657.jpg`).
- **Conversion errors:** if the HEIC photo cannot be read or the converted JPG is still larger than 5 MB, the CMS shows an error message and does not upload anything. In that case, use a smaller photo or a JPG copy.
- **Same-name files:** if a JPG with the same name already exists in the media library, Decap CMS asks before it replaces the file. Check the name before you confirm.
- **5 MB size limit:** `public/admin/config.yml` sets `max_file_size: 5242880` (5 MB). Decap CMS blocks larger uploads in the media library. The limit applies to the converted JPG.
- **Format filtering is not enforced by Decap CMS 3.20.0.** The built-in image widget has no file-type filter. HEIC/HEIF files are converted before upload; other unsupported formats are not blocked. Use JPG, JPEG, PNG, or WEBP.
- **Existing images in the image picker:** each collection with image fields sets `media_folder: /public/images/uploads` and `public_folder: /images/uploads`. The leading `/` on `media_folder` keeps the folder at the repository root; without it, Decap resolves the folder inside each entry folder. This lets the entry-level image picker list the existing images in the Media Library. The picker shows JPG, JPEG, PNG, WEBP, GIF, BMP, TIFF, SVG, and AVIF files; it hides HEIC/HEIF files.
- **Immediate preview:** after you select or upload an image in an entry, the image field shows the local preview at once, before Save Draft. Decap CMS `3.20.0` keeps the draft image in memory for this preview.
- **How to attach an image:**
  1. Open the entry in the CMS.
  2. Click the image field, then **Choose an image**.
  3. Upload a JPG, JPEG, PNG, WEBP, or HEIC/HEIF file that is 5 MB or smaller after conversion. You can also select an existing image from the media library.
  4. Add clear **Image Alt Text** for screen readers.
  5. Use **Save Draft** to keep working, or **Publish** when the entry is ready.

## Photo albums

1. Open **Photo Albums** in the CMS and create a new album.
2. Add the **Title**, **Website Visibility**, **Event Date**, and **Location** if available.
3. Optional: add a **Cover Image** (JPG, JPEG, PNG, or WEBP, max 5 MB). If you leave it empty, the first gallery image is the cover.
4. Under **Gallery Images**, click **Add** for each photo. Select the image and add **Alt Text** for every photo. Alt Text is required. Add a caption if useful.
5. Set **Website Visibility** to **Published** and click **Publish**. Only Published albums appear on the website.

## Videos (YouTube, Vimeo, and Facebook links)

- The **Videos** collection stores external video links. Direct MP4 or MOV file uploads are not supported. Upload the video to YouTube, Vimeo, or Facebook first.
- **How to add a video:**
  1. Open **Videos** in the CMS and create a new entry.
  2. Add the **Title** and **Description**.
  3. Paste a full HTTPS link in **Video URL**. The CMS checks the link format. Supported links:
     - `https://www.youtube.com/watch?v=VIDEO_ID`
     - `https://youtu.be/VIDEO_ID`
     - `https://www.youtube.com/shorts/VIDEO_ID`
     - `https://vimeo.com/123456789`
     - `https://player.vimeo.com/video/123456789`
     - `https://www.facebook.com/reel/VIDEO_ID` (Reels)
     - `https://www.facebook.com/watch/?v=VIDEO_ID` (Watch)
     - `https://www.facebook.com/username/videos/VIDEO_ID` (Videos)
     - `https://fb.watch/SHORT_CODE/` or `https://www.facebook.com/share/v/SHARE_CODE/` (shared videos)
  4. Optional: add a **Thumbnail** image (JPG, JPEG, PNG, or WEBP, max 5 MB) and **Image Alt Text**.
  5. Set **Website Visibility** to **Published** and click **Publish**.
- Invalid links (for example `http://` links, shortened non-YouTube links, Vimeo passwords, or other video sites) are rejected by the CMS. The Astro content schema uses the same rules at build time. The site links to the external video; it does not load or play the video automatically. Facebook video links show a **Watch on Facebook** button.
- **Professional Experience video links:** the **Video Links** field in a Professional Experience entry shows links on the Experience page and on the AMA page when that entry is used for the AMA case study. For the public **Media > Videos** page, add the video in the **Videos** collection instead. Facebook video links show a **Watch on Facebook** button.

## Academic CV

- Use the existing **Academic CV** singleton in the CMS. Do not create a second CV collection.
- Fields: **Document Title**, **CV PDF**, **Last Updated**, and **Website Visibility**.
- **CV PDF:** upload or replace only the approved Public Academic CV PDF. Use a clear file name. The website always uses the stable public URL `https://amynguyen1983.github.io/amy-nguyen-portfolio/documents/academic-cv.pdf`, so a replacement PDF can have a different original file name. The original uploaded PDF stays in `public/documents/` and is not overwritten or deleted.
- **Last Updated:** set this date when you upload a new CV. It appears on the CV page.
- **Website Visibility:** choose **Visible** to show the CV page, CV navigation links, and the homepage **View CV** button. Choose **Hidden** to remove those links and hide the CV page content. The CV controls appear only when the setting is Visible and the selected file exists as a valid PDF.
- Upload ONLY the approved Public Academic CV. Never upload confidential application documents, private records, or unapproved drafts.
- **Hiding does not make previously uploaded public files private.** An uploaded PDF remains public at its original `/documents/<file-name>.pdf` address and in the public repository history. Hiding only removes the CV links from the current website build. Treat every uploaded file as permanently public.

## Save Draft and Publish

- **Save Draft** saves your work to the CMS editorial workflow (a draft branch and pull request). The draft is not on the public website yet. Only entries with **Website Visibility** set to **Published** appear on the website after publishing.
- **Publish** moves the editorial workflow entry forward and, after the pull request is merged, triggers the GitHub Pages build. Publish does not change **Website Visibility**. Set **Website Visibility** to **Published** when the entry is ready to show on the site.
- **Draft image preview:** when you select a new image while editing, the CMS shows the local preview at once. After you click **Save Draft** and reopen the entry, the CMS loads the draft image from the draft branch, so the preview still works. The image file becomes public after **Publish** and the GitHub Pages build finish. Do not paste temporary preview links into content fields.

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
- Education, Professional Experience, and Credentials & Certifications use the **Supporting Documents** list as the primary place for supporting files. You can add more than one document to each entry. The legacy **Document** field was removed from these editors.
- Every supporting document needs the **Public Sharing Acknowledgement** before the entry can be saved. Only acknowledged files appear on the public website. Legacy document links that already exist in an entry stay supported for backward compatibility and are never marked acknowledged automatically.
- Supporting document files go to `public/documents/` and are stored as `/documents/...`. Everything in `public/` is public, including draft files.
- **Stable Slug** is a technical field used for stable links. Leave it empty to use the file name.
- Kept editor fields include the **Document** fields for Leadership Impact, Honors & Recognition, and Research Interests, and the dedicated **PDF File** fields for Research & Writing, Books & Publications, and Academic CV. These serve distinct purposes and are not duplicates of Supporting Documents.

## Untested until first deployment

- CMS login and save (needs the live admin URL and Turbo access).
- YAML round-trip and frontmatter round-trip on save (for example empty optional dates and `contact.email: null`).
- Actual CMS media upload behavior (image and PDF upload, filenames with spaces or Unicode characters).
- The GitHub Pages deployment workflow run.
