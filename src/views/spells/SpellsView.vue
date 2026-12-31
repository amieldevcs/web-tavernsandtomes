<script setup lang="ts">
import { computed, ref, watch, type ComponentPublicInstance } from 'vue'
import { RouterLink } from 'vue-router'
import { useElementSize } from '@vueuse/core'
import spellsImage from '@/assets/icons/spellbook-gold.png'
import GlyphButton from '@/components/common/GlyphButton.vue'
import RpgIcon from '@/components/common/RpgIcon.vue'
import Panel from '@/components/elements/Panel.vue'
import PanelTitle from '@/components/elements/PanelTitle.vue'
import SpellCard from '@/components/spells/SpellCard.vue'
import SpellFilterBar from '@/components/spells/SpellFilterBar.vue'
import SpellRow from '@/components/spells/SpellRow.vue'
import SpellSlots from '@/components/spells/SpellSlots.vue'
import SpellStats from '@/components/spells/SpellStats.vue'
import ListWithCard from '@/components/tome/ListWithCard.vue'
import { useIsPhone } from '@/composables/useIsPhone'
import { useSpells } from '@/composables/useSpells'
import {
  byLevel, emptySpellFilters, filterSpells, highestSlot, levelLabel, spellActions, spellTabs, spellsOf, statusOf, type Caster, type SpellTab,
} from '@/lib/spells'
import { useCampaignStore } from '@/stores/campaign'
import { useUiStore } from '@/stores/ui'
import type { PanelTitleSettings } from '@/types/panelTitle'
import type { Spell } from '@/types/spells'

// Spells: what a character can cast, with which numbers, and the lists to choose from. Everyone
// can look at the party's; only your own can be changed.
const props = withDefaults(defineProps<{ tab?: SpellTab }>(), { tab: 'known' })

const campaign = useCampaignStore()
watch(() => campaign.current?.campaign_id, () => {
  chosenCharacter.value = null
  campaign.loadMembers()
})
campaign.loadMembers()

const characters = computed(() => campaign.members.flatMap((m) => m.character ?? []))
const chosenCharacter = ref<number | null>(null)
// Your own until you choose another. That one is known before the party has loaded.
const characterId = computed(() => chosenCharacter.value ?? campaign.current?.my_character_id ?? characters.value[0]?.id ?? null)
const characterName = computed(() => characters.value.find((c) => c.id === characterId.value)?.character_name ?? 'This character')
const isMine = computed(() => characterId.value === campaign.current?.my_character_id)

const { casting: all, byId, error, saving, load, act, choose, spend, restore } = useSpells(characterId)

const classId = ref<number | null>(null)
const casting = computed(() => all.value?.classes.find((c) => c.class.id === classId.value) ?? all.value?.classes[0] ?? null)
const caster = computed<Caster>(() => ({
  characterLevel: all.value?.character_level ?? 1, modifier: casting.value?.ability_modifier ?? 0, maxSlot: all.value ? highestSlot(all.value) : 0,
}))

const tabs = computed(() => (casting.value ? spellTabs(casting.value) : []))
// A tab from the address that this class doesn't have (a Bard prepares nothing) opens the first.
const current = computed(() => tabs.value.find((t) => t.key === props.tab) ?? tabs.value[0])

const filters = ref(emptySpellFilters())
const selectedId = ref<number | null>(null)
watch([characterId, () => casting.value?.class.id, () => current.value?.key], () => {
  filters.value = emptySpellFilters()
  selectedId.value = null
})

const list = computed(() => (casting.value && current.value ? spellsOf(casting.value, current.value.key, byId.value) : []))
const shown = computed(() => filterSpells(list.value, filters.value))
const levels = computed(() => byLevel(list.value).map((g) => g.level))
const filtered = computed(() => JSON.stringify(filters.value) !== JSON.stringify(emptySpellFilters()))
const selected = computed(() => (selectedId.value === null ? null : byId.value.get(selectedId.value) ?? null))

const actionsFor = (spell: Spell) => (isMine.value && casting.value ? spellActions(casting.value, spell) : [])
// The row has room for one. On the list to learn from that is adding or taking away; elsewhere
// a spellbook prepares.
function rowAction(spell: Spell) {
  const actions = actionsFor(spell)
  return actions[current.value?.key === 'learn' ? actions.length - 1 : 0]
}

function noteFor(spell: Spell): string | undefined {
  if (current.value?.key !== 'gained') return
  const gain = casting.value?.gained.find((g) => g.spell_id === spell.id)
  return gain ? `From level ${gain.class_level}` : 'Added to your list'
}

const emptyText = computed(() => {
  const c = casting.value
  if (!c) return ''
  if (filtered.value) return 'Nothing matches these filters.'
  if (c.level < c.starts_at) return `A ${c.class.name} learns to cast at level ${c.starts_at}.`
  if (current.value?.key === 'gained') {
    if (c.variants && !c.variants.chosen) return 'Choose a list above to get its spells.'
    return c.subclass ? `${c.subclass.name} gives no spells at this level.` : 'These come with a subclass, and none has been chosen yet.'
  }
  return c.mode === 'known' ? 'No spells learned yet. Choose them under Learn Spells.'
    : current.value?.key === 'prepared' ? 'Nothing prepared yet.' : 'The spellbook is empty. Fill it under Learn Spells.'
})

// The slots stick below the header and the card below them. Both heights are measured, because they
// change with the level and the width of the window. On a phone the header can be out of the way.
const ui = useUiStore()
const isPhone = useIsPhone()
const slots = ref<ComponentPublicInstance | null>(null)
const { height: slotsHeight } = useElementSize(slots, undefined, { box: 'border-box' })
const slotsTop = computed(() => (isPhone.value && ui.barsHidden ? 0 : Math.round(ui.headerHeight)) + 8)
const cardTop = computed(() => `${slotsTop.value + Math.round(slotsHeight.value) + 12}px`)

