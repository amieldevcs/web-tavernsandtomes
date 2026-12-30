import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import { chooseVariant, dropSpell, fetchSpells, pickSpell, restoreSlots, spendSlots } from '@/api/spells'
import { parseApiError } from '@/lib/error'
import type { SpellAction } from '@/lib/spells'
import { useToastStore } from '@/stores/toast'
import type { Spell, Spellcasting } from '@/types/spells'

// The spells of one character: loads them, again for another character, and saves changes.
export function useSpells(characterId: Ref<number | null>) {
  const toast = useToastStore()

  const casting = ref<Spellcasting | null>(null)
  // shallow: hundreds of long texts that never change, no need to watch inside them.
  const spells = shallowRef<Spell[]>([])
  const error = ref('')
  const saving = ref(false)
  const byId = computed(() => new Map(spells.value.map((s) => [s.id, s])))

  // Numbers each request, so a slow answer for the previous character can't replace a newer one.
  let request = 0

  async function load() {
    const id = characterId.value
    const current = ++request
    error.value = ''
    if (id === null) return
    try {
      const fresh = await fetchSpells(id)
      if (current !== request) return
      casting.value = fresh.casting
      spells.value = fresh.spells
    } catch (e) {
      if (current === request) error.value = parseApiError(e).message
    }
  }
  watch(characterId, () => {
    casting.value = null
    spells.value = []
    load()
  }, { immediate: true })

  // Slots change on screen at once and are saved behind it, one after the other: in a fight you
  // click quickly, and an older click must never arrive last.
  let slotQueue: Promise<void> = Promise.resolve()
  let slotChanges = 0
  function changeSlots(show: (c: Spellcasting) => void, send: (id: number) => Promise<Spellcasting>) {
    const id = characterId.value
    if (id === null || !casting.value) return
    show(casting.value)
    const change = ++slotChanges
    slotQueue = slotQueue.then(async () => {
      try {
        const fresh = await send(id)
        // Only the last answer counts, the ones before it don't know about the later clicks.
        if (change === slotChanges && id === characterId.value) casting.value = fresh
      } catch (e) {
        toast.error('Spell slots', parseApiError(e).message)
        if (id === characterId.value) await load() // back to what is really saved
      }
    })
  }

  const spend = (level: number, pact: boolean, used: number) => changeSlots((c) => {
    const slots = pact ? c.pact_slots : c.slots.find((s) => s.level === level)
    if (slots) slots.used = used
  }, (id) => spendSlots(id, level, pact, used))

  const restore = () => changeSlots((c) => {
    for (const s of [...c.slots, ...(c.pact_slots ? [c.pact_slots] : [])]) s.used = 0
  }, restoreSlots)

  async function save(what: string, change: (id: number) => Promise<unknown>): Promise<boolean> {
    const id = characterId.value
    if (id === null || saving.value) return false
    saving.value = true
    try {
      await slotQueue // its answer would otherwise show slots from before the last click
      await change(id)
      return true
    } catch (e) {
      // The API says which limit was reached: "Spells known: 4 is the most at this level."
      const { message, fields } = parseApiError(e)
      toast.error(what, Object.values(fields)[0]?.[0] ?? message)
      return false
    } finally {
      saving.value = false
    }
  }

  async function act(action: SpellAction, spell: Spell, classId: number) {
    await save(spell.name, async (id) => {
      const fresh = action.pick === null ? await dropSpell(id, spell.id, classId) : await pickSpell(id, spell.id, classId, action.pick)
      if (id !== characterId.value) return // somebody else is on the page by now
      casting.value = fresh
      toast.success(action.done, spell.name)
    })
  }

  // Another list brings other spells, so everything loads again.
  async function choose(classId: number, variant: string) {
    if (await save('Could not change the list', (id) => chooseVariant(id, classId, variant))) await load()
  }

  return { casting, byId, error, saving, load, act, choose, spend, restore }
}
