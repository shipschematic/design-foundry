# Brand Videos — Design System

> Earthy editorial. Warm dark. Data-driven motion for animated explainers.

This is the incumbent gold identity used by this repo (`scene-kit`, 53 components /
52 demos). It stays the default brand. The mono `brand-scenes` kit is the
archived/context-window alternative.

## Quick Reference

- **Aesthetic:** Warm, earthy, editorial. Dark stage, bright serif headlines, mono eyebrows.
- **Mood:** Calm authority. Explainer, not dashboard.
- **Surface rule:** Never flat black. Panels are warm brown gradients.
- **Accent rule:** Harvest Gold carries emphasis. Maroon is reserved for waste, danger, and primary CTA.
- **Motion rule:** Reveal with opacity + small Y shift. Never animate layout.

### Color Palette

| Role                     | Token                    | Value     |
| ------------------------ | ------------------------ | --------- |
| Page background          | `--scene-bg`             | `#432818` |
| Panel top                | `--scene-surface-top`    | `#2B2018` |
| Panel bottom             | `--scene-surface-bottom` | `#231A14` |
| Feature card top         | `--scene-card-top`       | `#553326` |
| Feature card bottom      | `--scene-card-bottom`    | `#4A2F22` |
| Deep window / terminal   | `--scene-deep`           | `#15100B` |
| Primary text             | `--scene-text`           | `#EFE3D2` |
| Bright text              | `--scene-text-bright`    | `#F5EFE7` |
| Accent / active data     | `--scene-accent`         | `#BB9457` |
| Secondary data / borders | `--brand-rust`           | `#99582A` |
| Waste / danger / CTA     | `--brand-maroon`         | `#6F1D1B` |
| CTA hover                | `--brand-maroon-hover`   | `#9A3A2E` |
| Olive data accent        | `--brand-olive`          | `#7A8450` |
| CTA hover                | `--brand-maroon-hover`   | `#5A1715` |
| Text on light fills      | `--scene-on-accent`      | `#2A1A10` |
| Success (rare)           | `--scene-success`        | `#9BE7A5` |
| Danger text (rare)       | `--scene-danger`         | `#FFB4B4` |

### Surface Recipes

**Scene panel / stage card**

```css
background: linear-gradient(180deg, #2b2018 0%, #231a14 100%);
border: 1px solid var(--brand-rust);
border-radius: 16-18px;
box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
```

**Feature card (dashboard, hero module)**

```css
background: linear-gradient(180deg, #553326 0%, #4a2f22 100%);
border: 1px solid var(--brand-rust);
border-radius: 16-20px;
```

**Bar track**

```css
background: var(--scene-track);
border: 1px solid rgba(153, 88, 42, 0.4);
border-radius: 14px;
box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.3);
```

**Pill row**

```css
background: linear-gradient(180deg, #2b2018 0%, #231a14 100%);
border: 1px solid rgba(153, 88, 42, 0.5);
border-radius: 999px;
```

### Typography

| Role            | Family           | Size / Weight          | Notes                             |
| --------------- | ---------------- | ---------------------- | --------------------------------- |
| Dashboard title | Playfair Display | 3rem / 900             | tracking `-0.03em`                |
| Scene title     | Playfair Display | 2.8rem / 900           | tracking `-0.02em`, Harvest Gold  |
| Section heading | Playfair Display | 1.6rem / 700           | Wheat                             |
| Card title      | Playfair Display | 1.4rem / 700           | Wheat                             |
| Body            | Inter            | 0.98–1.12rem / 400–600 | line-height 1.5–1.6               |
| Emphasis        | Inter            | 700                    | Harvest Gold                      |
| Meta / eyebrow  | JetBrains Mono   | 0.75–0.85rem / 400–700 | uppercase, tracking `0.12–0.14em` |
| Data values     | JetBrains Mono   | 0.8–0.85rem            | Harvest Gold                      |

Rules:

- Playfair is headings only. Never body copy.
- Mono is labels, percentages, counts, terminal text. Never long prose.
- Secondary copy uses Wheat at `opacity: 0.7–0.9`, not a new gray.
- Never pure `#000` or `#FFF` for text on warm surfaces.

### Layout

- Scene stage: `max-width: 960px`, padding `64px 40px`, centered.
- Dashboard: `max-width: 1100px`, padding `64px 40px 80px`.
- Header: title left, meta right, baseline aligned; `margin-bottom: 36px`.
- Grids: `repeat(auto-fit, minmax(240–320px, 1fr))`, gap `8–20px`.
- Generous vertical rhythm: section gaps `28–48px`, title-to-body `8–16px`.

