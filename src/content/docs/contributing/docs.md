---
title: Editing these docs
description: Fix a page of the ALG documentation in the browser, or add pages and preview the site locally.
sidebar:
  order: 7
---

This site is built from the [docs](https://github.com/arch-linux-gui/docs)
repository with [Astro](https://astro.build), a tool that turns Markdown files
into a website, and [Starlight](https://starlight.astro.build), Astro's theme
for documentation. Every push to the repository's `main` branch rebuilds and
publishes the site.

## Fix a page in the browser

1. Scroll to the bottom of the page and select **Edit page**.
2. GitHub opens the page's source, written in Markdown, a plain-text format
   for formatted documents. If you aren't a member of the project, GitHub
   offers to fork the repository for you, that is, to make your own copy of
   it.
3. Make your change and describe it.
4. Propose it as a pull request, a request for the project to take your
   change.

This is the quickest way to fix a typo, a wrong command or an outdated step.

## Work on the docs locally

For new pages or bigger changes, run the site on your computer. You need
Node.js 22.23.4 or newer. These commands download the site, install its
dependencies and start a local preview server:

```sh
git clone https://github.com/arch-linux-gui/docs.git
cd docs
npm ci
npm run dev
```

The site is served at `http://localhost:4321` and reloads as you edit.

## Add a page

Pages are Markdown (`.md`) or MDX (`.mdx`) files in `src/content/docs/`. Each
section of the sidebar is a folder, and adding a file to it adds a page:

| Section | Folder |
| --- | --- |
| Getting Started | `getting-started/` |
| Installation | `installation/` |
| Troubleshooting | `troubleshooting/` |
| Contributing | `contributing/` |
| Developer Docs | `developer/archer/`, `developer/explorer/` |

A page in a new folder under `developer/` also needs an entry in the sidebar
in `astro.config.mjs`.

Start each file with frontmatter: a block of settings between two `---`
lines.

- `title` is required.
- `description` is used in search results and link previews.
- `sidebar.order` sorts the pages of a section. The section's `index.md`
  overview is `0`.

The page content in Markdown follows the closing `---`:

```yaml
---
title: Installing on UEFI systems
description: Boot the ALG ISO on a UEFI machine and install it.
sidebar:
  order: 2
---
```

The file path is the URL: `installation/uefi.md` becomes
`/installation/uefi/`. Link to other pages with root-relative links, which
start at the site's root, such as `/installation/uefi/`. Put images in
`src/assets/` and refer to them with a path relative to the page file.
Screenshots are in `src/assets/screenshots/`; its `README.md` lists what each
one shows.

Starlight's [authoring guide](https://starlight.astro.build/guides/authoring-content/)
explains asides, code blocks, and components such as tabs and steps (in `.mdx`
files).

## Writing guidelines

- Write for someone following along at their computer: short pages, second
  person ("you"), numbered steps for procedures.
- Put commands in code blocks marked `sh`, and only include commands you have
  run yourself.
- Check facts such as versions, menu labels and package names against the
  current release, not memory.

## Before you open a pull request

Build the site. The build also checks every page for errors:

```sh
npm run build
```

Fix any errors or warnings it reports, then preview the result with
`npm run preview` and open a pull request against `main`.
