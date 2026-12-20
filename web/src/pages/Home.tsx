import {
  ArrowRightIcon,
  BuildingsIcon,
  CpuIcon,
  GraduationCapIcon,
  BriefcaseIcon,
  BankIcon,
  StarIcon,
  MagnifyingGlassIcon,
  ListIcon,
  SquaresFourIcon,
  GlobeHemisphereEastIcon,
  StackIcon,
  MonitorIcon,
  HandshakeIcon,
  XIcon,
} from '@phosphor-icons/react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CompanyLogo } from '../components/ui'
import { useAtlas, type Company, type Track } from '../lib/data'
import { useAccount } from '../lib/account'
import { HomeProgress } from './Plan'

const icons: Record<string, typeof BankIcon> = {
  'Big Tech': MonitorIcon,
  Product: StackIcon,
  Finance: BankIcon,
  Hardware: CpuIcon,
  'Indian Product': GlobeHemisphereEastIcon,
  'Services & Consulting': HandshakeIcon,
}
const control = 'h-10 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:border-accent'
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const tracks = [
  { id: 'intern', label: 'Internship', icon: GraduationCapIcon },
  { id: 'fulltime', label: 'Full-time', icon: BriefcaseIcon },
] as const

function readStars(key: string): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

export function Home() {
  const { user } = useAccount()
  const storage = 'offerforge:companies:' + (user?.id ?? 'guest')
  return <Directory key={storage} storage={storage} />
}

