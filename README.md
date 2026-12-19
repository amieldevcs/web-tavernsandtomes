# 🍺 Taverns & Tomes — Web

> *Roll for initiative… on your session notes.*

**Taverns & Tomes** is a campaign companion for Dungeons & Dragons tables. It keeps the story straight between sessions, so nobody has to ask *"wait, who has the Warhammer?"* ever again.

This repo is the **web app**: a Vue 3 dashboard where the Dungeon Master and story writers log the session **while it's being played**. They record where the party travels, what they loot, which checks they fail, and every swing of a fight. Everyone at the table can read it back afterwards.

It talks to the Laravel API in the sibling repo, [`tavernsandtomes`](../tavernsandtomes).

---

## ✨ What it does today

### 🏰 Campaigns & the party
- Create a campaign, invite players and start it. Starting crowns a Dungeon Master and opens Session 1.
- Switch between campaigns from the top bar. Your current campaign is remembered on the server.
- See the party at a glance: compact chips on the Adventurer's Hall, full member rows on the Campaign page.

### 📜 Game sessions
- **Every session of the campaign**, newest first, with its number, title, date, party gold and a summary block. The summary is ready for an AI recap later.
- **A New Session form.** The session number comes from the database (with a ✒️ pen button to override it), plus the title, real-world location (*whose basement?*), Forgotten Realms location and notes.

### ⚡ Quick logs: less typing, more playing
One toolbar, four buttons, one sentence each:

| Quick log | What you fill in |
|---|---|
| 🗺️ **Travel** | Where the party went · *Arrived / Walked to / Traveled to / Teleported / Entered* · who (or the whole party) |
| 🧰 **Loot** | Items and quantities · *Looted / Received / Purchased / Crafted* · gold gained or spent · who received a crafted item |
| 🎲 **Skill Check** | Who · what for (Perception, Stealth…) · the dice roll · **Pass / Fail** |
| ✏️ **Notes** | *What happened?* The story beats between the dice |

- Every quick log has a one-line **Notes** box.
- A **Current Entry** preview shows exactly how the line will look before you hit **+ Add Entry**.

### ⚔️ Combat mode
Hit **Roll Initiative** and the quick-log window **turns red**:
- Enter each character's roll and the turn order is sorted for you.
- The buttons switch to **Attack · Cast Spell · Skill Check · Status · Notes**, and each line is tagged with the round.
- **Finish Combat** turns the window back to normal.

Combat state is *read from the log itself*, so a page refresh never loses the fight.

### 🪶 The session log
- A timeline of every entry, **newest on top**.
- Drag lines to reorder them, or use the ↑ ↓ buttons (keyboard-friendly).
- Edit a line in the same quick-log form, or delete it (with a confirmation).
- **Finish Session** in the banner closes any open fight and takes you back to the sessions list.

### 🔐 Roles that make sense
Any campaign member can **read** the log. Admins, story writers and the DM can **write** it. Only admins and story writers can **delete** a session. Write controls are hidden from people who can't use them, and the API enforces the same rules.

---

## 🗺️ Roadmap / To-do

### Next up on the session page
- [ ] **Loots panel**: wire it to the real log (party gold and items gained are already calculated from log lines).
- [ ] **Characters Present panel**: pick who's at the table this session.
- [ ] **Short Rest / Long Rest** buttons (they're on the toolbar but don't log anything yet).
- [ ] **Next Round** control in combat, and initiative turn tracking.
- [ ] Initiative modifiers (DEX) pulled from character sheets.
- [ ] A real *finished* state for sessions (today Finish Session only closes combat and leaves the page).
- [ ] NPCs met and in-game locations on the session page (the API endpoints already exist).
- [ ] AI session summary in place of the lorem ipsum.

### Bigger quests
- [ ] **Character sheets**: replace the 5 placeholder characters (`src/lib/characters.ts`) with real ones.
- [ ] **Finish the invites flow**: an `/invitations/:token` landing page with login/register prefill, a notification bell, and auto-verifying the email of players who sign up through an invite.
- [ ] **Guild registration**
- [ ] **Remove a member** from a campaign
- [ ] **Spells** page

### Polish
- [ ] Touch-friendly drag and drop for the log on tablets.
- [ ] Mobile layout for the session page.
- [ ] Browser (end-to-end) tests for the session flow.

---

## 🧙 Tech stack

| | |
|---|---|
| Framework | **Vue 3** (`<script setup lang="ts">`) + **TypeScript** |
| Build | **Vite** |
| State | **Pinia** (setup stores) |
| Routing | **Vue Router** (named routes only, never hardcoded paths) |
| Styling | **Tailwind CSS 4** + Flowbite, with a custom parchment-and-leather theme |
| Icons | rpg-awesome · Font Awesome · Material Symbols (unplugin-icons) |
| HTTP | axios (`src/api/client.ts`) |
| Tests | Vitest + Vue Test Utils |

---

## 🚀 Getting started

### 1. Start the API first
The web app needs the Laravel API running. In the [`tavernsandtomes`](../tavernsandtomes) repo:

```sh
./vendor/bin/sail up -d
./vendor/bin/sail artisan migrate:fresh --seed
```

### 2. Point the web app at it
Create `.env.local` (or edit `.env`):

```sh
VITE_API_URL=http://localhost/api/v1
```

### 3. Install and run

```sh
npm install
npm run dev
```

Prefer Docker? `docker compose up` runs the dev server on **http://localhost:5173**.

---

## 🛠️ Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check + production build |
| `npm run type-check` | `vue-tsc` type checking only |
| `npm run test:unit` | Vitest unit tests (watch mode) |
| `npm run lint` | oxlint + ESLint (with `--fix`) |
| `npm run format` | Prettier over `src/` |

---

## 📂 Where things live

```
src/
├── api/            # One file per API area (campaign.ts, sessions.ts…) on top of client.ts
├── components/
│   ├── common/     # ArcaneButton, GlyphButton, RpgIcon, Badge, Avatar…
│   ├── elements/   # Panel, PanelTitle, Separator…
│   ├── campaign/   # PartyMembers, invitations…
│   └── session/    # SessionToolbar (quick logs), QuickLogPanel, SessionLog, SessionLogWindow, InitiativeDialog…
├── composables/    # useSessionAccess, useCampaignRoles
├── lib/            # Pure logic + its tests: quickLog, combat, initiative, sessionLog, characters
├── stores/         # Pinia: auth, campaign, gameSession, sessionDraft
├── types/          # Shared TypeScript types matching the API resources
└── views/          # Pages (session/GameSessionView, session/NewSessionView…)
```

**Adding a quick log** is a data change, not a template change. Add an entry to `QUICK_LOG_KINDS` in `src/lib/quickLog.ts` (its actions, its fields, its colour) and the toolbar, form, preview and log rows pick it up.

---

## 🎨 House rules for the UI

- **ArcaneButton** (the glowing orb) is for **session and campaign actions**. **GlyphButton** (the diamond rune) is for **app actions** and the quick-log type switcher. Both have `active` and `size="sm"`.
- The colour names (`red`, `blue`, `purple`, `green`, `cyan`, `orange`, `pearl`, `lime`…) map to `.arcane-*` classes in `src/assets/main.css`.
- Use plain `<select>` dropdowns in forms.
- Write controls are always behind `useSessionAccess()` / PanelTitle `roles`.

---

<p align="center"><i>May your rolls be high and your notes be legible.</i> 🎲</p>
