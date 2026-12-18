import { useSyncExternalStore } from 'react'

export type Target = { company: string; role: string; level: string; date: string; start: string }
export type Entry = { solved?: string; due?: string; failed?: string; reviewed?: string; stage?: number }
type State = { target?: Target; entries: Record<string, Entry> }
type Owner = { id: number } | null
export function day(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}
const cache = new Map<string, State>()
const storage = (u: Owner) => 'offerforge:plan:' + (u?.id ?? 'guest')
function read(key: string): State {
  if (!cache.has(key)) {
    let state: State = { entries: {} }
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (saved?.entries) state = saved
    } catch {
      /* private browsing */
    }
    cache.set(key, state)
  }
  return cache.get(key)!
}
const listeners = new Set<() => void>()
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
window.addEventListener('storage', (e) => {
  if (e.key?.startsWith('offerforge:plan:')) {
    cache.delete(e.key)
    listeners.forEach((fn) => fn())
  }
})
function save(key: string, value: State) {
  cache.set(key, value)
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* Keep in memory when storage is unavailable. */
  }
  listeners.forEach((fn) => fn())
}
export function useProgress(user: Owner) {
  const key = storage(user)
  return useSyncExternalStore(subscribe, () => read(key))
}
export function setTarget(user: Owner, target: Target) {
  const key = storage(user)
  save(key, { ...read(key), target })
}
export function record(user: Owner, id: string, action: 'failed' | 'solved' | 'undo' | 'add' | 'remove' | 'review') {
  const key = storage(user),
    state = read(key)
  const e = { ...state.entries[id] }
  if (action === 'solved') {
    e.solved = day()
    if (e.failed) e.due = day(1)
  }
  if (action === 'undo') delete e.solved
  if (action === 'failed' || action === 'add') {
    e.due = day()
    e.stage = 0
    if (action === 'failed') e.failed = day()
  }
  if (action === 'remove') {
    delete e.due
    delete e.failed
  }
  if (action === 'review') {
    e.reviewed = day()
    e.due = day([1, 3, 7, 14][Math.min(e.stage ?? 0, 3)])
    e.stage = (e.stage ?? 0) + 1
  }
  save(key, { ...state, entries: { ...state.entries, [id]: e } })
}
