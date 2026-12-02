# Hisaab design system

**Visual reference:** "Spendrova – Expense Tracker & Budget Planner App UI" by Roohi Koohi
(Roohi Mobile, for Black Bulls) on Dribbble:
https://dribbble.com/shots/27761098-Spendrova-Expense-Tracker-Budget-Planner-App-UI

We borrow its **visual language** (colours, shapes, card styles, number styling). We do not copy its
screens one-to-one, and we change anything that conflicts with the accessibility rules in
`AGENTS.md` §5. Save your own reference screenshots from the shot into `design/reference/`.

**App credit:** the app shows **"Made by Roy"** (see "Credit" below).

---

## 1. Look and feel

- **Light app, bold accents.** White and light-grey surfaces, with **lime** highlight cards and
  **near-black** cards and buttons for contrast.
- **Very rounded shapes.** Large card radius, fully round icon buttons, pill-shaped progress
  bars and navigation.
- **Big, confident numbers.** Amounts are the hero: large size, light/regular weight, with the
  paise shown smaller (₹420<sup>.00</sup>).
- **Hatched "remaining" pattern.** The unfilled part of progress bars uses thin diagonal stripes.
- Minimal decoration. No gradients on UI surfaces, no heavy shadows.

## 2. Colour tokens

| Token | Hex | Use | Text on it |
|---|---|---|---|
| `--color-lime` | `#CEF62E` | Hero cards, highlighted days, selected states, primary accent | **Ink only** (13.2:1) — **never white** (1.25:1) |
| `--color-ink` | `#201F1F` | Main text, dark cards, primary buttons, nav pill | White or lime |
| `--color-white` | `#FFFFFF` | Screen background, cards | Ink |
| `--color-surface` | `#F2F2F2` | Secondary cards, chips, calendar day circles, input backgrounds | Ink / muted |
| `--color-green` | `#30E48D` | Positive/income/"others owe you"/under budget, success | **Ink only** (9.9:1) |
| `--color-blue` | `#61A4F4` | Secondary accent: charts, category dots | **Ink only** (6.4:1) |
| `--color-muted` | `#6B6B6B` | Secondary text ("of ₹9,200 spent", "Today") | — (5.3:1 on white, 5.8:1 on surface) |
| `--color-muted-on-dark` | `#A8A8A8` | Secondary text on ink cards | — (6.9:1 on ink) |
| `--color-danger` | `#C62828` | Over budget, delete, errors | White (5.6:1) |
| `--color-warning` | `#B45309` | 80–100% of budget | White (5.0:1) |
| `--color-success-text` | `#1F7A4D` | Green *text* on white ("Saved ✓", "+₹500") | — (5.3:1) |

**Rules**
- Never put white text on lime, green or blue. Use ink.
- Never use lime, green or blue for *text* on white. Use them only as fills.
- Never use colour alone to carry meaning: budgets also show a % and the words "Over budget".
- Category colours (dots and tiles) come from a fixed set of 10 accessible fills, each always
  paired with the category name.

## 3. Typography

- The reference uses **SF Pro Display**. Its licence only allows it on Apple platforms, so we
  **do not bundle it**. Use this stack instead:
  `font-family: -apple-system, BlinkMacSystemFont, "Inter", "Noto Sans Devanagari", system-ui, sans-serif;`
  iPhones then show SF Pro natively. Self-host **Inter** and **Noto Sans Devanagari**
  (variable, latin + devanagari subsets) for Android and offline use.
- Weights: Light 300 (large amounts only), Regular 400 (body), Medium 500 (labels, buttons),
  Bold 700 (key headings). **No Thin, and no Light below 28px.**

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `--text-hero` | 48 / 56 | 300 | Main amount on Home ("₹1,420") |
| `--text-amount` | 32 / 40 | 400 | Amounts in cards and lists headers |
| `--text-title` | 24 / 32 | 600 | Screen titles ("23 August") |
| `--text-heading` | 20 / 28 | 600 | Card titles ("Expenses History") |
| `--text-body` | 18 / 28 | 400 | Default text, list items |
| `--text-label` | 16 / 24 | 500 | Buttons, nav labels, chips |
| `--text-caption` | 14 / 20 | 400 | Secondary info — minimum size anywhere |

The paise part of an amount is shown at 50% size, top-aligned: `₹420` + small `.50`. Hide it
when the amount is in whole rupees. Screen readers still hear the full amount ("420 rupees 50 paise").
All sizes scale with the text-size setting (100/125/150%).

## 4. Shape, spacing, elevation

- Radius: `--radius-card: 28px`, `--radius-sheet: 32px` (top corners), `--radius-tile: 20px`,
  `--radius-pill: 999px`, `--radius-input: 16px`.
- Spacing scale (4px base): 4, 8, 12, 16, 20, 24, 32, 40, 48. Screen padding 20px. Gap between
  cards 12px.
- Elevation: flat. Use one soft shadow only for floating elements (nav pill, bottom sheet):
  `0 8px 24px rgba(32,31,31,0.12)`.

## 5. Components

**Hero budget card (lime)** — inspired by "68% Plan Expenses"
- Lime card, ink text. Large `%` (hero size) plus a label ("of monthly budget used").
- A thick pill progress bar: ink fill, hatched remainder.
- Under it, in words: "₹6,800 spent of ₹10,000". If no budget is set: "₹6,800 spent this month".

