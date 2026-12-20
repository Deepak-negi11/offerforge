import { useState } from 'react'
import {
  CaretDownIcon,
  SlidersHorizontalIcon,
  CodeIcon,
  StackIcon,
  DatabaseIcon,
  UsersIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CircleIcon,
} from '@phosphor-icons/react'
import { Link, useSearchParams } from 'react-router-dom'
import { Difficulty, EmptyState, Segmented } from '../components/ui'
import { useAccount } from '../lib/account'
import { EXPERIENCE, useAtlas } from '../lib/data'
import { completed, useStudy } from '../lib/study'
import type { StudyGroup } from '../lib/importance'

export function ImportantPage() {
  const { solved } = useAccount()
  const [params, setParams] = useSearchParams()
  const { lists, area, level, must, all, patterns } = useStudy(params)
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    if (k === 'area' || k === 'list') next.delete('search')
    if (['area', 'level', 'list', 'must'].includes(k)) next.delete('pattern')
    if (k === 'level') next.delete('track')
    if (v) next.set(k, v)
    else next.delete(k)
    setParams(next, { replace: true, preventScrollReset:true })
  }
  const remaining = area.groups.filter((g) => !completed(g, solved))
  const next = remaining[0]
  const count = area.groups.length
  const done = count - remaining.length
  const hide = params.get('todo') === '1'
  const linkParams = new URLSearchParams(params)
  linkParams.set('from', 'important')
  const path = (id: string) => '/q/' + id + '?' + linkParams
  const search = all ? (params.get('search') ?? '') : ''
  const needle = search.trim().toLowerCase()
  const visible = area.groups.filter(
    (g) =>
      (!hide || !completed(g, solved)) &&
      (!needle || [g.pattern, ...g.rep.topics, g.title, ...g.variants.map((v) => v.title)].join(' ').toLowerCase().includes(needle)),
  )

  const [filters, setFilters] = useState(false)
  const nFilters = Number(!!params.get('pattern')) + Number(must) + Number(hide)
  const icons = [CodeIcon, StackIcon, DatabaseIcon, UsersIcon]
  return (
    <div className="mx-auto max-w-5xl pt-6 sm:pt-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-fg sm:text-3xl">Important questions</h1>
          <p className="mt-1.5 text-sm text-muted">
            {all
              ? 'Ranked by company coverage, reports and recency.'
              : area.groups[0]?.pattern
                ? 'One question per pattern. Try similar ones for extra practice.'
                : 'Frequently reported questions for your level.'}
          </p>
        </div>
        {count > 0 && (
          <div className="flex items-center gap-5 max-sm:w-full max-sm:justify-between">
            <div className="flex items-center gap-2 text-sm tabular-nums text-muted">
              <svg viewBox="0 0 36 36" className="size-7 -rotate-90" fill="none" strokeWidth="4" aria-hidden>
                <circle cx="18" cy="18" r="15" className="stroke-line-strong" />
                <circle cx="18" cy="18" r="15" pathLength="100" strokeDasharray={(100 * done) / count + ' 100'} className="stroke-accent" />
              </svg>
              <span>
                <strong className="text-fg">
                  {done}/{count}
                </strong>{' '}
                solved
              </span>
            </div>
            {next && (
              <Link
                to={path(next.rep.id)}
                title={next.title}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2265d5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1954b7]"
              >
                {done ? 'Continue' : 'Start practice'} <ArrowRightIcon size={16} weight="bold" />
              </Link>
            )}
          </div>
        )}
      </header>
      <div role="group" aria-label="Question type" className="mt-5 flex justify-between border-b border-line sm:justify-start sm:gap-7">
        {lists.map((a, i) => {
          const Icon = icons[i]
          return (
            <button
              key={a.id}
              aria-label={a.label + ' ' + a.groups.length}
              aria-pressed={a.id === area.id}
              onClick={() => set('area', a.id)}
              className={
                '-mb-px flex items-center gap-2 border-b-2 py-3 text-[13px] font-semibold sm:text-sm ' +
                (a.id === area.id ? 'border-accent text-accent-ink' : 'border-transparent text-muted hover:text-fg')
              }
            >
              <Icon className="hidden md:block" size={18} />
              <span className="hidden sm:inline">{a.label}</span>
              <span className="sm:hidden">{['DSA', 'Design', 'CS & SQL', 'HR & Projects'][i]}</span>
              <span className="hidden text-xs font-medium tabular-nums opacity-80 lg:inline">{a.groups.length}</span>
            </button>
          )
        })}
      </div>
      <div className="my-4 flex flex-wrap items-center gap-2">
        <Segmented
          label="Practice list"
          value={all ? 'all' : ''}
          onChange={(v) => set('list', v)}
          options={[
            { value: '', label: 'Shortlist' },
            { value: 'all', label: 'All repeated', count: area.total },
          ]}
        />
        <label className="relative ml-auto hidden sm:block">
          <select
            aria-label="Experience level"
            value={level}
            onChange={(e) => set('level', e.target.value)}
            className="h-9 cursor-pointer appearance-none rounded-lg border border-line bg-surface pl-3 pr-8 text-sm text-fg"
          >
            <option value="">All levels</option>
            {EXPERIENCE.map((e) => (
              <option key={e.value} value={e.value}>
                {e.short}
              </option>
            ))}
          </select>
          <CaretDownIcon className="pointer-events-none absolute right-3 top-3 text-muted" size={13} />
        </label>
        <button
          aria-label="Filters"
          aria-expanded={filters}
          onClick={() => setFilters(!filters)}
          className={
            'ml-auto flex h-9 items-center gap-2 rounded-lg border px-3 text-sm sm:ml-0 ' +
            (filters || nFilters || level ? 'border-accent-line bg-accent-soft text-accent-ink' : 'border-line text-muted hover:text-fg')
          }
        >
          <SlidersHorizontalIcon size={17} />
          <span className="hidden sm:inline">Filters</span>
          {nFilters > 0 && nFilters}
        </button>
      </div>
      {filters && (
        <div className="mb-4 flex flex-wrap items-center gap-4 text-sm text-muted sm:justify-end">
          <select
            aria-label="Experience level"
            value={level}
            onChange={(e) => set('level', e.target.value)}
            className="h-9 rounded-lg border border-line bg-surface px-2 text-fg sm:hidden"
          >
            <option value="">All levels</option>
            {EXPERIENCE.map((e) => (
              <option key={e.value} value={e.value}>
                {e.short}
              </option>
            ))}
          </select>
          <select
            aria-label="Solution pattern"
            className="h-9 max-w-full rounded-lg border border-line bg-surface px-2 text-sm text-fg"
            value={params.get('pattern') ?? ''}
            onChange={(e) => set('pattern', e.target.value)}
          >
            <option value="">All patterns</option>
            {patterns.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-accent" checked={must} onChange={(e) => set('must', e.target.checked ? '1' : '')} />
            Must do · 3+ companies
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-accent" checked={hide} onChange={(e) => set('todo', e.target.checked ? '1' : '')} />
            Hide solved
          </label>
        </div>
      )}
      {all && (
        <input
          type="search"
          aria-label="Search repeated questions"
          placeholder="Search questions, patterns or topics"
          value={search}
          onChange={(e) => set('search', e.target.value)}
          className="mb-4 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm text-fg"
        />
      )}
      {!count ? (
        <EmptyState title="No matches at this level" body="Try All levels or turn off Must do in Filters." />
      ) : !visible.length ? (
        <p className="text-muted">
          {!remaining.length && hide ? 'All solved. Turn off Hide solved to review.' : 'No matching questions. Try a different search.'}
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <div aria-hidden className={columns + ' hidden border-b border-line bg-surface-2/70 py-2.5 text-xs font-semibold text-muted md:grid'}>
            <span />
            <span>Question</span>
            <span>Difficulty</span>
            <span>Companies</span>
            <span>Similar</span>
          </div>
          <ol className="divide-y divide-line">
            {visible.map((g) => (
              <GroupRow key={g.key} g={g} path={path} />
            ))}
          </ol>
        </div>
      )}
      <p className="mt-5 text-xs leading-relaxed text-subtle">
        Each pick has reports from at least two companies or three interview reports. Company counts exclude similar questions.
      </p>
    </div>
  )
}

