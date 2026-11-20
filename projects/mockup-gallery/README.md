# Mockup Gallery

Static HTML/CSS product mockups. No build step, no dependencies — open the files
in a browser or serve the folder.

## Structure

```
index.html                  Gallery of every mockup
mockups/                    Standalone mockup pages
  after-effects-suite.html       Adobe After Effects extension suite card
  premiere-pro-agent-writer.html Premiere Pro agent writer card
  agent-builder.html             Autonomous agent builder dashboard
  gutsync-meal-log.html          GutSync meal log phone mockup
  minimal-cove.html              Minimal Cove focus timer phone mockup
  mindeased.html                 Mindeased wellness phone mockup
  gutsynced-foods.html           GutSynced food guide app (Tailwind CDN)
assets/
  css/mockups.css           Shared styles for the gallery and mockup pages
  fonts/                    Inter variable webfont (SIL Open Font License)
```

## Usage

Open `index.html` directly, or run a local server so relative paths and fonts
load consistently:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Deploying

This source lives in the design monorepo. The public GitHub Pages repository is
a deploy target, not the source of truth.

From the monorepo root:

```sh
bash scripts/publish-mockup-gallery.sh --dry-run
bash scripts/publish-mockup-gallery.sh
```

The script mirrors this folder into the public repository, commits, and pushes.
GitHub Pages serves it from `main` root at:

<https://shipschematic.github.io/mockup-gallery/>

Do not set Pages to the monorepo root; that would publish the entire repository.

## Notes

- `mockups/gutsynced-foods.html` loads Tailwind from the CDN, so it needs network
  access.
- The webfont in `assets/fonts/` is Inter, licensed under the SIL Open Font
  License 1.1; the license text ships alongside it in `assets/fonts/OFL.txt`.
