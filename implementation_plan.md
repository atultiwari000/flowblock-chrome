# 🧘 FlowBlock — Full Plan of Action

**An Opportunity × Need matrix.**

Run two things simultaneously in the background:

**1. Health Clocks** — four independent timers tracking time since last each type of break:

- Eyes clock (resets every 20 min)
- Water clock (resets every 75 min)
- Movement clock (resets every 50 min)
- Breath clock (resets every 30 min)

**2. Opportunity Detector** — watches for AI gaps as they happen

When an AI gap is detected, the system asks:  *"What health need is most overdue right now, and does this gap have enough time to fulfill it?"*

| AI Gap Duration | Match it with                                       |
| ----------------- | ----------------------------------------------------- |
| 30s – 90s      | Eyes only (20-20-20 takes 20 seconds)               |
| 90s – 3 min    | Eyes or Breathing (whichever clock is most overdue) |
| 3 – 6 min      | Movement light (10 squats, neck rolls)              |
| 6 min +         | Full routine — movement + breathing + water        |

Water gets a special rule: if the water clock hits 75 minutes and there's been **no AI gap opportunity**, send a tiny non-intrusive system OS notification — not a blocking overlay, just a ping. Water can't wait for the AI to cooperate.

---

### Why this is better than both options

- You're not spamming the user with the same reminder every 4 minutes
- You're not ignoring actual body needs just because the AI isn't working
- Short AI gaps don't get wasted, they serve the quick things (eyes)
- Long AI gaps get used for the things that actually need time (movement)
- The user feels like the app is *intelligent*, not just a dumb timer
- The health outcomes are actually better — right break at the right time is more effective than random reminders

The tagline practically writes itself:  **"The right break, at the right time — powered by when your AI rests."**

> **Vision:** The world's first AI-event-aware health break extension. FlowBlock detects when an AI agent is doing the work so it can nudge the human to do something healthy with that idle time — instead of just staring at a loading screen.

> **Platforms:** Chrome · Brave · Firefox · VS Code
> **Model:** Freemium (Free forever + Pro at $5/mo or $40/yr)
> **Target:** Solo devs, vibe coders, AI-first founders, dev teams

---

## 📌 Table of Contents

- Phase 0 — Validate Before You Build
- Phase 1 — Chrome Extension MVP
- Phase 2 — VS Code Extension
- Phase 3 — Backend Infrastructure
- Phase 4 — Pro Features & Monetization
- Phase 5 — Launch
- Phase 6 — Post-Launch Growth & Expansion
- Risk Register
- Tech Stack Reference
- Backlog & Future Ideas

---

# 🔍 Phase 0 — Validate Before You Build

> **Duration:** 2 weeks | **Goal:** Confirm real demand before writing a single line of production code

## 0.1 — Market Research

- [ ] List every existing break/wellness extension (Stretchly, Time Out, Mindful Break, Workrave) and write a 1-line gap analysis for each
- [ ] Search Chrome Web Store for "break reminder extension" — note top 5 by installs and their reviews
- [ ] Read 1-star reviews of competitor extensions — these are your feature opportunities
- [ ] Search Reddit: r/programming, r/webdev, r/SideProject, r/startups for "screen time", "break reminder", "eye strain" threads
- [ ] Search HN for "vibe coding health", "developer burnout", "screen time" — note upvote counts
- [ ] Document what makes FlowBlock fundamentally different: **event-based, not time-based**

## 0.2 — Community Validation Posts

- [ ] Write a Reddit post for r/SideProject: describe the problem, share the concept, ask if people would use it — no link, just the idea
- [ ] Post the concept on r/ExperiencedDevs — ask if AI idle-time is a real problem they feel
- [ ] Prepare a short HN "Would you use this?" comment thread in an existing vibe-coding post
- [ ] Post on X/Twitter with a simple poll: "When Claude/Copilot is working, do you: A) Stare at screen B) Actually do something healthy"
- [ ] Target response metric: 50+ meaningful replies or 200+ upvotes = green light to build

## 0.3 — Landing Page (Build This First)

- [ ] Register domain: `flowblock.app` or `getflowblock.com` (check Namecheap)
- [ ] Set up a single-page landing site using Carrd.co, Framer, or plain HTML — no need for a full stack yet
- [ ] Landing page must include: headline, 3-bullet value prop, one GIF/mockup of the break overlay, email signup form
- [ ] Hook email form to Mailchimp free tier or Resend
- [ ] Add "Notify me when it launches" CTA — not "Sign up for Pro"
- [ ] Set up Plausible Analytics (privacy-friendly) on landing page
- [ ] Share landing page in all validation posts
- [ ] **Target:** 100 email signups before Phase 1 begins

## 0.4 — Define MVP Scope Lock

- [ ] Write a one-page MVP scope document — what is IN and what is explicitly OUT for v1.0
- [ ] Confirm the 3 AI platforms to detect in MVP: Claude.ai, ChatGPT, GitHub Copilot (VS Code)
- [ ] Confirm the 3 break types for MVP: Eyes (20-20-20), Breathe (4-7-8), Stand & Stretch
- [ ] Confirm notification method for MVP: corner toast only (no hard overlay yet)
- [ ] Lock this document — do not add features to MVP scope no matter what