const settings: PanelTitleSettings = { description: 'What you can cast, how hard it hits, and what there is still to learn.' }
const wordsOf = (slug: string) => slug.replace(/-/g, ' ')
</script>

<template>
  <PanelTitle title="Spells" :sub-title="campaign.current?.campaign_name ?? 'No campaign'" :img-src="spellsImage" :settings="settings" class="mb-4" />

  <Panel v-if="!campaign.hasCampaign" class="text-center">
    <p class="py-8">Spells belong to a character in a campaign. <RouterLink :to="{ name: 'campaign-new' }" class="font-bold underline">Start one first.</RouterLink></p>
  </Panel>
  <template v-else>
    <div v-if="characters.length > 1" class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Character">
      <button v-for="c in characters" :key="c.id" type="button" class="tome-button" :aria-pressed="c.id === characterId" @click="chosenCharacter = c.id">
        <img v-if="c.profile_picture_url" :src="c.profile_picture_url" alt="" class="size-6 rounded-full object-cover" /><RpgIcon v-else name="helmet" /> {{ c.character_name }}
      </button>
    </div>

    <Panel v-if="characterId === null" class="text-center">
      <p v-if="campaign.loadingMembers" class="py-8" role="status">Looking for the party…</p>
      <p v-else-if="campaign.membersError" class="py-8" role="alert">The party could not be loaded. <button type="button" class="font-bold underline" @click="campaign.loadMembers(true)">Try again</button></p>
      <p v-else class="py-8">Nobody in this party has a character yet. <RouterLink :to="{ name: 'character-new' }" class="font-bold underline">Create yours.</RouterLink></p>
    </Panel>

    <div v-else-if="!all" class="tome text-center">
      <p v-if="error" class="tome-error py-10" role="alert">{{ error }} <button type="button" class="underline" @click="load">Try again</button></p>
      <p v-else class="py-10 font-tavern text-lg" role="status">Opening the spellbook…</p>
    </div>

    <Panel v-else-if="!casting || !current" class="text-center">
      <p class="py-8">{{ characterName }} has no magic. Classes that cast spells show them here, and so do the Eldritch Knight and the Arcane Trickster.</p>
    </Panel>

    <template v-else>
      <div v-if="all.classes.length > 1" class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Class">
        <button v-for="c in all.classes" :key="c.class.id" type="button" class="tome-button" :aria-pressed="c.class.id === casting.class.id" @click="classId = c.class.id">{{ c.class.name }} {{ c.level }}</button>
      </div>

      <SpellStats :casting="casting" class="mb-3" />
      <SpellSlots ref="slots" :all="all" :editable="isMine" class="mb-4" :style="{ '--slots-top': `${slotsTop}px` }" @spend="spend" @restore="restore" />

      <nav aria-label="Spell lists" class="mb-4 flex flex-wrap gap-2 max-md:*:min-h-10 max-md:*:flex-auto">
        <GlyphButton
          v-for="t in tabs" :key="t.key" :to="{ name: 'spells', params: { tab: t.key === 'known' ? '' : t.key } }" :label="t.label" :icon="t.icon" size="sm"
          :active="current.key === t.key" :aria-current="current.key === t.key ? 'page' : undefined"
        />
      </nav>

      <ListWithCard :label="current.label" title="Spell" :selected="!!selected" hint="Choose a spell to read about it." :style="{ '--card-top': cardTop }" @close="selectedId = null">
        <div v-if="current.key === 'gained' && casting.variants" class="mb-4 max-w-xs">
          <label for="spell-variant" class="tome-label">{{ casting.subclass?.name }}: your list</label>
          <select
            id="spell-variant" class="tome-input capitalize" :value="casting.variants.chosen ?? ''" :disabled="!isMine || saving"
            @change="choose(casting.class.id, ($event.target as HTMLSelectElement).value)"
          >
            <option value="" disabled>Choose…</option>
            <option v-for="v in casting.variants.options" :key="v" :value="v">{{ wordsOf(v) }}</option>
          </select>
        </div>

        <SpellFilterBar v-if="list.length" v-model="filters" :levels="levels" />

        <p v-if="list.length" class="mb-2 flex flex-wrap justify-between gap-2 text-sm text-[#cdb994]" role="status">
          <span>{{ shown.length }} {{ shown.length === 1 ? 'spell' : 'spells' }}</span>
          <button v-if="filtered" type="button" class="underline" @click="filters = emptySpellFilters()">Clear filters</button>
        </p>

        <template v-for="g in byLevel(shown)" :key="g.level">
          <h3 class="tome-heading">{{ levelLabel(g.level) }} <small>{{ g.spells.length }}</small></h3>
          <div class="grid grid-cols-[minmax(0,1fr)] gap-1.5">
            <SpellRow
              v-for="s in g.spells" :key="s.id" :spell="s" :caster="caster" :status="statusOf(casting, s)" :selected="s.id === selectedId" :note="noteFor(s)"
              :action="rowAction(s)" :saving="saving" @open="selectedId = s.id === selectedId ? null : s.id" @act="act($event, s, casting.class.id)"
            />
          </div>
        </template>
        <p v-if="!shown.length" class="py-10 text-center text-[#cdb994]">{{ emptyText }}</p>

        <template #card>
          <SpellCard
            v-if="selected" :spell="selected" :casting="casting" :caster="caster" :status="statusOf(casting, selected)" :actions="actionsFor(selected)" :saving="saving"
            @act="act($event, selected, casting.class.id)"
          />
        </template>
      </ListWithCard>
    </template>
  </template>
</template>
