// Match specific problems, never entire topics. The order doubles as a study sequence.
// The first set covers common building blocks, then combinations and design trade-offs.
const patterns: [string, string][] = [
  ['Complement lookup', 'two-sum|two-sum-iv-input-is-a-bst'],
  ['Character frequency', 'group-anagrams|valid-anagram|first-unique-character-in-a-string'],
  ['Running minimum', 'best-time-to-buy-and-sell-stock'],
  ['Best subarray ending here', 'maximum-subarray|maximum-sum-circular-subarray'],
  ['Prefix sums and a frequency map', 'subarray-sum-equals-k|binary-subarrays-with-sum|subarray-sums-divisible-by-k'],
  [
    'Sliding window',
    'longest-substring-without-repeating-characters|max-consecutive-ones-iii|minimum-window-substring|longest-repeating-character-replacement|fruit-into-baskets',
  ],
  ['Inward two pointers', 'trapping-rain-water|container-with-most-water'],
  ['Sort and merge intervals', 'merge-intervals|insert-interval|interval-list-intersections'],
  ['Concurrent intervals', 'meeting-rooms-ii|minimum-number-of-platforms|required-platforms|car-pooling'],
  ['Binary search on a rotated array', 'search-in-rotated-sorted-array|find-minimum-in-rotated-sorted-array|search-in-rotated-sorted-array-ii'],
  [
    'Binary search on the answer',
    'koko-eating-bananas|magnetic-force-between-two-balls|capacity-to-ship-packages-within-d-days|split-array-largest-sum|aggressive-cows|allocate-minimum-number-of-pages',
  ],
  ['Stack matching', 'valid-parentheses|minimum-add-to-make-parentheses-valid|minimum-remove-to-make-valid-parentheses'],
  ['Monotonic stack', 'daily-temperatures|next-greater-element-i|next-greater-element-ii|online-stock-span|largest-rectangle-in-histogram'],
  ['Fast and slow pointers', 'linked-list-cycle|linked-list-cycle-ii|find-the-duplicate-number|middle-of-the-linked-list'],
  ['Reverse links in place', 'reverse-linked-list|reverse-linked-list-ii|reverse-nodes-in-k-group|palindrome-linked-list'],
  [
    'Top K with a heap',
    'kth-largest-element-in-an-array|top-k-frequent-elements|top-k-frequent-words|k-closest-points-to-origin|kth-largest-element-in-a-stream',
  ],
  ['Balance two heaps', 'find-median-from-data-stream|sliding-window-median'],
  ['Tree recursion', 'lowest-common-ancestor-of-a-binary-tree|lowest-common-ancestor-of-a-binary-search-tree'],
  ['Postorder path lengths', 'binary-tree-maximum-path-sum|diameter-of-binary-tree|maximum-depth-of-binary-tree|balanced-binary-tree'],
  [
    'Level-order traversal',
    'binary-tree-zigzag-level-order-traversal|binary-tree-level-order-traversal|binary-tree-right-side-view|average-of-levels-in-binary-tree',
  ],
  ['Flood fill', 'number-of-islands|max-area-of-island|flood-fill|surrounded-regions|number-of-enclaves|number-of-closed-islands'],
  ['Multi-source BFS', 'rotting-oranges|01-matrix|walls-and-gates|as-far-from-land-as-possible'],
  ['Topological sort', 'course-schedule|course-schedule-ii|alien-dictionary|course-schedule-iv'],
  ['Backtracking with pruning', 'word-search|word-search-ii|n-queens|sudoku-solver'],
  ['Take or skip DP', 'house-robber|house-robber-ii|delete-and-earn'],
  ['Unbounded knapsack', 'coin-change|coin-change-ii|perfect-squares'],
  ['Grid DP', 'unique-paths-ii|unique-paths|minimum-path-sum'],
  ['Subsequence DP', 'longest-common-subsequence|longest-palindromic-subsequence|delete-operation-for-two-strings'],
  ['Greedy reachability', 'jump-game|jump-game-ii'],
  ['Cache eviction', 'lru-cache|lfu-cache'],
]

