import tokens from '../.layer/brand-lite/tokens.json'

export const brandTokens = tokens as {
  color: {
    harvest: { $type: string; $value: string }
    espresso: { $type: string; $value: string }
    rust: { $type: string; $value: string }
    maroon: { $type: string; $value: string }
    wheat: { $type: string; $value: string }
    ink: { $type: string; $value: string }
  }
  fontFamilies: {
    serif: { $type: string; $value: string[] }
    sans: { $type: string; $value: string[] }
    mono: { $type: string; $value: string[] }
  }
}

export const colors = {
  ink: brandTokens.color.ink.$value,
  harvest: brandTokens.color.harvest.$value,
  rust: brandTokens.color.rust.$value,
  espresso: brandTokens.color.espresso.$value,
  maroon: brandTokens.color.maroon.$value,
  wheat: brandTokens.color.wheat.$value,
}
