<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'

// A searchable dropdown ("combobox"): type to filter, arrows to move, Enter to pick, Escape
// to close. Hand-rolled (no UI library in the project yet) and following the WAI-ARIA combobox
// pattern, so screen readers announce it like a native select.
//
// v-model is the chosen option's value (e.g. a race id), or null when nothing is chosen.
// Typed text that isn't picked from the list is thrown away on blur: only real options can be
// chosen, which is the whole point versus a free-text input.

export interface SearchOption {
  value: number
  label: string
  // Optional small grey text after the label (e.g. "Third caster").
  hint?: string
  // Has a × (or Shift+Delete, like the suggestions of a browser) to take it off the list: emits `remove`.
  removable?: boolean
}

const model = defineModel<number | null>({ required: true })

const props = withDefaults(defineProps<{
  options: SearchOption[]
  id?: string
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  // Shown in the open list when the search matches nothing.
  emptyText?: string
  // Replaces the input's default look (underline on a panel), e.g. to match a boxed form.
  // Border colour for `invalid` is still added on top.
  inputClass?: string
  // Show at most this many matches (the compendium has 500 items); typing narrows them down.
  maxShown?: number
  // Text that isn't in the list can be chosen too: emits `create` with it.
  creatable?: boolean
  createHint?: string // the grey text behind it
}>(), {
  maxShown: Infinity,
  creatable: false,
  createHint: 'New item',
  inputClass: 'block w-full appearance-none border-0 border-b-2 bg-transparent px-0 py-2 pe-6 focus:border-gold focus:outline-none focus:ring-0',
  placeholder: 'Search…',
  disabled: false,
  invalid: false,
  emptyText: 'No matches',
})

const emit = defineEmits<{ create: [text: string]; remove: [value: number] }>()

const inputId = props.id ?? useId()
const listId = `${inputId}-list`

// The value of the "add this text" row; real options have ids.
const CREATE = -1

const open = ref(false)
const query = ref('')
const active = ref(0) // index in `filtered` highlighted by the keyboard / mouse
const listEl = ref<HTMLUListElement | null>(null)

const selected = computed(() => props.options.find((o) => o.value === model.value) ?? null)

// Case-insensitive "contains", so "hill" finds "Dwarf (Hill)". While the input still shows the
// chosen label (user just opened the list), show everything instead of only that one option.
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q || q === selected.value?.label.toLowerCase()) return props.options.slice(0, props.maxShown)
  const found = props.options.filter((o) => o.label.toLowerCase().includes(q))
  // In a cut-off list the ones that START with it come first: "rope" before "Candelabrum of Rope".
  if (found.length > props.maxShown) found.sort((a, b) => Number(!a.label.toLowerCase().startsWith(q)) - Number(!b.label.toLowerCase().startsWith(q)))
  const shown = found.slice(0, props.maxShown)
  return props.creatable && !found.some((o) => o.label.toLowerCase() === q)
    ? [...shown, { value: CREATE, label: `Add “${query.value.trim()}”`, hint: props.createHint }]
    : shown
})

// The input shows the chosen label whenever the list is closed.
watch(selected, (s) => { if (!open.value) query.value = s?.label ?? '' }, { immediate: true })

// Disabling (e.g. the subclass box when the class is cleared) closes the list.
watch(() => props.disabled, (d) => { if (d) close() })

function openList() {
  if (props.disabled) return
  open.value = true
  // Start on the chosen option so arrows continue from there.
  const i = filtered.value.findIndex((o) => o.value === model.value)
  active.value = Math.max(i, 0)
  scrollActiveIntoView()
}

function close() {
  open.value = false
  query.value = selected.value?.label ?? '' // throw away unpicked text
}

async function pick(option: SearchOption) {
  open.value = false
  if (option.value === CREATE && props.creatable) {
    emit('create', query.value.trim())
  } else {
    model.value = option.value
    query.value = option.label
  }
  // The parent may keep the choice somewhere else and leave this box empty for the next one
  // (several targets). Then what was typed has to go as well.
  await nextTick()
  if (!open.value) query.value = selected.value?.label ?? ''
}