const prompts: [string, string, string][] = [
  ['System Design', 'Traffic control', 'Design a Rate Limiter|Design Rate Limiter|Rate Limiter'],
  ['System Design', 'Short keys and redirects', 'Design a URL Shortener|URL Shortener|Design TinyURL'],
  ['System Design', 'Asynchronous delivery', 'Design a Notification System|Design a Notification Service|Notification System|Stock Price Alert System'],
  ['System Design', 'Concurrent reservations', 'Design BookMyShow|Design a Movie Ticket Booking System|Design a Ticket Booking System'],
  ['System Design', 'Feed fan-out', 'Design Twitter|Design a News Feed'],
  ['System Design', 'Real-time messaging', 'Design a Chat Application|Design WhatsApp|Design a Chat System'],
  ['LLD', 'Resource allocation', 'Design a Parking Lot|Parking Lot|Parking Lot Design'],
  ['LLD', 'Request scheduling', 'Design an Elevator System|Design an Elevator|Elevator Design'],
  ['LLD', 'State transitions', 'Design a Vending Machine|Vending Machine'],
  ['LLD', 'Expense tracking', 'Design Splitwise|Design an Expense Sharing App'],
  ['CS Fundamentals', 'Object-oriented design', 'Four Pillars of OOP|OOP Concepts|Pillars of OOP'],
  [
    'CS Fundamentals',
    'Method dispatch',
    'Overloading vs Overriding|Compile vs Runtime Polymorphism|Compile-Time vs Runtime Polymorphism|Method Overloading vs Overriding',
  ],
  ['CS Fundamentals', 'Abstraction', 'Abstract Class vs Interface|Interface vs Abstract Class'],
  ['CS Fundamentals', 'Request lifecycle', 'What Happens When You Type a URL|What Happens When You Type google.com|What Happens When You Enter a URL'],
  ['CS Fundamentals', 'Transaction guarantees', 'Explain ACID Properties|ACID Properties|ACID Properties in DBMS'],
  ['CS Fundamentals', 'Database selection', 'SQL vs NoSQL|SQL vs NoSQL Databases'],
  ['CS Fundamentals', 'Deadlock avoidance', "Deadlock and Banker's Algorithm|Deadlock"],
  [
    'SQL',
    'Rank distinct salaries',
    'nth-highest-salary|second-highest-salary|Third Highest Salary|Fifth Highest Salary|Second Highest Salary Without LIMIT|Second Largest Salary|Nth Highest Salary Query|Second and Nth Highest Salary',
  ],
  ['SQL', 'Joining tables', 'Types of Joins and Self Join|Types of SQL Joins|Types of Joins|SQL Joins'],
  ['SQL', 'Group maximum', 'department-highest-salary|Max Salary per Department (Join)'],
  [
    'Project',
    'Project walkthrough',
    'Explain Your Projects|Explain Your Major and Minor Projects|Project Deep Dive|Project Deep Dive and What-Ifs|Explain Final Year Project|Project and GitHub Deep Dive|Deep Dive on Resume Projects',
  ],
  ['Project', 'Ownership', 'Project Contribution and Problem|Your Role in a Group Project'],
  ['Project', 'Architecture choices', 'Draw and Scale Your Project Architecture|Project Architecture Deep Dive'],
  ['Behavioral', 'Self-assessment', 'Strengths and Weaknesses|Your Strengths and Weaknesses'],
  ['Behavioral', 'Role fit', 'Why Should We Hire You|Why Should We Select You'],
  ['Behavioral', 'Learning from mistakes', 'A Failure and What You Learned|Tell Me About a Failure'],
  ['Behavioral', 'Career goals', 'Where Do You See Yourself in Five Years|Where Do You See Yourself in 5 Years'],
  [
    'Behavioral',
    'Work preferences',
    'Relocation, Shifts and Weekend Work|Relocation and Shift Flexibility|Relocation, Night Shifts and Bond|Relocation, Night Shifts, Weekends|Relocation, Shifts and Bond',
  ],
  ['Puzzles', 'Water jug puzzle', 'Measure 4 Litres With 3L and 5L Jugs|Measure 4 Litres with Buckets'],
]

export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const lookup = new Map<string, { name: string; order: number }>()
const catalog: typeof prompts = [...patterns.map(([name, ids]): [string, string, string] => ['DSA', name, ids]), ...prompts]
catalog.forEach(([category, name, ids], order) => {
  for (const id of ids.split('|')) lookup.set(category + ':' + norm(id), { name, order })
})

export function patternFor(category: string, id: string) {
  return lookup.get(category + ':' + norm(id))
}
