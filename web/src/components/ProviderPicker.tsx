import { ModelPicker } from './ModelPicker'
import { useState } from 'react'
import { ArrowUpRightIcon, CheckCircleIcon, EyeIcon, EyeSlashIcon, KeyIcon } from '@phosphor-icons/react'
import { providers } from '../lib/providers'
import type { Settings } from '../lib/mock'

const control =
  'block h-11 w-full min-w-0 rounded-lg border border-line-strong bg-bg px-3 text-sm font-medium text-fg focus-visible:outline-2 focus-visible:outline-accent'

export function ProviderPicker({ settings, change }: { settings: Settings; change: (next: Settings) => void }) {
  const selected = providers.find((p) => p.id === settings.provider)!
  const [revision, setRevision] = useState(0)
  const [visible, show] = useState(false)
  return (
    <section aria-label="AI connection" className="space-y-4 rounded-2xl border border-line bg-surface p-4 text-sm sm:p-5">
      <fieldset>
        <legend className="mb-3 text-base font-bold">Choose your AI provider</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {providers.map((p) => {
            const active = p.id === selected.id
            return (
              <label
                key={p.id}
                className={
                  'flex min-h-12 min-w-0 cursor-pointer items-center gap-2 rounded-xl border px-2 text-[13px] font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-accent sm:px-3 ' +
                  (active ? 'border-accent bg-accent-soft text-fg' : 'border-line bg-bg text-muted hover:border-line-strong hover:text-fg')
                }
              >
                <input
                  className="sr-only"
                  type="radio"
                  name="provider"
                  checked={active}
                  value={p.id}
                  onChange={() => {
                    change({ provider: p.id, model: p.models[0], key: '' })
                    show(false)
                  }}
                />
                {p.color ? (
                  <span
                    aria-hidden
                    className="size-5 shrink-0"
                    style={{ maskImage: 'url("' + p.icon + '")', maskSize: 'contain', maskRepeat: 'no-repeat', backgroundColor: p.color }}
                  />
                ) : (
                  <img src={p.icon} alt="" className="size-5 shrink-0" />
                )}
                {p.name}
                {active && (
                  <CheckCircleIcon aria-hidden size={17} weight="fill" className="ml-auto hidden shrink-0 text-accent-ink min-[380px]:block" />
                )}
              </label>
            )
          })}
        </div>
      </fieldset>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ModelPicker key={selected.id + revision} provider={selected} settings={settings} change={change} />
        <div className="min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-1">
            <label htmlFor="mock-key" className="font-semibold">
              {selected.name} API key
            </label>
            <a
              href={selected.keys}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-ink hover:underline"
            >
              Get a key <ArrowUpRightIcon />
            </a>
          </div>
          <div className="relative">
            <KeyIcon className="pointer-events-none absolute left-3 top-3.5 text-subtle" size={16} />
            <input
              key={selected.id}
              id="mock-key"
              type={visible ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              required
              minLength={12}
              maxLength={512}
              className={control + ' ph-no-capture pl-9 pr-11'}
              placeholder="Paste your key"
              value={settings.key}
              onChange={(e) => {
                setRevision((n) => n + 1)
                change({ ...settings, key: e.target.value })
              }}
            />
            <button
              type="button"
              aria-label={visible ? 'Hide API key' : 'Show API key'}
              onClick={() => show(!visible)}
              className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-fg"
            >
              {visible ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />}
            </button>
          </div>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        OfferForge forwards your key, résumé highlights and interview content to {selected.name}
        {selected.id === 'openrouter' ? ' for routing to a model provider' : ''}. The key stays in memory for this session only. Provider charges
        may apply.
      </p>
    </section>
  )
}
