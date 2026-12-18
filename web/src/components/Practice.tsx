import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAccount } from '../lib/account'
import { useAtlas, type Question, type Problem } from '../lib/data'
import { record, useProgress, day } from '../lib/progress'
import { pattern } from '../lib/plan'
import { groupKey } from '../lib/importance'
import { Markdown } from './Markdown'

const signals: Record<string, string> = {
  'Complement lookup': 'When a pair must reach a target, ask which partner would complete the current value. Save earlier values for fast lookup.',
  'Character frequency': 'When order does not matter, replace each string by its character counts. Compare signatures or group by them.',
  'Running minimum': 'When a purchase must precede a sale, keep the lowest earlier cost and evaluate selling today.',
  'Best subarray ending here':
    'A contiguous optimum can often be extended or restarted at each element. Keep the best ending here and the best seen anywhere.',
  'Prefix sums and a frequency map':
    'A range sum is the difference between two prefix sums. Count earlier compatible prefixes, starting with one empty prefix.',
  'Sliding window': 'For a contiguous range with a reversible constraint, grow on the right and shrink from the left as counts change.',
  'Inward two pointers': 'When the shorter boundary limits the result, decide what can be finalized there before moving inward.',
  'Sort and merge intervals': 'Sort by start time so each new interval only needs to be compared with the active range.',
  'Concurrent intervals': 'Track starts and ends separately. Decide whether an ending interval frees capacity before a simultaneous start.',
  'Binary search on a rotated array':
    'At least one half is ordered when values are distinct. Use its boundaries to discard the half that cannot contain the target.',
  'Binary search on the answer': 'Turn the objective into a yes-or-no feasibility check. If success is monotonic, search for the boundary.',
  'Stack matching': 'When the most recent unfinished item must close first, keep unfinished items on a stack.',
  'Monotonic stack': 'For the nearest greater or smaller neighbor, retain unresolved indices in order and pop them when the answer arrives.',
  'Fast and slow pointers': 'When each position has a single successor, pointers moving at different speeds can expose a cycle or midpoint.',
  'Reverse links in place': 'Save the next node before redirecting the current link. Identify what the reversed segment must reconnect to.',
  'Top K with a heap': 'When only k winners matter, keep the weakest winner at the root and evict it when a better candidate arrives.',
  'Balance two heaps': 'For a changing median, separate the lower and upper halves. Keep their sizes within one and check the boundary values.',
  'Tree recursion': 'Ask what evidence a subtree can return about the targets. A split between children identifies a common ancestor.',
  'Postorder path lengths':
    'Compute child contributions before the parent. Distinguish a path that continues upward from one that finishes at this node.',
  'Level-order traversal': 'When the answer depends on depth, process exactly the current queue length before starting the next level.',
  'Flood fill': 'A connected region can be explored from one seed. Mark cells when discovered so each contributes once.',
  'Multi-source BFS': 'When several fronts spread at the same speed, enqueue all sources at distance zero before taking the first step.',
  'Topological sort': 'For prerequisite constraints, track incoming edges. Release dependents as each ready task finishes and check for leftovers.',
  'Backtracking with pruning': 'Choose a valid next step, explore it, then undo it. Reject a partial solution as soon as it cannot be completed.',
  'Take or skip DP': 'When taking an item rules out a neighbor, compare taking it plus a compatible prefix against skipping it.',
  'Unbounded knapsack':
    'When an item can repeat, build reachable amounts from smaller amounts. Decide whether the state counts ways or minimizes cost.',
  'Grid DP': 'If moves only go forward, compute each cell from legal predecessors. Define the start and blocked cells explicitly.',
  'Subsequence DP': 'For ordered matches with gaps, compare the current characters and reuse shorter prefix or interval results.',
  'Greedy reachability': 'When each jump covers a continuous range, track the farthest reachable position and the current jump boundary.',
  'Cache eviction': 'Combine fast key lookup with a structure that tracks eviction order. Specify how reads and updates change priority.',
}
export function Practice({ q }: { q: Question }) {
  const atlas = useAtlas()
  const { user } = useAccount()
  const { entries } = useProgress(user)
  const due = entries[q.id]?.due
  const key = groupKey(q)
  const rows = atlas.questions.filter((x) => x.kind === 'question' && groupKey(x) === key)
  const years = [...new Set(rows.flatMap((x) => (x.year ? [x.year] : [])))].sort((a, b) => b - a)
  const reports = new Set(rows.flatMap((x) => x.sources.map((s) => s.url))).size
  return (
    <div className="mt-4 flex flex-wrap items-start gap-3 text-xs text-muted">
      <button className="font-semibold text-accent-ink" onClick={() => record(user, q.id, due ? 'remove' : 'add')}>
        {due ? 'Remove from revision' : '+ Add to revision'}
      </button>
      {due && (
        <Link className="hover:underline" to="/plan?view=Revision">
          {due <= day() ? 'Review due' : 'Review ' + due}
        </Link>
      )}
      <details className="w-full">
        <summary className="cursor-pointer">
          {q.verified ? 'Verified report' : 'Unverified report'} · {reports} distinct sources · {years[0] ? 'Last seen ' + years[0] : 'Date unknown'}
        </summary>
        <p className="my-2">Latest report year per company entry. An entry can include older posts.</p>
        {years.map((y) => {
          const list = rows.filter((x) => x.year === y)
          return (
            <div className="mb-1 flex flex-wrap gap-2" key={y}>
              <b>{y} · {new Set(list.map(x=>x.company)).size} {new Set(list.map(x=>x.company)).size===1?'company':'companies'}</b>
              {list.map((x) => (
                <Link className="text-accent-ink" to={'/q/' + x.id} key={x.id}>
                  {atlas.companyBySlug.get(x.company)?.name}
                </Link>
              ))}
            </div>
          )
        })}
        {q.sources.map((s, i) => (
          <a key={i} className="mt-2 block text-accent-ink hover:underline" target="_blank" rel="noreferrer" href={s.url}>
            {s.title || s.platform} ↗
          </a>
        ))}
      </details>
    </div>
  )
}

