import { inject, provide, ref, type InjectionKey } from 'vue'
import { parseApiError, type FieldErrors } from '@/lib/error'
import { useToastStore } from '@/stores/toast'
import type { CharacterSheet } from '@/types/character'

// Saving from anywhere on the character sheet. CharacterView owns the character; an editor deep
// inside a section sends its change and hands the sheet the API answers with back up here, so
// every section (and the side panel) shows the new numbers at once.
const KEY: InjectionKey<(sheet: CharacterSheet) => void> = Symbol('character-sheet')

export function provideSheetEditor(apply: (sheet: CharacterSheet) => void) {
  provide(KEY, apply)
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
