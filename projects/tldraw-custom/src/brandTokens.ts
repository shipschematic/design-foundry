import tokens from '../.layer/brand-lite/tokens.json'

export type BrandColorName =
	| 'ink'
	| 'harvest'
	| 'rust'
	| 'espresso'
	| 'maroon'
	| 'wheat'

export type BrandFontName = 'serif' | 'sans' | 'mono'

export const colors: Record<BrandColorName, string> = {
	ink: tokens.color.ink.$value,
	harvest: tokens.color.harvest.$value,
	rust: tokens.color.rust.$value,
	espresso: tokens.color.espresso.$value,
	maroon: tokens.color.maroon.$value,
	wheat: tokens.color.wheat.$value,
}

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
