# Maintainers

These instructions are for repository maintainers with write access. They are
not required to use any project in this monorepo.

## Publish the mockup gallery

The gallery deploys to the public GitHub Pages repository:

```bash
bash scripts/publish-mockup-gallery.sh --dry-run
bash scripts/publish-mockup-gallery.sh
```

The source stays in `projects/mockup-gallery`. The script mirrors it into
`https://github.com/shipschematic/mockup-gallery.git`, which GitHub Pages
serves at https://shipschematic.github.io/mockup-gallery/.

The script requires write access to `shipschematic/mockup-gallery`. Public
users do not need this step.