---

# 🧩 Phase 1 — Chrome Extension MVP

> **Duration:** 4 weeks | **Goal:** A working, published Chrome extension that detects AI activity on Claude.ai and ChatGPT and shows a break toast

## Phase 1 Implementation Update — Buildable MVP Path

The broad plan is directionally good, but the product split should be clearer:

- **Chrome extension:** a gentle browser health layer. It counts active browser screen exposure across normal websites, docs, AI chats, images, and media, then nudges softly when a health clock is overdue.
- **VS Code / IDE extension:** the AI-generation opportunity layer. It should use Copilot/agent idle time as the best moment for a stronger break suggestion.

This keeps FlowBlock from depending on browser AI generation alone. In the browser, users are often actively reading AI output or researching, so the extension should still account for eye strain and sitting time.

**Recommended Phase 1 scope for this repo:**

- Count active browser exposure on normal `http`/`https` pages. Pause clocks when Chrome reports the user is idle/away.
- Detect page mode without reading content: `typing`, `reading`, `media`, or `idle`, based on focus, keyboard/pointer/scroll events, visibility, and playing media elements.
- Allow gentle reminders while reading/scrolling; allow extra-gentle reminders while media is playing; defer reminders while typing or editing form fields.
- Keep Claude.ai, ChatGPT, and chat.openai.com detection as an AI-context bonus. AI generation can still trigger a normal toast, but Chrome should not wait for AI generation to protect the user.
- Use DOM/state heuristics for browser AI sites instead of declarative network interception. MV3 extensions cannot reliably observe first-party streaming fetch lifetimes without page-world injection, and declarativeNetRequest is not suitable for timing SSE streams.
- Store settings, clocks, cooldowns, and stats in `chrome.storage.local`/`chrome.storage.sync`, not only in service worker globals. MV3 service workers can be suspended, so in-memory health clocks are not durable enough.
- Defer Chrome/VS Code clock sync until after both products work independently. Localhost/native messaging sync adds security, privacy, OS, and duplicate-state complexity. If users complain about duplicate reminders, prefer account-based sync later.
- Add local PNG icons generated from a simple source SVG so the extension loads cleanly. Polished store artwork can be designed later during submission preparation.

**Phase 1 completion criteria for this implementation iteration:**

- [x] Extension builds with `npm run build`.
- [x] Manifest references existing files only.
- [x] Browser activity detector sends privacy-preserving `typing` / `reading` / `media` / `idle` state across normal web pages.
- [x] Health clocks count active browser exposure, pause when the user is away, and defer reminders while typing.
- [x] Claude and ChatGPT detectors send `AI_STARTED`, `AI_STOPPED`, and `PAGE_VISIBILITY` events as bonus AI-context signals.
- [x] Service worker persists settings/stats, enforces cooldown/quiet hours/site disablement, picks the most overdue eligible break, sends water OS notifications, and logs debug sessions.
- [x] Desktop break notifications are available so reminders do not silently fail when an in-page toast cannot render or is missed.
- [x] Popup and options page show next reminder countdowns, including water.
- [x] Toast supports gentle, media, and AI modes plus start, skip, auto-dismiss, countdown, completion card, and completed/skipped logging.
- [x] Popup and options pages are functional and save to Chrome storage.

## 1.1 — Project Setup & Repository

- [x] Initialize with Manifest V3 structure:
  - `manifest.json`
  - `background/service-worker.js`
  - `content/detector.js`
  - `content/overlay.js`
  - `popup/popup.html` + `popup.js`
  - `options/options.html` + `options.js`
  - `assets/` PNG icons generated from `assets/icon.svg`
- [x] Set up `.gitignore` for `node_modules`, build artifacts
- [x] Set up a build pipeline: use `webpack` or `esbuild` for bundling
- [x] Install dev dependencies: eslint, prettier — enforce consistent code style from day one
- [ ] Create `CHANGELOG.md` — you'll thank yourself later
- [ ] Create `README.md` with setup instructions

## 1.2 — Icon & Branding Assets

- [ ] Design a logo: a leaf or person silhouette inside a soft geometric shape — calm, not corporate
- [x] Export icons at 16×16, 32×32, 48×48, 128×128 PNG (required by Chrome Web Store)
- [ ] Design a 1280×800 Chrome Web Store promo banner
- [ ] Design 440×280 small tile for store listing
- [ ] Choose a brand color palette: suggest greens/teals + soft white — health, not productivity-grind

## 1.3 — Core Detection Logic (Claude.ai)

