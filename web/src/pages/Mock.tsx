import { defaultSettings } from '../lib/providers'
import { ProviderPicker } from '../components/ProviderPicker'
import { usable } from '../lib/plan'
import { useAccount } from '../lib/account'
import { record } from '../lib/progress'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRightIcon, ClockIcon, PlayIcon } from '@phosphor-icons/react'
import { EXPERIENCE, experienceOf, useAtlas, useProblem, useDetail } from '../lib/data'
import { pool, sample, requestAI, type Settings, type Result, type Session } from '../lib/mock'
import { runCode, sameOutput, type Lang } from '../lib/runner'
import { Segmented, Difficulty } from '../components/ui'
import { Markdown } from '../components/Markdown'
import { Dictation } from '../components/Dictation'

const field = 'mt-2 block w-full rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-sm font-medium text-fg focus:border-accent'
const primary =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#2265d5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1954b7] disabled:opacity-50'
const secondary =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-line-strong px-3 py-2 text-sm text-fg hover:bg-surface-2 disabled:opacity-50'
const message = (e: unknown) => (e instanceof Error ? e.message : 'Please retry.')

export default function Mock() {
  const [round, setRound] = useState<Session>()
  const [auth, setAuth] = useState<Settings>()
  const [results, setResults] = useState<Result[]>([])
  const [end, setEnd] = useState(0)
  const finish = (time: number) => {
    setAuth(undefined)
    setEnd(time)
    window.scrollTo(0, 0)
  }
  return (
    <div className="ph-no-capture mx-auto max-w-3xl pt-7 text-fg sm:pt-10">
      {!round ? (
        <Setup
          start={(s, a) => {
            window.scrollTo(0, 0)
            setRound(s)
            setAuth(a)
          }}
        />
      ) : end ? (
        <Report
          round={round}
          results={results}
          end={end}
          reset={() => {
            setResults([])
            setEnd(0)
            setRound(undefined)
          }}
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
            <span>
              {auth ? 'AI interview' : 'Free practice'} · {round.company} · {round.role}
            </span>
            <Timer start={round.start} minutes={round.minutes} />
          </div>
          <div className="mb-6 flex gap-1">
            {round.questions.map((q, i) => (
              <span key={q.id} className={'h-1 flex-1 rounded-full ' + (i <= results.length ? 'bg-accent' : 'bg-line')} />
            ))}
          </div>
          <Turn
            key={results.length}
            round={round}
            index={results.length}
            auth={auth}
            disableAI={() => setAuth(undefined)}
            submit={(r) => {
              setResults([...results, r])
              if (results.length + 1 === round.questions.length) finish(Date.now())
              window.scrollTo(0, 0)
            }}
          />
          <button
            className="mt-6 text-sm text-muted hover:underline"
            onClick={() => {
              if (window.confirm('End this interview and discard the current unfinished answer?')) finish(Date.now())
            }}
          >
            End interview
          </button>
        </>
      )}
    </div>
  )
}

