# Team Workflow — Forking, Syncing & Deploying for Free

Follow these steps so all three tier websites stay aligned with the shared engine while deploying independently.

---

## Step 1: Fork & Clone (Each Teammate)

1. Open the main `debug-detectives-core` repository on GitHub and click **Fork** (give your fork a clear name like `debug-detectives-tier1`, `debug-detectives-tier2`, `debug-detectives-tier3`).
2. Clone your fork locally and link the main repo as `upstream`:
   ```bash
   git clone https://github.com/<your-username>/debug-detectives-tierX.git
   cd debug-detectives-tierX
   git remote add upstream https://github.com/<team-org-or-owner>/debug-detectives-core.git
   npm install
   ```

---

## Step 2: Customize Only `src/tier-pack/`

- Keep all your edits inside `src/tier-pack/` (and optionally update `<title>` in `index.html`).
- Avoid modifying files inside `src/engine/` directly in your fork—if you spot a bug or want a new check assertion in the platform, add it to the main `debug-detectives-core` repo first, then sync!
- Test locally anytime with zero setup (Local Demo Mode):
  ```bash
  npm run dev
  ```
  - Open `/host` (passcode `host123`) in Tab 1 to create a session.
  - Open `/` in Tab 2 and Tab 3 to test real-time multi-tab team sync!

### Syncing Engine Updates Later
Whenever the main repo gets an engine or UI improvement:
```bash
git fetch upstream
git merge upstream/main
```
Because your work lives in `src/tier-pack/` and engine updates live in `src/engine/`, merges stay conflict-free.

---

## Step 3: Set Up Your Free Supabase Project (5 Minutes)

Each deployed tier website gets its own free Supabase project (so sessions, 10 team slots, and leaderboards stay isolated per workshop):

1. Go to [supabase.com](https://supabase.com) and create a new free project (e.g., `dd-tier2-sprint`).
2. Open **SQL Editor → New Query**, paste the entire contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
3. Go to **Project Settings → API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY`)
4. Test locally by creating `.env.local` (copy `.env.example`) with your URL, anon key, and a chosen `VITE_HOST_PASSCODE`.

---

## Step 4: Deploy to Vercel Free Tier (3 Minutes)

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub fork (`debug-detectives-tierX`).
2. Keep Vite defaults (`npm run build`, output directory `dist`).
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_HOST_PASSCODE` (keep this secret from students!)
4. Click **Deploy**. Your tier now has its own live HTTPS URL ready for Zoom!

---

## Workshop Day Quick Checklist (Facilitator)

1. Open `https://your-tier.vercel.app/host` and enter `VITE_HOST_PASSCODE`.
2. Create a new session (e.g. 45 minutes) and copy the join code.
3. Share your tier URL + join code in Zoom chat and remind breakout rooms which `Team 1`–`Team 10` slot is theirs.
4. Wait until teams appear in the Progress Grid, then click **Start Timer**.
5. Share **Projectable Leaderboard** mode in the main Zoom room at the end!
