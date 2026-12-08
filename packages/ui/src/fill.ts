/** Replaces `{name}` placeholders in interface text. */
export const fill = (template: string, values: Readonly<Record<string, string>>): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)

/** "1 claim" or "3 claims", from the interface's one and many forms. */
export const counted = (n: number, one: string, many: string): string =>
  n === 1 ? one : fill(many, { n: String(n) })
