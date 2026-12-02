# Hisaab: Product spec and build plan

> **How to use this file in Antigravity:** open the project, then for each phase type
> `/plan Build Phase N from docs/BUILD_PLAN.md` (or run the `/build-phase` workflow).
> Review the implementation plan, approve it, let the agent build it, then check its
> walkthrough before moving on. Project-wide rules are in `AGENTS.md`.

---

## Part A — Product spec

### A1. Goal
Logging an expense should take **under 5 seconds**, totals should **always be correct**, and
the app should be **self-explanatory for a 60-year-old and a 20-year-old alike**.

### A2. Screens and navigation

Bottom nav (icon + label): **Home · Diary · Insights · More**

| Screen | Purpose |
|---|---|
| **Home** | **Lime hero card:** this month's total, plus % of budget with a hatched progress bar (or just the total if no budget is set). Today's total below it. A large lime **"+ Add expense"** button and an **"Add from bank message"** button. **Quick tiles:** Udhaar (green) and Cash in hand (ink). The payment-found banner (Phase 5). Gentle nudges (Phase 3). An **ink "Recent expenses" card** with the last 5 entries. |
| **Add expense** (full-screen sheet) | Step 1: amount keypad. Step 2: category tiles. Step 3 (optional, collapsed under "More details"): payment mode, note, date, bill photo. A big **Save** button. |
| **Diary** | A **calendar month grid** (lime days = days with entries, today ringed) with "‹ Dec 2026 ›" and the month total. Tap a day to show its entries and **day total** below the grid. A **List** toggle switches to the classic diary page (entries grouped by day with day totals). Search and filter (category, payment mode). Tap an entry to edit. |
| **Insights** | Plain-language summary sentences, a **half-gauge** of spending by category with a list legend, **category budget rows** (hatched bars), and a "+15% vs last month" change badge. |
| **More** | Udhaar (lent/borrowed), Recurring expenses, Cash in hand, Budgets, Categories, Auto-add UPI payments (guide), Import bank statement, Backup & export, Language, Text size, Reminders, Help, About. **Footer: "Made by Roy"** plus the app version. |

The visual design follows `design/DESIGN_SYSTEM.md` (lime/ink style from the Spendrova reference).

### A3. Features

**Core**
1. **Quick add:** keypad first, then category tiles, then save. Date defaults to today and
   payment mode defaults to the last one used.
2. **Automatic totals:** day, week, month and category totals, always calculated from the data.
3. **Diary view** with day groups and day totals.
4. **Edit and delete** with Undo (soft delete).
5. **Categories:** a default set with icons (Groceries, Vegetables & Fruits, Milk, Food & Eating
   out, Travel/Auto/Fuel, Bills & Recharge, Rent, Medicine & Health, Shopping & Clothes,
   Education, House help, Gifts & Festivals, Other). Users can add, rename, reorder and hide
   categories. Hiding keeps past data.
6. **Indian number format** everywhere.

**Fixing "I forgot to log it"**
7. **Recurring expenses:** daily, weekly or monthly (e.g. milk daily ₹60, rent on the 1st).
   Entries are generated when the app opens, for every due date since the last run. They are
   marked "Auto-added", and the user can edit or skip any of them.
8. **Quick note:** save just an amount plus free text ("auto 80"). It appears in a
   "Needs a category" list on Home until it is sorted.
9. **Reminders:** see A5, decision 1.
10. **Voice entry:** a mic button on Add. "200 sabzi" fills ₹200 and the Vegetables category.
    Supports `en-IN` and `hi-IN`. Only shown when the browser supports speech recognition.

**Money tracking**
11. **Payment mode** for each entry: Cash / UPI / Card / Other.
12. **Cash in hand:** opening balance + cash added (ATM withdrawal, received) − cash expenses.
    Includes an "Adjust balance" option, so the user can match the app to their actual wallet.
13. **Udhaar (lent/borrowed):** person, amount, direction, date, optional reminder date,
    partial or full settle, settled history. Totals: "Others owe you ₹X · You owe ₹Y".
14. **Gentle budgets:** an optional monthly limit per category. The bar is green below 80%,
    orange from 80–100%, and red over 100%. No pop-up alarms.
15. **Plain-language insights,** e.g. *"This month you spent ₹1,800 more on Groceries than last
    month."* and *"Your biggest spend this week: Travel, ₹2,300."*
16. **Bill photo:** optional, attached to an entry. Compressed on the device (max 1600px,
    JPEG ~0.7). Shown only when attached: a 📎/thumbnail icon on the entry, tap to view
    full screen. Entries without a photo show nothing extra.

