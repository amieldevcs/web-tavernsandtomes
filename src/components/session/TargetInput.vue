<script setup lang="ts">
import { computed } from 'vue'
import { faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import { useCustomTargetsStore } from '@/stores/customTargets'

// One or more targets: search somebody in this fight, or type anybody else (a door, a random
// bandit). Typed names are offered again until the session is finished, see stores/customTargets.
// v-model is the text that is saved: "Goblin 1, Goblin 2".
const model = defineModel<string>({ required: true })
const props = defineProps<{ id: string; people: { name: string; hint: string }[]; inputClass?: string; invalid?: boolean; placeholder?: string }>()

const custom = useCustomTargetsStore()

const chosen = computed(() => model.value.split(',').map((t) => t.trim()).filter(Boolean))
const among = (names: string[], name: string) => names.find((n) => n.toLowerCase() === name.toLowerCase())

const options = computed<SearchOption[]>(() => [
  ...props.people.map((p) => ({ label: p.name, hint: p.hint, removable: false })),
  ...custom.names.filter((n) => !among(props.people.map((p) => p.name), n)).map((label) => ({ label, hint: 'Custom', removable: true })),
].filter((o) => !among(chosen.value, o.label)).map((o, value) => ({ value, ...o })))

function choose(names: string[]) {
  const list = [...chosen.value]
  for (const name of names) if (!among(list, name)) list.push(name)
  model.value = list.join(', ')
}
const drop = (name: string) => (model.value = chosen.value.filter((t) => t !== name).join(', '))

function pick(index: number | null) {
  const option = index === null ? null : options.value[index]
  if (!option) return
  if (option.removable) custom.add(option.label) // used again, so it lasts another day
  choose([option.label])
}
// "Bandit, guard dog" are two: the comma is what separates them in the saved text.
function create(text: string) {
  const known = props.people.map((p) => p.name)
  choose(text.split(',').map((t) => t.trim().slice(0, 100)).filter(Boolean).map((name) => {
    const somebody = among(known, name)
    if (somebody) return somebody
    custom.add(name)
    return name
  }))
}
</script>

<template>
  <div>
    <SearchSelect
      :id="id" :model-value="null" :options="options" creatable create-hint="Custom" :placeholder="chosen.length ? 'Add another…' : (placeholder ?? 'Search or type a target')"
      empty-text="Type a name to add it" :invalid="invalid" :input-class="inputClass" @update:model-value="pick" @create="create"
      @remove="custom.remove(options[$event]?.label ?? '')"
    />
    <ul v-if="chosen.length" class="mt-1 flex flex-wrap gap-1" aria-label="Chosen targets">
      <li v-for="name in chosen" :key="name" class="flex max-w-full items-center rounded-full border border-shine bg-gold ps-2 text-xs leading-5 font-bold text-ink">
        <span class="truncate">{{ name }}</span>
        <button type="button" class="cursor-pointer rounded-full px-1.5 hover:text-red focus-visible:outline-2 focus-visible:outline-shine" :aria-label="`Not ${name}`" @click="drop(name)"><FontAwesomeIcon :icon="faXmark" /></button>
      </li>
    </ul>
  </div>
</template>
