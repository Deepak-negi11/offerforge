import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { importantGroups, practiceList } from '../src/lib/importance.ts'

const { questions } = JSON.parse(readFileSync(new URL('../public/data/atlas.json', import.meta.url)))
const groups = importantGroups(questions)
const shortlist = practiceList(groups, false)

test('a shortlist has one pick per pattern and complete study material', () => {
  assert.equal(new Set(shortlist.map((g) => g.pattern)).size, shortlist.length)
  for (const g of shortlist) {
    assert.ok(g.rep.problem || g.rep.detail, g.title)
    assert.ok(g.companies.length >= 2 || g.reports >= 3)
    assert.equal(g.mustDo, g.companies.length >= 3)
  }
})

test('similar questions remain optional and do not add to frequency', () => {
  const courses = shortlist.find((g) => g.pattern === 'Topological sort')
  assert.ok(courses.variants.some((v) => v.rep.leetcodeSlug === 'course-schedule-ii'))
  assert.equal(courses.reports, new Set(courses.members.flatMap((q) => q.sources.map((s) => s.url))).size)
  assert.ok(courses.members.every((q) => q.leetcodeSlug !== 'course-schedule-ii'))
  assert.ok(shortlist.some((g) => g.pattern === 'Rank distinct salaries' && g.variants.length))
})

test('a popular variant never promotes a rare question and vice versa', () => {
  const sample = questions.find((q) => q.leetcodeSlug === 'course-schedule')
  const rare = { ...sample, sources: [{ url: 'a' }], reports: 1, year: 2026 }
  const other = { ...rare, leetcodeSlug: 'course-schedule-ii', year: 2020 }
  assert.equal(importantGroups([rare, other]).length, 0)
  const [pick] = importantGroups([rare, { ...other, sources: [{ url: 'b' }, { url: 'c' }, { url: 'd' }], reports: 3 }])
  assert.equal(pick.rep.leetcodeSlug, other.leetcodeSlug)
  assert.equal(pick.variants[0].rep, rare)
})
