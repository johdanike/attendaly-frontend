/** @property detail tells apart options with the same name, and can be searched too */
export interface Option { value: string; label: string; detail?: string }

/** Without accents or capitals, so "ibadan" finds "Ìbàdàn". */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

/** Every typed word must appear. Names that start with the text come first. */
export function matching(options: Option[], text: string) {
  const search = plain(text)
  const found = options.filter((o) => search.split(/\s+/).every((word) => plain(`${o.label} ${o.detail ?? ''}`).includes(word)))
  return search ? found.sort((a, b) => Number(plain(b.label).startsWith(search)) - Number(plain(a.label).startsWith(search))) : found
}

export const isNamed = (options: Option[], text: string) => options.some((o) => plain(o.label) === plain(text))

/** The one option the text can mean: its full name, or a part no other has. */
export function onlyMatch(options: Option[], text: string) {
  const search = plain(text)
  if (!search) return undefined
  const exact = options.filter((o) => plain(o.label) === search)
  const found = exact.length ? exact : matching(options, text)
  return found.length === 1 ? found[0] : undefined
}
