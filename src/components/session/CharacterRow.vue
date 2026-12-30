<script setup lang="ts">
import { computed, ref } from 'vue'
import { faFeatherPointed, faSkull, faUsers } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { NARRATOR, WHOLE_PARTY } from '@/lib/characters'
import type { Fighter } from '@/composables/useFighters'

// Who a quick log is about: a row of small portraits instead of a dropdown, one click and always
// in sight. v-model is the name; '' = the party or the narrator, or nobody yet where one character is needed.
const model = defineModel<string>({ required: true })
defineProps<{
  label?: string // what they did ("Looted by"); left out when it is only about who
  people: Fighter[]
  party?: boolean // the whole party is a choice
  narrator?: boolean // notes: the narrator is one
  invalid?: boolean
}>()

const broken = ref(new Set<string>()) // pictures that failed to load
const initial = (name: string) => name.trim().charAt(0).toUpperCase()
const chip = computed(() => 'chip has-focus-visible:outline-2 has-focus-visible:outline-gold')
</script>

<template>
  <div role="radiogroup" :aria-label="label || 'Character'" :aria-invalid="invalid || undefined" class="flex flex-wrap items-center gap-1.5">
    <span v-if="label" class="me-1 text-xs font-bold tracking-wide text-cream uppercase">{{ label }}</span>
    <label v-if="party || narrator" :class="[chip, { on: model === '' }]">
      <input v-model="model" type="radio" name="ql-character" value="" class="sr-only" />
      <span class="face"><FontAwesomeIcon :icon="narrator ? faFeatherPointed : faUsers" /></span>{{ narrator ? NARRATOR : WHOLE_PARTY }}
    </label>
    <label v-for="p in people" :key="p.name" :class="[chip, { on: model === p.name, away: p.absent, enemy: p.isEnemy, invalid }]">
      <input v-model="model" type="radio" name="ql-character" :value="p.name" class="sr-only" />
      <span class="face">
        <img v-if="p.avatarUrl && !broken.has(p.name)" :src="p.avatarUrl" alt="" @error="broken.add(p.name)" />
        <FontAwesomeIcon v-else-if="p.isEnemy" :icon="faSkull" />
        <template v-else>{{ initial(p.name) }}</template>
      </span>
      <span class="max-w-32 truncate">{{ p.name }}</span>
      <span v-if="p.initiative !== null" class="text-[10px] opacity-75"><span class="sr-only">initiative </span>{{ p.initiative }}</span>
      <span v-if="p.absent" class="sr-only">(absent)</span>
    </label>
    <span v-if="!people.length && !party && !narrator" class="text-xs text-cream">Nobody in this party yet.</span>
  </div>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border: 1px solid color-mix(in srgb, var(--color-gold) 60%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-leather) 75%, transparent);
  padding: 1px 0.6rem 1px 1px;
  font-size: 0.78rem;
  line-height: 1.2;
  color: var(--color-cream);
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
}
.chip:hover { border-color: var(--color-shine); }
.chip.on { background: var(--color-gold); border-color: var(--color-shine); color: var(--color-ink); font-weight: 700; }
.chip.enemy:not(.on) { background: #5b1a17; border-color: #a8453b; }
.chip.away:not(.on) { opacity: 0.5; }
.chip.invalid:not(.on) { border-color: var(--color-red); }
.face {
  display: grid;
  width: 1.5rem;
  height: 1.5rem;
  place-items: center;
  overflow: hidden;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 20%, #805235, #352119);
  font-size: 0.7rem;
  font-weight: 700;
  color: #ffe0ab;
}
.face img { width: 100%; height: 100%; object-fit: cover; }
</style>