- [ ] Research Claude.ai DOM structure: identify the streaming container element
- [ ] Write `MutationObserver` targeting Claude's response container — fire when child nodes are being added (streaming = AI working)
- [ ] Detect streaming START: observer fires + input field is empty/disabled
- [ ] Detect streaming END: observer stops firing for 2 consecutive seconds
- [ ] Add a debounce buffer: don't trigger break if stream ends in under 30 seconds (too short to be useful)
- [ ] Handle edge case: user scrolling while AI is streaming — don't cancel detection
- [ ] Handle edge case: user switching tabs mid-stream — pause timer, resume when tab is active again
- [ ] Log detection events to `chrome.storage.local` for debugging during dev

## 1.4 — Core Detection Logic (ChatGPT)

- [ ] Research ChatGPT DOM: identify the "Stop generating" button and response article container
- [ ] Write observer watching for the "Stop generating" button appearing = AI started
- [ ] Watch for "Stop generating" button disappearing = AI done
- [ ] Avoid network-level backup in MVP. Prefer DOM detection because MV3 extensions cannot reliably observe first-party streaming fetch lifetimes without page-world injection, and declarativeNetRequest is not suitable for timing SSE streams.
- [ ] Later fallback option: inject a tiny page-world fetch/EventSource observer only if DOM detection proves unreliable in real testing.
- [ ] Test across both GPT-3.5 and GPT-4 interfaces (they can differ in DOM)
- [ ] Handle "Regenerate" button press — this is a new AI task, reset timer

## 1.5 — Core Detection Logic (Gemini & Perplexity — Bonus for MVP)

- [ ] Move Gemini and Perplexity to post-MVP. Shipping unreliable beta detectors in the first version increases false positives and makes the health loop feel random.

## 1.6 — Break Suggestion Engine

- [ ] Build a `BreakEngine` module in JS
- [ ] Define 3 break categories as JSON objects:
  ```json
  { "id": "eyes", "name": "20-20-20 Eyes", "duration": 20, "instruction": "Look at something 20 feet away for 20 seconds. Blink slowly." }
  { "id": "breathe", "name": "4-7-8 Breathing", "duration": 60, "instruction": "Breathe in 4s, hold 7s, out 8s. Repeat 3 times." }
  { "id": "stretch", "name": "Neck & Shoulders", "duration": 90, "instruction": "Roll your shoulders back 5 times. Tilt your head side to side slowly." }
  ```
- [ ] Logic to pick break based on AI task duration:
  - < 60s detected → skip (too short)
  - 60s–3min → Eyes only
  - 3–6min → Eyes + Breathe (pick randomly)
  - > 6min → Full stretch routine
- [ ] Store last-shown break type in localStorage — avoid repeating the same one back to back
- [ ] Write a `BreakSession` object: `{ startedAt, breakType, aiTaskDuration, completed: bool }`

## 1.7 — Toast Notification UI

- [ ] Build the corner toast as an injected HTML element via `content/overlay.js`
- [ ] Toast design specs:
  - Position: bottom-right, 20px margin
  - Width: 320px
  - Rounded corners (16px), soft drop shadow
  - Background: semi-transparent dark (works on any site)
  - Icon: small leaf/break icon
  - Title: "AI is working (~Xm)" 
  - Subtitle: the break instruction
  - Two buttons: "Start Break ✓" and "Skip →"
  - A thin progress bar at bottom showing estimated AI time
- [ ] Animate toast: slide in from right (300ms ease)
- [ ] Auto-dismiss after 8 seconds if no interaction
- [ ] On "Start Break": expand toast into a centered soft overlay with a countdown timer
- [ ] On "Skip": dismiss, log as skipped, don't show again for 15 minutes
- [ ] Overlay must have a one-click dismiss ("I'm busy" button) — never trap the user
- [ ] After AI finishes + break ends: show a completion micro-card:
  - "Copilot wrote while you [did break]. Ready to review?"
  - Dismiss in 5 seconds

## 1.8 — Extension Popup UI

- [ ] Design the popup (320×400px) — opens when clicking the toolbar icon
- [ ] Popup sections:
  - **Today's Stats:** AI-idle time detected, breaks taken, breaks skipped
  - **Quick Settings toggle:** Enable/Disable FlowBlock for this site
  - **Break type selector:** which breaks to show (checkboxes)
  - **Sensitivity slider:** how long AI must be running before a break is suggested (30s / 1min / 2min)
  - **About & version number**
  - **"☕ Support FlowBlock"** link — Ko-fi or Buy Me a Coffee
- [ ] All settings save to `chrome.storage.sync` so they follow the user across devices

## 1.9 — Options Page (Full Settings)

- [ ] Build a full-page options UI (`options.html`)
- [ ] Settings to expose:
  - [ ] Enable/disable per-site (allowlist/blocklist)
  - [ ] Quiet hours: "Don't show breaks between X and Y time"
  - [ ] Break frequency cap: max 1 break per 20/30/45/60 minutes
  - [ ] Notification sound: on/off + volume
  - [ ] Toast position: bottom-right / bottom-left / top-right
  - [ ] Reset all stats button
  - [ ] Export stats as CSV (good for personal tracking)

## 1.10 — Data & Privacy

