<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { isAxiosError } from 'axios'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faArrowDown, faArrowUp, faPen, faTrash } from '@fortawesome/free-solid-svg-icons'
import SessionLog from '@/components/session/SessionLog.vue'
import { useGameSessionStore } from '@/stores/gameSession'
import { parseApiError } from '@/lib/error'
import { badgeColor, eventLook, kindOfEvent } from '@/lib/quickLog'
import type { SessionEvent } from '@/types/session'
import { useConfirmStore } from '@/stores/confirm'
import { useToastStore } from '@/stores/toast'

// The session's log lines as a timeline, NEWEST FIRST.
//
// The store (and the API) keep the real order: position 1 = the first thing that happened.
// This list only SHOWS it reversed, so every index below is an index into `shown`, and a
// new order is turned back into oldest-first before it is saved.
//
// Drag and drop: native HTML5 drag events, not SortableJS. The list is a single vertical
// column with no nesting, so the native API covers it in ~30 lines and adds no dependency.
// Its weak spots (no touch support, no keyboard) are covered by the ▲/▼ buttons on every
// line, which are needed for accessibility anyway.
const props = defineProps<{ canWrite: boolean; editingId: string | null }>()
const emit = defineEmits<{ edit: [event: SessionEvent] }>()

const store = useGameSessionStore()

const draggingIndex = ref<number | null>(null)
const overIndex = ref<number | null>(null)
const saving = ref(false)
const message = ref('')
const listStart = ref<HTMLElement | null>(null)

const shown = computed(() => [...store.events].reverse())

