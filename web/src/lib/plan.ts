import { patternFor } from './patterns.ts'
import { groupKey } from './importance.ts'
import type { Question } from './data'

export const tracks: Record<string, string[]> = {
  General: ['DSA', 'System Design', 'CS Fundamentals', 'SQL', 'Behavioral', 'Project', 'LLD'],
  Frontend: ['Frontend', 'JavaScript', 'React', 'CSS', 'HTML', 'DOM', 'web development', 'browser', 'TypeScript', 'accessibility'],
  Backend: ['Backend', 'System Design', 'LLD', 'SQL', 'database', 'concurrency', 'caching', 'API'],
  'Full-stack': ['React', 'JavaScript', 'Frontend', 'Backend', 'System Design', 'SQL', 'API'],
  'AI/ML': [
    'AI/ML',
    'machine learning',
    'deep learning',
    'model training',
    'neural network',
    'data science',
    'regression',
    'transformer',
    'NLP',
    'LLM',
    'artificial intelligence',
    'neural networks',
    'transformers',
  ],
}
export const pattern = (q: Question) => patternFor(q.category, q.leetcodeSlug || q.problem || q.title)?.name
export const usable = (q: Question) => q.kind === 'question' && !!q.title.trim() && !!q.sources.length && !!(q.detail || q.problem)
export function roleMatch(q: Question, role: string) {
  if (role === 'General' || !tracks[role]) return true
  const text =
    ' ' +
    [q.category, q.title, ...q.topics]
      .join(' ')
      .toLowerCase()
      .replace(/[^a-z0-9/]+/g, ' ') +
    ' '
  return tracks[role].some((term) => text.includes(' ' + term.toLowerCase() + ' '))
}
export function ranked(rows: Question[], role = 'General') {
  const groups = new Map<string, Question[]>()
  for (const q of rows.filter(usable)) {
    const key = groupKey(q)
    const list = groups.get(key) ?? []
    list.push(q)
    groups.set(key, list)
  }
  const seen = new Set<string>()
  return [...groups.values()]
    .map((members) => {
      const q = members.sort(
        (a, b) =>
          Number(roleMatch(b, role)) - Number(roleMatch(a, role)) ||
          Number(!!b.problem || !!b.detail) - Number(!!a.problem || !!a.detail) ||
          Number(b.verified ?? false) - Number(a.verified ?? false) ||
          b.reports - a.reports,
      )[0]
      const reports = new Set(members.flatMap((m) => m.sources.map((s) => s.url))).size
      const companies = new Set(members.map((m) => m.company)).size
      const score = reports + companies * 2 + Number(!!pattern(q)) * 3 + Number(!!q.verified)
      return { q, members, reports, score, match: roleMatch(q, role) }
    })
    .sort((a, b) => Number(b.match) - Number(a.match) || b.score - a.score || a.q.title.localeCompare(b.q.title))
    .filter(({ q }) => {
      const key = pattern(q) || groupKey(q)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}
export function balanced(items: ReturnType<typeof ranked>, limit: number) {
  const result: typeof items = []
  const queues = new Map<string, typeof items>()
  for (const item of items) {
    const key = item.q.category
    const list = queues.get(key) ?? []
    list.push(item)
    queues.set(key, list)
  }
  const sequence = ['DSA', 'System Design', 'CS Fundamentals', 'SQL', 'DSA', 'Behavioral', 'LLD', 'Project', 'Backend', 'AI/ML']
  while (result.length < limit) {
    const before = result.length
    for (const cat of sequence) {
      const item = queues.get(cat)?.shift()
      if (item) result.push(item)
      if (result.length === limit) break
    }
    if (before === result.length) break
  }
  return result
}
