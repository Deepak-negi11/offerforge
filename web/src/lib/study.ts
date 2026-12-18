import { usable } from './plan'
import { useMemo } from 'react'
import { experienceOf, experienceParam, useAtlas } from './data'
import { importantGroups, practiceList, type QuestionGroup } from './importance'

const areas = [
  { id: 'dsa', label: 'DSA', cats: ['DSA'] },
  { id: 'design', label: 'System design & LLD', cats: ['System Design', 'LLD', 'Backend'] },
  { id: 'core', label: 'CS core & SQL', cats: ['CS Fundamentals', 'SQL', 'AI/ML'] },
  { id: 'other', label: 'Projects & HR', cats: ['Behavioral', 'Project', 'Aptitude', 'Puzzles'] },
]

export const completed = (g: QuestionGroup, solved: Set<string>) => g.members.some((q) => solved.has(q.id))

export function useStudy(params: URLSearchParams, enabled = true) {
  const atlas = useAtlas()
  const level = experienceParam(params)
  const must = params.get('must') === '1'
  const all = params.get('list') === 'all'
  const lists = useMemo(() => {
    const groups = enabled ? importantGroups(atlas.questions.filter((q) => usable(q) && (!level || experienceOf(q) === level))) : []
    return areas.map((a) => {
      const pool = groups.filter((g) => a.cats.includes(g.rep.category) && (!must || g.mustDo))
      return { ...a, groups: practiceList(pool, all), total: pool.length }
    })
  }, [atlas, level, must, all, enabled])
  const area = lists.find((a) => a.id === params.get('area')) ?? lists[0]
  const selected = params.get('pattern')
  const patterns = [...new Set(area.groups.map((g) => g.pattern ?? g.rep.topics[0] ?? g.rep.category))].sort()
  const filtered =
    selected && patterns.includes(selected)
      ? { ...area, groups: area.groups.filter((g) => (g.pattern ?? g.rep.topics[0] ?? g.rep.category) === selected) }
      : area
  return { lists, area: filtered, level, must, all, patterns }
}