### Spacing Scale

`4 · 8 · 12 · 16 · 24 · 32 · 48 · 64px`

### Radius

| Use                    | Value     |
| ---------------------- | --------- |
| Pills / tags / buttons | `999px`   |
| Panels / cards         | `16–20px` |
| Bar tracks             | `14px`    |
| Inputs / small modules | `8–12px`  |

### Shadows

- Stage: `0 20px 60px rgba(0,0,0,0.4)`
- Card: `0 18px 50px rgba(0,0,0,0.4)`
- Track inset: `inset 0 2px 4px rgba(0,0,0,0.3)`
- Top highlight: `inset 0 1px 0 rgba(187,148,87,0.1)`

Shadows come from black, never colored glow, except tiny FX highlights.

### Component Patterns

- **Scene stage:** full scene wrapper, centered, fixed max width.
- **Panel:** warm gradient card holding the visualization.
- **Bar / track:** flex segments, width animated, 1px soft rust border.
- **Segment:** data color fill, Wheat label, `text-shadow: 0 1px 3px rgba(0,0,0,0.6)`.
- **Annotation row:** colored pill + Wheat description with Harvest `<strong>`.
- **Metric:** mono number, Harvest value, muted unit.
- **Terminal window:** `#1A1410 → #15100B` gradient, JetBrains Mono, Harvest prompt and cursor.
- **Chart / curve:** Harvest primary line, Rust secondary, Maroon failure threshold.

### Data Color Semantics

| Meaning                       | Color                  |
| ----------------------------- | ---------------------- |
| Prompt / answer / signal      | Harvest Gold `#BB9457` |
| Retrieved / secondary / noise | Rust Clay `#99582A`    |
| Waste / unused / failure      | Deep Maroon `#6F1D1B`  |
| Fill threshold < 70%          | Harvest                |
| Fill threshold 70–89%         | Rust                   |
| Fill threshold ≥ 90%          | Maroon                 |

One accent per scene. Maroon must mean something.

### Motion

**Durations**

| Use                       | Value      |
| ------------------------- | ---------- |
| Micro feedback            | `0.15s`    |
| Standard UI / reveal      | `0.3–0.5s` |
| Emphasis / panel entrance | `0.6s`     |
| Value fill / counter      | `1.0–1.2s` |
| Ambient loop              | `2–3s`     |

**GSAP eases (used in repo)**

- Default: `power2.out` (55 uses)
- Ambient loops: `sine.inOut`
- Pop / impact: `back.out(1.4–2)`
- Long reveals: `power3.out`
- Continuous: `none` / `linear`

**Patterns**

```ts
gsap.set(items, { opacity: 0, y: 10 });
gsap.to(items, {
  opacity: 1,
  y: 0,
  duration: 0.4,
  stagger: 0.08,
  ease: "power2.out",
});
```

- Animate numbers through a proxy object and `onUpdate`.
- Stagger is `0.08s` unless content is sequential.
- Animate transform and opacity only.
- Respect `prefers-reduced-motion`.
- Timelines return to caller for embedding and export.

### Rules

1. **Brand tokens only.** Import from `brand/` or this kit. No raw hex in new work.
2. **Dark surface, light text.** Never same color for background and type.
3. **Warm gradients, not flat black.** Panels use the surface recipe.
4. **Serif headings, sans body, mono metadata.** Do not mix roles.
5. **Harvest = emphasis. Maroon = waste/danger/CTA.** Do not decorate with maroon.
6. **One idea per scene.** One headline, one visualization, one takeaway.
7. **Data-driven.** Content and segments live in `config/`, not inside markup.
8. **Thin pages.** Components own logic and styles.
9. **Motion is explanation.** Every animation should reveal a quantity or relationship.
10. **Legible at thumbnail size.** Test at 30% scale before shipping.

### Embed Checklist

- [ ] Theme imported: `@import "@shipblueprint/scene-kit/theme.css";` and `data-brand` set.
- [ ] Page background is Espresso, text is Wheat.
- [ ] Headline is Playfair, body is Inter, labels are JetBrains Mono.
- [ ] Panels use warm gradient + Rust border + soft shadow.
- [ ] Segment colors map to signal/noise/waste.
- [ ] Numbers animate via proxy, not text replacement.
- [ ] Reduced-motion path exists.
- [ ] Checked at mobile width and at 30% zoom.
