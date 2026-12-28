/** A dancer's initials for their dot: the first letters of two names, or two letters of one. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

/** What a name can be shortened to, shortest first: "MC", then "MaC" (Maya Chen), then "MCh". */
function shortForms(name: string): string[] {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const title = (text: string) => text.slice(0, 1).toUpperCase() + text.slice(1).toLowerCase()
  if (words.length < 2) return [initials(name), title(words[0]?.slice(0, 3) ?? '?')]
  const [first, second] = words
  return [initials(name), title(first.slice(0, 2)) + second[0].toUpperCase(), first[0].toUpperCase() + title(second.slice(0, 2))]
}

/**
 * A short label for each name, no two alike, for a sheet that shows no names. Only the names that would share
 * initials get longer ones; names that stay alike even then (two called "Sam Lee") are numbered.
 */
export function distinctInitials(names: string[]): string[] {
  const forms = names.map(shortForms)
  const step = names.map(() => 0)
  const labels = () => forms.map((f, i) => f[step[i]])
  const shared = () => {
    const current = labels()
    const count = new Map<string, number>()
    for (const label of current) count.set(label, (count.get(label) ?? 0) + 1)
    return current.flatMap((label, i) => (count.get(label)! > 1 ? [i] : []))
  }
  for (;;) {
    const longer = shared().filter((i) => step[i] < forms[i].length - 1)
    if (longer.length === 0) break
    for (const i of longer) step[i] += 1
  }
  const result = labels()
  const seen = new Map<string, number>()
  for (const i of shared()) {
    const base = initials(names[i])
    let n = seen.get(base) ?? 0
    do n += 1
    while (result.includes(`${base}${n}`))
    seen.set(base, n)
    result[i] = `${base}${n}`
  }
  return result
}
