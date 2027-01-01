---
name: Raul
description: Calm financial control for developers.
mode: scan
register: product
creativeNorthStar: Silent Control Panel
surfacePhilosophy: flat and restrained
strategicReferences:
  - Efferd
  - Vercel
brandPersonality:
  - precise
  - minimalist
  - confident
colors:
  paper-canvas: "#ffffff"
  ink-text: "#0a0a0a"
  quiet-surface: "#f4f4f5"
  divider-line: "#e4e4e7"
  muted-annotation: "#67676d"
  warning-cut: "#c2184f"
  positive-light: "#007742"
  night-canvas: "#000000"
  night-ink: "#fafafa"
  night-panel: "#0b0b0c"
  night-secondary-surface: "#1a1a1c"
  night-divider-line: "#242427"
  night-muted-annotation: "#a3a3a8"
  damasco: "#ffad85"
  damasco-text-light: "#b5420f"
  damasco-line-light: "#e96b35"
  damasco-soft-light: "#ffe6da"
  damasco-soft-dark: "#33231b"
typography:
  amount:
    fontFamily: "\"Urbanist Variable\", sans-serif"
    fontSize: "clamp(2.625rem, 13.4vw, 3.25rem)"
    fontWeight: 750
    lineHeight: 1.1
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "\"Urbanist Variable\", sans-serif"
    fontSize: "1.5rem"
    fontWeight: 750
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  title:
    fontFamily: "\"Urbanist Variable\", sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 750
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "\"Urbanist Variable\", sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: "\"Urbanist Variable\", sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.35
rounded:
  sm: "0.375rem"
  md: "0.5rem"
  lg: "0.625rem"
  xl: "0.875rem"
  2xl: "1.125rem"
  3xl: "1.375rem"
  4xl: "1.625rem"
components:
  button-primary:
    backgroundColor: "{colors.ink-text}"
    textColor: "{colors.paper-canvas}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 1rem"
    height: "2.75rem"
  button-outline:
    backgroundColor: "{colors.paper-canvas}"
    textColor: "{colors.ink-text}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 1rem"
    height: "2.75rem"
  card-panel:
    backgroundColor: "{colors.paper-canvas}"
    textColor: "{colors.ink-text}"
    typography: "{typography.body}"
    rounded: "{rounded.2xl}"
    padding: "1rem"
  input-field:
    backgroundColor: "{colors.paper-canvas}"
    textColor: "{colors.ink-text}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 0.875rem"
    height: "2.75rem"
  nav-item-active:
    backgroundColor: "{colors.damasco-soft-light}"
    textColor: "{colors.damasco-text-light}"
    typography: "{typography.label}"
    rounded: "9999px"
    padding: "0 0.875rem"
---

## Overview

**Creative North Star: "Silent Control Panel"**

Raul is a calm, task-first financial tool for developers. The displayed name comes from one constant, `APP_NAME` in `packages/config/brand.js`; never write it by hand in a screen. The logo is a drawing and must be replaced along with it (see Brand). Internal names (packages, cookies, storage keys, MCP tools, domains) still say `vault` on purpose.

The primary language belongs to the authenticated product: top navigation, hero cards, panels, lists, sheets, and settings. Every main screen answers one question with one large amount and one chart, then lists the details below. Login and full-screen messages are secondary surfaces where the owl has more room.

This system rejects crypto neon, corporate banking blue, and bloated SaaS-card dashboards. Numbers are operational data, not decoration. Accent is sparse, and every surface should reduce financial noise instead of adding it.

## Brand

The mascot is an owl. Use `Mascot` from `apps/web/src/components/brand/mascot.tsx`, and choose the drawing by what is happening through `getMascotExpression(moment)`:

- **Tranquilo** (`calm`): beside the bills sentence on Início, and on login.
- **Atento** (`alert`): errors and warnings that take the whole screen or its main data.
- **Satisfeito** (`satisfied`): completed goals and good news, such as no pending bill or installment.

The owl is decorative (`aria-hidden`), still, and never covers a number. Neutral empty states, such as "no goal yet", have no owl. Small sizes use `AppSymbol` (eyes and beak); next to the name, `AppLogo`, which pairs it with `AppWordmark`, the drawn "raul" whose "a" repeats the eye. Never typeset the name beside the symbol.

Changing the product name takes two steps: `APP_NAME`, which covers every text and the accessible name of the logo, and the drawing in `app-wordmark.tsx`, which does not follow the constant and must be redrawn.

The app icon is `public/icons/app-*-v4.png`.

## Colors

The palette is neutral: white or black canvas, quiet panels, thin borders. One accent, **Damasco**, marks the current place, links, focus, and the line of a chart. It is `#ffad85` in the dark theme. On white it has no contrast for text, so the light theme uses `brand-text` and `brand-line`, which are darker.

- `brand-text`: links, active navigation, focus ring.
- `brand-line` and `brand-area`: the main series of a chart.
- `brand-soft`: background of the active navigation item.
- `positive`, `warning`, `destructive`: money in, close to a limit, and past a limit or removal. Always with words, never color alone.
- `category-1` to `category-8`: one fixed tone for each category (`getCategoryStyle`), in the tile and in the segmented bar.

The source of truth is `packages/ui/src/styles/globals.css`. Do not use Tailwind palette classes such as `text-red-500`.

**The Quiet Signal Rule.** Accent should occupy a small fraction of any given screen. If a screen reads as orange from a distance, it is overused. Primary buttons stay black or white.

## Typography

Urbanist is the only family, self-hosted in `packages/ui/src/fonts`. Hierarchy comes from size and weight, not from a second font.

Amounts use `Money` (or `HeroMoney` for the single large one): the integer part is heavy, while "R$" and the cents are smaller. Both respect the hide-values preference, so do not format an amount by hand in a screen.

## Elevation

Flat by default. Panels separate through borders and spacing. Only the mobile bar, menus, and sheets have a shadow or sit on a raised tone.

## Components

The shared kit lives in `apps/web/src/components/shared`:

- `HeroCard`: the question, the large amount, one supporting line, and the chart.
- `Panel`, `LinkCard`, `InfoTile`, `DateTile`, `RowText`, `SegmentedBar`: everything below the hero.
- `InteractiveChart`: charts with a day or month ruler, moved by pointer or arrow keys, with a spoken value.
- `TaskSheet`: forms and options. It comes from the bottom on the phone and from the side on desktop. Removals end in `ConfirmActions`.
- `EmptyPanel` and `ErrorPanel`: nothing to list, or the main data failed.

Navigation is a centered pill in the header on desktop (from `lg`) and a floating bar on the phone, both built from `app-navigation.ts`. Screens set their title, month, and main action through `PageHeader`.

Touch targets are at least 44 px. Screens must work at 360 px without sideways scrolling.

## Do's and Don'ts

### Do:

- Do start a new screen from `PageHeader`, `HeroCard`, and `Panel`.
- Do answer one question per hero.
- Do write what is true: when a number leaves something out, the text next to it says so.
- Do check both themes, hidden values, and the empty and error states.

### Don't:

- Don't use crypto-style neon, glow-heavy, hype-driven interfaces.
- Don't use generic blue corporate banking dashboards that feel bureaucratic or impersonal.
- Don't use bloated SaaS dashboards filled with decorative cards, fake metrics, and visual noise.
- Don't put the owl over data, in lists, or in routine confirmations.
- Don't wash a screen with Damasco or use it for primary buttons.