**UPI capture** (details in A4)
17. Paste from bank message (Android + iPhone).
18. Android share menu: share the bank message (text) or a payment screenshot (OCR) to the app.
19. iPhone Shortcuts: a share-menu Shortcut and a Messages automation.
20. Duplicate protection and a "Not an expense" option.
21. In-app setup guide for each platform.

**Data safety and records**
22. **Backup:** export everything as a JSON file, and restore from it. A monthly "Back up your
    data" nudge.
23. **Export** a month or custom range to Excel/CSV and to PDF (print view).
24. **Import bank statement (CSV):** match rows against logged entries and show the missing
    ones, so each can be added with one tap.
25. Call `navigator.storage.persist()` on first run, to lower the risk of the browser clearing
    data.

**Out of scope for now:** shared family book, accounts/login, cloud sync, multiple currencies.

### A4. UPI capture design

**Shared SMS reader** (`lib/sms-parser.ts`, pure and heavily unit-tested)
- Input: raw message text. Output:
  `{ amountPaise, direction: 'debit'|'credit'|'unknown', payee?, upiRef?, bank?, date? }`
  or `null`.
- Recognise amounts written as `Rs`, `Rs.`, `INR`, `₹`, with or without commas and decimals.
- Debit words: debited, sent, paid, spent, withdrawn, transferred, "trf to".
  Credit words: credited, received, refund, reversed.
- **Ignore** OTP messages and promotional messages (no amount + debit word).
- Payee: from patterns like `to <NAME>`, `VPA <id>@<psp>`, `Info: UPI/<...>/<NAME>`.
- Unit-test fixtures: at least 25 realistic **made-up** messages covering SBI, HDFC, ICICI,
  Axis, Kotak, PNB, Bank of Baroda, Paytm Payments Bank styles, and GPay/PhonePe-style
  wording, plus OTPs, credits and promos that must be rejected.

**Duplicate protection**
- Fingerprint = UPI reference number if present, otherwise a hash of (amount + payee + date +
  normalised text). Store processed fingerprints in a `processedMessages` table.
- If a fingerprint has already been processed, show *"This payment is already added"* with a
  link to that entry.

**Paste from bank message** (both platforms)
- A visible button on Home and on Add. Read the clipboard only on tap (`navigator.clipboard.readText()`).
  iPhone will show its own "Paste" prompt, which is expected.
- Fallback when clipboard access fails: a text box with "Paste the message here".

**Android share menu** (Web Share Target)
- `share_target` in the manifest: text (GET with `title`/`text` params) at first, then images
  (POST multipart, handled in the service worker, passed to the app through IndexedDB).
- Shared text goes through the SMS reader and then the pre-filled confirm screen.
- Shared image: OCR with tesseract.js (lazy-loaded, English) → SMS reader → confirm screen.
  Show "Reading your screenshot…" while it runs.

**iPhone** (Web Share Target is not supported on iOS)
- **Important:** when a Shortcut opens a link, iOS opens Safari, and Safari's storage is
  separate from the home-screen app. So **Shortcuts must not open a link to save data.** They
  copy the message to the clipboard and show a notification. The user opens the app and taps
  **"Add from bank message"**.
- Provide two ready-made Shortcuts (iCloud links stored in config, so they can be updated
  without a deploy):
  1. **Share-menu Shortcut:** accepts text, copies it, shows the notification.
  2. **Messages automation Shortcut:** receives message content → If it contains "OTP",
     "credited" or "refund", stop → copy to clipboard → notification *"₹… paid. Open Hisaab
     to save."*
- When the app opens on iPhone, highlight the "Add from bank message" button for a short time.

**Confirm screen** (shared by every capture method)
- Pre-filled amount, payee as the note, date, payment mode = UPI. The user picks a category
  and taps Save.
- Secondary buttons: **"Not an expense"** (stores the fingerprint, saves nothing) and
  **"Edit details"**.

**In-app guide** (`features/guide`)
- Detect the platform and show only the matching guide.
- Entry points: an optional onboarding step ("Want payments added automatically? 2 minutes" ·
  Set up now / Later), More → Auto-add UPI payments, and a "How does this work?" link on the
  banner and confirm screen.
- Format: one step per screen, a big screenshot with the tap target circled, 1–2 short
  sentences, a "Step X of Y" progress bar, big Next/Back buttons, "Show me again".
  The iPhone guide also gets a 15–20 second screen recording.
- **Android (3 steps):** pay → open the bank message, press and hold, tap Share, choose Hisaab →
  check, pick a category, Save. **Test it:** share any old bank message now.
- **iPhone (5 steps):** what we'll set up (one time) → open Shortcuts → Automation → **+** →
  Message, "Message contains" **debited** → **Run Immediately**, then add our Shortcut using the
  button → how it works day to day. **Test it:** copy any old bank message, then come back,
  tap the button, and see ✅ *"It works!"*
