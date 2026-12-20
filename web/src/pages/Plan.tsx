import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAccount } from '../lib/account'
import { EXPERIENCE, experienceOf, useAtlas, type Question } from '../lib/data'
import { day, record, setTarget, useProgress, type Target } from '../lib/progress'
import { balanced, pattern, ranked, tracks } from '../lib/plan'
import { groupKey } from '../lib/importance'
import { CheckCircleIcon, CircleIcon } from '@phosphor-icons/react'

const button = 'rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-fg hover:border-accent'
const field = 'mt-1.5 block w-full min-w-0 rounded-lg border border-line bg-surface px-2 py-2 text-sm text-fg'
const modes = ['Top 15', 'Roadmap', 'Interview tomorrow', 'Revision']
function offset(a: string, b: string) {
  return Math.round((Date.parse(a) - Date.parse(b)) / 86400000)
}

function useDashboard() {
  const { user, solved } = useAccount()
  const { target, entries } = useProgress(user)
  const atlas = useAtlas()
  const { company = '', role = 'General', level = '', date = '', start = day() } = target ?? {}
  const items = useMemo(() => {
    const rows = (company ? (atlas.bySlug.get(company) ?? []) : atlas.questions).filter((q) => !level || experienceOf(q) === level)
    const all = ranked(rows, role)
    if (role === 'General') return balanced(all, 60)
    const matches = all.filter((i) => i.match)
    return [...matches, ...all.filter((i) => !i.match && ['DSA', 'Behavioral', 'Project', 'CS Fundamentals'].includes(i.q.category))].slice(0, 60)
  }, [atlas, company, role, level])
  const revisions = atlas.questions.filter((q) => entries[q.id]?.due).sort((a, b) => entries[a.id].due!.localeCompare(entries[b.id].due!))
  const due = revisions.filter((q) => entries[q.id].due! <= day())
  const done = (q: Question) => (user ? solved.has(q.id) : !!entries[q.id]?.solved)
  const completed = (item: (typeof items)[number]) => item.members.some(done)
  const days = date ? Math.max(1, Math.min(30, offset(date, start))) : 30
  const today = Math.max(1, Math.min(days, offset(day(), start) + 1))
  const urgent = !!date && offset(date, day()) >= 0 && offset(date, day()) <= 1
  const roadmap = items.slice(0, days * 2)
  const next = due[0] ?? roadmap.find((i) => !completed(i))?.q
  return { user, target, entries, items, revisions, due, done, completed, days, today, urgent, roadmap, next }
}

export function HomeProgress() {
  const { target, due, roadmap, completed, next, entries } = useDashboard()
  if (!target && !Object.keys(entries).length && !roadmap.some(completed)) return null
  return (
    <aside className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
      <Link to="/plan" className="font-semibold text-fg hover:underline">
        My plan · {roadmap.filter(completed).length}/{roadmap.length} solved · {due.length} due for revision
      </Link>
      {next && (
        <Link className="font-semibold text-accent-ink" to={'/q/' + next.id + '?from=plan'}>
          Continue · {next.title} →
        </Link>
      )}
    </aside>
  )
}

