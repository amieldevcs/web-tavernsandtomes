# 🍺 Taverns & Tomes — Web

> *Roll for initiative… on your session notes.*

**Taverns & Tomes** is a campaign companion for Dungeons & Dragons tables. It keeps the story straight between sessions, so nobody has to ask *"wait, who has the Warhammer?"* ever again.

This repo is the **web app**: a Vue 3 dashboard where the Dungeon Master and story writers log the session **while it's being played**. They record where the party travels, what they loot, which checks they fail, and every swing of a fight. Everyone at the table can read it back afterwards.

It talks to the Laravel API in the sibling repo, [`tavernsandtomes`](../tavernsandtomes).

---

**Current version: v0.9.4** (see [CHANGELOG.md](CHANGELOG.md)).

## ✨ What it does today

### 🏰 Campaigns & the party
- Create a campaign, invite players and start it. Starting crowns a Dungeon Master and opens Session 1.
- Accept or decline an invitation from the link in the email. New players create their account on the same page and join right away.
- Switch between campaigns from the top bar. Your current campaign is remembered on the server.
- A **notification bell** for invitations you received and invitations others accepted.
- See the party at a glance: compact chips on the Adventurer's Hall, framed character cards on the Campaign page.

### 🧝 Characters
- Create your character with a step form, one per campaign.
- A character sheet with **Information, Abilities, Features, Proficiencies, Equipment and Diary** pages. Edit your race, class, level, ability scores, skills, pictures and more, right on the sheet.
- **Multiclassing**, with a level and subclass for each class, and a maximum hit points box.
- **Proficiencies**: the armor, shields, weapons and tools your race and classes train you with.
- **Starting items** for your class, picked during creation or later on the sheet. Every pack can be edited, because its contents are up to the DM.
- **Equipment**: what you have equipped and your inventory. Armor and shields set your Armor Class, and you get a warning for anything you aren't proficient with.
- A private **diary** with coloured ribbons.
- Open your party members' sheets, read-only.

### 🎒 Inventory
- **Party Inventory**: everything the party and its characters own, with search, filters and sorting. Each item has a card in the colour of its rarity.
- **Characters**: three columns with the portrait, the equipped items, and the potion pouch, gold and bag. Attuned items glow, and pointing at an equipped item shows its damage, range and bonuses, with what it requires in red.
- Swap a weapon from **Utility/Offhand** into the right hand with one click, and search, filter and sort the bag.
- Equip, attune, use, give, edit or remove an item with the icons on its card.
- **Ledger**: every coin that came in or went out, for the party and each character. Purses keep the coins they were given: 100 silver only becomes 10 gold with **Exchange**, at a money changer.
- Admins, the DM and story writers can edit an item's information for their campaign. Admins and story writers can add items and **homebrew** with a picture, and write in the ledger.

### ✨ Spells
- Lists that fit your class: **Spells Known**, a wizard's **Spellbook**, **Prepared**, what your subclass gives (Domain, Circle, Oath, Patron…) and **Learn Spells**.
- Your **spell save DC**, **spell attack** and spell counts in one row, with how each number is made up.
- **Spell slots** are little flames. Click one to use it and it goes out; click again, or **Restore all slots**, to light it again. They stand beside the title of their level.
- The level titles stack up while you scroll, so your slots stay in reach. Click a title to go to the first spell of that level.
- Each spell has a card in the colour of its school, with its casting time, range, components, damage for the slot you pick, and description. Prepared spells have a bright edge in the list.
- Look at your party members' spells, read-only.

### 📜 Game sessions
- **Every session of the campaign**, newest first, with its number, title, date, party gold, an **In Progress / Done** status and a summary block. The summary is ready for an AI recap later.
- **Loots** beside the log: add, edit or remove loot, and add or subtract party gold (`100` or `-100`). Loot goes to whoever looted it, or to the party inventory.
- **A New Session form.** The session number comes from the database (with a ✒️ pen button to override it), plus the title, real-world location (*whose basement?*), Forgotten Realms location and notes.

### ⚡ Quick logs: less typing, more playing
One toolbar, five buttons, one sentence each:

| Quick log | What you fill in |
|---|---|
| 🗺️ **Travel** | Where the party went · *Arrived / Walked to / Traveled to / Teleported / Entered* · who (or the whole party) |
| 🧰 **Loot** | Items and quantities · *Looted / Received / Purchased / Crafted / Spent* · gold gained or spent · who looted it |
| 🤲 **Items** | *Used / Gave / Sold* · an item somebody has · who gets it, or the gold it sold for |
| 🎲 **Skill Check** | Who · what for (Perception, Stealth…) · the dice roll · **Pass / Fail** |
| ✏️ **Notes** | *What happened?* The story beats between the dice |

