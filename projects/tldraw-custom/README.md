<div alt style="text-align: center; transform: scale(.5);">
	<picture>
		<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/tldraw/tldraw/main/assets/github-hero-dark.png" />
		<img alt="tldraw" src="https://raw.githubusercontent.com/tldraw/tldraw/main/assets/github-hero-light.png" />
	</picture>
</div>

A [tldraw](https://github.com/tldraw/tldraw) app built with [Vite](https://vitejs.dev/).

## What this repo adds

The only customization is a custom color theme. tldraw still ships only its 13 built-in colors, so these brand colors are not available out of the box.

- Registers six colors: `harvest`, `rust`, `espresso`, `maroon`, `wheat`, `ink`.
- Light and dark use separate explicit color values from `brand-webapps`; no color is derived by lightening or darkening the other mode.
- Removes the built-in palette and activates the theme as `brand-lite`.
- Uses the public tldraw theming API: `declare module '@tldraw/tlschema'` augmentation (`TLThemeDefaultColors`, `TLRemovedDefaultThemeColors`, `TLThemes`) plus the `<Tldraw themes initialTheme>` props.
- Replaces the sans, serif, and mono fonts with Inter, Playfair Display, and JetBrains Mono.

No forked tldraw packages and no patched SDK internals. Theme code lives in `src/brandTheme.ts`; design tokens live in `.layer/brand-lite/tokens.json`.

## Local development

Install dependencies with `yarn` or `npm install`.

Run the development server with `yarn dev` or `npm run dev`.

Open `http://localhost:5173/` in your browser to see the app.

## License

This project is provided under the MIT license found [here](https://github.com/tldraw/vite-template/blob/main/LICENSE.md). The tldraw SDK is provided under the [tldraw license](https://github.com/tldraw/tldraw/blob/main/LICENSE.md).

## Trademarks

Copyright (c) 2024-present tldraw Inc. The tldraw name and logo are trademarks of tldraw. Please see our [trademark guidelines](https://github.com/tldraw/tldraw/blob/main/TRADEMARKS.md) for info on acceptable usage.

## Distributions

You can find tldraw on npm [here](https://www.npmjs.com/package/@tldraw/tldraw?activeTab=versions).

## Contribution

Found a bug? Please [submit an issue](https://github.com/tldraw/tldraw/issues/new).

## Community

Have questions, comments or feedback? [Join our discord](https://discord.tldraw.com/?utm_source=github&utm_medium=readme&utm_campaign=sociallink). For the latest news and release notes, visit [tldraw.dev](https://tldraw.dev).

## Contact

Find us on Twitter/X at [@tldraw](https://twitter.com/tldraw).
