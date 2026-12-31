# Game session improvements: what changed and how to test it

2026-12-30 · branches `feat/game-session-improvement@beta` (web) and `feat/game-sesson-improvement@beta` (API).
Part of version 0.9.3. No migration is needed. **Reload the page once** before testing.

Rules were checked against the 5e SRD (the free rules text of 5e, 2014).

## Try this first (10 minutes)

1. **Game Sessions > + New Session.** Take one character off "Characters Present", then Continue.
2. **Skill Check.** Pick a character, a skill, type a DC and what the die shows. The modifier and ✓/✗ fill themselves in.
3. **Gold.** Type `15 sp`. Look at Loots: the line is there, with a silver coins. Press its pencil.
4. **Loot** something for a character, then **Items > Gave** it to someone. It is struck through in Loots.
5. **Items > Gave > To: An NPC…** Type a name. The item leaves the inventory.
6. **Roll Initiative.** Add `Goblin × 3`, press the d20. Start combat.
7. **Attack** with a weapon from the sheet and roll a 20. The dice double.
8. **Cast Spell** Bless on two people, then **End Round**. The rounds count down.
9. **Group Roll** a Dexterity save with a DC, and write what happens on a fail.

## What changed

### Every quick log

| Asked | Now |
|---|---|
| Characters in a row | Small portraits instead of a dropdown. The choice stays when you change tabs and after adding an entry. In combat they stand in initiative order, enemies included. Absent characters are dimmed and last, but can still be picked (somebody arrives late) |
| Number boxes change on scroll | All session and money boxes are text boxes that only accept numbers. Number boxes elsewhere (inventory, character sheet) lose focus when you scroll, so they can't change either |
| Roll to total | `[die] + [mod] = [total]`. Type the die **or** the total, the other one is worked out |
| Quickly add the modifier | Comes from the character sheet: skills, saves, initiative, weapons, spells. What you type yourself is never overwritten |
| Narrator | Notes are told by the Narrator (feather icon) or by a character, for roleplay. Old notes show the Narrator too |
| Tooltips | Removed on the session pages. Screen readers still get the names |

### Rolls and combat

| Asked | Now | Why |
|---|---|---|
| Skill check | One compact row, only ✓ and ✗ (green and red when you point at them). An optional DC decides by itself | A natural 20 is *not* an automatic success on a check. It only is on an attack |
| Attack rolls | Pick a weapon the character owns. ⚡ critical, ✓ hit, ✗ missed. 20 = critical, 1 = miss, by itself. Monsters are offered what their kind used earlier in the log | d20 + ability + proficiency. Strength for melee, Dexterity for ranged, the better one for finesse |
| Damage rolls | `[dice] [rolled] + [mod] = [total] [type]`. Only the total is enough | A critical hit doubles the dice, not the modifier |
| Spells without damage | Pick a spell; it knows if it does Damage, Healing, a Buff, or something else, and if it needs an attack roll or a save. You can change it | "Missed" only shows when you press ✗ |
| Ritual spells | "As a ritual" checkbox, for spells that have it. Not in combat | 10 minutes longer, no slot, never at a higher level. 10 minutes is 100 rounds |
| Buff spells | One or more targets, rounds and concentration. Active spells stand above the form with the rounds left; × ends one early | 1 round is 6 seconds, so 1 minute = 10 rounds. A second concentration spell ends the first |
| Group saving throws | **Group Roll**: a row for each character, "+ Goblin 1" adds enemies, ✓/✗, and what happens to who passes and who fails. Empty rows are left out. Tab goes from d20 to d20, ← and → reach the other boxes | On an ability *check* the group succeeds when at least half do. A *save* is each for themselves, so there it only counts |
| Enemy rolls | Name, how many, modifier, and a d20 button | `Goblin × 3` becomes three rows, each with its own roll. A modifier typed for Goblin 1 counts for all three, until you change one. **Roll for all** rolls whoever has no roll yet. The rulebook lets the DM roll once for identical monsters; which one to use could become a campaign setting (noted in `NOT_WORKING_YET.md`) |
| Round end | **End Round** button. The log gets a "Next round" line | |

### Loot and money

