# Debug Detectives 2.0 — Core Platform & Tier Template

A collaborative, browser-based debugging workshop platform built for live Zoom sessions.  
Each tier (Tier 1, Tier 2, Tier 3) forks this repository, customizes **only** `src/tier-pack/`, and deploys its own free website on **Vercel + Supabase**.

## Read These Docs First

1. **[START_HERE.md](./START_HERE.md)** — Plain-English overview of the whole activity, scoring, Zoom team flow, and what stays fixed vs. what you can invent.
2. **[ARCHITECTURE.md](./ARCHITECTURE.md)** — System architecture, sandboxed check runner, local demo mode, and Supabase Realtime sync.
3. **[TIER_PACK_CONTRACT.md](./TIER_PACK_CONTRACT.md)** — Exact difficulty rules and step-by-step instructions to build your own 5 rounds inside `src/tier-pack/`.
4. **[TEAM_WORKFLOW.md](./TEAM_WORKFLOW.md)** — How to fork this repo, sync engine updates, set up Supabase free tier, and deploy to Vercel.

## Quick Start (Local Demo Mode — Zero Setup)

```bash
npm install
npm run dev
```

Open `http://localhost:5173`:
- Go to `/host` and enter the default demo passcode **`host123`** to create a session and start the timer.
- Open `/` in another tab (or multiple tabs!) to join as teammates, pick a team slot (`Team 1`–`Team 10`), and play through all 5 starter rounds.

## Folder Map

```text
debug-detectives-core/
├── src/
│   ├── engine/        ← SHARED PLATFORM (do not edit in tier forks; sync from upstream)
│   └── tier-pack/     ← YOUR TIER CONTENT (replace with your own 5 rounds & theme)
├── supabase/
│   └── schema.sql     ← Paste into Supabase SQL Editor for live multiplayer
├── START_HERE.md
├── ARCHITECTURE.md
├── TIER_PACK_CONTRACT.md
└── TEAM_WORKFLOW.md
```
