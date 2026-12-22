// Every src/assets/classes/banner-{class slug}-3x2.* file, found by Vite (any of these image
// types). Dropping a new file in the folder is enough: no import or list to update.
const files = import.meta.glob<string>('/src/assets/classes/banner-*-3x2.{webp,jpeg,jpg,png,avif}', {
  eager: true,
  import: 'default',
  query: '?url',
})

// "/src/assets/classes/banner-bard-3x2.webp" -> { "bard": url }, so the file type doesn't matter
// when looking one up.
const urls = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.replace(/^.*\/banner-|-3x2\.\w+$/g, ''), url]),
)

// The banner of a class by its slug ("paladin"), or null when it hasn't been made yet.
export function classBanner(slug: string): string | null {
  return urls[slug] ?? null
}
