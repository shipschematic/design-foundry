# Design Kits TBD

Monorepo for three standalone design projects, extracted from the `design-kits`
repository with their full Git history. `svg-colorit` is archived; its ingest
role is now part of `brand-svg-assets`.

```text
projects/
  mockup-gallery/   static HTML
  brand-svg-assets/ Node, npm
  tldraw-custom/    Node, npm

archived/
  svg-colorit/      superseded by brand-svg-assets ingest
```

Each project keeps its own runtime, lockfile, dependencies, and release
lifecycle.

## Commands

```bash
node scripts/check-projects.mjs          # verify every manifest path exists
node scripts/export-app.mjs --list       # list exportable projects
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

The project commits and merge history were filtered from `design-kits` with
`git filter-repo`. Paths remain `projects/<name>/...`, so `git log --follow`
works on any file.
