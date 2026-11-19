import tokens from '../.layer/brand-lite/tokens.json'

export type BrandColorName =
	| 'ink'
	| 'harvest'
	| 'rust'
	| 'espresso'
	| 'maroon'
	| 'wheat'

export type BrandFontName = 'serif' | 'sans' | 'mono'

export type BrandMode = 'light' | 'dark'

export const palettes: Record<BrandMode, Record<BrandColorName, string>> = tokens.palette

export const ui = tokens.ui

function cssFontStack(families: readonly string[]) {
	return families
		.map((family) => (family.includes(' ') ? `'${family}'` : family))
		.join(', ')
}

export const fontFamilies: Record<BrandFontName, string> = {
	serif: cssFontStack(tokens.fontFamilies.serif.$value),
	sans: cssFontStack(tokens.fontFamilies.sans.$value),
	mono: cssFontStack(tokens.fontFamilies.mono.$value),
}
