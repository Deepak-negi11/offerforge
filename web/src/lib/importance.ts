import { norm, patternFor } from './patterns.ts'
import type { Question } from './data'

/**
 * The same problem is stored once per company that asked it.
 * Grouping those rows is what tells us a question is asked often, so it drives the Important page.
 */
export interface QuestionGroup {
  key: string
  /** The row we link to: one with a full problem if there is one, else the most reported. */
  rep: Question
  /** The title most candidates used; one company's variant can be oddly specific. */
  title: string
  members: Question[]
  companies: string[]
  reports: number
  lastYear: number | null
  score: number
  /** Asked at 3 or more companies. */
  mustDo: boolean
}

export const groupKey = (q: Question) => q.category + ':' + norm(q.leetcodeSlug || q.problem || q.title)

export interface StudyGroup extends QuestionGroup {
  pattern?: string
  order: number
  variants: QuestionGroup[]
}

export const MUST_DO_COMPANIES = 3

/** Important = asked at 2+ companies, or reported by 3+ candidates. */
const isImportant = (companies: number, reports: number) => companies >= 2 || reports >= 3

export function importantGroups(questions: Question[]): StudyGroup[] {
  const byKey = new Map<string, Question[]>()
  for (const q of questions) {
    if (q.kind !== 'question') continue
    const k = groupKey(q)
    const list = byKey.get(k)
    if (list) list.push(q)
    else byKey.set(k, [q])
  }
  const out: QuestionGroup[] = []
  for (const [key, members] of byKey) {
    const companies = [...new Set(members.map((q) => q.company))]
    const reports = new Set(members.flatMap((q) => q.sources.map((s) => s.url))).size

    const years = members.map((q) => q.year).filter((y): y is number => y != null)
    const lastYear = years.length ? Math.max(...years) : null
    // Companies count most; recent questions get a small boost as the best guide to what comes next.
    const recency = lastYear == null ? 0 : lastYear >= 2025 ? 2 : lastYear === 2024 ? 1 : 0
    const score = companies.length * 3 + reports + recency
    const titleCount = new Map<string, number>()
    for (const q of members) titleCount.set(q.title, (titleCount.get(q.title) ?? 0) + 1)
    const title = [...titleCount.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0]
    const rep = [...members].sort(
      (a, b) =>
        Number(!!b.problem) - Number(!!a.problem) ||
        Number(!!b.detail) - Number(!!a.detail) ||
        Number(b.title === title) - Number(a.title === title) ||
        b.reports - a.reports ||
        (b.year ?? 0) - (a.year ?? 0),
    )[0]
    out.push({ key, rep, title, members, companies, reports, lastYear, score, mustDo: companies.length >= MUST_DO_COMPANIES })
  }
  out.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))

  // Rank exact questions first. A rare variation can be useful practice, but
  // its reports should never promote a different question to Must do.
  const families = new Map<string, StudyGroup>()
  for (const group of out.filter((g) => isImportant(g.companies.length, g.reports))) {
    const q = group.rep
    const pattern = patternFor(q.category, q.leetcodeSlug || q.problem || q.title)
    const key = pattern ? 'pattern:' + pattern.name : group.key
    const existing = families.get(key)
    if (existing) existing.variants.push(group)
    else {
      families.set(key, { ...group, pattern: pattern?.name, order: pattern?.order ?? Infinity, variants: [] })
    }
  }
  for (const group of out) {
    if (isImportant(group.companies.length, group.reports)) continue
    const q = group.rep
    const pattern = patternFor(q.category, q.leetcodeSlug || q.problem || q.title)
    if (pattern) families.get('pattern:' + pattern.name)?.variants.push(group)
  }
  return [...families.values()]
}

export function practiceList(groups: StudyGroup[], all: boolean) {
  if (all) return groups
  const curated = groups.filter((g) => g.pattern).sort((a, b) => a.order - b.order)
  return curated.length ? curated : groups.slice(0, 5)
}
