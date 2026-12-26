# Arka Linux GUI documentation

Source of <https://docs.arkalinuxgui.org>, the documentation for Arka Linux
GUI (ALG). Built with [Astro](https://astro.build) and
[Starlight](https://starlight.astro.build).

## Preview locally

Needs Node.js 22.23.4 or newer.

```sh
npm ci
npm run dev       # http://localhost:4321, reloads as you edit
npm run build     # astro check + production build into dist/
npm run preview   # serve dist/
```

## Adding a page

Pages are Markdown (`.md`) or MDX (`.mdx`) files in `src/content/docs/`. Each
section is a folder, and its sidebar group lists every file in it, so adding a
file adds a page:

| Section | Folder |
| --- | --- |
| Getting Started | `getting-started/` |
| Installation | `installation/` |
| Troubleshooting | `troubleshooting/` |
| Contributing | `contributing/` |
| Developer Docs | `developer/archer/`, `developer/explorer/` |

Developer Docs is the exception: put pages in `developer/archer/` or
`developer/explorer/`. A new file directly in `developer/` (or a new app's
folder) also needs an entry in the `sidebar` list in `astro.config.mjs`.

Start each file with frontmatter. `title` is required; `description` is used
for search results and link previews; `sidebar.order` sorts pages within a
section (lower comes first, each section's `index.md` overview is `0`):

```md
---
title: Installing on UEFI systems
description: Boot the ALG ISO on a UEFI machine and install it.
sidebar:
  order: 2
---

Page content in Markdown.
```

The file path is the URL: `installation/uefi.md` becomes
`/installation/uefi/`. Link between pages with root-relative URLs like
`/installation/uefi/`. Put images in `src/assets/` and reference them with a
relative path, so the build resizes them and converts them to WebP.
Screenshots are in `src/assets/screenshots/`; its `README.md` lists what
each one shows. Starlight's
[authoring guide](https://starlight.astro.build/guides/authoring-content/)
covers asides, code blocks, tabs and other components (in `.mdx` files).

## Deployment

Every push to `main` builds the site and deploys it to GitHub Pages
(`.github/workflows/deploy.yml`; it can also be run by hand from the Actions
tab). The site is served at `https://docs.arkalinuxgui.org`: `public/CNAME`
sets the custom domain, and the site is at the domain root (no `base` path).

Each page links to "Edit page" on GitHub and shows its last-updated date from
the git history.

## Project layout

```
.
├── astro.config.mjs        site URL, sidebar, Starlight options
├── public/                 copied as is (CNAME, favicon)
└── src/
    ├── assets/             images used by pages (screenshots/)
    ├── components/         overrides of Starlight components:
    │   ├── Head.astro          per-page Open Graph image
    │   ├── SocialIcons.astro   "Website" and "Download" header links
    │   └── Footer.astro        note linking to the website and Arch Wiki
    ├── content/docs/       the pages
    ├── pages/og/           generates the Open Graph images
    └── styles/custom.css   ALG colours
```
