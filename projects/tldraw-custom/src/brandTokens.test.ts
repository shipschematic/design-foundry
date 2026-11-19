import { describe, expect, it } from 'vitest'
import { colors, fontFamilies } from './brandTokens'

describe('brandTokens', () => {
	it('exports every brand color as a hex value', () => {
		expect(Object.keys(colors)).toEqual([
			'ink',
			'harvest',
			'rust',
			'espresso',
			'maroon',
			'wheat',
		])
		for (const value of Object.values(colors)) {
			expect(value).toMatch(/^#[0-9A-Fa-f]{6}$/)
		}
	})

	it('builds CSS font stacks from the token font families', () => {
		expect(fontFamilies.sans).toBe(
			"Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
		)
		expect(fontFamilies.serif).toBe("'Playfair Display', Georgia, serif")
		expect(fontFamilies.mono).toBe("'JetBrains Mono', monospace")
	})
})
