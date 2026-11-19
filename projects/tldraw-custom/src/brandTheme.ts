import {
	DEFAULT_THEME,
	type TLDefaultColor,
	type TLTheme,
	type TLThemeColors,
	type TLThemeUiColorKeys,
	type TLUiOverrides,
} from 'tldraw'
import { colors, fontFamilies, type BrandColorName } from './brandTokens'

// Register the brand palette with tldraw's theme types and replace the
// built-in palette, so the style panel only offers brand colors.
declare module '@tldraw/tlschema' {
	interface TLThemeDefaultColors {
		harvest: TLDefaultColor
		rust: TLDefaultColor
		espresso: TLDefaultColor
		maroon: TLDefaultColor
		wheat: TLDefaultColor
		ink: TLDefaultColor
	}
	interface TLRemovedDefaultThemeColors {
		black: true
		grey: true
		'light-violet': true
		violet: true
		blue: true
		'light-blue': true
		yellow: true
		orange: true
		green: true
		'light-green': true
		'light-red': true
		red: true
		white: true
	}
	interface TLThemes {
		'brand-lite': TLTheme
	}
}

type ColorMode = 'light' | 'dark'

const BACKGROUND: Record<ColorMode, string> = {
	light: '#F6F5F2',
	dark: '#171513',
}

const TEXT: Record<ColorMode, string> = {
	light: colors.ink,
	dark: '#F5EFE6',
}

const COLOR_NAMES = Object.keys(colors) as BrandColorName[]

const UI_COLOR_KEYS = [
	'background',
	'brushFill',
	'brushStroke',
	'cursor',
	'laser',
	'negativeSpace',
	'noteBorder',
	'selectedContrast',
	'selectionFill',
	'selectionStroke',
	'snap',
	'solid',
	'text',
] as const satisfies readonly TLThemeUiColorKeys[]

function hexToRgb(hex: string): [number, number, number] {
	const value = hex.replace('#', '')
	const expanded =
		value.length === 3
			? value
					.split('')
					.map((char) => char + char)
					.join('')
			: value
	const int = Number.parseInt(expanded, 16)
	return [(int >> 16) & 255, (int >> 8) & 255, int & 255]
}

/** Mix two hex colors. `weight` is the amount of `to` (0-1). */
function mix(from: string, to: string, weight: number) {
	const [fr, fg, fb] = hexToRgb(from)
	const [tr, tg, tb] = hexToRgb(to)
	const channel = (f: number, t: number) => Math.round(f + (t - f) * weight)
	return `#${[channel(fr, tr), channel(fg, tg), channel(fb, tb)]
		.map((value) => value.toString(16).padStart(2, '0'))
		.join('')}`
}

function rgba(hex: string, alpha: number) {
	const [r, g, b] = hexToRgb(hex)
	return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// Dark mode needs lighter solids; the raw brand colors are tuned for a light
// canvas and would disappear against the dark background.
function solidForMode(base: string, mode: ColorMode) {
	return mode === 'light' ? base : mix(base, '#FFFFFF', 0.38)
}

function makeColor(base: string, mode: ColorMode): TLDefaultColor {
	const solid = solidForMode(base, mode)
	const tint = mode === 'light' ? '#FFFFFF' : BACKGROUND[mode]
	const text = TEXT[mode]

	return {
		solid,
		fill: solid,
		pattern: solid,
		semi: mix(solid, tint, 0.78),
		linedFill: mix(solid, tint, 0.45),
		frameHeadingStroke: solid,
		frameHeadingFill: mix(solid, tint, 0.92),
		frameStroke: solid,
		frameFill: mix(solid, tint, 0.94),
		frameText: text,
		noteFill: mix(solid, tint, 0.6),
		noteText: text,
		highlightSrgb: solid,
		highlightP3: solid,
	}
}

function pickUiColors(source: TLThemeColors): Pick<TLThemeColors, TLThemeUiColorKeys> {
	return Object.fromEntries(
		UI_COLOR_KEYS.map((key) => [key, source[key]])
	) as Pick<TLThemeColors, TLThemeUiColorKeys>
}

function makeUiColors(mode: ColorMode): Pick<TLThemeColors, TLThemeUiColorKeys> {
	const accent = mode === 'light' ? colors.maroon : colors.harvest

	return {
		...pickUiColors(DEFAULT_THEME.colors[mode]),
		background: BACKGROUND[mode],
		negativeSpace: BACKGROUND[mode],
		text: TEXT[mode],
		selectionStroke: accent,
		selectionFill: rgba(accent, mode === 'light' ? 0.16 : 0.24),
	}
}

function makePalette(mode: ColorMode) {
	return Object.fromEntries(
		COLOR_NAMES.map((name) => [name, makeColor(colors[name], mode)])
	) as Record<BrandColorName, TLDefaultColor>
}

export const brandTheme: TLTheme = {
	...DEFAULT_THEME,
	id: 'brand-lite',
	colors: {
		light: { ...makeUiColors('light'), ...makePalette('light') },
		dark: { ...makeUiColors('dark'), ...makePalette('dark') },
	},
	fonts: {
		draw: DEFAULT_THEME.fonts.draw,
		sans: { fontFamily: fontFamilies.sans },
		serif: { fontFamily: fontFamilies.serif },
		mono: { fontFamily: fontFamilies.mono },
	},
}

export const brandUiOverrides: TLUiOverrides = {
	translations: {
		en: {
			'color-style.harvest': 'Harvest',
			'color-style.rust': 'Rust',
			'color-style.espresso': 'Espresso',
			'color-style.maroon': 'Maroon',
			'color-style.wheat': 'Wheat',
			'color-style.ink': 'Ink',
		},
	},
}
