# Start Here — What We Are Building (In Simple Terms)

Welcome! This repository is the **shared starter kit** for **Debug Detectives 2.0**, a live online workshop where students team up on Zoom to find and fix bugs in real web pages.

Instead of sending students to CodePen, we built our own free, self-hosted game platform (**Vercel + Supabase**). Each of the **3 tiers** (Tier 1, Tier 2, Tier 3) forks this repository, swaps in its own 5 mini-apps inside `src/tier-pack/`, and deploys its own website.

---

## 1. What Students Actually Do During the Workshop

1. **Join a Session (No Accounts Needed)**
   - The facilitator creates a session on `/host` and shares a short code (for example, `SPRINT-4821`).
   - Students open the tier website, type the session code + their name, and pick one of **10 team slots** (`Team 1` to `Team 10`, up to 5 students per team) to match their Zoom breakout room.
   - Refreshing the browser automatically puts them right back into their team.

2. **Play 5 Rounds Inside One Overall Timer (45 minutes)**
   - **Rounds 1, 2, and 3 — Spot at a Glance (Warm-up)**
     - Students see a working (or visually broken) mini-app.
     - They toggle between **`Test App`** (click/type normally to trigger bugs) and **`Spot Bug 🔍`** (hover with a magnifier and click the broken element).
     - Clicking an element opens a category picker (*Contrast*, *Layout*, *Typo*, *Interaction*, *Math/Logic*, etc.). Finding all **4 bugs** closes the case!
   - **Rounds 4 and 5 — Guided Debugging (Real Code)**
     - Now students fix **1 deeper bug** per round (related to the bug types they spotted in Rounds 1–3) using a **5-step detective framework**:
       1. **Spot the symptom** — What looks or acts wrong?
       2. **Look for clues** — Which file and section is responsible?
       3. **Make a guess** — What is causing it?
       4. **Test** — Run live behavioral checks in the sandboxed preview.
       5. **Fix** — Edit the HTML, CSS, or JS and submit!
     - Each step has an optional **Hint** button (costs points so teams think before peeking).
     - **Any valid fix passes:** We don't compare their code word-for-word against a cheat sheet. Instead, the platform runs their code in a sandbox and checks if the *behavior* actually works (plus checks that nothing else broke).

3. **How 4–5 Teammates Work Together**
   - **Shared progress:** Spots, checkpoint answers, unlocked hints, and scores sync live across all teammates on the same team.
   - **Private code editor:** In Rounds 4–5, every teammate can type and test in their own editor without overwriting anyone else. The first teammate to submit a passing fix wins the team's points for that round!

---

## 2. How Scoring Works (1,000 Points Max Per Tier)

| Part | Points | Rules |
| :--- | :--- | :--- |
| **Rounds 1–3** (3 rounds) | **100 pts each** (300 total) | 4 bugs × 25 pts each. Wrong click = `−10` pts (never drops below 0 for that round). |
| **Rounds 4–5** (2 rounds) | **350 pts each** (700 total) | Step 1 Spot (`30`) + Step 2 Clues (`40`) + Step 3 Guess (`50`) + Passing Fix Checks (`200`) + Small-Change Bonus (`30`). |
| **Hint Penalties** | `−10` / `−20` / `−40` | Gentle nudge (`−10`), exact file/rule (`−20`), near-answer (`−40`). |
| **Failed Fix Submit** | `−15` off round max | Unlimited tries, but spamming Submit reduces the max points left for that round. |
| **Tie-Breaker** | Faster finish time | Shown on `/host` leaderboard. |

---

## 3. What Stays the Same vs. What You Can Invent

You do **not** have to copy the starter sample theme! Each teammate can invent their own theme, story, and 5 mini-apps for their assigned tier—as long as everyone keeps the shared rules identical so all 3 workshops feel cohesive:

| Keep Identical Across All 3 Websites (`src/engine/`) | Make It Yours (`src/tier-pack/`) |
| :--- | :--- |
| 5 rounds per tier: 3 Spot rounds (4 bugs each) + 2 Guided Debug rounds (1 bug each) | Your tier's theme, colors, copy, and 5 mini-apps |
| The 5-step debugging framework & 1,000-point scoring math | Which specific bugs you plant (within your tier's difficulty level!) |
| Team lobby (10 slots × max 5 members), `/host` dashboard, and leaderboard | Your own Vercel deployment URL + your own free Supabase project |

### Difficulty Guardrails by Tier
- **Tier 1 (Beginner — Zero coding experience):** Visual HTML & CSS bugs only (contrast, overlap, distorted shapes, typos). *No JavaScript bugs.*
- **Tier 2 (Intermediate):** Functional JS, DOM attributes, event listeners, and CSS/JS class mismatches.
- **Tier 3 (Advanced):** Logic, formulas, boundary conditions (`>=` vs `<=`), edge cases, plus visual/functional polish.

---

## 4. Next Step

Read **[TIER_PACK_CONTRACT.md](./TIER_PACK_CONTRACT.md)** to see how to build your 5 rounds inside `src/tier-pack/`, and **[TEAM_WORKFLOW.md](./TEAM_WORKFLOW.md)** for the 5-minute fork & deploy guide.
