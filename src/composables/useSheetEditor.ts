import { inject, provide, ref, type InjectionKey, type Ref } from 'vue'
import { parseApiError, type FieldErrors } from '@/lib/error'
import { useToastStore } from '@/stores/toast'
import type { CharacterSheet } from '@/types/character'

// Saving from anywhere on the character sheet. CharacterView owns the character; an editor deep
// inside a section sends its change and hands the sheet the API answers with back up here, so
// every section (and the side panel) shows the new numbers at once.
const KEY: InjectionKey<(sheet: CharacterSheet) => void> = Symbol('character-sheet')

const EDITABLE: InjectionKey<Readonly<Ref<boolean>>> = Symbol('character-sheet-editable')

// editable: false on another party member's sheet. Only the player may change a character; the API
// refuses anyone else.
export function provideSheetEditor(apply: (sheet: CharacterSheet) => void, editable: Readonly<Ref<boolean>>) {
  provide(KEY, apply)
  provide(EDITABLE, editable)
}

// Whether to show the sheet's edit buttons.
export function useSheetEditable(): Readonly<Ref<boolean>> {
  return inject(EDITABLE, ref(false))
}

// For changes that don't answer with a sheet (items, gold): fetch it again and show it.
export function useSheetReload(fetch: () => Promise<CharacterSheet>): () => Promise<void> {
  const apply = inject(KEY)
  const toast = useToastStore()
  return async () => {
    try {
      apply?.(await fetch())
    } catch (e) {
      toast.apiError('Could not reload the sheet', e)
    }
  }
}

export function useSheetEditor() {
  const apply = inject(KEY)
  if (!apply) throw new Error('useSheetEditor only works inside CharacterView')

  const toast = useToastStore()
  const saving = ref(false)
  const errors = ref<FieldErrors>({})
  const message = ref('')

  // True when saved. A failure stays in errors / message, for the form to show.
  async function save(request: () => Promise<CharacterSheet>, success: string): Promise<boolean> {
    if (saving.value) return false
    saving.value = true
    clear()
    try {
      const sheet = await request()
      apply!(sheet)
      toast.success(success, sheet.character_name)
      return true
    } catch (e) {
      const parsed = parseApiError(e)
      errors.value = parsed.fields
      message.value = parsed.message
      return false
    } finally {
      saving.value = false
    }
  }

  function clear() {
    errors.value = {}
    message.value = ''
  }

  return { saving, errors, message, save, clear }
}
