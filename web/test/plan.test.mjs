import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { balanced, ranked, pattern, roleMatch, usable } from '../src/lib/plan.ts'
import { groupKey } from '../src/lib/importance.ts'
const { questions } = JSON.parse(readFileSync('web/public/data/atlas.json'))

test('a 30-day roadmap contains distinct, practice-ready problems across disciplines', () => {
  const items = balanced(ranked(questions), 60)
  assert.equal(items.length, 60)
  assert.equal(new Set(items.map(({ q }) => pattern(q) || groupKey(q))).size, 60)
  assert.ok(items.every(({ q }) => usable(q)))
  for (const category of ['DSA', 'SQL', 'LLD', 'CS Fundamentals', 'Behavioral']) assert.ok(items.slice(0, 15).some(({ q }) => q.category === category))
})
test('role matching uses full terms and company picks stay within the target', () => {
  const q = { category: 'DSA', title: 'Copy List with Random Pointer', topics: [] }
  assert.equal(roleMatch(q, 'Frontend'), false)
  assert.ok(roleMatch({ ...q, title: 'DOM Events' }, 'Frontend'))
  const items = ranked(
    questions.filter((q) => q.company === 'amazon'),
    'Backend',
  )
  assert.ok(items.length >= 10)
  assert.ok(items.slice(0, 10).every((i) => i.match && i.q.company === 'amazon'))
})
test('copies of a source do not inflate the ranking', () => {
  const q = questions.find(usable)
  const [item] = ranked([q, q])
  assert.equal(item.reports, new Set(q.sources.map((s) => s.url)).size)
})
test('every published coding problem links to a matching reference program', () => {
  const shards = Array.from({ length: 16 }, (_, i) => JSON.parse(readFileSync('web/public/data/solutions/' + i + '.json')))
  for (const id of new Set(questions.map((q) => q.problem).filter(Boolean))) {
    const bucket = Buffer.from(id).reduce((n, b) => n + b, 0) % 16
    const spec = JSON.parse(readFileSync('data/problems/specs/' + id + '.json'))
    assert.equal(shards[bucket][id].reference, spec.reference, id)
  }
})