const columns =
  'grid-cols-[1.5rem_minmax(0,1fr)_2rem] items-center gap-x-2 px-3 sm:gap-x-4 sm:px-5 md:grid-cols-[1.5rem_minmax(0,1fr)_14%_14%_12%_2rem]'

function GroupRow({ g, path }: { g: StudyGroup; path: (id: string) => string }) {
  const atlas = useAtlas()
  const { solved, toggle } = useAccount()
  const [open, setOpen] = useState(false)
  const done = g.members.find((q) => solved.has(q.id))
  const variants = g.variants.length
  const toggleDetails = () => setOpen(!open)
  return (
    <li className={open ? 'bg-surface-2/40' : 'hover:bg-surface-2/30'}>
      <div className={'grid py-3 ' + columns}>
        <button
          aria-pressed={!!done}
          aria-label={'Mark ' + g.title + (done ? ' unsolved' : ' solved')}
          onClick={() => toggle('solved', done?.id ?? g.rep.id)}
          className={'-mx-1 grid size-8 place-items-center rounded-full ' + (done ? 'text-easy' : 'text-subtle hover:text-accent-ink')}
        >
          {done ? <CheckCircleIcon size={21} weight="fill" /> : <CircleIcon size={21} />}
        </button>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-snug text-fg">
            <Link className="hover:text-accent-ink" to={path(g.rep.id)}>
              {g.title}
            </Link>
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span>{g.pattern ?? g.rep.topics[0] ?? g.rep.category}</span>
            <span className="md:hidden">
              <Difficulty value={g.rep.difficulty} />
            </span>
            {!!variants && (
              <button onClick={toggleDetails} aria-expanded={open} className="text-accent-ink md:hidden">
                {variants} similar
              </button>
            )}
          </div>
        </div>
        <span className="hidden md:block">{g.rep.difficulty ? <Difficulty value={g.rep.difficulty} /> : '—'}</span>
        <button
          onClick={toggleDetails}
          aria-expanded={open}
          aria-label={'Companies for ' + g.title}
          className="hidden w-fit items-center gap-2 text-sm tabular-nums text-muted hover:text-fg md:flex"
        >
          <span aria-hidden className="flex h-4 items-end gap-0.5">
            {[1, 3, 5, 8, 12].map((n, i) => (
              <span
                key={n}
                style={{ height: 5 + i * 2.5 }}
                className={'w-[3px] rounded-sm ' + (g.companies.length >= n ? 'bg-accent' : 'bg-line-strong')}
              />
            ))}
          </span>
          {g.companies.length}
        </button>
        {variants ? (
          <button onClick={toggleDetails} aria-expanded={open} className="hidden w-fit text-sm font-medium text-accent-ink hover:underline md:block">
            {variants} similar
          </button>
        ) : (
          <span className="hidden text-sm text-subtle md:block">—</span>
        )}
        <button
          onClick={toggleDetails}
          aria-expanded={open}
          aria-label={'Details for ' + g.title}
          className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
        >
          <CaretDownIcon size={16} className={open ? 'rotate-180' : ''} />
        </button>
      </div>
      {open && (
        <div className="space-y-3 px-4 pb-4 text-sm sm:pl-[60px]">
          <p className="text-xs text-muted">
            {g.companies.length} {g.companies.length === 1 ? 'company' : 'companies'} · {g.reports} reports{' '}
            {g.lastYear && ' · Last seen ' + g.lastYear} {g.rep.verified?' · Verified example':' · Unverified example'} {g.mustDo && ' · Must do'}
          </p>
          <div className="flex flex-wrap gap-2">
            {g.companies.map((c) => (
              <Link key={c} to={'/company/' + c} className="rounded-md border border-line bg-surface px-2 py-1 text-xs text-muted hover:text-fg">
                {atlas.companyBySlug.get(c)?.name}
              </Link>
            ))}
          </div>
          {!!variants && (
            <div>
              <h3 className="mb-1 font-semibold text-fg">Optional practice</h3>
              {g.variants.map((v) => (
                <Link key={v.key} to={path(v.rep.id)} className="block w-fit py-1 text-accent-ink hover:underline">
                  {completed(v, solved) && '✓ '}
                  {v.title}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </li>
  )
}
