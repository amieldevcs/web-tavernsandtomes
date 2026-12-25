// Turns 'YYYY-MM-DD' into something readable like 'Dec 8, 2026'.
// The 'T00:00:00' matters: without it JavaScript reads a bare date as UTC midnight, which can
// display as the previous day for people west of UTC.
// Full timestamps from the API ('2026-12-30T08:15:00+00:00') already say their time zone.
export function formatDate(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value.includes('T') ? value : `${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}