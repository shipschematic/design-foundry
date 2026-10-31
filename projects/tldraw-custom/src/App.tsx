import { Tldraw } from 'tldraw'
import { DEFAULT_THEME } from '@tldraw/editor'
import { TLDefaultColor } from '@tldraw/tlschema'
import 'tldraw/tldraw.css'

// Register brand-lite custom colors so they can be used as shape color styles.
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

const BASE_COLOR = (DEFAULT_THEME as any).colors.light.orange as TLDefaultColor

function makeColor(hex: string): TLDefaultColor {
  return { ...BASE_COLOR, solid: hex, semi: hex, fill: hex, highlightSrgb: hex, highlightP3: hex }
}

const brandColors = {
  harvest: makeColor('#BB9457'),
  rust: makeColor('#99582A'),
  espresso: makeColor('#432818'),
  maroon: makeColor('#6F1D1B'),
  wheat: makeColor('#EFE3D2'),
  ink: makeColor('#2A1A10'),
}

const UI_COLOR_KEYS = ['background', 'brushFill', 'brushStroke', 'cursor', 'laser', 'negativeSpace', 'noteBorder', 'selectedContrast', 'selectionFill', 'selectionStroke', 'snap', 'solid', 'text']

function pickUi(themeColors: any) {
  const out: any = {}
  for (const k of UI_COLOR_KEYS) out[k] = themeColors[k]
  return out
}

const brandTheme = {
  ...DEFAULT_THEME,
  id: 'brand-lite',
  colors: {
    light: { ...pickUi(DEFAULT_THEME.colors.light), ...brandColors },
    dark: { ...pickUi(DEFAULT_THEME.colors.dark), ...brandColors },
  },
  fonts: {
    ...DEFAULT_THEME.fonts,
    sans: { fontFamily: "'Inter', sans-serif" },
    serif: { fontFamily: "'Playfair Display', serif" },
    mono: { fontFamily: "'JetBrains Mono', monospace" },
  },
}

export default function App() {
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Tldraw
        themes={{ 'brand-lite': brandTheme as any }}
        initialTheme="brand-lite"
      />
    </div>
  )
}