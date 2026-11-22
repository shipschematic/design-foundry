# Design Foundry

Monorepo for standalone design tools and brand asset applications.
`mockup-gallery`, `brand-svg-assets`, and `tldraw-custom` were extracted from
the `design-kits` repository with their history. `ico-creator` is a new
single-file app. `svg-colorit` is archived; its ingest role is now part of
`brand-svg-assets`.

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

Brand-aware SVG build with foreign SVG ingest and a review gate. Canonical
source SVGs live under `projects/brand-svg-assets/assets/` in the working copy
but are ignored by Git; generated brand output is tracked. See the
[project README](projects/brand-svg-assets/README.md).

### tldraw custom

Vite-based tldraw app with a custom brand theme. See the
[project README](projects/tldraw-custom/README.md).

## Layout

```text
projects/
  mockup-gallery/   static HTML
  ico-creator/      static HTML, single file
  brand-svg-assets/ Node, npm
  tldraw-custom/    Node, npm

archived/
  svg-colorit/      superseded by brand-svg-assets ingest

docs/screenshots/   README previews
```

Each project keeps its own runtime and dependencies where applicable.

## Commands

```bash
node scripts/check-projects.mjs          # verify every manifest path exists
node scripts/export-app.mjs --list       # list exportable projects
node scripts/export-app.mjs ico-creator  # export the single-file icon studio
node scripts/export-app.mjs brand-svg-assets  # export one project to exports/
```

## Publish the mockup gallery

The gallery deploys to the public GitHub Pages repository:

```bash
bash scripts/publish-mockup-gallery.sh --dry-run
bash scripts/publish-mockup-gallery.sh
```

The source stays in `projects/mockup-gallery`. The script mirrors it into
`https://github.com/shipschematic/mockup-gallery.git`, which GitHub Pages
serves at https://shipschematic.github.io/mockup-gallery/.

## History

The migrated project commits and merge history were filtered from `design-kits`
with `git filter-repo`. Paths remain `projects/<name>/...`, so `git log --follow`
works on migrated files. `ico-creator` was added directly to this repository.
