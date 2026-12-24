/** Joins class names, leaving out the ones that do not apply. */
export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')
