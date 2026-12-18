import type { Question } from './data'
import { groupKey } from './importance'
import { api } from './api'

export type Settings = { provider: string; model: string; key: string }
export type Result = {
  q: Question
  answer: string
  probe?: string
  reply?: string
  tests?: string
  score?: number
  feedback?: string
  improve?: string
}
export type Session = { resume?: string; company: string; role: string; level: string; questions: Question[]; start: number; minutes: number }
export function requestAI<T>(settings: Settings, action: 'pick' | 'probe' | 'review', context: object) {
  return api<T>('/interview', { body: { ...settings, action, context } })
}

// Repeated reports get precedence, with one entry per exact problem.
export function pool(rows: Question[]) {
  const items = new Map<string, Question>()
  for (const q of rows) {
    const k = groupKey(q)
    const prior = items.get(k)
    if (!prior || Number(!!q.problem) > Number(!!prior.problem) || (!!q.problem === !!prior.problem && q.reports > prior.reports)) items.set(k, q)
  }
  return [...items.values()].sort((a, b) => b.reports - a.reports)
}
export function sample(rows: Question[], count: number) {
  const deck = rows.slice()
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(Math.random() * (deck.length - i))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck.slice(0, count)
}
