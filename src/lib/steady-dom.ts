/**
 * Page translators and some extensions swap the text on a page for their own elements. React then looks for text that is no
 * longer there, fails, and takes the whole app down for that one person. The page asks not to be translated (see the root
 * layout), as a translated code or number would also stop changing. This is for whatever does it anyway.
 */
export function steadyDom(node: typeof Node.prototype) {
  const { insertBefore, removeChild } = node
  node.insertBefore = function <T extends Node>(this: Node, added: T, before: Node | null) {
    return insertBefore.call(this, added, before?.parentNode === this ? before : null) as T
  }
  node.removeChild = function <T extends Node>(this: Node, gone: T) {
    return (gone.parentNode === this ? removeChild.call(this, gone) : gone) as T
  }
}
