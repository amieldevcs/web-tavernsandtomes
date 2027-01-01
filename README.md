# 🍺 Taverns & Tomes — Web

> *Roll for initiative… on your session notes.*

**Taverns & Tomes** is a campaign companion for Dungeons & Dragons tables. It keeps the story straight between sessions, so nobody has to ask *"wait, who has the Warhammer?"* ever again.

This repo is the **web app**: a Vue 3 dashboard where the Dungeon Master and story writers log the session **while it's being played**. They record where the party travels, what they loot, which checks they fail, and every swing of a fight. Everyone at the table can read it back afterwards.

It talks to the Laravel API in the sibling repo, [`tavernsandtomes`](../tavernsandtomes).

---

**Current version: v0.9.6** (see [CHANGELOG.md](CHANGELOG.md)).

## ✨ What it does today

### 🏰 Campaigns & the party
- Create a campaign, invite players and start it. Starting crowns a Dungeon Master, names the **story writers** and opens Session 1.
- Accept or decline an invitation from the link in the email. New players create their account on the same page and join right away.
- Switch between campaigns from the top bar. Your current campaign is remembered on the server.
- A **notification bell** for invitations you received and invitations others accepted.
- The **Adventurer's Hall** (dashboard) greets you by your character's name and shows your current campaign, its last session and the party.
- See the party at a glance: a portrait and name for everyone on the Adventurer's Hall, framed character cards on the Campaign page.

### 🧝 Characters
- Create your character with a step form, one per campaign.
- A character sheet with **Information, Abilities, Features, Proficiencies, Equipment and Diary** pages. Edit your race, class, level, ability scores, skills, pictures and more, right on the sheet.
- A **maximum hit points** box. **Multiclassing** is switched off for now.
- **Magic items count**: what you wear (and are attuned to, if it asks for that) changes your ability scores, saving throws, skills, Armor Class, initiative, speed, proficiency and passive Perception. A changed number is green with an arrow up, or red with an arrow down.
- Point at a number to see how it's made up: *Adamantine Plate (18) + Pariah's Shield (2)*.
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
- The party's gold stays in view while you scroll.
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
- **Loots** beside the log: add, edit or remove loot, and add or subtract party gold (`100` or `-100`). Loot goes to whoever looted it, or to the party inventory. Money in and out stands between the loot, and what was given, sold or used is struck through.
- **A New Session form.** The session number comes from the database (with a ✒️ pen button to override it), plus the title, real-world location (*whose basement?*), Forgotten Realms location, **who is present** and notes. The locations and the **Players** can still be changed on the session's page.

### ⚡ Quick logs: less typing, more playing
One toolbar, six buttons, one sentence each:

| Quick log | What you fill in |
|---|---|
| ✏️ **Notes** | *What happened?* Told by the Narrator, or by a character for roleplay |
| 🎲 **Skill Check** | Who · what for (Perception, Stealth…) · DC · the dice roll · ✓ / ✗ |
| 👥 **Group Roll** | A button in Skill Check: one saving throw or check for everybody · DC · a roll each · what happens to who passes and who fails |
| 🪄 **Cast Spell** | One of the character's own spells · as a ritual or with a slot · targets · damage, healing or another effect |
| 🤲 **Items** | *Used / Gave / Sold* · an item somebody has · who gets it (an NPC too), or the gold it sold for |
| 🧰 **Loot & Gold** | Items and quantities · *Looted / Received / Purchased / Crafted / Spent* · an amount such as `15 sp` · whose bag or purse |
| 🗺️ **Travel** | Where the party went · *Arrived / Walked to / Traveled to / Teleported / Entered* · who (or the whole party) |

- Pick who it's about from a **row of portraits**. The choice stays when you switch between quick logs.
- **Modifiers come from the character sheet.** Type the die or the total and the other one is worked out; with a DC, ✓ or ✗ follows by itself.
- **Drag the top edge** of the window for another height, or hide it with the ribbon above it.
- The portraits show your real party: character names, or the account name for players who haven't made one yet.
- **Targets** are a searchable list of the party and the enemies. Type a name that isn't there, such as `Old door`, and it stays in the list until the session is finished.
- Every quick log has a one-line **Notes** box.
- Rolls read as `20 [+3 = 23]`: the die, then the modifier and the total. Group rolls and the initiative order are a grid with four names in a row (two on phones).
- A **Current Entry** preview shows exactly how the line will look before you hit **+ Add Entry**.
- ☕ **Short Rest** and 🏕️ **Long Rest** add a party rest to the log with a single click. They're disabled mid-fight, because nobody naps during a goblin ambush.

### ⚔️ Combat mode
Hit **Roll Initiative** and the quick-log window **turns red**:
- Enter each character's roll and add the enemies, and the turn order is sorted for you. `Goblin × 3` becomes three goblins, and one roll counts for all enemies. **Initiative** changes the order during the fight.
- The buttons switch to **Attack · Notes · Skill Check · Cast Spell · Status · Items**, and each line is tagged with the round. **End Round** starts the next one.
- **Attack** picks a weapon the character owns. A natural 20 is a critical hit and doubles the dice.
- **Active spells** stay in view with the rounds they have left, and who takes damage while concentrating gets the DC of the save.
- Hits read like a sentence: *Gor'thar — Attack Goblin for 35 dmg*. An attack that misses gets a **Missed** badge.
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