- **"Something not working?"** section: the bank uses a different word (offer debited / sent /
  paid; set up one automation per word), notifications are off, a payment was added twice
  (explain duplicate protection), and the Paste button as a fallback.
- **"Ask someone to help":** shares the guide link over WhatsApp/share sheet (Web Share API).
- Last screen of both guides: *"You can always tap **Add from bank message** too."*
- All guide text is in i18n files (en + hi). Screenshots live in `public/guide/{platform}/{lang}/`.

### A5. Decisions and known platform limits

1. **Reminders.** A PWA without a server cannot reliably fire a notification at a set time.
   - v1: **in-app nudges.** On opening, if nothing was logged yesterday, show *"Did you
     spend anything yesterday?"* with a one-tap "Add for yesterday".
   - iPhone: the guide offers an optional **time-of-day Shortcut automation** that shows a
     daily reminder notification.
   - Later (needs approval): real push reminders with Firebase Cloud Messaging and a
     scheduled function. iOS supports web push only for apps added to the home screen.
2. **Voice:** feature-detect `SpeechRecognition`/`webkitSpeechRecognition` and hide the mic if
   it is missing. Parsing reuses a keyword → category map (en + hi + Hinglish, e.g. sabzi,
   doodh, kiraya, dawai, auto).
3. **Privacy:** messages are parsed only on the device. Store only the parsed fields and the
   fingerprint, never the full message text (unless it's needed for the note the user saves).
4. **Storage:** home-screen apps on iOS keep their data, but a browser tab might not. Encourage
   install (an "Add to Home Screen" helper) and monthly backups.

### A6. Data model (Dexie)

```ts
expenses:      id, amountPaise, categoryId?, date (YYYY-MM-DD), note?, paymentMode,
               photoId?, source ('manual'|'voice'|'paste'|'share'|'ocr'|'recurring'|'import'),
               fingerprint?, recurringId?, needsCategory (bool),
               createdAt, updatedAt, deletedAt?
categories:    id, nameKey | customName, icon, color, order, hidden, monthlyBudgetPaise?
recurring:     id, amountPaise, categoryId, paymentMode, note?, frequency
               ('daily'|'weekly'|'monthly'), weekday?, dayOfMonth?, startDate,
               endDate?, lastGeneratedDate?, active
cashMovements: id, amountPaise, type ('opening'|'added'|'adjustment'), date, note?
udhaar:        id, person, amountPaise, direction ('lent'|'borrowed'), date,
               remindOn?, settlements: [{ amountPaise, date }], settledAt?, note?
photos:        id, blob, width, height, createdAt
processedMessages: fingerprint (primary key), expenseId?, ignored (bool), at
settings:      key (primary key), value  — language, textSize, lastBackupAt,
               onboardingDone, lastPaymentMode, ...
```

---

## Part B — Build phases

Each phase ends with the **Definition of done** in `AGENTS.md`. Do not start a phase until the
previous one is ticked.

### Phase 0 — Foundations
- [x] Vite + React + TS + Tailwind + vite-plugin-pwa scaffold. Installable, with offline app shell.
- [x] `tokens.css` from `design/DESIGN_SYSTEM.md` §7. Self-host Inter + Noto Sans Devanagari
      (system SF Pro on iPhone).
- [x] i18n set up (en, hi) with a language switch.
- [x] Text-size setting (100/125/150%) applied app-wide.
- [x] Dexie schema v1 with all tables from A6, repositories, default categories seeded.
- [x] App layout, floating pill bottom nav (icon + label, lime active pill) for Home, Diary,
      Insights, More, with empty states.
- [x] Shared components from DESIGN_SYSTEM.md §5: Button (ink + lime), RoundIconButton (labelled),
      AmountText (small paise), HeroCard, InkCard, QuickTile, ProgressBar (hatched),
      ChangeBadge, Snackbar (with Undo), Bottom sheet, CategoryTile, Keypad.
- [x] More screen footer + About section with the "Made by Roy" credit.
- [x] A `/dev/components` page showing every shared component (development builds only), for
      visual review.
- [x] `lib/money.ts` (paise ↔ rupees, en-IN formatting) with tests.

**Acceptance:** the app installs on Android and iPhone, opens offline, the language and text-size
switches work across every screen, and Lighthouse PWA checks pass.

### Phase 1 — Quick add, diary and totals
- [x] Add flow: keypad → category tiles → Save (date = today, mode = last used).
- [x] "More details": payment mode, note, date picker.
- [x] Save confirmation snackbar.
- [x] Home: today total, month total, last 5 entries.
- [x] Diary: calendar month grid (lime = has entries), tap a day → entries + day total; List toggle
      with day groups and day totals; month switcher with month total; tap to edit.
- [x] Delete with Undo (soft delete).
- [x] Search and filter in the Diary.
- [x] Quick note entries ("Needs a category" list).

**Acceptance:** a new user logs an expense in ≤ 3 taps after typing the amount. Totals are correct
after add, edit, delete and undo (unit + e2e tests). Everything works at 150% text size.

### Phase 2 — Categories, payment modes, cash in hand, bill photo
- [x] Category management (add, rename, icon, colour, reorder, hide).
- [x] Payment mode on all entries, plus a filter.
- [x] Cash in hand: opening balance, cash added, adjust, live balance on More/Home.
- [x] Bill photo: capture/upload, compress, thumbnail and 📎 only when present, full-screen view,
      remove photo.

**Acceptance:** the cash balance matches the hand-calculated value across 20 mixed entries
(unit test). The photo appears only on entries that have one.

### Phase 3 — Recurring, nudges, budgets, insights
- [x] Recurring expenses CRUD + generation on app open (catch-up for missed days, no duplicates).
- [x] "Auto-added" label + skip/edit.
- [x] In-app nudge: "Did you spend anything yesterday?"
- [x] Monthly budgets per category with green/orange/red bars.
- [x] Insights: plain-language sentences (en + hi), half-gauge by category + list legend,
      category budget rows, change badge vs last month.
- [x] Home hero card switches to "% of budget" once a total monthly budget is set.

**Acceptance:** recurring generation is correct across month ends, leap years and an app left
closed for 10 days (unit tests). The insight sentences read naturally in both languages.

### Phase 4 — Udhaar
- [x] Add lent/borrowed, partial settle, full settle, history.
- [x] Summary: "Others owe you ₹X · You owe ₹Y".
- [x] "Remind on" date surfaces as an in-app nudge on Home.

**Acceptance:** partial settlements reduce the balance correctly, and settled items move to history.

### Phase 5 — UPI capture + guide
- [x] `sms-parser.ts` with ≥ 25 fixtures (see A4), all passing.
- [x] Fingerprints + `processedMessages` duplicate protection.
- [x] Confirm screen with "Not an expense".
- [x] "Add from bank message" (clipboard on tap + paste-box fallback).
- [x] Android Web Share Target: text.
- [x] Android Web Share Target: image → OCR → confirm.
- [x] iPhone Shortcuts (share-menu + Messages automation) defined, links in config, highlight
      on open.
- [x] In-app guide for both platforms, troubleshooting, "Ask someone to help", Test-it step.
- [x] Onboarding step offering setup.

**Acceptance:** each fixture parses to the expected result. Sharing the same message twice
creates only one entry. The guide only shows the current platform's steps. It's tested on a real
Android phone and a real iPhone.

### Phase 6 — Voice entry
- [x] Mic button (only if supported), en-IN / hi-IN based on app language.
- [x] Parse "200 sabzi", "doodh 60", "auto ke 80" → amount + category, with a confirm before
      saving.

**Acceptance:** 20 spoken-phrase fixtures parse correctly (unit tests on the text parser).

### Phase 7 — Backup, export, statement import
- [x] JSON backup/restore (with version field + validation), monthly backup nudge.
- [x] Excel/CSV export for a month or range. PDF via a clean print view (footer: "Generated by
      Hisaab · Made by Roy").
- [x] Bank statement CSV import → column-mapping step → list of unmatched debits → one-tap add.
- [x] `navigator.storage.persist()` + "Add to Home Screen" helper.

**Acceptance:** backup → wipe → restore gives identical data (e2e). The export opens correctly in
Excel and Google Sheets with ₹ amounts.

### Phase 8 — Polish and launch
- [x] First-run onboarding (language, text size, optional UPI setup), max 4 screens.
- [x] Full accessibility audit (contrast, targets, screen reader, 150% text) and fixes.
- [x] Performance: initial JS < 200 KB gzipped (OCR and xlsx lazy-loaded).
- [ ] Real-device test with an older user. Note confusion points and fix them.
- [ ] Deploy to HTTPS hosting.

---

## Part C — Changelog of decisions
Add a line here whenever we change the plan.
- 2026-12-02: Shared family book removed from scope. UPI capture via paste / Android share /
  iPhone Shortcuts (+ Messages automation). In-app setup guide added.
- 2026-12-02: Visual design set from the Spendrova reference (lime #CEF62E / ink #201F1F).
  Adapted for accessibility: nav and actions get labels, grey text darkened, no white text
  on lime/green/blue, SF Pro replaced by the system stack + Inter. Diary gets a calendar
  view. "Made by Roy" credit added (More footer, About, PDF export).
