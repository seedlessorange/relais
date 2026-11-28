---
name: Relais
colors:
  surface: '#fbf9f8'
  surface-dim: '#dbd9d9'
  surface-bright: '#fbf9f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f3f3'
  surface-container: '#f0eded'
  surface-container-high: '#eae8e7'
  surface-container-highest: '#e4e2e2'
  on-surface: '#1b1c1c'
  on-surface-variant: '#44464f'
  inverse-surface: '#303030'
  inverse-on-surface: '#f2f0f0'
  outline: '#757680'
  outline-variant: '#c5c6d1'
  surface-tint: '#495c93'
  primary: '#011b4f'
  on-primary: '#ffffff'
  primary-container: '#1c3165'
  on-primary-container: '#879ad5'
  inverse-primary: '#b3c5ff'
  secondary: '#3b59af'
  on-secondary: '#ffffff'
  secondary-container: '#85a2fd'
  on-secondary-container: '#0d358a'
  tertiary: '#341700'
  on-tertiary: '#ffffff'
  tertiary-container: '#532900'
  on-tertiary-container: '#ce8f5d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b3c5ff'
  on-primary-fixed: '#001849'
  on-primary-fixed-variant: '#314579'
  secondary-fixed: '#dbe1ff'
  secondary-fixed-dim: '#b4c5ff'
  on-secondary-fixed: '#00174c'
  on-secondary-fixed-variant: '#1f4196'
  tertiary-fixed: '#ffdcc4'
  tertiary-fixed-dim: '#fdb882'
  on-tertiary-fixed: '#2f1500'
  on-tertiary-fixed-variant: '#6a3b10'
  background: '#fbf9f8'
  on-background: '#1b1c1c'
  surface-variant: '#e4e2e2'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '600'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: -0.005em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 3rem
  margin-mobile: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system serves the HEC Paris alumni network module, delivering an editorial, high-trust digital environment characterized by architectural restraint and quiet prestige. Emulating the visual discipline of premium fintech and refined productivity software like Linear, the interface strips away superfluous decorative noise—dispensing entirely with artificial gradients, frosted glass layers, emoji signifiers, and saturated category pill tags.

Instead, the personality conveys intellectual clarity, academic pedigree, and executive precision. Generous structural whitespace, rigorous typographic balance, crisp neutral borders, and disciplined layout rhythm produce an atmosphere of understated authority. Visual feedback is understated and immediate: subtle surface shifts, precision-engineered hairline dividers, and deliberate micro-interactions establish hierarchy without shouting.

## Colors

The palette operates on calibrated contrast, anchored in the institutional heritage of HEC Paris while maintaining contemporary digital clarity.

- **Primary Deep Navy (`#1C3165`)**: Represents authority and stability. Reserved strictly for primary callouts, hero focal points, active state indicators, and primary interaction triggers.
- **Accent Blue (`#1F4196`)**: A precise chromatic lift used selectively for focused interactions, text links, active navigation pills, and critical state indicators.
- **Page Canvas Background (`#EBEDF3`)**: A cool, deliberate stone-grey wash providing substantial visual separation beneath pure white structural surfaces.
- **Surface & Cards (`#FFFFFF`)**: Pure white containers resting on the tinted canvas, creating quiet planes without relying on drop shadows.
- **Structural Borders (`#E3E3E3`)**: Hairline 1px dividers defining element boundaries, grid segments, and container outlines.
- **Primary Text (`#010101`)**: Absolute, legible near-black applied across titles, primary data points, and body copy.
- **Secondary Text (`#454545`)**: Balanced charcoal gray for metadata, structural labels, timestamps, and secondary descriptions, maintaining strict WCAG AA contrast.

## Typography

The type system is built exclusively on **Inter**, configured for optimal editorial pacing and screen clarity. Type weights are restricted to Regular (`400`), Medium (`500`), and Semi-bold (`600`) to preserve an uncrowded typographic texture.

- **No Uppercase Letter-Spaced Labels**: Avoid all-caps tracked-out headers or badges (e.g., avoid `CATEGORY` or `STATUS`). All labels, metadata, and controls use natural sentence case or title case.
- **Negative Tracking on Headlines**: Tight negative tracking (`-0.015em` to `-0.02em`) is applied to sizes at or above 20px, producing the deliberate, dense display presence of contemporary editorial broadsheets.
- **Body & Tabular Precision**: Numerical values, dates, and directory attributes rely on standard line heights and tabular figure alignment when presenting structured data.

## Layout & Spacing

The architecture operates on an 8-point spatial grid running inside a 12-column responsive layout system. The layout pairs strict column alignment with intentional, airy whitespace around content clusters to prevent visual fatigue.