- [ ] Write a strict privacy policy: **FlowBlock reads no page content, only DOM structure signals**
- [ ] All data stored locally in `chrome.storage.local` — nothing leaves the browser in free tier
- [ ] Add a privacy section to the popup: "Your data never leaves your browser"
- [ ] Do NOT use Google Analytics — use local stats only for free tier
- [ ] Create `privacy-policy.html` page on the landing site

## 1.11 — Testing (Chrome)

- [ ] Manual test matrix:
  - [ ] Claude.ai: short message, long message, code generation, multi-turn
  - [ ] ChatGPT: GPT-4o, o1 (o1 has different loading), plugin usage
  - [ ] Switching between tabs mid-AI-task
  - [ ] Multiple AI tabs open simultaneously
  - [ ] Page refresh mid-stream
  - [ ] Extension enabled/disabled toggle mid-session
- [ ] Test on Chrome, Brave (Chromium-based, should work identically)
- [ ] Test on low-end hardware — ensure MutationObserver doesn't cause lag
- [ ] Check memory usage: extension should use < 20MB RAM
- [ ] Test quiet hours logic
- [ ] Test settings persistence across browser restarts

## 1.12 — Firefox Port

- [ ] Fork to `flowblock-firefox` branch
- [ ] Replace `chrome.*` APIs with `browser.*` (or use `webextension-polyfill`)
- [ ] Update `manifest.json` to use `browser_specific_settings` with your Firefox extension ID
- [ ] Test all detection logic in Firefox (Gecko engine has different DOM timing behavior)
- [ ] Package as `.xpi` for Firefox Add-ons store

## 1.13 — Chrome Web Store Submission

- [ ] Create a Google Developer account ($5 one-time fee)
- [ ] Prepare store listing:
  - [ ] Short description (132 chars max)
  - [ ] Long description — focus on the "AI-event-aware" angle
  - [ ] Category: Productivity
  - [ ] Screenshots: at least 3 (1280×800 or 640×400)
  - [ ] Promo video: 30-second Loom showing the break toast firing during a Claude session
- [ ] Submit for review (takes 1–3 business days for new extensions)
- [ ] Set up a dedicated support email: `support@flowblock.app`
- [ ] Respond to any store review feedback within 24 hours

## 1.14 — Firefox Add-ons Submission

- [ ] Create Mozilla developer account
- [ ] Package extension and submit to `addons.mozilla.org`
- [ ] Fill in listing details (same content as Chrome, adapt as needed)
- [ ] Wait for review (Firefox is often faster than Chrome)

---

# 💻 Phase 2 — VS Code Extension

> **Duration:** 3 weeks | **Goal:** Detect Copilot, Cursor, and terminal AI agents from inside VS Code and trigger the same break system

## 2.1 — Project Setup

- [ ] Create GitHub repo: `flowblock-vscode`
- [ ] Scaffold with `yo code` (VS Code extension generator)
- [ ] Choose TypeScript — mandatory for maintainability
- [ ] Folder structure:
  - `src/extension.ts` — entry point
  - `src/detectors/` — one file per AI tool
  - `src/breakEngine.ts` — same logic as Chrome version
  - `src/notificationManager.ts`
  - `src/statusBar.ts`
  - `src/webview/` — for the break panel UI
- [ ] Set up `launch.json` for debugging the extension in VS Code's Extension Development Host

## 2.2 — GitHub Copilot Detection

- [ ] Research: does Copilot emit any VS Code events when generating? Check `vscode.extensions.getExtension('GitHub.copilot')`
- [ ] Listen to `vscode.workspace.onDidChangeTextDocument` — detect rapid programmatic insertions (not from keyboard input)
- [ ] Heuristic: if > 5 lines inserted in < 500ms and no recent keystrokes — flag as AI insert
- [ ] Watch for Copilot's status bar item changing text/icon (it shows a spinner when working)
- [ ] Detect Copilot Chat panel opening + message sending as a separate AI session event

## 2.3 — Cursor IDE Detection

- [ ] Cursor exposes AI state via its own extension API — research their developer docs
- [ ] Watch for Cursor's "Composer" panel events
- [ ] Detect when Cursor's "Apply" or "Accept" button appears (means AI just finished a suggestion)
- [ ] Monitor file system: multiple files changing within 1 second = Cursor agent making changes
- [ ] Test with `cursor --extensionDevelopmentPath` flag

## 2.4 — Terminal / CLI AI Detection

- [ ] Listen to `vscode.window.onDidOpenTerminal` and `vscode.window.onDidWriteTerminalData`
- [ ] Watch terminal output for known AI CLI patterns:
  - `aider` startup message
  - `claude` streaming output
  - `codeium` CLI patterns
  - Long pause after a command (> 3s with no new output = AI processing)
- [ ] Build a process name watcher: if terminal shell has a child process named `python`, `node`, `claude`, `aider` running for > 30s, flag it
- [ ] Handle false positives: `npm install` or `pip install` also takes long — check for AI-specific output patterns

## 2.5 — Break Notification in VS Code