function onShiftDelete(event: KeyboardEvent) {
  const option = filtered.value[active.value]
  if (!open.value || !option?.removable) return
  event.preventDefault()
  emit('remove', option.value)
}

// Leaving the field. Where new text is allowed, typing a name and moving on is enough; anywhere
// else unpicked text is thrown away.
function onBlur() {
  const text = query.value.trim()
  if (props.creatable && open.value && text && text !== selected.value?.label) {
    pick(props.options.find((o) => o.label.toLowerCase() === text.toLowerCase()) ?? { value: CREATE, label: text })
  } else {
    close()
  }
}

function onInput() {
  open.value = true
  active.value = 0
  // Emptying the text clears the choice (how you "unselect" an optional field).
  if (query.value.trim() === '') model.value = null
}

function move(step: number) {
  if (!open.value) return openList()
  const n = filtered.value.length
  if (n === 0) return
  active.value = (active.value + step + n) % n // wrap around at both ends
  scrollActiveIntoView()
}

function onEnter(event: KeyboardEvent) {
  // Only swallow Enter when it picks something; otherwise let the form handle it
  // (in character creation that's "Next step").
  const option = filtered.value[active.value]
  if (open.value && option) {
    event.preventDefault()
    pick(option)
  }
}

async function scrollActiveIntoView() {
  await nextTick()
  // ?.() because scrollIntoView is missing in the jsdom test environment.
  listEl.value?.querySelector('[data-active="true"]')?.scrollIntoView?.({ block: 'nearest' })
}

const optionId = (i: number) => `${listId}-${i}`
</script>

<template>
<div class="relative">
  <input
    :id="inputId"
    v-model="query"
    type="text"
    role="combobox"
    autocomplete="off"
    aria-autocomplete="list"
    :aria-expanded="open"
    :aria-controls="listId"
    :aria-activedescendant="open && filtered.length ? optionId(active) : undefined"
    :aria-invalid="invalid || undefined"
    :placeholder="placeholder"
    :disabled="disabled"
    class="disabled:cursor-not-allowed disabled:opacity-50"
    :class="[inputClass, invalid ? 'border-red' : 'border-stone']"
    @focus="openList"
    @click="openList"
    @input="onInput"
    @blur="onBlur"
    @keydown.down.prevent="move(1)"
    @keydown.up.prevent="move(-1)"
    @keydown.enter="onEnter"
    @keydown.esc="close"
    @keydown.shift.delete="onShiftDelete"
  />
  <!-- Decorative arrow; the input itself is the control. A boxed input (tome-input) needs it
       inside its border. -->
  <span class="pointer-events-none absolute top-1/2 -translate-y-1/2 text-stone" :class="inputClass.includes('tome-input') ? 'end-2.5' : 'end-0'" aria-hidden="true">▾</span>

  <ul
    v-show="open"
    :id="listId"
    ref="listEl"
    role="listbox"
    class="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded border-2 border-gold bg-parchment py-1 text-ink shadow-lg"
  >
    <!-- mousedown.prevent keeps focus in the input, so blur doesn't close the list before the click lands. -->
    <li
      v-for="(option, i) in filtered"
      :id="optionId(i)"
      :key="option.value"
      role="option"
      :aria-selected="option.value === model"
      :data-active="i === active"
      class="flex cursor-pointer items-baseline justify-between gap-3 px-3 py-1.5"
      :class="[
        i === active ? 'bg-gold/40' : '',
        option.value === model ? 'font-bold' : '',
      ]"
      @mousedown.prevent="pick(option)"
      @mousemove="active = i"
    >
      <span>{{ option.label }}</span>
      <span v-if="option.hint" class="text-xs text-stone">
        {{ option.hint }}
        <button
          v-if="option.removable" type="button" tabindex="-1" class="cursor-pointer px-1 text-base leading-none hover:text-red" :aria-label="`Delete ${option.label}`"
          @mousedown.prevent.stop="emit('remove', option.value)"
        >×</button>
      </span>
    </li>
    <li v-if="filtered.length === 0" class="px-3 py-1.5 text-sm text-stone" role="presentation">{{ emptyText }}</li>
  </ul>
</div>
</template>