- The **Character** lists show your real party: character names, or the account name for players who haven't made one yet.
- Every quick log has a one-line **Notes** box.
- A **Current Entry** preview shows exactly how the line will look before you hit **+ Add Entry**.
- ☕ **Short Rest** and 🏕️ **Long Rest** add a party rest to the log with a single click. They're disabled mid-fight, because nobody naps during a goblin ambush.

### ⚔️ Combat mode
Hit **Roll Initiative** and the quick-log window **turns red**:
- Enter each character's roll and the turn order is sorted for you.
- The buttons switch to **Attack · Cast Spell · Items · Skill Check · Status · Notes**, and each line is tagged with the round.
- Hits read like a sentence: *Gor'thar — Attack Goblin for 35 dmg*. Leave the damage empty and the line gets a **Missed** badge.
- **Finish Combat** turns the window back to normal.

Combat state is *read from the log itself*, so a page refresh never loses the fight.

### 🪶 The session log
- A timeline of every entry, **newest on top**, each with a coloured icon marker that matches its badge.
- Each line shows the character's **profile picture**.
- Dice rolls get their own line, e.g. *🎲 Perception Roll: 15 (+2 = 17): **PASSED***. A natural 1 turns red, and a natural 20 glows gold. ✨
- Rests and Roll Initiative entries have a light tint so the milestones stand out as you scroll.
- The log is 650px high and scrolls inside, so the page doesn't keep getting longer.
- Drag lines to reorder them, or use the ↑ ↓ buttons (keyboard-friendly).
- Edit a line in the same quick-log form, or delete it (with a confirmation).
- While a session is running, the sidebar's **Game Sessions** link takes you straight back to it. **All Sessions** in the banner opens the full list.

### 🔒 Finishing a session
**Finish Session** closes any open fight, marks the session **Done** and **locks** it:
- The quick logs disappear.
- Log lines can't be edited, moved or deleted.
- The session details can't be changed.

Campaign **admins** can still edit a finished session, for example to fix a typo after the fact.

### 📱 On your phone
- A **bar at the bottom** takes the place of the sidebar, with your character in the middle. It hides with the header while you scroll down, and comes back when you scroll up or pause.
- The **round button with three dots** opens the actions of the page: quick logs, rests and initiative in a session, or the Potion Pouch and Inventory of a character.
- **Swipe** between the pages of the character sheet.
- Quick logs, the Potion Pouch and the Inventory open on the **full screen**.

On a **tablet**, from the iPad mini up, the sidebar is slim, with small names below the icons, and quick logs open in a window from the same round button.

### 🔐 Roles that make sense
Any campaign member can **read** the log. Admins, story writers and the DM can **write** it. Only admins and story writers can **delete** a session. Once a session is **Done**, only admins can change it. Write controls are hidden from people who can't use them, and the API enforces the same rules.

---

## 🔨 Being worked on

Taverns & Tomes is live on Vercel, with tests on every pull request and a new live version for every GitHub release. Right now the app is being made to work well on phones and tablets: phones have a bar at the bottom, tablets a slim sidebar with the names below the icons, and both have a round button with the actions of each page. What is left is trying it on real devices. After that come the dashboard, the campaign dashboard, user roles, class and item trackables, and a compact character sheet for during a session.

## 🗺️ Roadmap / To-do

### Next up
- [x] **Picture storage**: show uploaded portraits, guild emblems and item images on the live site.
- [ ] **Dashboard**: the player's name, the last session and recent activity in place of the sample text.
- [ ] **Campaign dashboard**.
- [ ] **User roles**: who may do what, from one table of roles.
- [ ] **Class and item trackables**: count uses such as Lay on Hands.
- [ ] **Compact character sheet** for use during a session.

### The session page
- [x] **Loots panel**: connected to the session log, the inventory and the ledger.
- [ ] **Characters Present panel**: save who's at the table. It already lists each character's name and class, but the ticks aren't stored yet.
- [ ] Rest details: hit dice spent, HP and spell slots regained, and who rested.
- [ ] **Next Round** control in combat, and initiative turn tracking.
- [ ] Initiative modifiers (DEX) pulled from character sheets.
- [ ] **Reopen** a finished session (admins can already edit one, but it stays Done).
- [ ] NPCs met and in-game locations on the session page (the API endpoints already exist).
- [ ] AI session summary in place of the lorem ipsum.