type Programs = { reference: string; brute?: string }
export function Solutions({ problem, q }: { problem: Problem; q: Question }) {
  const [programs, setPrograms] = useState<Programs>()
  const [failed, fail] = useState(false)
  const tag = pattern(q)
  async function load() {
    if (!q.problem || programs) return
    const bucket = new TextEncoder().encode(q.problem).reduce((n, b) => n + b, 0) % 16
    try {
      const all = await fetch(import.meta.env.BASE_URL + 'data/solutions/' + bucket + '.json').then((r) => r.json())
      if (!all[q.problem]?.reference) throw Error()
      setPrograms(all[q.problem])
      fail(false)
    } catch {
      fail(true)
    }
  }
  return (
    <div className="space-y-3 text-sm text-muted">
      {tag && signals[tag] && (
        <details>
          <summary className="cursor-pointer font-semibold text-accent-ink">Recognize the pattern</summary>
          <p className="mt-2">
            <strong>{tag}.</strong> {signals[tag]}
          </p>
        </details>
      )}
      <details
        onToggle={(e) => {
          if (e.currentTarget.open) void load()
        }}
      >
        <summary className="cursor-pointer font-semibold text-accent-ink">Compare solutions · Python</summary>
        {programs ? (
          <div className="mt-3 space-y-3">
            {programs.brute && (
              <details>
                <summary className="cursor-pointer">Brute force for small inputs</summary>
                <pre className="overflow-x-auto p-2 text-xs">{programs.brute}</pre>
              </details>
            )}
            {problem.hints.length > 0 && <Markdown text={problem.hints.join('\n\n')} />}
            <h3 className="font-semibold text-fg">
              Reference solution · {problem.complexity.time} time · {problem.complexity.space} space
            </h3>
            <pre className="overflow-x-auto rounded-lg bg-surface-2 p-3 text-xs text-fg">{programs.reference}</pre>
            <p>Follow-up practice · Which input would break a simpler approach? How would you adjust this solution if memory were limited?</p>
          </div>
        ) : (
          <p>{failed ? 'Could not load solutions. Reopen to retry.' : 'Loading solutions…'}</p>
        )}
      </details>
    </div>
  )
}