function Setup({ start }: { start: (s: Session, a?: Settings) => void }) {
  const atlas = useAtlas()
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [level, setLevel] = useState('')
  const [coding, setCoding] = useState(false)
  const [size, setSize] = useState(3)
  const [minutes, setMinutes] = useState(30)
  const [ai, setAI] = useState(false)
  const [settings, setSettings] = useState(defaultSettings)
  const [resume, setResume] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const rows = useMemo(
    () =>
      atlas.questions.filter(
        (q) => usable(q) && (!company || q.company === company) && (!level || experienceOf(q) === level) && (!coding || q.problem),
      ),
    [atlas, company, level, coding],
  )
  const roles = [...new Set(rows.map((q) => q.role).filter(Boolean))].sort()
  const choices = useMemo(() => pool(rows.filter((q) => !role || q.role === role)), [rows, role])
  const count = Math.min(size, choices.length)
  async function begin() {
    if (!count || busy) return
    setBusy(true)
    setError('')
    const connection = { ...settings, model: settings.model.trim(), key: settings.key.trim() }
    const info = {
      company: atlas.companyBySlug.get(company)?.name ?? 'All companies',
      role: role || 'All roles',
      level: EXPERIENCE.find((e) => e.value === level)?.label ?? 'All levels',
    }
    try {
      let questions = sample(choices, count)
      if (ai) {
        const candidates = sample(choices, Math.min(30, choices.length))
        const { ids } = await requestAI<{ ids: string[] }>(connection, 'pick', {
          ...info,
          resume: resume.trim().slice(0, 4000),
          count,
          options: candidates.map(({ id, title, category, reports }) => ({ id, title, category, reports })),
        })
        questions = ids.map((id) => candidates.find((q) => q.id === id)!)
      }
      start({ ...info, resume: ai ? resume.trim() : undefined, minutes, start: Date.now(), questions }, ai ? connection : undefined)
    } catch (e) {
      setError(message(e))
      setBusy(false)
    }
  }
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Mock interview</h1>
      <p className="mt-2 text-sm text-muted">Practice real interview questions against the clock. Review your answers at the end.</p>
      <form
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault()
          void begin()
        }}
      >
        <fieldset disabled={busy} className="mt-5 min-w-0">
          <div className="grid min-w-0 grid-cols-1 gap-5 [&_[role=radiogroup]]:w-fit">
            <Segmented
              label="Interview mode"
              value={ai ? 'ai' : 'free'}
              onChange={(v) => {
                if (ai === (v === 'ai')) return
                setResume('')
                setAI(v === 'ai')
                setSettings(defaultSettings)
                setError('')
              }}
              options={[
                { value: 'free', label: 'Free practice' },
                { value: 'ai', label: 'AI interview' },
              ]}
            />
            <div className="grid min-w-0 grid-cols-1 gap-4 text-sm font-semibold sm:grid-cols-3 [&>label]:min-w-0">
              <label className="min-w-0">
                Company
                <select
                  className={field}
                  value={company}
                  onChange={(e) => {
                    setCompany(e.target.value)
                    setRole('')
                  }}
                >
                  <option value="">All companies</option>
                  {atlas.companies.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Experience
                <select
                  className={field}
                  value={level}
                  onChange={(e) => {
                    setLevel(e.target.value)
                    setRole('')
                  }}
                >
                  <option value="">All levels</option>
                  {EXPERIENCE.map((e) => (
                    <option key={e.value} value={e.value}>
                      {e.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Format
                <select
                  className={field}
                  value={coding ? 'code' : 'mixed'}
                  onChange={(e) => {
                    setCoding(e.target.value === 'code')
                    setRole('')
                  }}
                >
                  <option value="mixed">Mixed interview</option>
                  <option value="code">Coding only</option>
                </select>
              </label>
              <label className="min-w-0">
                Role
                <select className={field} value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="">All roles</option>
                  {roles.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
              <label>
                Questions
                <select className={field} value={size} onChange={(e) => setSize(+e.target.value)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label>
                Time target
                <select className={field} value={minutes} onChange={(e) => setMinutes(+e.target.value)}>
                  {[10, 15, 30, 45, 60].map((n) => (
                    <option key={n} value={n}>
                      {n} minutes
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {ai ? (
              <>
                <ProviderPicker
                  settings={settings}
                  change={(value) => {
                    setSettings(value)
                    setError('')
                  }}
                />
                <details className="text-sm" open={!!resume}>
                  <summary className="cursor-pointer font-semibold">
                    Résumé highlights <span className="font-normal text-muted">· Optional</span>
                  </summary>
                  <textarea
                    aria-label="Résumé highlights"
                    className={field + ' ph-no-capture'}
                    maxLength={4000}
                    rows={3}
                    placeholder="Add projects or skills for personalized follow-ups. Leave out contact details."
                    value={resume}
                    onChange={(e) => setResume(e.target.value)}
                  />
                </details>
              </>
            ) : (
              <p className="text-sm text-muted">No API key needed. Run coding examples and compare your answers with available review notes.</p>
            )}
            {error && (
              <p role="alert" className="text-hard">
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <span className="text-sm text-muted">
                {count ? count + ' of ' + choices.length + ' matching questions' : 'No matches. Try another level or format.'}
              </span>
              <button type="submit" disabled={!count || busy} className={primary}>
                {busy ? 'Selecting questions…' : 'Start interview'} <ArrowRightIcon />
              </button>
            </div>
          </div>
        </fieldset>
      </form>
    </>
  )
}
function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function Timer({ start, minutes }: { start: number; minutes: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = minutes * 60 - Math.floor((now - start) / 1000)
  return (
    <span className={'inline-flex items-center gap-2 tabular-nums ' + (left < 60 ? 'text-medium' : '')}>
      <ClockIcon />
      {left < 0 ? 'Over time +' : ''}
      {clock(Math.abs(left))}
    </span>
  )
}

function Turn({
  round,
  index,
  auth,
  submit,
  disableAI,
}: {
  round: Session
  index: number
  auth?: Settings
  submit: (r: Result) => void
  disableAI: () => void
}) {
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  const { user } = useAccount()
  const q = round.questions[index]
  const atlas = useAtlas()
  const { problem, loading } = useProblem(q)
  const [answer, setAnswer] = useState('')
  const [reply, setReply] = useState('')
  const [probe, setProbe] = useState('')
  const [lang, setLang] = useState<Lang>('javascript')
  const [code, setCode] = useState(false)
  const [tests, setTests] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const prompt = problem ? [problem.statement, problem.inputFormat, problem.outputFormat, ...problem.constraints].join('\n') : q.question
  async function check() {
    if (!problem || !code || !answer.trim()) return ''
    const cases = problem.examples
    if (!cases.length) return ''
    let passed = 0,
      first = ''
    for (const test of cases) {
      const r = await runCode(lang, answer, test.input)
      if (r.status === 'ok' && sameOutput(r.stdout, test.output)) passed++
      else if (!first) first = (r.stderr || 'Expected ' + test.output + ' but received ' + r.stdout).slice(0, 300)
    }
    const summary = passed + '/' + cases.length + ' examples passed. ' + first
    if (passed < cases.length && alive.current) record(user, q.id, 'failed')
    setTests(summary)
    return summary
  }
  async function send(onlyTest = false) {
    setBusy(true)
    setError('')
    try {
      const summary = tests || (await check())
      if (onlyTest || !alive.current) return
      const result = { q, answer, tests: summary, probe, reply }
      if (!auth) {
        submit(result)
        return
      }
      const context = {
        company: atlas.companyBySlug.get(q.company)?.name,
        role: q.role,
        level: round.level,
        resume: round.resume,
        question: prompt.slice(0, 9000),
        answer,
        language: code ? lang : 'text',
        tests: summary,
        probe,
        reply,
      }
      if (!probe) {
        const response = await requestAI<{ question: string }>(auth, 'probe', context)
        setProbe(response.question)
      } else {
        const review = await requestAI<Pick<Result, 'score' | 'feedback' | 'improve'>>(auth, 'review', context)
        if (alive.current && review.score != null && review.score < 6) record(user, q.id, 'add')
        if (alive.current) submit({ ...result, ...review })
      }
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  const update = (s: string) => {
    setAnswer(s)
    setTests('')
  }
  return (
    <>
      <p className="text-sm text-muted">
        Question {index + 1} of {round.questions.length} · {atlas.companyBySlug.get(q.company)?.name} · {q.role}{' '}
        <Difficulty value={q.difficulty} />
      </p>
      <h1 className="mt-2 text-2xl font-bold">{problem?.title ?? q.title}</h1>
      {loading ? (
        <p>Loading problem…</p>
      ) : (
        <div className="mt-4 space-y-3 text-sm leading-relaxed">
          <Markdown text={problem?.statement ?? q.question} />
          {problem && (
            <details>
              <summary className="cursor-pointer font-semibold text-accent-ink">Input, output and examples</summary>
              <Markdown text={[problem.inputFormat, problem.outputFormat, ...problem.constraints].join('\n\n')} />
              {problem.examples.map((ex, i) => (
                <pre key={i} className="my-2 overflow-auto rounded-lg bg-surface-2 p-3">
                  Input{'\n'}
                  {ex.input}
                  {'\n'}Output{'\n'}
                  {ex.output}
                </pre>
              ))}
            </details>
          )}
        </div>
      )}
      <fieldset disabled={busy || loading} className="mt-5 min-w-0">
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {probe ? (
            <>
              <details>
                <summary className="cursor-pointer text-sm text-muted">Your first answer</summary>
                <p className="whitespace-pre-wrap break-words">{answer}</p>
              </details>
              <h2 className="font-semibold">Follow-up</h2>
              <p>{probe}</p>
            </>
          ) : (
            problem && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={code}
                    onChange={(e) => {
                      setCode(e.target.checked)
                      setTests('')
                    }}
                  />
                  Answer with code
                </label>
                {code && (
                  <select
                    className="rounded-lg border border-line bg-surface p-2 text-sm"
                    aria-label="Language"
                    value={lang}
                    onChange={(e) => {
                      setLang(e.target.value as Lang)
                      setTests('')
                    }}
                  >
                    <option value="javascript">JavaScript</option>
                    <option value="python">Python</option>
                  </select>
                )}
              </div>
            )
          )}
          <textarea
            key={probe}
            aria-label={probe ? 'Follow-up answer' : 'Your answer'}
            className={field + ' ph-no-capture ' + (code && !probe ? 'font-mono' : '')}
            rows={code && !probe ? 12 : 6}
            maxLength={12000}
            placeholder={
              code && !probe
                ? 'Write a complete program. JavaScript receives stdin as the string input. Print your answer.'
                : 'Explain your reasoning…'
            }
            value={probe ? reply : answer}
            onChange={(e) => (probe ? setReply(e.target.value) : update(e.target.value))}
          />
          {code && !probe ? (
            <div className="space-y-2">
              <button type="button" className={secondary} onClick={() => void send(true)} disabled={!answer.trim()}>
                <PlayIcon />
                Run examples
              </button>
              <p className="whitespace-pre-wrap break-words text-sm text-muted" role="status">
                {tests}
              </p>
            </div>
          ) : (
            !busy && (
              <Dictation
                key={probe}
                append={(text) => {
                  if (probe) setReply((prev) => (prev + ' ' + text).trim().slice(0, 12000))
                  else setAnswer((prev) => (prev + ' ' + text).trim().slice(0, 12000))
                }}
              />
            )
          )}
          {error && (
            <div role="alert" className="text-sm text-hard">
              {error}{' '}
              {auth && (
                <button
                  className="underline"
                  onClick={() => {
                    disableAI()
                    setError('')
                  }}
                >
                  Continue without AI
                </button>
              )}
            </div>
          )}
          <div className="flex flex-wrap justify-between gap-3">
            <button className={secondary} onClick={() => submit({ q, answer: '', feedback: 'Skipped' })}>
              Skip question
            </button>
            <button className={primary} disabled={!(probe ? reply : answer).trim()} onClick={() => void send()}>
              {busy
                ? 'Working…'
                : auth && !probe
                  ? 'Submit answer'
                  : index + 1 === round.questions.length
                    ? 'Finish interview'
                    : 'Next question'}
              <ArrowRightIcon />
            </button>
          </div>
        </div>
      </fieldset>
    </>
  )
}

function Report({ round, results, end, reset }: { round: Session; results: Result[]; end: number; reset: () => void }) {
  const scores = results.flatMap((r) => (r.score == null ? [] : [r.score]))
  return (
    <>
      <h1 className="text-3xl font-bold">Interview scorecard</h1>
      <p className="my-4 text-muted">
        {results.filter((r) => r.answer).length}/{round.questions.length} answered · {clock(Math.floor((end - round.start) / 1000))} elapsed
      </p>
      {!!scores.length && (
        <p className="mb-4 text-lg font-semibold">
          AI estimate · {(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)}/10 across {scores.length} reviewed
        </p>
      )}
      {results.map((r) => (
        <Review key={r.q.id} result={r} />
      ))}
      <button className={primary} onClick={reset}>
        New interview
      </button>
    </>
  )
}
function Review({ result: r }: { result: Result }) {
  const detail = useDetail(r.q)
  const { problem } = useProblem(r.q)
  return (
    <section className="mb-4 space-y-3 rounded-xl border border-line bg-surface p-5 text-sm">
      <h2 className="font-bold">
        <Link className="text-accent-ink hover:underline" to={'/q/' + r.q.id} target="_blank">
          {problem?.title ?? r.q.title} ↗
        </Link>{' '}
        {r.score != null && r.score + '/10'}
      </h2>
      {r.tests && <p className="break-words">{r.tests}</p>}
      {r.feedback && <p>{r.feedback}</p>}
      {r.improve && (
        <p>
          <strong>Try next</strong> · {r.improve}
        </p>
      )}
      {r.answer && (
        <details>
          <summary className="cursor-pointer text-muted">Your answer</summary>
          <p className="whitespace-pre-wrap break-words">{r.answer}</p>
          {r.probe && (
            <>
              <p className="my-2 font-semibold">{r.probe}</p>
              <p className="break-words">{r.reply}</p>
            </>
          )}
        </details>
      )}
      {(detail || problem) && (
        <details>
          <summary className="cursor-pointer font-semibold">Review notes</summary>
          <Markdown text={detail?.answer ?? problem?.hints.join('\n\n') ?? ''} />
          {problem && (
            <p>
              Time {problem.complexity.time} · Space {problem.complexity.space}
            </p>
          )}
        </details>
      )}
    </section>
  )
}