- [ ] **Option A — VS Code Notification:** `vscode.window.showInformationMessage("AI is working. Try a 20-20-20 break?", "Start Break", "Skip")`
- [ ] **Option B — Webview Panel:** A proper side panel that slides in with the break timer UI (preferred for Pro)
- [ ] For MVP: use Option A (fast to build)
- [ ] For v1.1: add the Webview Panel as the richer experience
- [ ] Add a **Status Bar Item** (bottom bar): shows `🌿 FlowBlock: AI working` or `✓ Break done`
- [ ] Status bar item is always visible — clicking it opens settings or break history

## 2.6 — Cross-Extension Communication (Chrome ↔ VS Code)

- [ ] Goal: if user has both extensions, one AI session = one break (not two notifications)
- [ ] Solution: local HTTP server on a fixed port (`localhost:47382`) run by VS Code extension
- [ ] Chrome extension checks if port is open before showing its own toast
- [ ] If VS Code extension is running → defer to VS Code for break notification
- [ ] If VS Code is not running → Chrome handles it independently
- [ ] This is a v1.1 feature — do NOT block Phase 2 launch on this

## 2.7 — VS Code Extension Settings

- [ ] Contribute settings to VS Code's `settings.json`:
  ```
  flowblock.enabled: true
  flowblock.minimumTaskDuration: 60
  flowblock.breakTypes: ["eyes", "breathe", "stretch"]
  flowblock.quietHours.start: "22:00"
  flowblock.quietHours.end: "08:00"
  flowblock.showStatusBar: true
  ```
- [ ] All settings discoverable via VS Code's Settings UI (not just JSON)

## 2.8 — Testing (VS Code)

- [ ] Test Copilot detection: inline completion, Copilot Chat, Edits mode
- [ ] Test Cursor detection: Composer mode, inline AI, agent mode
- [ ] Test terminal detection: run `aider`, run a long `npm install`, verify no false positive
- [ ] Test on Windows, macOS, Linux (VS Code runs on all three)
- [ ] Test extension does not slow down VS Code startup (use `--prof-startup` flag)
- [ ] Ensure extension deactivates cleanly on VS Code close

## 2.9 — VS Code Marketplace Submission

- [ ] Create publisher account at `marketplace.visualstudio.com`
- [ ] Install `vsce` CLI: `npm install -g @vscode/vsce`
- [ ] Prepare `package.json` marketplace fields: `publisher`, `repository`, `icon`, `categories`
- [ ] Write a compelling marketplace README with animated GIF demo
- [ ] Run `vsce publish` — review takes 0–1 business days (VS Code marketplace is fast)
- [ ] Set up automated publishing via GitHub Actions on new git tags

---

# ⚙️ Phase 3 — Backend Infrastructure

> **Duration:** 2 weeks | **Goal:** A minimal backend that supports user accounts and Pro subscriptions without overengineering

## 3.1 — Supabase Setup

- [ ] Create project on `supabase.com`
- [ ] Design database schema:
  ```
  users (id, email, created_at, plan: 'free'|'pro', stripe_customer_id)
  sessions (id, user_id, platform, ai_tool, started_at, duration_seconds)
  breaks (id, user_id, session_id, break_type, completed, skipped, created_at)
  streaks (id, user_id, date, breaks_completed, breaks_skipped)
  team_members (id, team_id, user_id, role)
  teams (id, name, owner_user_id, created_at)
  ```
- [ ] Enable Row Level Security on all tables — users can only read their own data
- [ ] Set up Supabase Auth (email + Google OAuth)
- [ ] Generate typed Supabase client using `supabase gen types typescript`

## 3.2 — Stripe Integration

- [ ] Create Stripe account — use Test mode for all development
- [ ] Create two products:
  - FlowBlock Pro Monthly: $5/month
  - FlowBlock Pro Annual: $40/year (saves $20)
- [ ] Set up Stripe Customer Portal (lets users manage/cancel their own subscription)
- [ ] Create a Supabase Edge Function: `stripe-webhook` — listens to:
  - `checkout.session.completed` → set user plan to 'pro'
  - `customer.subscription.deleted` → revert user to 'free'
  - `invoice.payment_failed` → send a friendly reminder email
- [ ] Create a Supabase Edge Function: `create-checkout-session` — called by extension to start Stripe checkout
- [ ] Test full subscription lifecycle in Stripe Test mode before going live

## 3.3 — Auth Flow in Extensions

- [ ] Chrome extension: "Sign In" button in popup opens a new tab to `flowblock.app/login`
- [ ] After Supabase auth completes, the web page calls `chrome.runtime.sendMessage` with the JWT token
- [ ] Extension stores JWT in `chrome.storage.local` (not sync — tokens are sensitive)
- [ ] JWT sent in `Authorization` header on all backend API calls
- [ ] Handle token expiry: auto-refresh using Supabase's `onAuthStateChange`
- [ ] VS Code extension: same flow — opens external browser for auth, receives token via localhost redirect

## 3.4 — Data Sync

