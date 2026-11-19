import { describe, expect, it } from 'vitest'
import { fontFamilies, palettes, ui } from './brandTokens'

describe('brandTokens', () => {
	it('defines separate light and dark palettes', () => {
		expect(Object.keys(palettes.light)).toEqual([
			'ink',
			'harvest',
			'rust',
			'espresso',
			'maroon',
			'wheat',
		])
		expect(palettes.light.ink).toBe('#2A1A10')
		expect(palettes.dark.ink).toBe('#F5EFE7')
		expect(palettes.light.maroon).toBe('#6F1D1B')
		expect(palettes.dark.maroon).toBe('#8F2724')

		for (const palette of Object.values(palettes)) {
			for (const value of Object.values(palette)) {
				expect(value).toMatch(/^#[0-9A-Fa-f]{6}$/)
			}
		}
	})

	it('uses the brand-webapps background and text colors', () => {
		expect(ui.light.background).toBe('#EFE3D2')
		expect(ui.light.text).toBe('#2A1A10')
		expect(ui.dark.background).toBe('#15100b')
		expect(ui.dark.text).toBe('#F5EFE7')
	})

	it('builds CSS font stacks from the token font families', () => {
		expect(fontFamilies.sans).toBe(
			"Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
		)
		expect(fontFamilies.serif).toBe("'Playfair Display', Georgia, serif")
		expect(fontFamilies.mono).toBe("'JetBrains Mono', monospace")
	})
})