- **Desktop (1024px and above)**: 12-column grid, max content boundary of 1200px, 48px outer canvas margin (`margin`), and 24px gutter columns (`gutter`). Section boundaries rely on vertical spacing of 40px (`space-xl`) or more to naturally segment reading modules.
- **Tablet (768px – 1023px)**: 8-column layout, 32px canvas margins, 20px gutters. Structural navigation collapses into clean horizontal tabs or a streamlined secondary rail.
- **Mobile (below 768px)**: 4-column layout, 20px canvas margin (`margin-mobile`), 16px column gutters (`gutter-mobile`). Data tables and split cards reflow into unified vertical modules separated by single-pixel horizontal rules.

## Elevation & Depth

Visual depth is achieved through **low-contrast outlines and structural planar shifts**, rejecting diffused drop shadows, skeuomorphic bevels, or glassmorphic blur filters.

- **Planar Stacking**: Depth is communicated by nesting crisp `#FFFFFF` cards atop the `#EBEDF3` background canvas. 
- **1px Structural Hairlines**: All cards, modular panels, dialogs, and dividers use an explicit `1px solid #E3E3E3` border. There are no ambient blur shadows beneath static surfaces.
- **Focused State Elevations**: During floating states (such as active dropdown menus or floating modals), depth is represented through an ultra-subtle, sharp ambient containment: `0 4px 16px rgba(1, 1, 1, 0.05)`, encased strictly within the `#E3E3E3` border.
- **Dividers**: Interior card separations use clean hairline dividers (`1px solid #E3E3E3`) in place of whitespace gaps or tinted separator strips.

## Shapes

The geometric framework balances executive seriousness with tactile modernity, adhering to a controlled radius range between 8px and 12px:

- **Standard Containers & Cards**: Fixed at 10px to 12px (`rounded-lg`), delivering crisp containment without geometric sharpness.
- **Buttons, Text Inputs, and Selectors**: Standardized at 8px (`rounded`) for a defined, purposeful tool-like feel.
- **Segmented Controls and Nested Modules**: Built at 8px to ensure harmonious concentric padding when housed inside 12px parent cards.
- **Strict Avoidance of Pill Shapes**: Circular pill contours (fully rounded radius) are prohibited for buttons, tags, or interaction targets. All functional triggers maintain proportional corner radii.

## Components

### Buttons
- **Primary**: Background `#1C3165`, text `#FFFFFF`, 8px corner radius, padding `10px 18px`. Hover: Background `#1F4196`. Active: `#142349`. Disabled: Opacity 0.4.
- **Secondary / Outline**: Background `#FFFFFF`, border `1px solid #E3E3E3`, text `#010101`, 8px radius. Hover: Background `#F5F6F9`, border `#D4D4D4`.
- **Ghost**: Background transparent, text `#454545`, 8px radius. Hover: Background `#EBEDF3`, text `#010101`.

### Cards & Modular Containers
- Constructed on `#FFFFFF` with an explicit `1px solid #E3E3E3` perimeter and 12px radius.
- Padding follows `space-lg` (24px) for desktop and `space-md` (16px) for compact viewports.
- Nested sections inside cards are separated by a full-width `1px solid #E3E3E3` divider line rather than heavy background boxes.

### Input Fields & Selects
- Background `#FFFFFF`, border `1px solid #E3E3E3`, 8px corner radius, font size 14px (`body-md`), text `#010101`.
- Padding: 10px 14px. Placeholder text: `#8C8C8C`.
- Focus State: Border color `#1F4196` with a crisp `0 0 0 1px #1F4196` ring; no glowing outer halos.

### Metadata Tags & Indicators (Anti-Pill Architecture)
- Avoid heavy, vibrant background tags. Indicators use an understated outline format: `#FFFFFF` background, `1px solid #E3E3E3` border, 6px radius, padding `4px 8px`.
- Typography is strictly sentence case in `label-sm` (`#454545`).
- Status values (e.g., active mentoring status, relay program stage) are indicated with a subtle 6px solid dot indicator beside the text label rather than high-saturation color fills.

### Lists & Directories
- Table and list rows are defined by `1px solid #E3E3E3` baseline borders.
- Hover interaction triggers a quiet row tint of `#F6F7FA` with an instant, smooth 150ms transition.
- Typography within list rows pairs primary titles in `headline-sm` (`#010101`) with right-aligned or subordinate metadata in `body-sm` (`#454545`).

### Checkboxes & Radios
- Size: 18x18px. Border: `1.5px solid #C8C8C8`. Checkbox radius: 4px; Radio: circular.
- Selected State: Background `#1C3165`, border `#1C3165`, carrying a clean white geometric glyph. Focus ring matches the accent blue (`#1F4196`).