- [ ] On each completed break, POST to Supabase:
  ```json
  { "break_type": "eyes", "completed": true, "ai_tool": "claude.ai", "ai_task_duration": 187 }
  ```
- [ ] Batch sync — don't send every event live, collect and flush every 5 minutes or on browser close
- [ ] Handle offline gracefully: queue events in `chrome.storage.local`, flush when online
- [ ] Free tier users: sync last 7 days only
- [ ] Pro users: full history, unlimited

## 3.5 — Pro Dashboard (Web)

- [ ] Set up Next.js project: `flowblock-dashboard`
- [ ] Deploy to Vercel (free tier)
- [ ] Pages to build for MVP:
  - `/login` — Supabase auth
  - `/dashboard` — personal stats: breaks this week, streaks, AI-idle time, top AI tools used
  - `/team` — team leaderboard (Pro only)
  - `/settings` — manage subscription, cancel, update email
  - `/pricing` — free vs pro comparison + checkout link
- [ ] Use Supabase JS client on frontend — query only via RLS-protected views
- [ ] Dashboard is optional for free users (they get popup stats only)

---

# 💎 Phase 4 — Pro Features & Monetization

> **Duration:** 4 weeks | **Goal:** Ship everything that justifies the $5/month price and enables the first paying customers

## 4.1 — Custom Break Routines

- [ ] Design a "Routine Builder" inside the Options page
- [ ] Routine schema:
  ```json
  { "name": "My Morning Flow", "steps": [
    { "title": "Eye Rolls", "duration": 20, "instruction": "Roll eyes clockwise 5 times, then counter." },
    { "title": "Desk Pushups", "duration": 60, "instruction": "10 slow pushups on your desk edge." }
  ]}
  ```
- [ ] Allow up to 10 custom routines for Pro users
- [ ] Provide 5 pre-built Pro routines: "Eye Care", "Desk Yoga", "Power Stretch", "Brain Reset", "Quick Walk"
- [ ] Routines sync to backend so they're available across devices

## 4.2 — Team Mode & Leaderboard

- [ ] Create team from dashboard: "Create Team" → generates an invite link
- [ ] Invite link is shareable — teammates click it and join the team
- [ ] Leaderboard shows (weekly, anonymizable):
  - Breaks completed this week
  - Longest streak
  - Total AI-idle time used well
- [ ] Team admin can rename the team, remove members, see aggregate stats
- [ ] **Privacy note:** individual break details are never shared — only aggregate score
- [ ] Add a "Team Challenge" feature: "Team goal: 50 breaks this week" — progress bar visible to all

## 4.3 — Focus Music During Breaks

- [ ] Source royalty-free ambient music (options: Free Music Archive, ccMixter, or commission a lo-fi track)
- [ ] Bundle 3 tracks in the extension for offline use (keep total extension size < 5MB)
- [ ] Add a music player to the break overlay: play/pause, volume slider
- [ ] Music auto-stops when break ends
- [ ] Pro setting: link your own YouTube/Spotify URL for break music (opens in a tiny modal)
- [ ] Do NOT stream music from a server — legal and cost complexity. Bundle or link only.

## 4.4 — Streak Tracking & Gamification

- [ ] Daily streak: "You've taken at least 1 break every day for X days"
- [ ] Weekly streak: bonus badge if user completes 10+ breaks in a week
- [ ] Milestone badges (stored locally, shown in popup):
  - 🌱 First Break
  - 💧 10 Breaks
  - 👁️ 20-20-20 Master (30 eye breaks)
  - 🏆 100 Breaks
  - 🔥 7-Day Streak
- [ ] Show streak in popup prominently — this is the daily habit hook

## 4.5 — Longer Lockout Windows (Pro)

- [ ] Free: max 30-minute session detection window
- [ ] Pro: up to 4-hour detection windows (for long AI agent runs)
- [ ] Add "Hard Mode" (Pro opt-in):
  - User deliberately enables it for a session
  - Overlay is stronger: 60% opacity, requires completing the break to dismiss
  - Must have a clear escape: "Emergency Exit" button always visible
  - Show warning before enabling: "Hard Mode means you can't skip breaks. Enable?"

## 4.6 — Voluntary Tip / Support Button

- [ ] Create a Ko-fi page: `ko-fi.com/flowblock`
- [ ] Add "☕ Support FlowBlock" button to:
  - Extension popup (subtle, bottom of popup)
  - Break completion card: "Nice break! FlowBlock is indie-made. Support it?"
  - Dashboard footer
- [ ] Rotate 3 messages on the support button to avoid feeling spammy
- [ ] Track click-through rate on Ko-fi button (Plausible event) — tells you conversion intent

## 4.7 — Pricing Page & Upgrade Flow

- [ ] Build `/pricing` page with a clean 2-column free vs pro table
- [ ] In the extension popup: "Upgrade to Pro" shown as a soft banner (not an aggressive upsell)
- [ ] When a free user tries a Pro feature: show a tooltip "This is a Pro feature — upgrade for $5/mo"
- [ ] Trial option: 7-day Pro trial, no credit card required (use Stripe trial period)
- [ ] Annual plan shown as "Best Value — Save $20/yr" with a green badge