| Asked | Now |
|---|---|
| Gold logs in Loots | Money in and out stands between the loot, with pencil and bin. Gold from a *sale* has no bin: delete the sale instead |
| Coin icon and colour | A stack of coins in the colour of the coin. The amount is green for money in and red for money out. The party gold has a piggy bank |
| Strikethrough | When all of it is gone, with "Given to Bertha", "Sold" or "Used". If only a part is: "1 given to Alysane" |
| Edit item in Loots | The pencil changes the entry. **Item details** in that window changes the item itself |
| Better money entry | Its own **Gold** tab. Type `15 sp` or `2.5pp`. Shows the party gold before and after |
| Items to an NPC | "An NPC…" under To. Earlier names are suggested |
| Characters Present | Moved to the New Session form, and saved now |

### Extra, not asked for

- **Initiative** button in combat: add enemies who join later, or remove somebody. New goblins get the next number.
- Reminder when somebody who concentrates takes damage: Constitution save, DC 10 or half the damage.
- After an attack the weapon and target stay, for a second attack.
- After editing a line you are back on the tab you came from.
- **Quick logs panel:** drag its top edge (or ↑ and ↓ when it has the focus) for another height, double-click it for the normal one. The ribbon with the chevron hides and shows it. Both are remembered in your browser. Editing a line opens it again.
- Coins the party has none of are not shown.
- **Order of the quick logs:** Notes, Skill Check, Group Roll, Cast Spell, Items, Loot, Gold, Travel. In combat: Attack, Notes, Skill Check, Group Roll, Cast Spell, Status, Items. A fight opens on Attack.
- The bar and the entry preview were hard to read over the page. They are darker, blurred, and a bit higher.

## Bugs fixed

1. **Rounds never moved.** The code could read a new round, but nothing wrote one: every fight stayed in round 1.
2. **Characters Present was never saved.** The table existed, the API ignored it.
3. **Non-damage spells showed "Missed"** unless you typed 0 damage.
4. **Healing was logged as damage.**
5. **Scrolling changed numbers.**
6. Notes looked like the whole party said them.
7. The first portrait in the entry preview was squeezed.

## Good to know

- **Level the sheets up.** Everybody except Gor'thar is level 1 on their sheet, so their modifiers, slots and spells come from that. You can type over everything.
- **Spell slots are not used up** by the log. The player still does that on the Spells page; the API only allows the player.
- **Not counted in the to-hit and damage:** fighting styles, off-hand attacks, monk rules, and special item bonuses other than +1/+2/+3.
- **Saved for half damage** is a hint. Log the damage the target really took.
- **Strikethrough only knows this session's log**, not moves on the Inventory page.
- **Older sessions** have no attendance, so everybody counts as present. It can't be changed after the session is made.
- **Old attacks without damage** still show "Missed", because that's how a miss was written.
- On a phone the bar shows only a few rows at a time; you scroll inside it.

## Tested

Web: 188 tests, type check, lint and build pass. API: 232 tests pass. I also clicked through steps 1 to 9 on a
copy of your database (removed afterwards). Your real campaign was not changed. Not tried by hand, so worth
a look: healing spells, spells with a saving throw, Finish Session, Firefox, Safari, a real phone, and a player
account without write access.

## Where to look in the code

- **API:** `GameSessionEventRequest`, `GameSessionRequest`, `GameSessionController`, `GameSessionResource`, `GameSession`, `LogEffects`, and tests in `GameSessionLogTest` and `InventoryTest`.
- **Web, rules:** `lib/` `rolls` · `checks` · `loot` (new), `quickLog` · `combat` · `initiative` · `sessionLog` · `money` · `spells`, each with tests.
- **Web, screens:** `components/session/` `CharacterRow` · `RollInput` · `OutcomeButtons` · `SpellFields` · `TargetInput` · `GroupRollFields` · `ActiveEffects` (new), `QuickLogPanel` · `SessionToolbar` · `InitiativeDialog` · `LootsPanel` · `EditLootDialog` · `NewSessionForm`; `components/common/` `NumberInput` · `MoneyChange` (new).
- `NOT_WORKING_YET.md`: Characters Present taken off the list.
