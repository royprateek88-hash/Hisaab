# AGENTS.md — Project rules for Antigravity

> Antigravity loads this file automatically on every task. These rules always apply.
> The full product spec and phase-by-phase build order live in `docs/BUILD_PLAN.md`.

## 1. What we are building

**Hisaab** (working title): a mobile-first PWA for logging daily expenses. It replaces the paper
expense diary. Two kinds of users matter equally:

- **Older users** (e.g. a parent who keeps a handwritten diary). They are not comfortable with
  small text, hidden gestures or jargon.
- **Younger users** who want speed, UPI capture and insights.

If a choice works for one group and not the other, **design for the older user first**.

## 2. How to work on this project

1. **Always plan first.** Use `/plan` (or "use plan mode") for every phase. Show the
   implementation plan and wait for my approval before writing code.
2. **Do one phase at a time** from `docs/BUILD_PLAN.md`. Do not start the next phase or add
   features from later phases early.
3. **Verify every phase.** Run the app, open it in the browser at a **375 × 812** viewport,
   click through every acceptance criterion and capture screenshots. Run the tests.
   Then tick the phase's checkboxes in `docs/BUILD_PLAN.md`.
4. **Ask instead of guessing.** If the spec is unclear or two rules conflict, stop and ask.
   Do not invent product behaviour.
5. **Keep changes small and readable.** Prefer simple code over clever code. No new
   dependency unless the plan names it or I approve it.

## 3. Tech stack (do not change without asking)

| Concern | Choice |
|---|---|
| Framework | React 18 + TypeScript (strict) + Vite |
| Styling | Tailwind CSS, driven by design tokens in `src/styles/tokens.css` |
| PWA | `vite-plugin-pwa` (Workbox), offline-first, installable |
| Local database | IndexedDB via **Dexie** (+ `dexie-react-hooks`) |
| Routing | React Router |
| i18n | `i18next` + `react-i18next` (English + Hindi at launch; structure for more) |
| Dates | `date-fns` |
| Icons | `lucide-react` |
| OCR (later phase) | `tesseract.js`, lazy-loaded only when needed |
| Export (later phase) | SheetJS (`xlsx`) for Excel/CSV; print stylesheet for PDF |
| Tests | Vitest + React Testing Library; Playwright for end-to-end flows |
| Hosting | Any HTTPS static host (Vercel / Netlify / Firebase Hosting) |

There is **no backend**. All data stays on the device. Never send expense data or bank SMS text
to any server.

## 4. Design system

- **The design system is `design/DESIGN_SYSTEM.md`.** Read it before any UI work. Follow its
  colour, type, shape and component specs exactly. Screenshots are in `design/reference/`.
  Reference React components (if any) are in `design/components/` (see §4a).
- Style in short: a light app, **lime `#CEF62E`** hero cards and highlights, **ink `#201F1F`** cards
  and buttons, very rounded shapes, big light-weight amounts, hatched progress bars, a floating
  pill bottom nav.
- Put every visual value in `src/styles/tokens.css` (starter tokens are in DESIGN_SYSTEM.md §7)
  and map them in `tailwind.config`. **No hard-coded colours, font sizes or spacing in components.**
- **Never put white text on lime, green or blue.** Use ink.
- Do not bundle SF Pro (licence). Use the font stack from DESIGN_SYSTEM.md §3.
- If the reference conflicts with the accessibility rules below, **the accessibility rules win**
  (e.g. the nav gets labels, icon actions get labels, grey text is darkened). Tell me about any
  new conflict you find.
- **Credit:** show "Made by Roy" as specified in DESIGN_SYSTEM.md §6. Do not remove it.

### 4a. Reference React components
- Components I paste or supply live in `design/components/` as **references, not final code**.
- Rebuild them inside `src/components/` (or the feature folder) so they: use our tokens instead
  of hard-coded values, are TypeScript-typed, follow §5 accessibility rules, have their text in
  i18n, use ₹ / paise, and add no new dependency without approval.
- Each reference file's header comment says which screen/phase it belongs to and what to keep.
  If it doesn't, ask.

## 5. Accessibility and ease-of-use rules (non-negotiable)

- **Text:** base body size 18px. Nothing on screen below 14px. Line height ≥ 1.5.
- **Text-size setting:** Normal / Large / Extra large (100% / 125% / 150%), applied through a root
  CSS variable. Every screen must still work at 150% (no clipped or overlapping text).
- **Touch targets:** at least 48 × 48px, with 8px or more between targets.
- **Contrast:** WCAG AA at minimum (4.5:1 for body text). No light-grey text for important info.
- **Labels:** every icon has a visible text label. No icon-only buttons except a universally
  understood close (×), and that one still has an `aria-label`.
- **No hidden gestures.** Swipe, long-press and double-tap may be shortcuts, but there must
  always be a visible button for the same action.
- **Undo, not "Are you sure?"** Deletes happen immediately and show an "Undo" snackbar for
  6 seconds (soft delete via `deletedAt`). Use a confirmation dialog only when data is gone
  for good, such as "Delete all data".
- **One primary action per screen**, visually obvious.
- **Bottom navigation:** at most 4 items, icon + label: Home, Diary, Insights, More.
- **Plain language:** say "message from your bank", not "SMS parsing". All UI copy goes in
  i18n files, never hard-coded.
- **Feedback:** every save shows a clear confirmation (for example "Saved ✓ ₹450 · Groceries").
- **Motion:** gentle and short. Respect `prefers-reduced-motion`.
- **Fonts:** must render Devanagari (e.g. Noto Sans + Noto Sans Devanagari, self-hosted for offline).
- Semantic HTML, proper `<label>`s, visible focus rings, screen-reader-friendly amounts
  (e.g. "450 rupees").

## 6. Money, numbers and dates

- **Store amounts as integers in paise** (₹450.50 → `45050`). Never use floats for money.
- **Show amounts** with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`.
  This gives the Indian grouping ₹1,00,000. Hide `.00` when there are no paise.
- **Store dates** as local ISO dates (`YYYY-MM-DD`) for the expense day, plus full timestamps for
  `createdAt` / `updatedAt`. The default timezone is the device's.
- All totals are calculated from the database. **Never store running totals.**

## 7. Code conventions

- Folder layout:
  ```
  src/
    app/            routing, providers, layout, bottom nav
    features/       one folder per feature (add-expense, diary, insights, recurring,
                    udhaar, cash, upi-capture, budgets, settings, backup, guide)
    components/     shared UI (Button, AmountText, Snackbar, Sheet, CategoryTile…)
    db/             Dexie schema, migrations, repositories
    lib/            pure helpers (money, dates, sms-parser, fingerprint, i18n)
    styles/         tokens.css, global.css
    locales/        en/*.json, hi/*.json
  ```
- Business logic (money maths, SMS parsing, recurring generation, budgets) lives in **pure,
  unit-tested functions** in `lib/` or the feature folder, not inside components.
- Database access only goes through repository functions in `db/`.
- Every Dexie schema change gets a new version with a migration. Never wipe user data.
- Components stay small (aim for under 150 lines). Use clear names, no abbreviations.

## 8. Definition of done (every phase)

- [ ] All acceptance criteria for the phase pass in the browser at 375px width
- [ ] Works offline after the first load
- [ ] Works at 150% text size
- [ ] All new strings exist in `en` and `hi` locale files
- [ ] Unit tests for new logic; existing tests still pass; `tsc` has no errors; lint is clean
- [ ] Screenshots of the key screens attached to the walkthrough
- [ ] Checkboxes ticked in `docs/BUILD_PLAN.md`