**Dark history card (ink)** — inspired by "Expenses History"
- Ink card with white amounts in `--text-amount` and a category dot + name in `--color-muted-on-dark`.
- Right side: round action buttons (outlined white). **Each must have a text label below it or
  be replaced by a single labelled "Edit" button.** No icon-only actions.
- Relative date ("Today", "Yesterday", "12 Aug") on the right in muted text.

**Quick tiles** — inspired by "Car" / "Income"
- 2-up tiles (radius 20). Ink tile or green tile, with an icon top-left, a ↗ round button top-right and the label bottom-left.
- We use them on Home for **Udhaar** (green: "Others owe you ₹1,200") and **Cash in hand** (ink).

**Calendar month grid** — inspired by the August calendar
- Round day cells (min 44px; the grid fills the width). Grey circle = no spending. **Lime circle =
  has entries.** Today gets an ink ring. The selected day is ink with white text.
- Tap a day to show that day's entries and day total below the grid.
- Above the grid: "‹ December 2026 ›" with large, labelled arrow buttons (not just a dropdown).

**Category budget row** — inspired by "Financial / Bills & Utilities"
- Category name (heading) on the left, "of ₹9,200" muted on the right.
- A thick pill bar: ink fill (or warning/danger when ≥80% / >100%), hatched remainder.
- Below the bar: the amount spent, plus a status word when needed ("Almost at limit", "Over by ₹400").

**Half-gauge (Insights)** — inspired by "Total Expenses $1420"
- A semicircle split into category arcs (fixed category colours), with the total amount in the
  centre and a "Total spent" label. Under it there is always a list legend with names and
  amounts, so users never have to read the chart alone.

**Change badge** — inspired by "+4%" / "+15% that last month"
- A small pill: ink with white text, or green with ink text. Text is always explicit:
  "+15% vs last month".

**Round icon button**
- 48px circle, ink with a white icon (or white with an ink icon on ink cards). It **always** has a visible
  label next to or below it, except Back (which shows "Back" text, like the reference) and
  Close (× with aria-label).

**Primary button**
- Full width, 56px tall, pill radius, ink background, white text (`--text-label`, 18px at least).
  The main CTA ("+ Add expense", "Save") may use **lime with ink text**.

**Bottom navigation** — adapted from the floating pill nav
- Floating ink pill, 12px from the bottom (above the safe area), 4 items.
- **Every item shows icon + label** (the reference uses icons only, which we change on purpose).
- The active item is a lime pill with an ink icon + label. Inactive items are white icon + label at 85% opacity.
- Height ≥ 64px. Each target ≥ 48px.

**Keypad (Add expense)**
- 3×4 grid of round grey (`--color-surface`) keys, at least 64px, digits at 28px. ⌫ key labelled
  "Delete". The amount display above uses `--text-hero` with a ₹ prefix.

**Category tiles (Add expense)**
- 3-column grid, radius 20, surface background, icon + name (2 lines allowed). The selected
  tile is lime with an ink border and a ✓.

**Snackbar**
- Ink pill at the bottom above the nav, white text, lime "Undo" text button (13.2:1 on ink).

## 6. Credit

- **More screen footer:** "Made by Roy" in `--text-caption`, muted, centred, with the app version
  below it ("Hisaab v1.0.0").
- **About section** (More → About): the app name, version, "Made by Roy", and a design-inspiration
  line: "Visual style inspired by Spendrova by Roohi Koohi."
- **PDF export footer:** "Generated by Hisaab · Made by Roy".
- The credit text lives in i18n files (`about.madeBy`). Keep "Roy" untranslated.

## 7. Starter tokens (`src/styles/tokens.css`)

```css
:root {
  --color-lime: #CEF62E;
  --color-ink: #201F1F;
  --color-white: #FFFFFF;
  --color-surface: #F2F2F2;
  --color-green: #30E48D;
  --color-blue: #61A4F4;
  --color-muted: #6B6B6B;
  --color-muted-on-dark: #A8A8A8;
  --color-danger: #C62828;
  --color-warning: #B45309;
  --color-success-text: #1F7A4D;

  --font-sans: -apple-system, BlinkMacSystemFont, "Inter", "Noto Sans Devanagari", system-ui, sans-serif;
  --text-scale: 1; /* 1 | 1.25 | 1.5 from the text-size setting */
  --text-hero: calc(48px * var(--text-scale));
  --text-amount: calc(32px * var(--text-scale));
  --text-title: calc(24px * var(--text-scale));
  --text-heading: calc(20px * var(--text-scale));
  --text-body: calc(18px * var(--text-scale));
  --text-label: calc(16px * var(--text-scale));
  --text-caption: calc(14px * var(--text-scale));

  --radius-card: 28px;
  --radius-sheet: 32px;
  --radius-tile: 20px;
  --radius-input: 16px;
  --radius-pill: 999px;

  --shadow-float: 0 8px 24px rgba(32, 31, 31, 0.12);
  --hatch: repeating-linear-gradient(135deg, transparent 0 6px, rgba(32,31,31,0.18) 6px 7px);
}
```
