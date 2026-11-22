# Ico Creator

Single-file icon studio for the monorepo. It ships 160 built-in icons, lets you
tune the mark, and exports raster or vector files for use as an app icon.

Open `index.html` directly, or serve the directory:

```bash
python3 -m http.server 8080
```

There is no build step and no package install.

## What it includes

- 155 line icons across 20 categories, extracted from the source icon library.
- 5 brand marks: Ship of Commits, Pixel Ship, Ship on Commits, Bow Into Grid,
  and Shipping Trend.
- Import for any local SVG. Imported files are sanitized before preview: scripts,
  styles, external references, images, and iframe-like content are removed.
- Icon color, accent color, stroke weight, stroke/filled style, background shape,
  background color, and padding.
- Preview at 16, 24, 32, 48, 64, and 128 px.
- Export at 16–512 px as PNG, vector SVG, or a multi-size ICO.

## Export

PNG exports the selected size. ICO bundles PNG-compressed entries at 16, 32,
48, 64, 128, and 256 px. The ICO is compatible with modern Windows and browser
favicon consumers. SVG keeps the vector source and the chosen background.

Every export runs in the browser. Nothing is uploaded.

## Files

```text
index.html   the whole app, inline CSS and JavaScript, embedded icon data
README.md    usage and export notes
```