---

# 🚀 Phase 5 — Launch

> **Duration:** 1 week | **Goal:** Maximum visibility on launch day across all relevant communities

## 5.1 — Pre-Launch Checklist

- [ ] All Phase 1–4 features QA tested and stable
- [ ] Chrome extension approved on Web Store
- [ ] Firefox extension approved on Add-ons store
- [ ] VS Code extension live on Marketplace
- [ ] Landing page updated with real screenshots and install links
- [ ] Privacy policy finalized and linked from all store listings
- [ ] Support email is monitored and responding
- [ ] Ko-fi page live
- [ ] Analytics (Plausible) firing correctly on landing page and dashboard
- [ ] Stripe is in LIVE mode (not test) — do a real $1 test charge to verify
- [ ] All 100+ email waitlist subscribers are ready to be notified

## 5.2 — Email Announcement

- [ ] Write launch email to waitlist:
  - Subject: "FlowBlock is live — your AI has been waiting for this"
  - 3 paragraphs: the problem, what we built, how to get it
  - Direct install links for Chrome, Firefox, VS Code
  - Personal sign-off — no corporate tone
- [ ] Send via Mailchimp or Resend
- [ ] Segment: people who signed up early get a 3-month Pro trial code

## 5.3 — ProductHunt Launch

- [ ] Create ProductHunt account and get hunter access
- [ ] Schedule launch for a **Tuesday, Wednesday, or Thursday** — never Friday or weekend
- [ ] Write PH tagline: "The AI-aware break extension — because staring at a loading screen isn't a break"
- [ ] Prepare PH gallery: 5 screenshots + 1 GIF demo
- [ ] Write a maker comment for launch day explaining the "why" personally
- [ ] Ask 10–15 early supporters to upvote and comment on launch day (morning, don't batch)
- [ ] Respond to every PH comment within 2 hours on launch day

## 5.4 — Community Posts on Launch Day

- [ ] Post to r/SideProject: full write-up with demo GIF, link to extension
- [ ] Post to r/webdev: focus on the technical detection approach
- [ ] Post to r/ChatGPT, r/ClaudeAI, r/AItools: "I made an extension that uses your AI's loading time for health breaks"
- [ ] Post to HN "Show HN" — keep it factual and technical, the community respects that
- [ ] Post to X/Twitter: thread format, 5 tweets — problem → solution → demo → launch link → tip jar
- [ ] Post to LinkedIn: slightly more professional angle, target founders and dev team leads
- [ ] Share in relevant Discord servers: Indie Hackers, Product Hunt, developer wellness channels

## 5.5 — Post-Launch Monitoring (First 48 Hours)

- [ ] Monitor Chrome Web Store reviews — respond to every review
- [ ] Monitor VS Code Marketplace reviews
- [ ] Watch GitHub Issues — any crash reports need same-day hotfix
- [ ] Watch support email inbox — aim for < 4 hour response time
- [ ] Track installs in Chrome Web Store developer dashboard
- [ ] Track PH rank — engage with voters and commenters all day

---

# 📈 Phase 6 — Post-Launch Growth & Expansion

> **Ongoing** | **Goal:** Grow users, improve retention, explore B2B, and set up future platform expansion

## 6.1 — Immediate Iteration (Week 1–2 Post-Launch)

- [ ] Ship v1.1 hotfix within 48 hours addressing top-reported bugs
- [ ] Review all 1-star reviews — create GitHub issues for every valid complaint
- [ ] Survey first 50 users: "What's missing from FlowBlock?" — use Tally.so for free surveys
- [ ] Add detection for one new AI tool based on user requests (most likely: Bolt.new, v0.dev, or Perplexity)
- [ ] Implement cross-extension sync (Chrome ↔ VS Code) — this was deferred from Phase 2

## 6.2 — Content & SEO

- [ ] Write 3 blog posts for `flowblock.app/blog`:
  - "The hidden health cost of vibe coding"
  - "How we detect AI activity in your browser without reading your data"
  - "20-20-20 rule: the one habit every developer needs"
- [ ] Target long-tail keywords: "developer eye strain", "AI coding health", "screen time extension"
- [ ] Submit sitemap to Google Search Console
- [ ] Guest post opportunity: reach out to dev newsletters (TLDR, Bytes.dev, daily.dev)

## 6.3 — B2B / Teams Outreach

- [ ] Identify 20 YC-batch startups on LinkedIn — they're the most likely early adopters
- [ ] Write a personalized cold email: "Your team is probably spending 30% of their AI-coding time just staring at screens. FlowBlock turns that idle time into health."
- [ ] Offer first 10 teams: 3 months free Pro in exchange for a testimonial
- [ ] Build a simple "Team Admin" dashboard page for managing multiple seats
- [ ] Set up team invoicing: Stripe allows per-seat billing — implement `quantity` on subscription

## 6.4 — Mobile Companion App (Future Phase)

- [ ] Define scope: mobile app is a **status screen only** — it does NOT do break detection
- [ ] Shows: current session status (AI Working / Needs You / Idle), today's break count, streak
- [ ] Push notification when AI is done: "Your AI session is complete — time to review"
- [ ] Tech stack: React Native (share logic with web dashboard) or Flutter
- [ ] This is a Phase 7+ feature — do not start until desktop extensions are stable and > 1,000 MAU

## 6.5 — Additional AI Platform Detection

- [ ] Bolt.new — detect generation events
- [ ] Lovable.dev — detect AI build runs
- [ ] Replit Agent — detect when agent is making changes
- [ ] Devin (Cognition) — detect active tasks via their status page pattern
- [ ] Aider in terminal — already partially handled in VS Code, improve accuracy
- [ ] Create a public "Supported Platforms" page and update it with each addition

## 6.6 — Analytics & Health Metrics

- [ ] Add Plausible event tracking on extension (privacy-preserving, aggregate only)
- [ ] Track: daily active users, break completion rate, skip rate, Pro conversion rate
- [ ] Set up a personal ops dashboard (Notion or simple spreadsheet):
  - Weekly active installs
  - Pro subscribers
  - MRR (Monthly Recurring Revenue)
  - Churn rate
  - Break completion rate (product health signal)
- [ ] Define success metrics for 3-month, 6-month, 12-month checkpoints

---

# ⚠️ Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| AI site updates their DOM and breaks detection | High | High | Keep detector logic in a config file; push patch within 24h |
| Chrome Web Store rejects extension | Medium | Medium | Read their overlay/content policy carefully before submitting; keep all overlays user-dismissible |
| Low free→Pro conversion rate | Medium | High | Focus on team leaderboard as the conversion hook; offer 7-day trial |
| MutationObserver causes performance issues on slow machines | Low | High | Throttle observer with `requestIdleCallback`; cap CPU use |
| Competitor (big company) ships the same thing | Low | High | Move fast; your moat is detection accuracy and community trust |
| Stripe payment failure / subscription bugs | Low | High | Test every Stripe webhook scenario in test mode before going live |
| Users feel surveilled by the extension | Medium | High | Privacy-first messaging everywhere; open source the detection logic |
| Extension breaks on browser updates | Medium | Medium | Monitor Chrome/Firefox release channels; test on Beta before stable ships |
| Burnout building solo | Medium | High | Timebox each phase strictly; ship imperfect, iterate fast |

---

# 🛠️ Tech Stack Reference

| Layer | Tool | Notes |
|---|---|---|
| Chrome/Firefox Extension | Manifest V3, Vanilla JS/TS | MV3 is required for Chrome as of 2024 |
| VS Code Extension | TypeScript + VS Code Extension API | Use `yo code` to scaffold |
| Backend / DB | Supabase (Postgres + Auth + Edge Functions) | Free tier is generous for early stage |
| Payments | Stripe + Stripe Billing Portal | Handle all subscription lifecycle |
| Frontend Dashboard | Next.js + Tailwind | Deploy free on Vercel |
| Landing Page | Framer or Carrd.co | Ship in hours, not days |
| Email (waitlist + transactional) | Resend (dev-friendly, affordable) | Use for launch announcement too |
| Analytics | Plausible Analytics | Privacy-friendly; no cookie banner needed |
| Support | Crisp.chat free tier | Live chat widget on landing page |
| Icons/Design | Figma (free) | All UI design lives here |
| CI/CD | GitHub Actions | Auto-publish VS Code extension on tag |
| Tip Jar | Ko-fi | Simpler than Stripe for voluntary payments |

---

# 🗂️ Backlog & Future Ideas

> These are **not** part of the MVP. They go here so you don't forget them and don't get distracted by them.

- [ ] macOS menu bar app — native break reminders without browser
- [ ] Windows system tray version
- [ ] Pomodoro mode integration — combine AI-detection with traditional Pomodoro
- [ ] Sleep quality tracking integration (export break data to Apple Health / Google Fit)
- [ ] Wearable integration — vibrate Apple Watch / Fitbit when break starts
- [ ] AI-generated personalized break plans based on your work pattern
- [ ] Weekly email digest: "Here's how FlowBlock helped your health this week"
- [ ] Corporate wellness program licensing (per-seat annual contracts)
- [ ] White-label version for companies to brand as their own health tool
- [ ] Integration with Slack: post "Team taking a break 🌿" when majority of team is on break
- [ ] Break history calendar view (like GitHub contribution graph but for health)
- [ ] Accessibility mode: audio-only break reminders for visually impaired users
- [ ] Localization: Japanese and German developer communities are large and health-conscious
- [ ] Browser extension for Arc browser (gaining traction with dev community)
- [ ] Open source the detection engine — community contributions improve accuracy faster

---

*Document version: 1.0 | Created for FlowBlock MVP planning*
*Review this document at the end of each phase and update checkboxes as you go*
