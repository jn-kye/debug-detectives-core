# Tier Pack Contract — How to Build Your Own 5 Rounds

Everything you customize for your assigned tier lives inside **`src/tier-pack/`**.  
You have full creative freedom over your theme, mini-app ideas, colors, and bugs—as long as your `tierPack` satisfies this contract.

---

## 1. Difficulty Rules by Tier

| Tier | Target Audience | Allowed Bug Types | What to Avoid |
| :--- | :--- | :--- | :--- |
| **Tier 1** | Zero coding experience | Visual HTML & CSS only (invisible/low-contrast text, overlapping elements, squished/clipped shapes, HTML text typos) | Broken JavaScript, complex CSS Grid math, multi-file refactors |
| **Tier 2** | Beginner to intermediate | Functional JS & DOM (CSS/JS class mismatch, typo in `data-*` attribute, variable-name slip on click, wrong `event.key` casing, missing listener) | Errors thrown on initial page load, async race conditions |
| **Tier 3** | Advanced | Math & logic bugs (unweighted vs. weighted averages, inverted comparisons `>=` vs `<=`, off-by-one boundaries) + 1 visual + 1 functional bug | Obscure browser quirks; bugs must be provable with test cases |

---

## 2. Universal Round App Rules (All 15 Mini-Apps)

1. **Plain HTML, CSS, and JS only** — No libraries, CDNs, external fonts, or external image files. Use system fonts, emoji, CSS shapes, or inline SVG.
2. **Body-only HTML** — Write only what goes inside `<body>` (no `<!DOCTYPE>`, `<html>`, `<head>`, or `<body>` tags).
3. **Works at ~600px and full width** — Round apps render inside the platform's preview pane (~450–650px wide on laptops). Avoid fixed `width: 900px` layouts that cause horizontal scrollbars.
4. **Zero errors on page load** — Even in the buggy starter code, loading the page must never throw an uncaught JS error.
5. **Independent bugs** — In Rounds 1–3, fixing Bug 1 is never required to trigger or see Bug 2, 3, or 4.
6. **Beginner-readable code** — Consistent indentation, descriptive IDs/classes, short functions, and **never** include comments like `// BUG` or `/* fix this */`.
7. **Small reference fixes** — Every bug in Rounds 4–5 should be fixable in roughly **1 to 4 lines** (`maxSmallChangeLines`).

---

## 3. Round Structure Inside `src/tier-pack/tier.config.ts`

Your `tierPack` exports:
- **Rounds 1–3 (`kind: "spot"`):**
  - `starterCode`: `{ html, css, js }`
  - `categories`: list of bug category labels shown in the Spot picker (e.g. `["Contrast", "Layout / Overlap", "Shape / Sizing", "HTML Typo"]`)
  - `bugs`: **exactly 4** `SpotTarget` entries, each with:
    - `id`, `label` (shown on checklist *after* spotted), `category` (must match one of `categories`)
    - `selectorHints`: CSS classes, `#ids`, or tag names that match the clicked element (or its ancestor) in the preview
    - `explanation`: 1-sentence takeaway shown after spotting
- **Rounds 4–5 (`kind: "debug"`):**
  - `starterCode`: `{ html, css, js }` (with **1 deeper bug** echoing a bug family from Rounds 1–3)
  - `maxSmallChangeLines`: e.g. `4` (used for the `+30` small-change bonus)
  - `checkpoints`:
    - `spot`: prompt + 3–4 multiple-choice options + `correctOptionId` (`+30` pts)
    - `clues`: prompt + 3–4 file/selector options + `correctOptionId` (`+40` pts)
    - `guess`: prompt + 3–4 root-cause options + `correctOptionId` (`+50` pts)
  - `hints`: **3 progressive hints** (`cost: 10`, `20`, `40`) — nudge → exact file & rule/function → near-answer
  - `checks`: array of `BehaviorCheck` items (`+200` pts split across checks, all must pass to close the case!). Always include:
    - **Bug fix checks** verifying the broken behavior now works.
    - **Regression checks** verifying existing working features weren't accidentally broken.

---

## 4. Available `BehaviorCheck` Assertions

Each check runs inside the isolated iframe and returns `{ passed: boolean, detail: string }`:

- `text-equals`: `{ selector, expected, trim? }`
- `text-contains`: `{ selector, expected }`
- `contrast-min`: `{ selector, minRatio }` (computes foreground vs. effective background contrast ratio)
- `no-overlap`: `{ selectorA, selectorB }` (verifies bounding boxes don't intersect)
- `box-square`: `{ selector, tolerancePx? }` (verifies `width === height`)
- `element-count`: `{ selector, expected }`
- `has-class`: `{ selector, className, expected: boolean }`
- `actions`: optional array of setup steps run *before* checking (`{ type: "click" | "fill" | "select" | "pressKey" | "wait", selector?, value?, key?, ms? }`)

See `src/tier-pack/rounds/round4.ts` and `round5.ts` for working examples of both contrast/visual checks and interactive JS click-flow checks!

---

## 5. Pre-Flight Checklist Before Sharing Your Tier

- [ ] `npm run build` passes with 0 TypeScript errors.
- [ ] Every Round 1–3 bug can be clicked and categorized cleanly in `Spot Bug 🔍` mode (test `Test App` first if the bug needs an interaction to appear).
- [ ] Every Round 4–5 bug passes all `checks` when you apply your intended fix—and also passes if you apply a reasonable alternative fix (e.g. `white` instead of `#ffffff`).
- [ ] Opening `/host` in demo mode lets you play through Rounds 1 → 5 end-to-end with 0 browser console errors.