function Directory({ storage }: { storage: string }) {
  const atlas = useAtlas()
  const [params, setParams] = useSearchParams()
  const query = params.get('find') ?? ''
  const group = params.get('group') ?? ''
  const list = params.get('view') === 'list'
  const sort = params.get('sort') ?? ''
  const track = tracks.find((t) => t.id === params.get('track'))?.id
  const [stars, setStars] = useState(() => readStars(storage))
  const update = (name: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' })
    setParams(next, { replace: true, preventScrollReset: true })
  }
  const star = (slug: string) => {
    const next = stars.includes(slug) ? stars.filter((s) => s !== slug) : [...stars, slug]
    setStars(next)
    try {
      localStorage.setItem(storage, JSON.stringify(next))
    } catch {
      /* Available in memory only. */
    }
  }
  const needle = norm(query)
  const matches = atlas.companies.filter(
    (c) => (!track || c.counts[track] > 0) && (!needle || [c.name, c.slug, c.domain].some((v) => norm(v).includes(needle))),
  )
  const filters = [
    { name: 'All companies', id: '', icon: BuildingsIcon, rows: matches },
    { name: 'Starred', id: 'starred', icon: StarIcon, rows: matches.filter((c) => stars.includes(c.slug)) },
    ...atlas.groups.map((g) => ({ name: g, id: g, icon: icons[g] ?? BuildingsIcon, rows: matches.filter((c) => c.group === g) })),
  ]
  const selected = filters.find((f) => f.id === group) ?? filters[0]
  const count = (c: Company) => c.counts[track ?? 'total']
  const companies = [...selected.rows].sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : sort === 'questions' ? count(b) - count(a) : 0))
  const reset = () => {
    setParams(list ? { view: 'list' } : {}, { replace: true })
    window.scrollTo(0, 0)
  }
  const to = (c: Company, t?: Track) => '/company/' + c.slug + (t ? '?track=' + t : '')
  const origin = { directory: true }
  return (
    <>
      <HomeProgress />
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 pt-6 sm:pt-9">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.035em] text-fg sm:text-[34px]">Practice by company</h1>
          <p className="mt-1 text-sm text-muted">
            {atlas.stats.questions.toLocaleString()} interview questions from {atlas.companies.length} companies, organized by round.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 max-[359px]:text-xs">
          <Link
            className="inline-flex h-10 items-center rounded-lg border border-line-strong bg-surface px-3.5 text-sm max-[359px]:px-2 max-[359px]:text-xs font-semibold hover:border-accent"
            to="/plan"
          >
            Build my plan
          </Link>
          <Link
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2165d6] px-3.5 text-sm max-[359px]:px-2 max-[359px]:text-xs font-semibold text-white hover:bg-[#194fac]"
            to="/important"
          >
            Important questions <ArrowRightIcon weight="bold" />
          </Link>
        </div>
      </div>
      <div
        id="companies"
        className="sticky top-[var(--header-h)] z-20 grid grid-cols-2 gap-2 border-b border-line bg-bg py-3 lg:flex lg:items-center lg:gap-3 lg:py-4"
      >
        <div className="relative col-span-2 min-w-0 flex-1">
          <MagnifyingGlassIcon size={19} className="pointer-events-none absolute left-3.5 top-2.5 text-subtle" />
          <input
            aria-label="Find a company"
            placeholder="Search companies…"
            value={query}
            onChange={(e) => update('find', e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') update('find', '')
            }}
            className="h-10 w-full rounded-lg border border-line-strong bg-surface pl-10 pr-10 text-base placeholder:text-subtle hover:border-accent-line sm:text-sm"
          />
          {query && (
            <button
              onClick={() => update('find', '')}
              aria-label="Clear search"
              className="absolute right-1 top-1 grid size-8 place-content-center text-muted"
            >
              <XIcon />
            </button>
          )}
        </div>
        <select
          aria-label="Company group"
          className={control + ' min-w-0 lg:hidden'}
          value={selected.id}
          onChange={(e) => update('group', e.target.value)}
        >
          {filters.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} ({f.rows.length})
            </option>
          ))}
        </select>
        <select aria-label="Interview track" className={control + ' min-w-0'} value={track ?? ''} onChange={(e) => update('track', e.target.value)}>
          <option value="">All tracks</option>
          <option value="intern">Internship</option>
          <option value="fulltime">Full-time</option>
        </select>
        <div className="hidden lg:block">
          <Sort value={sort} update={update} />
        </div>
        <div className="hidden lg:block">
          <View list={list} update={update} />
        </div>
      </div>
      <div className="mt-4 grid gap-7 lg:mt-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="sticky top-[calc(var(--header-h)+6rem)] hidden max-h-[calc(100dvh-var(--header-h)-7rem)] self-start overflow-auto lg:block">
          <nav aria-label="Company groups" className="space-y-1">
            {filters.map(({ id, name, rows, icon: Icon }, i) => (
              <div key={id}>
                {i === 2 && <h2 className="mb-2 mt-6 px-3 text-[11px] font-bold uppercase tracking-widest text-subtle">Industries</h2>}
                <button
                  aria-pressed={selected.id === id}
                  onClick={() => update('group', id)}
                  className={
                    'flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-semibold ' +
                    (selected.id === id ? 'bg-accent-soft text-accent-ink' : 'text-muted hover:bg-surface-2 hover:text-fg')
                  }
                >
                  <Icon size={18} className="shrink-0" />
                  {name}
                  <span className="ml-auto text-xs font-medium tabular-nums">{rows.length}</span>
                </button>
              </div>
            ))}
          </nav>
        </aside>
        <section className="min-w-0" aria-label="Company results">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 aria-live="polite" className="sr-only lg:not-sr-only lg:flex items-baseline gap-2 text-lg font-bold tracking-tight">
              {selected.name} <span className="text-sm font-medium tabular-nums text-muted">{companies.length}</span>
            </h2>
            {(query || track || group || sort) && (
              <button className="text-sm font-semibold text-accent-ink hover:underline" onClick={reset}>
                Reset filters
              </button>
            )}
            <div className="flex w-full items-center justify-between lg:hidden">
              <Sort value={sort} update={update} />
              <View list={list} update={update} />
            </div>
          </div>
          {!companies.length ? (
            <div className="rounded-xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">
              <p className="mb-2 text-base font-semibold text-fg">
                {group === 'starred' && !stars.length ? 'No starred companies yet' : 'No matching companies'}
              </p>
              {group === 'starred' && !stars.length ? 'Select the star beside a company to keep it here.' : 'Try a different name, industry or track.'}
              <button className="mx-auto mt-4 block font-semibold text-accent-ink" onClick={reset}>
                Show all companies
              </button>
            </div>
          ) : (
            <ul className={list ? 'divide-y divide-line rounded-xl border border-line bg-surface' : 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3'}>
              {companies.map((c) => {
                const saved = stars.includes(c.slug)
                return (
                  <li
                    key={c.slug}
                    className={
                      'group relative min-w-0 [&_a]:scroll-mt-32 [&_button]:scroll-mt-32 transition-colors ' +
                      (list
                        ? 'px-4 py-3 hover:bg-surface-2 sm:flex sm:items-center sm:gap-2'
                        : 'rounded-xl border border-line bg-surface px-4 pb-2 pt-4 hover:border-accent-line hover:shadow-panel')
                    }
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <CompanyLogo company={c} size={list ? 36 : 42} />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[15px] font-bold leading-snug tracking-[-0.015em]">
                          <Link state={origin} to={to(c, track)} className="after:absolute after:inset-0 hover:text-accent-ink">
                            {c.name}
                          </Link>
                        </h3>
                        <p className="mt-1 text-[13px] text-muted">
                          {count(c)} {track === 'intern' ? 'internship ' : track === 'fulltime' ? 'full-time ' : ''}
                          {count(c) === 1 ? 'question' : 'questions'}
                        </p>
                      </div>
                      <button
                        aria-label={'Star ' + c.name}
                        title={saved ? 'Remove from starred' : 'Star company'}
                        aria-pressed={saved}
                        onClick={() => star(c.slug)}
                        className={
                          'relative z-10 -mr-1.5 grid size-9 shrink-0 place-items-center rounded-lg hover:bg-surface-2 ' +
                          (saved ? 'text-medium' : 'text-subtle hover:text-fg')
                        }
                      >
                        <StarIcon size={18} weight={saved ? 'fill' : 'regular'} />
                      </button>
                    </div>
                    <div
                      className={
                        'flex items-center gap-2 text-xs font-medium text-muted ' +
                        (list ? 'mt-2 sm:ml-5 sm:mt-0 sm:w-64' : 'mt-3 border-t border-line pt-1.5')
                      }
                    >
                      {tracks.map(({ id, label, icon: Icon }) =>
                        c.counts[id] > 0 ? (
                          <Link
                            key={id}
                            state={origin}
                            to={to(c, id)}
                            aria-label={c.name + ' ' + label + ' · ' + c.counts[id]}
                            className="relative z-10 flex min-h-8 flex-1 items-center justify-center gap-1.5 rounded-md hover:bg-accent-soft hover:text-accent-ink"
                          >
                            <Icon size={15} />
                            {label}
                            <b className="font-semibold tabular-nums text-fg">{c.counts[id]}</b>
                          </Link>
                        ) : null,
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

type ControlProps = { update: (name: string, value: string) => void }
function Sort({ value, update }: ControlProps & { value: string }) {
  return (
    <select aria-label="Sort companies" className={control} value={value} onChange={(e) => update('sort', e.target.value)}>
      <option value="">By industry</option>
      <option value="questions">Most questions</option>
      <option value="name">Name A–Z</option>
    </select>
  )
}
function View({ list, update }: ControlProps & { list: boolean }) {
  return (
    <div role="group" aria-label="Company layout" className="inline-flex rounded-lg border border-line bg-surface-2 p-0.5">
      {[SquaresFourIcon, ListIcon].map((Icon, i) => (
        <button
          key={i}
          title={i ? 'List view' : 'Grid view'}
          aria-label={i ? 'List view' : 'Grid view'}
          aria-pressed={list === !!i}
          onClick={() => update('view', i ? 'list' : '')}
          className={
            'grid size-[34px] place-items-center rounded-md ' + (list === !!i ? 'bg-surface text-accent-ink shadow-panel' : 'text-muted hover:text-fg')
          }
        >
          <Icon size={19} />
        </button>
      ))}
    </div>
  )
}