Taverns & Tomes is live on Vercel, with tests on every pull request and a new live version for every GitHub release. Version 0.9.1 made the app work on phones and tablets: a bar at the bottom on phones, a slim sidebar on tablets, and a round button with the actions of each page. Version 0.9.2 added a real dashboard and magic items that count on the character sheet, 0.9.4 put the spell slots beside their level, 0.9.5 brought the new logo, and 0.9.6 made the quick logs simpler. Now we're working on **game session improvements**: rolls filled in from the character sheet, group rolls, rituals and buff spells, rounds, enemies in the initiative, and gold between the loot. The session page now saves its locations and players, and a campaign chooses its story writers when it starts. Still to do there: spending spell slots from the log, and choosing story writers in a campaign that has already started. Magic items still have to count for maximum hit points and on the Spells page. Next come the campaign dashboard, user roles, class and item trackables, and a compact character sheet for during a session.

## 🗺️ Roadmap / To-do

### Next up
- [x] **Picture storage**: show uploaded portraits, guild emblems and item images on the live site.
- [x] **Dashboard**: the player's name, the last session and the party in place of the sample text.
- [ ] **Campaign dashboard**.
- [ ] **User roles**: who may do what, from one table of roles.
- [ ] **Class and item trackables**: count uses such as Lay on Hands.
- [ ] **Compact character sheet** for use during a session.

### The session page
- [x] **Loots panel**: connected to the session log, the inventory and the ledger.
- [x] **Characters Present**: chosen when the session starts, and saved.
- [x] Change who is present after the session started.
- [x] Save the Forgotten Realms and real-world locations when they're changed on the session page.
- [ ] **Enemy initiative** as a campaign setting: one roll for all enemies (as it is now), one for a group of the same monsters, or a roll each. Comes with the bestiary.
- [ ] Rest details: hit dice spent, HP and spell slots regained, and who rested.
- [x] **End Round** in combat, and initiative modifiers from the character sheets.
- [ ] Turn tracking: whose turn it is in the initiative order.
- [ ] **Reopen** a finished session (admins can already edit one, but it stays Done).
- [ ] NPCs met and in-game locations on the session page (the API endpoints already exist).
- [ ] AI session summary in place of the lorem ipsum.

### Bigger quests
- [ ] **Backgrounds**: pick one in character creation and get its skills, tools and languages.
- [ ] **Milestones**: a button on the character sheet that adds a story milestone to the biography.
- [x] **Inventory**: the party's and characters' items, equipment, attunement and gold.
- [x] **Item bonuses**: count what magic items add to Armor Class, saving throws and ability scores on the character sheet.
- [ ] **Item bonuses, part two**: count them for maximum hit points, and for the save DC, attack and prepared spells on the Spells page.
- [ ] **Links that don't work yet**: search, profile, settings, quests and more. The list is in [NOT_WORKING_YET.md](NOT_WORKING_YET.md).
- [ ] **Item requirements**: show a Strength requirement in red only when the character doesn't meet it.
- [ ] **Inventory limits**: let the DM set the potion, attunement and equipment limits.
- [ ] **Class armor rules**: count a Monk's and Barbarian's Unarmored Defense in the Armor Class.
- [ ] **Weapon choices**: pick the weapons a Hobgoblin, Kensei or Bladesinger chooses.
- [x] **Finish the invites flow**: an `/invitations/:token` landing page with login/register prefill, a notification bell, and auto-verifying the email of players who sign up through an invite.
- [ ] **More notifications**: hear about a finished session or a role change in the bell.
- [ ] **Guild registration**
- [ ] **Class saving throws**: tick the saving throws a class is proficient in automatically.
- [ ] **Hit points**: record damage and healing, so the party cards show who is hurt.
- [ ] **Story writers after the start**: choose them in a campaign that has already started.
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
- [ ] **Campaign actions**: Create Quest and Add NPC are switched off until those features exist.
- [x] Hide the quick logger or change its height, for more room to read the log.
- [ ] Browser (end-to-end) tests for the session flow.
- [ ] A full-colour logo for light backgrounds.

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
- The logo is `src/assets/logos/logo-color.svg`. Under about 96px its thin lines blur, so use `logo-compact.svg` there. Both are for dark backgrounds.
- Use plain `<select>` dropdowns in forms.
- Scrollbars are themed globally (thin gold on dark brown, paper-edge inside parchment panels) at the bottom of `src/assets/main.css`, so don't restyle them per component.
- Write controls are always behind `useSessionAccess()` / PanelTitle `roles`.

---

<p align="center"><i>May your rolls be high and your notes be legible.</i> 🎲</p>
