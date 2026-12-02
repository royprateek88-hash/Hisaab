---
description: Build the next unfinished phase from docs/BUILD_PLAN.md
---

1. Read `AGENTS.md` and `docs/BUILD_PLAN.md`. Also read the files in `/design` if this phase includes UI.
2. Find the first phase that still has unticked checkboxes. Tell me which phase it is.
3. Write an implementation plan for **only that phase**: files to create or change, new
   dependencies, data/schema changes and migrations, and how you will test each acceptance
   criterion. Stop and wait for my approval.
4. After approval, build it. Write the unit tests alongside the logic.
5. Verify: run the tests, `tsc` and lint, start the dev server, open the browser at 375 × 812,
   and click through every acceptance criterion. Repeat at 150% text size and in Hindi.
6. Produce a walkthrough with screenshots. List anything that is not done or that needs a
   decision from me.
7. Tick the completed checkboxes in `docs/BUILD_PLAN.md`. Add any decisions we made to Part C.
