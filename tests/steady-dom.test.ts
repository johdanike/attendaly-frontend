import { expect, it } from 'vitest'
import { steadyDom } from '@/lib/steady-dom'

/** As strict as a browser: it fails when asked about a child it does not have. */
class Box {
  parentNode: Box | null = null
  children: Box[] = []
  insertBefore(added: Box, before: Box | null) {
    if (before && before.parentNode !== this) throw new Error('NotFoundError')
    added.parentNode = this
    this.children.splice(before ? this.children.indexOf(before) : this.children.length, 0, added)
    return added
  }
  removeChild(gone: Box) {
    if (gone.parentNode !== this) throw new Error('NotFoundError')
    this.children.splice(this.children.indexOf(gone), 1)
    gone.parentNode = null
    return gone
  }
}
steadyDom(Box.prototype as unknown as typeof Node.prototype)

it('works as before while nobody touches the page', () => {
  const [page, first, second] = [new Box(), new Box(), new Box()]
  page.insertBefore(second, null)
  page.insertBefore(first, second)
  expect(page.children).toEqual([first, second])
  page.removeChild(first)
  expect(page.children).toEqual([second])
})

it('carries on when a translator has taken the text away', () => {
  const [button, label, translated, spinner] = [new Box(), new Box(), new Box(), new Box()]
  button.insertBefore(label, null)
  button.removeChild(label)
  button.insertBefore(translated, null)
  button.insertBefore(spinner, label)
  expect(button.children).toEqual([translated, spinner])
  expect(button.removeChild(label)).toBe(label)
})
