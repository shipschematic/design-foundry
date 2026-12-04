# Design Foundry

A monorepo for standalone design tools and brand asset applications. Each
project keeps its own runtime, dependencies, and release lifecycle where
applicable.

## Project previews

### Mockup gallery

Static HTML/CSS product mockups. Open any card from
[the project](projects/mockup-gallery).

![Mockup gallery showing After Effects, Premiere, mobile, and agent builder mockups](docs/screenshots/mockup-gallery.png)

### Ico Creator

Single-file icon studio with 160 built-in icons, custom SVG import, and PNG,
SVG, and multi-size ICO export. Open [the app](projects/ico-creator) or read its
[README](projects/ico-creator/README.md).

![Ico Creator showing the Ship of Commits mark, color controls, and export panel](docs/screenshots/ico-creator.png)

### Brand SVG assets

Brand-aware SVG build with foreign SVG ingest and a review gate. Add source
SVGs under `projects/brand-svg-assets/assets/`, then run the build. Sources and
generated output are local-only and ignored by Git, so a clone includes
neither. See the [project README](projects/brand-svg-assets/README.md). Start
the browser gallery with `cd projects/brand-svg-assets && npm run gallery`.

![Brand SVG Gallery showing the robot library, palette roles, stage backdrop, and export controls](docs/screenshots/brand-svg-gallery.png)

### tldraw custom

Vite-based tldraw app with a custom brand theme. See the
[project README](projects/tldraw-custom/README.md).

### Concept diagrams

Hand-drawn concept diagrams (HTML + SVG) built with Rough.js. Open
[the gallery](projects/concept-diagrams) or read its
[README](projects/concept-diagrams/README.md).

## Layout

```text
projects/
  mockup-gallery/   static HTML
  ico-creator/      static HTML, single file
  brand-svg-assets/ Node, npm
  tldraw-custom/    Node, npm
  flyer/            static HTML
  concept-diagrams/ static HTML + SVG

docs/screenshots/   README previews
```

## Commands

```bash
node scripts/check-projects.mjs                 # verify every manifest path exists
node scripts/export-app.mjs --list              # list exportable projects
node scripts/export-app.mjs ico-creator         # export the single-file icon studio
node scripts/export-app.mjs brand-svg-assets    # export one project to exports/
```

## Maintainers

This repository is public. Deployment and repository maintenance instructions
are for maintainers with write access and live in
[MAINTAINERS.md](MAINTAINERS.md).

## History

The migrated project commits and merge history were filtered from the
`design-kits` repository with `git filter-repo`. Paths remain
`projects/<name>/...`, so `git log --follow` works on migrated files.
`ico-creator` was added directly to this repository.
