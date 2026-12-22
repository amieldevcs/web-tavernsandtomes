import type { CharacterNote, NoteColor } from '@/types/character'

// The diary's ribbon colours (same keys as App\Enums\NoteColor on the API). The label is
// not shown, only read out by screen readers.
export const NOTE_COLORS: readonly { key: NoteColor; label: string; hex: string }[] = [
  { key: 'crimson', label: 'Crimson', hex: '#9B2C2C' },
  { key: 'amber', label: 'Amber', hex: '#96640A' },
  { key: 'forest', label: 'Forest', hex: '#3F6B35' },
  { key: 'azure', label: 'Azure', hex: '#2D5F8F' },
  { key: 'violet', label: 'Violet', hex: '#674489' },
  { key: 'slate', label: 'Slate', hex: '#55585E' },
]

// The props of <NoteRibbon> for a colour.
export function ribbon(key: NoteColor) {
  const { hex, label } = NOTE_COLORS.find((c) => c.key === key)!
  return { hex, label }
}

// Newest first, like the API. JavaScript's sort is stable, so entries of the same day keep the
// order they're in (a new entry is put in front before sorting).
export function sortNotes(notes: CharacterNote[]): CharacterNote[] {
  return [...notes].sort((a, b) => b.entry_date.localeCompare(a.entry_date))
}

// Today as YYYY-MM-DD on the player's own calendar (toISOString would give the UTC day).
export function today(): string {
  return new Date().toLocaleDateString('en-CA')
}
