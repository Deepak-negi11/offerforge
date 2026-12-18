import { useRef, useState } from 'react'
import { ArrowsClockwiseIcon, CaretDownIcon, CheckIcon, MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { api } from '../lib/api'
import type { Settings } from '../lib/mock'
import type { providers } from '../lib/providers'

type Scope = 'All' | 'Presets' | 'Older' | 'My key'
type Props = { provider: (typeof providers)[number]; settings: Settings; change: (s: Settings) => void }
const scopes: Scope[] = ['All', 'Presets', 'Older', 'My key']
const valid = /^[\w.~/:+-]{1,200}$/

export function ModelPicker({ provider, settings, change }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const [scope, setScope] = useState<Scope>('All')
  const [query, setQuery] = useState('')
  const [live, setLive] = useState<string[]>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [highlight, highlightRow] = useState(0)
  const all = [...new Set([...(live ?? []), ...provider.models, ...provider.older])]
  const pool = scope === 'My key' ? (live ?? []) : scope === 'Older' ? provider.older : scope === 'Presets' ? provider.models : all
  const id = query.trim()
  const words = id
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
  const filtered = pool.filter((model) => words.every((word) => model.toLowerCase().includes(word)))
  const exact = filtered.findIndex(model => model.toLowerCase() === id.toLowerCase())
  if (exact > 0) filtered.unshift(...filtered.splice(exact, 1))
  const custom = exact < 0 && valid.test(id) && !all.includes(id)
  const choices = custom ? [...filtered, id] : filtered
  function reset() {
    highlightRow(0)
    results.current?.scrollTo(0, 0)
  }
  function choose(model: string) {
    change({ ...settings, model })
    dialog.current?.close()
  }
  async function load() {
    setError('')
    setBusy(true)
    try {
      const data = await api<{ models: string[] }>('/interview', { body: { action: 'models', provider: provider.id, key: settings.key.trim() } })
      setLive(data.models)
      setScope('My key')
      setQuery('')
      reset()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load models.')
    } finally {
      setBusy(false)
    }
  }
  function move(i: number) {
    highlightRow(i)
    results.current?.children[i]?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <div className="min-w-0 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold">Model</span>
        <span className="text-xs text-muted">{all.length} models</span>
      </div>
      <button
        type="button"
        id="mock-model"
        aria-haspopup="dialog"
        aria-label={'Choose model, ' + settings.model}
        title={settings.model}
        onClick={() => {
          setScope('All')
          setQuery('')
          reset()
          dialog.current?.showModal()
          search.current?.focus()
        }}
        className="flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-line-strong bg-bg px-3 text-sm font-medium hover:border-accent"
      >
        <span className="truncate">{settings.model}</span>
        <CaretDownIcon className="shrink-0" />
      </button>
      {provider.older.includes(settings.model) && !live?.includes(settings.model) && (
        <p className="text-xs text-medium">Older ID · may be retired</p>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="model-heading"
        className="ph-no-capture fixed inset-0 m-auto w-[min(94vw,32rem)] max-w-none overflow-hidden rounded-2xl border border-line-strong bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/60"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between gap-2 px-4 pt-4">
            <h2 className="text-base font-bold" id="model-heading">
              {provider.name} models
            </h2>
            <button
              type="button"
              aria-label="Close models"
              onClick={() => dialog.current?.close()}
              className="rounded-lg p-2 hover:bg-surface-2"
            >
              <XIcon size={18} />
            </button>
          </div>
          <div className="relative mx-4 my-3">
            <MagnifyingGlassIcon className="absolute left-3 top-3 text-subtle" size={17} />
            <input
              ref={search}
              type="search"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                reset()
              }}
              role="combobox"
              aria-label="Search or enter a custom model ID"
              aria-expanded="true"
              aria-controls="models"
              aria-activedescendant={choices[highlight] ? 'model-' + highlight : undefined}
              placeholder="Search or paste model ID"
              className="h-11 w-full rounded-lg border border-line-strong bg-bg pl-9 pr-2 text-sm focus:border-accent focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  if (choices[highlight]) choose(choices[highlight])
                }
                if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && choices.length) {
                  e.preventDefault()
                  move((highlight + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length)
                }
              }}
            />
          </div>
          <div className="flex gap-1 border-b border-line px-3 pb-3">
            {scopes.map((s) => (
              <button
                type="button"
                key={s}
                aria-pressed={scope === s}
                onClick={() => {
                  setScope(s)
                  reset()
                  search.current?.focus()
                }}
                className={
                  'rounded-lg px-2 py-1.5 text-xs font-semibold sm:px-3 ' +
                  (scope === s ? 'bg-accent-soft text-accent-ink' : 'text-muted hover:bg-surface-2')
                }
              >
                {s}
              </button>
            ))}
          </div>
          <div id="models" role="listbox" aria-label="Models" ref={results} className="h-[min(38dvh,19rem)] overflow-y-auto p-2">
            {choices.map((m, i) => (
              <button
                type="button"
                role="option"
                tabIndex={-1}
                key={m}
                id={'model-' + i}
                aria-selected={m === settings.model}
                onClick={() => choose(m)}
                className={
                  'flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-surface-2 ' +
                  (i === highlight ? 'bg-surface-2 ' : '') +
                  (m === settings.model ? 'font-semibold text-accent-ink' : 'text-fg')
                }
              >
                <span className="flex-1 break-all">
                  {custom && m === id ? 'Use custom ID · ' : ''}
                  {m}
                </span>
                <span className="shrink-0 text-xs text-muted">{live?.includes(m) ? 'My key' : provider.older.includes(m) ? 'Older' : ''}</span>
                {settings.model === m && <CheckIcon weight="bold" />}
              </button>
            ))}
            {!choices.length && (
              <p className="p-4 text-muted">
                {scope === 'My key' && !live ? 'Enter your API key and load models below.' : 'No matches. Try another name or model ID.'}
              </p>
            )}
          </div>
          <div className="space-y-2 border-t border-line p-4 text-xs text-muted">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span aria-live="polite">{filtered.length} matches</span>
              <button
                type="button"
                disabled={busy || settings.key.trim().length < 12}
                onClick={() => void load()}
                className="inline-flex items-center gap-1.5 font-semibold text-accent-ink disabled:opacity-50"
              >
                <ArrowsClockwiseIcon size={15} className={busy ? 'animate-spin' : ''} />
                {busy ? 'Loading…' : live ? 'Refresh from my key' : 'Load from my key'}
              </button>
            </div>
            {error && (
              <p role="alert" className="text-hard">
                {error}
              </p>
            )}
            <p>
              {settings.key.trim().length < 12 ? 'Add a key in setup to load your provider’s list. ' : ''}Presets may be retired or restricted.
              Interview support varies by model.
            </p>
          </div>
        </div>
      </dialog>
    </div>
  )
}
