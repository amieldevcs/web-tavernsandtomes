You are continuing work on "Taverns & Tomes", a D&D campaign companion app. I'm building it to learn, so
explain your reasoning and don't skip implementation steps (details under "How I want you to work").

## Repos and stack
- API: Laravel (PHP), PostgreSQL, Sanctum, dev env is Sail on WSL2. Path: ./tavernsandtomes
- Web: Vue 3 + TypeScript + Vite + Pinia + Vue Router + Tailwind, unplugin-icons (~icons/material-symbols/...).
  Path: ./web-tavernsandtomes
- API is under /api/v1. Frontend talks to it through src/api/client.ts (axios instance), with API functions in
  src/api/*.ts, shared types in src/types/*.ts, helpers in src/lib/ (formatDate, parseApiError in lib/error.ts).
- Vue conventions: Pinia setup-stores (see src/stores/campaign.ts), <script setup lang="ts">, named routes
  (never hardcode paths in links), existing components: Panel, PanelTitle, Separator, GlyphButton, RpgIcon.
  Theme color classes in use: almond, leather, gold, jade, moss, red, parchment, cream, timber, ink, stone.
  Fonts: font-tavern, font-jim, font-island.
- Laravel conventions: route-model-binding + FormRequest authorize()/rules(), API Resources for output, policies in
  app/Policies/CampaignPolicy.php (isAdmin / isDM / isStoryWriter / isMember on Campaign), ULID primary keys
  with custom key names (campaign_id, session_id, game_session_event_id).
- Migrations in a release are frozen: the live database already ran them, so edits never reach it and CI fails.
  Add a new "alter table" migration instead. Migrations not released yet may still be edited in place.
  Locally the database is still refreshed with migrate:fresh --seed. NEVER run migrate:fresh on the live one.

## How I want you to work
- Put explanatory comments in all Laravel code so I can keep up (why, not just what).
- Work one feature at a time. After each feature, report to me in this shape:
  Feature > steps taken > explanation of the reasoning > list of files changed. Keep the report short.
- Don't write any summary/docs files. I'll ask for that at the end of all changes.
- Run the tests/type-check yourself before saying something is done. Don't assume.
- If a decision is genuinely mine (product behaviour), ask one short question; otherwise pick the default below
  and say so.

## Decisions already made (design contract)
Campaign/session basics:
- A campaign with campaign_start_date = null is "not started". Start Campaign (POST /campaigns/{id}/start) sets the DM,
  start date, DM's pivot role = 'dm', and creates Session 1 with a first log line "Campaign started" (position 1).
- Creator is stored in campaigns.created_by (server-set) and is admin member with role 'player' until Start.
- Current campaign is stored server side (users.current_campaign_id), Vue reads it through the campaign store.
- GET /campaigns/{campaign}/members already exists (id, name, role, is_admin, is_story_writer; no email).

Session log API (this is the contract the UI should be built on):
- GET    /game-sessions/{game_session}/events          all lines ordered by position (no pagination)
- POST   /game-sessions/{game_session}/events          append a line (position = last+1)
- PATCH  /game-sessions/{game_session}/events/{event}  partial edit; "details" is replaced as a whole
- DELETE /game-sessions/{game_session}/events/{event}
- PUT    /game-sessions/{game_session}/events/order    body {"ids":[...every event id in new order...]}; 422 if the
  list isn't exactly the session's lines (client must reload)
- GET/POST /campaigns/{campaign}/game-sessions, GET/PATCH/DELETE /game-sessions/{game_session}
- Permissions: any campaign member can read; admins, story writers and the DM can write; only admins and
  story writers can delete a session.
- Event fields: log_type (enum: general, combat, social, exploration, loot, quest, rest), log_action (string),
  log_characters (string <=100), note, round, logged_at, details (validated JSON; unknown keys are dropped).
- details keys: roll{die,result,modifier,purpose}, spell{name,level}, target, damage, status, items_used[],
  loot[{name,quantity}], gold_delta (int, +gained/-spent), initiative[{name,roll,modifier}].
- Party gold is COMPUTED, never stored: party_gold_start + sum(details.gold_delta). Loot is aggregated by item name
  (case-insensitive). A new session's party_gold_start defaults to the previous session's ending gold.
  GameSessionResource exposes party_gold_start, party_gold, loot. (in_game_location, npcs, session_participants are
  still empty placeholders in the resource.)

## Definition of done for each feature
- Laravel: feature tests added/updated, php artisan test is green. Authorization is tested (member can read,
  non-writer gets 403, outsider gets 403).
- Vue: npm run type-check has no NEW errors, no console errors, loading + error + empty states handled.
- Report in the format above, plus anything you decided on my behalf.

## Backlog (do NOT start unless I ask)
Invites UI (invite form on the Campaign page, /invitations/:token landing page with login/register prefill,
bell notifications that poll about once a minute, auto-verify email when registering via a valid invite token),
guild registration (assume one guild per campaign unless I say otherwise), remove-member, character sheets.