export function Plan() {
  const atlas = useAtlas()
  const { toggle } = useAccount()
  const { user, target, entries, items, revisions, due, done, completed, days, today, urgent, roadmap } = useDashboard()
  const [params, setParams] = useSearchParams()
  const [editing, edit] = useState(!target && !params.has('view'))
  const [draft, change] = useState<Target>(target ?? { company: '', level: '', role: 'General', date: '', start: day() })
  const mode = modes.find((m) => m === params.get('view')) ?? (urgent ? modes[2] : modes[1])
  const weekly = Object.values(entries).filter((e) => e.solved && e.solved >= day(-6)).length
  const weak = new Map<string, number>()
  for (const q of revisions) {
    const topic = pattern(q) ?? q.topics[0] ?? q.category
    weak.set(topic, (weak.get(topic) ?? 0) + 1)
  }
  const weakTopics = [...weak.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
  const name = atlas.companyBySlug.get(target?.company ?? '')?.name ?? 'All companies'
  function row(q: Question, members = [q], review = false) {
    const checked = members.find(done)
    const e = entries[q.id]
    return (
      <li key={q.id} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
        {!review && (
          <button
            className={checked ? 'text-easy' : 'text-subtle'}
            aria-label={'Toggle solved ' + q.title}
            aria-pressed={!!checked}
            onClick={() => toggle('solved', checked?.id ?? q.id)}
          >
            {checked ? <CheckCircleIcon size={22} weight="fill" /> : <CircleIcon size={22} />}
          </button>
        )}
        <div className="min-w-0 flex-1">
          <Link className="text-sm font-semibold hover:text-accent-ink" to={'/q/' + q.id + '?from=plan&view=' + encodeURIComponent(mode)}>
            {q.title}
          </Link>
          <p className="mt-1 text-xs text-muted">
            {pattern(q) ?? q.category} · {atlas.companyBySlug.get(q.company)?.name} {review && ' · ' + (e.failed ? 'Retry' : 'Review') + ' ' + e.due}
          </p>
        </div>
        {review ? (
          <div className="flex flex-wrap gap-2">
            <button className={button} onClick={() => record(user, q.id, 'review')}>
              Reviewed
            </button>
            <button className="text-xs text-muted" onClick={() => record(user, q.id, 'remove')}>
              Remove
            </button>
          </div>
        ) : (
          <button className="text-xs text-accent-ink" onClick={() => record(user, q.id, e?.due ? 'remove' : 'add')}>
            {e?.due ? 'In revision' : '+ Revise'}
          </button>
        )}
      </li>
    )
  }
  const quick = new Map<string, Question>()
  for (const q of [...due, ...items.filter((i) => !completed(i)).map((i) => i.q), ...items.map((i) => i.q)]) {
    const k = pattern(q) ?? groupKey(q)
    if (!quick.has(k)) quick.set(k, q)
    if (quick.size === 5) break
  }
  const lastMinute = [...quick.values()]
  return (
    <div className="mx-auto max-w-4xl pt-8 text-fg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My study plan</h1>
          <p className="mt-2 text-sm text-muted">
            {name} · {target?.role ?? 'General'} · {EXPERIENCE.find((e) => e.value === target?.level)?.short ?? 'All levels'}{' '}
            {target?.date && ' · Interview ' + target.date}
          </p>
        </div>
        <button className={button} onClick={() => edit(!editing)}>
          {editing ? 'Close' : 'Edit target'}
        </button>
      </div>
      {editing && (
        <form
          className="mt-5 grid items-end gap-3 rounded-xl border border-line bg-surface-2/40 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault()
            setTarget(user, { ...draft, start: day() })
            setParams({})
            edit(false)
          }}
        >
          <label>
            Target company
            <select className={field} value={draft.company} onChange={(e) => change({ ...draft, company: e.target.value })}>
              <option value="">All companies</option>
              {atlas.companies.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Role
            <select className={field} value={draft.role} onChange={(e) => change({ ...draft, role: e.target.value })}>
              {Object.keys(tracks).map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Experience
            <select className={field} value={draft.level} onChange={(e) => change({ ...draft, level: e.target.value })}>
              <option value="">All levels</option>
              {EXPERIENCE.map((e) => (
                <option key={e.value} value={e.value}>
                  {e.short}
                </option>
              ))}
            </select>
          </label>
          <label>
            Interview date
            <input className={field} type="date" min={day()} value={draft.date} onChange={(e) => change({ ...draft, date: e.target.value })} />
          </label>
          <button className="rounded-lg bg-[#2265d5] px-4 py-2 font-semibold text-white">Build my plan</button>
          <span className="text-xs text-muted sm:col-span-1 lg:col-span-3">
            Start today. Leave the date blank for 30 days. Your target and revision history stay on this device.
          </span>
        </form>
      )}
      <div className="my-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted">
        <span>
          <b className="text-fg">
            {roadmap.filter(completed).length}/{roadmap.length}
          </b>{' '}
          solved
        </span>
        <span>
          <b className="text-fg">{weekly}</b> solved in 7 days
        </span>
        <button className="font-semibold text-accent-ink" onClick={() => setParams({ view: modes[3] },{preventScrollReset:true})}>
          {due.length} due for revision
        </button>
        <Link to="/mock" className="font-semibold text-accent-ink sm:ml-auto">
          Mock interview →
        </Link>
      </div>
      {weakTopics.length > 0 && (
        <p className="mb-5 text-sm text-muted">Focus areas from your revision queue · {weakTopics.map(([t, n]) => t + ' (' + n + ')').join(' · ')}</p>
      )}
      <div className="flex justify-between border-b border-line sm:justify-start sm:gap-x-5">
        {modes.map((m) => (
          <button
            key={m}
            aria-label={m}
            aria-pressed={mode === m}
            className={'border-b-2 py-3 text-sm font-semibold ' + (mode === m ? 'border-accent text-accent-ink' : 'border-transparent text-muted')}
            onClick={() => setParams({ view: m },{preventScrollReset:true})}
          >
            <span className="sm:hidden">{m === modes[2] ? 'Tomorrow' : m}</span>
            <span className="hidden sm:inline">{m}</span>
          </button>
        ))}
      </div>
      <div className="mt-5">
        {mode === modes[3] ? (
          <>
            <p className="text-sm text-muted">
              {revisions.length
                ? 'Reviews repeat after 1, 3, 7 and 14 days. Remove questions once confident.'
                : 'Nothing due. Failed code submissions and questions you flag appear here.'}
            </p>
            <ul>{revisions.map((q) => row(q, [q], true))}</ul>
          </>
        ) : !items.length ? (
          <p>No matches. Try another level or company.</p>
        ) : mode === modes[2] ? (
          <>
            <p className="text-sm text-muted">
              Start with due reviews across your account, then cover the highest priority picks. Skip the remaining variations today.
            </p>
            <ul>{lastMinute.map((q) => row(q))}</ul>
          </>
        ) : mode === modes[0] ? (
          <ul>{items.slice(0, 15).map((i) => row(i.q, i.members))}</ul>
        ) : (
          <>
            <p className="mb-4 text-sm text-muted">
              {days} days · Day {today} ·{' '}
              {target?.role && target.role !== 'General'
                ? 'Role matches first, followed by core interview skills.'
                : 'A mix of coding, design, fundamentals and communication.'}{' '}
              Use lighter days for revision.
            </p>
            {Array.from({ length: days }, (_, i) => {
              const batch = roadmap.slice(Math.ceil((i * roadmap.length) / days), Math.ceil(((i + 1) * roadmap.length) / days))
              return (
                <details key={i} open={i + 1 === today} className="border-b border-line py-3">
                  <summary className="cursor-pointer text-sm font-semibold">
                    Day {i + 1} {i + 1 === today ? '· Today ' : ''}
                    <span className="ml-2 font-normal text-muted">
                      {batch.map((x) => pattern(x.q) ?? x.q.category).join(' · ') || 'Review and mock practice'}
                    </span>
                  </summary>
                  {batch.length ? (
                    <ul>{batch.map((item) => row(item.q, item.members))}</ul>
                  ) : (
                    <Link className="mt-3 inline-block text-sm text-accent-ink" to="/mock">
                      Run a mock interview →
                    </Link>
                  )}
                </details>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}