// New line at the top -> bring it into view, so the latest entry is always visible.
watch(
  () => store.events.length,
  async (now, before) => {
    if (now > before) {
      await nextTick()
      listStart.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  },
)

const toast = useToastStore()

async function saveOrder(newOrder: SessionEvent[]) {
  saving.value = true
  message.value = ''
  try {
    await store.reorder(newOrder) // optimistic; the store rolls back on failure
  } catch (err) {
    if (isAxiosError(err) && err.response?.status === 422) {
      // Someone else changed the log meanwhile: our list is stale. Reload the truth.
      message.value = 'The log changed while you were reordering it, so it was reloaded. Please try again.'
      toast.warning('Log reloaded', 'It changed while you were reordering. Please try again.')
      await store.reloadEvents().catch(() => undefined)
    } else {
      message.value = parseApiError(err).message
      toast.error('Could not reorder the log', message.value)
    }
  } finally {
    saving.value = false
  }
}

// from/to are positions in the SHOWN (newest-first) list.
function move(from: number, to: number) {
  if (to < 0 || to >= shown.value.length || from === to || saving.value) return
  const list = [...shown.value]
  const [item] = list.splice(from, 1)
  if (!item) return
  list.splice(to, 0, item)
  saveOrder(list.reverse()) // back to oldest-first, the order the API stores
}

// ---- native drag & drop -----------------------------------------------------------------
function onDragStart(index: number, e: DragEvent) {
  draggingIndex.value = index
  // Firefox refuses to start a drag without some data.
  e.dataTransfer?.setData('text/plain', String(index))
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
function onDragOver(index: number, e: DragEvent) {
  if (draggingIndex.value === null) return
  e.preventDefault() // required, otherwise the browser says "can't drop here"
  overIndex.value = index
}
function onDrop(index: number) {
  if (draggingIndex.value !== null) move(draggingIndex.value, index)
  onDragEnd()
}
function onDragEnd() {
  draggingIndex.value = null
  overIndex.value = null
}

// ---- delete -----------------------------------------------------------------------------
const confirm = useConfirmStore()
async function remove(event: SessionEvent) {
  const who = event.log_characters ? `${event.log_characters}: ` : ''
  if (!(await confirm.ask({
    title: 'Delete entry', confirmLabel: 'Delete',
    message: `Delete entry #${event.position} (${who}${event.log_action.replace(/_/g, ' ')})? This cannot be undone.`,
  }))) return
  message.value = ''
  try {
    await store.removeEvent(event.id)
    toast.success('Entry deleted', `#${event.position} was removed from the log.`)
  } catch (err) {
    message.value = parseApiError(err).message
    toast.error('Could not delete the entry', message.value)
  }
}

// Timeline marker: the line's icon in the same colour as its badge. The colour goes in through
// a CSS variable, because Tailwind can't see class names built at runtime (bg-${color}).
function marker(event: SessionEvent) {
  const look = eventLook(event)
  return { icon: look.icon, style: { '--marker-color': `var(--color-${badgeColor(look.color)})` } }
}

const canDrag = () => props.canWrite && props.editingId === null && !saving.value
</script>

<template>
  <div class="w-full">
    <p v-if="message" class="mb-2 rounded border border-red bg-red/10 p-2 text-sm text-red" role="alert">{{ message }}</p>

    <div ref="listStart" aria-hidden="true"></div>
    <p v-if="store.events.length === 0" class="text-stone">Nothing logged yet. Use the quick logs to add the first entry.</p>

    <ol v-else class="relative border-s border-leather" aria-label="Session log, newest first">
      <li
        v-for="(event, index) in shown"
        :key="event.id"
        class="mb-2 ms-8 max-md:ms-5 rounded-md border-2 transition-colors"
        :class="[
          overIndex === index && draggingIndex !== index ? 'border-gold' : 'border-transparent',
          draggingIndex === index ? 'opacity-50' : '',
          editingId === event.id ? 'ring-2 ring-gold' : '',
          canDrag() ? 'cursor-grab' : '',
        ]"
        :draggable="canDrag()"
        @dragstart="onDragStart(index, $event)"
        @dragover="onDragOver(index, $event)"
        @drop.prevent="onDrop(index)"
        @dragend="onDragEnd"
      >
        <div class="timeline-marker" :style="marker(event).style" aria-hidden="true">
          <FontAwesomeIcon :icon="marker(event).icon" />
        </div>
        <SessionLog :event="event">
          <!-- Icon-only controls; the aria-label/title say what each one does. -->
          <template v-if="canWrite" #actions>
            <div class="flex items-center gap-0.5">
              <button
                type="button"
                class="log-icon-btn"
                :disabled="index === 0 || saving"
                :aria-label="`Move entry ${event.position} up`"
                title="Move up"
                @click="move(index, index - 1)"
              >
                <FontAwesomeIcon :icon="faArrowUp" />
              </button>
              <button
                type="button"
                class="log-icon-btn"
                :disabled="index === shown.length - 1 || saving"
                :aria-label="`Move entry ${event.position} down`"
                title="Move down"
                @click="move(index, index + 1)"
              >
                <FontAwesomeIcon :icon="faArrowDown" />
              </button>
              <!-- Combat start/end lines hold the initiative data, so they only get Delete. -->
              <button
                v-if="kindOfEvent(event)"
                type="button"
                class="log-icon-btn"
                :aria-label="`Edit entry ${event.position}`"
                title="Edit"
                @click="emit('edit', event)"
              >
                <FontAwesomeIcon :icon="faPen" />
              </button>
              <button
                type="button"
                class="log-icon-btn hover:!text-red"
                :aria-label="`Delete entry ${event.position}`"
                title="Delete"
                @click="remove(event)"
              >
                <FontAwesomeIcon :icon="faTrash" />
              </button>
            </div>
          </template>
        </SessionLog>
      </li>
    </ol>
  </div>
</template>

<style scoped>
/* Round marker on the timeline line, centred on the ol's left border. Same colour recipe as
   Badge: a 40% tint of the colour as the fill, the full colour as the border. The parchment
   under the tint keeps the timeline line from showing through. */
.timeline-marker {
  position: absolute;
  inset-inline-start: -14px;
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 9999px;
  border: 1px solid var(--marker-color);
  background: color-mix(in srgb, var(--marker-color) 40%, var(--color-parchment));
  color: var(--color-leather);
  font-size: 13px;
}

.log-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 4px;
  color: var(--color-almond);
  font-size: 13px;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
}
.log-icon-btn:hover:not(:disabled) {
  background-color: rgba(202, 144, 17, 0.25);
  color: var(--color-leather);
}
.log-icon-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}
/* Phones: a smaller marker, and buttons that are easier to hit. */
@media (max-width: 767.98px) {
  .timeline-marker { inset-inline-start: -11px; width: 22px; height: 22px; font-size: 10px; }
  .log-icon-btn { width: 36px; height: 32px; }
}
.log-icon-btn:focus-visible {
  outline: 2px solid var(--color-gold);
  outline-offset: 1px;
}
</style>