### Bigger quests
- [ ] **Backgrounds**: pick one in character creation and get its skills, tools and languages.
- [ ] **Milestones**: a button on the character sheet that adds a story milestone to the biography.
- [x] **Inventory**: the party's and characters' items, equipment, attunement and gold.
- [ ] **Item bonuses**: count what magic items add to Armor Class, saving throws and ability scores on the character sheet.
- [ ] **Item requirements**: show a Strength requirement in red only when the character doesn't meet it.
- [ ] **Inventory limits**: let the DM set the potion, attunement and equipment limits.
- [ ] **Class armor rules**: count a Monk's and Barbarian's Unarmored Defense in the Armor Class.
- [ ] **Weapon choices**: pick the weapons a Hobgoblin, Kensei or Bladesinger chooses.
- [x] **Finish the invites flow**: an `/invitations/:token` landing page with login/register prefill, a notification bell, and auto-verifying the email of players who sign up through an invite.
- [ ] **More notifications**: hear about a finished session or a role change in the bell.
- [ ] **Guild registration**
- [ ] **Class saving throws**: tick the saving throws a class is proficient in automatically.
- [ ] **Hit points**: record damage and healing, so the party cards show who is hurt.
- [ ] **Remove a member** from a campaign
- [x] **Spells** page
- [ ] **More spells**: from setting books, and those that feats, races and invocations give.
- [ ] **Casting a spell** uses its slot, from the Spells page and the session's Cast Spell log.

### Polish
- [ ] Touch-friendly drag and drop for the log on tablets.
- [x] Mobile layout for the session page.
- [x] Tablet layout: the header, the sidebar and the quick logs.
- [x] Register form that fits on phones.
- [x] No sideways scrolling on the smallest phones (320px).
- [ ] **Campaign actions**: Log a Session, Create Quest, Add NPC and Add Notes don't open their own page yet.
- [ ] Collapse the quick logger to a thin bar, for more room to read the log.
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

## 🚢 Releasing

Merging to `main` only runs the tests. A version goes live when its GitHub release is published:

1. Publish the release in the **API** repo first (tag `vX.Y.Z` on `main`) and wait for it to turn green under **Actions**.
2. Then publish the release in the **web** repo. The two version numbers may differ.

On Vercel, `vercel.json` passes `/backend` on to the API, and `VITE_API_URL` is `/backend/api/v1`.

---

## 📂 Where things live

```
src/
├── api/            # One file per API area (campaign.ts, sessions.ts…) on top of client.ts
├── components/
│   ├── common/     # ArcaneButton, GlyphButton, RpgIcon, Badge, Avatar…
│   ├── elements/   # Panel, PanelTitle, Separator…
│   ├── campaign/   # PartyMembers, invitations…
│   ├── inventory/  # ItemCard, ItemPanel, CharacterGear, LedgerTable, ItemPicker…
│   ├── spells/     # SpellRow, SpellCard, SpellStats, SpellSlot, SpellFilterBar…
│   ├── tome/       # The rows, cards and layout that inventory and spells share
│   └── session/    # SessionToolbar (quick logs), QuickLogPanel, SessionLog, SessionLogWindow, InitiativeDialog…
├── composables/    # useSessionAccess, useCampaignRoles, useSpells, useIsPhone, useSwipe
├── lib/            # Pure logic + its tests: quickLog, combat, initiative, sessionLog, characters, items, spells, money
├── stores/         # Pinia: auth, campaign, gameSession, inventory, sessionDraft
├── types/          # Shared TypeScript types matching the API resources
└── views/          # Pages (session/GameSessionView, session/NewSessionView…)
```

**Adding a quick log** is a data change, not a template change. Add an entry to `QUICK_LOG_KINDS` in `src/lib/quickLog.ts` (its actions, its fields, its colour) and the toolbar, form, preview and log rows pick it up.

---

## 🎨 House rules for the UI

- **ArcaneButton** (dark leather with a faded colour and a diamond icon) is for **session, campaign and inventory actions**. **GlyphButton** (the light diamond rune) is for **app actions**, tabs, filters and the quick-log type switcher. Both have `active` and `size="sm"`.
- The colour names (`red`, `blue`, `purple`, `green`, `cyan`, `orange`, `pearl`, `lime`, `gold`, `brown`…) map to `.arcane-*` classes in `src/assets/main.css`.
- Use plain `<select>` dropdowns in forms.
- Scrollbars are themed globally (thin gold on dark brown, paper-edge inside parchment panels) at the bottom of `src/assets/main.css`, so don't restyle them per component.
- Write controls are always behind `useSessionAccess()` / PanelTitle `roles`.

---

<p align="center"><i>May your rolls be high and your notes be legible.</i> 🎲</p>
