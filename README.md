# Amy Nguyen — Academic & Professional Portfolio

Static portfolio website built with Astro, TypeScript, and Tailwind CSS. Deployed to GitHub Pages.

## Stack

- Astro (static output)
- TypeScript (strict)
- Tailwind CSS 4 (via `@tailwindcss/vite`)

## Commands

| Command           | Action                                      |
| ----------------- | ------------------------------------------- |
| `npm install`     | Install dependencies                        |
| `npm run dev`     | Start local dev server at `localhost:4321`  |
| `npm run build`   | Build the production site to `./dist/`      |
| `npm run preview` | Preview the production build locally        |

## Structure

```
src/
  components/   Reusable UI components
  layouts/      Page layouts (BaseLayout.astro)
  pages/        Routes (index.astro)
  styles/       Global styles and Tailwind theme tokens
  content/      Content collections
  lib/          Shared helpers and utilities
public/
  images/       Static images
  documents/    Public documents (CV, papers)
```

## Design tokens

- Navy: `#14263D`
- Ivory: `#FAF8F3`
- Gold: `#B69A60`

Use `navy`, `ivory`, and `gold` utilities (for example `text-navy`, `bg-ivory`, `border-gold`).
