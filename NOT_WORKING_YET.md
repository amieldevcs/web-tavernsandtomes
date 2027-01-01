# Links and buttons that don't work yet

Checked on 2026-12-30, by looking for every link, button and field in `src/` that does nothing. When a feature is
built: connect its control, and take it off this list.

## Switched off, because the feature doesn't exist yet

| Where | Control | What it needs |
|---|---|---|
| Header | Search | Something to search: there is no search in the API |
| Account menu (top right) | Profile | A profile page |
| Account menu (top right) | Settings | A settings page |
| Campaign page, Actions | Create Quest | Quests, in the API and the web app |
| Campaign page, Actions (admins and story writers) | Add NPC | A screen for it. The API can already add an NPC to a session (`POST /game-sessions/{id}/npcs`) |
| Character sheet, Class & Levels | Multi-class | Turned off on purpose: `MULTICLASS_ENABLED` in `ClassLevelsPanel.vue` |

## Looks like it works, but doesn't

| Where | Control | What happens |
|---|---|---|
| Game Sessions | Session Summary | Shows lorem ipsum when a session has no summary, and there is no field to write one |
| `/about` | The page itself | Empty. Nothing links to it |

## Ideas for later

| Where | Idea | Now |
|---|---|---|
| Campaign settings (DM) | Enemy initiative: one roll for all enemies, one for each group of identical ones (the rulebook's way), or one for each enemy. To build with the bestiary, which knows the groups and their modifiers | Always one for all enemies. Edit Campaign has a note about it |
| Cast Spell | How long a spell lasts | The box is hidden for now. A spell from the sheet still counts down in a fight; a typed one stays until you press × |

## Connected on 2026-12-30

| Where | Control | Goes to |
|---|---|---|
| Dashboard | Members | The campaign page |
| Dashboard | Last session | That session |
| Campaign page, Actions | Log a Session | Game Sessions, with the New Session form open |
| Campaign page, Actions | Add Notes | Your character's Diary |
| Sidebar | "Seated as" card | Your character sheet |
| Header on phones | Menu button | Opens the sidebar |
| `/character-sheets` | Old address | Your character sheet (it showed the dashboard) |
| New Session form | Characters Present | Moved here from the session page, and saved with the session |
