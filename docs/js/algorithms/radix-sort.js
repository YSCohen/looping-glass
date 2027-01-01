import { digitBucketsView } from '../views/digit-buckets.js';
import { passesView } from '../views/passes.js';
import { stringsView } from '../views/strings.js';
import { tableView } from '../views/table.js';
import { starts } from '../starts.js';

const queues = {
  java: `
// sort a[] of whole numbers that have at most d digits
public static void sort(int[] a, int d) { //@sort
    int n = a.length; //@sort.n
    int R = 10;   // one bucket per digit //@sort.R
    Queue<Integer>[] buckets = (Queue<Integer>[]) new Queue[R]; //@sort.buckets
    for (int r = 0; r < R; r++) //@sort.make
        buckets[r] = new Queue<Integer>(); //@sort.empty

    int divisor = 1; //@sort.divisor
    for (int pass = 0; pass < d; pass++) { //@pass

        // put each key into the bucket for its digit
        for (int i = 0; i < n; i++) //@put.for
            buckets[(a[i] / divisor) % R].enqueue(a[i]); //@put

        // empty the buckets in order
        int i = 0; //@out.i
        for (int r = 0; r < R; r++) //@out.for
            while (!buckets[r].isEmpty()) //@out.while
                a[i++] = buckets[r].dequeue(); //@out

        divisor *= R; //@pass.next
    }
} //@sort.end
`,
  pseudo: `
sort(a, d): //@sort
    n ← length of a //@sort.n
    R ← 10 //@sort.R
    buckets ← new array of R //@sort.buckets
    for r from 0 to R - 1: //@sort.make
        buckets[r] ← empty queue //@sort.empty

    divisor ← 1 //@sort.divisor
    repeat d times: //@pass

        // put each key into the bucket for its digit
        for i from 0 to n - 1: //@put.for
            add a[i] to buckets[current digit of a[i]] //@put

        // empty the buckets in order
        i ← 0 //@out.i
        for r from 0 to R - 1: //@out.for
            while buckets[r] is not empty: //@out.while
                a[i] ← first key removed from buckets[r], i ← i + 1 //@out

        divisor ← divisor × R //@pass.next
    done //@sort.end
`,
  help: {
    'sort': 'Sorts whole numbers one digit at a time, starting with the last digit.',
    'sort.n': 'The number of keys.',
    'sort.R': 'The radix, or base. A decimal digit has 10 possible values.',
    'sort.buckets': 'One queue per digit value. Java needs the cast because it can\'t create arrays of a generic type.',
    'sort.make': 'Set up every bucket.',
    'sort.empty': 'Each bucket starts empty.',
    'sort.divisor': 'The place value of the current digit: 1, then 10, then 100.',
    'pass': 'One pass per digit, from right to left.',
    'put.for': 'Go through the keys from left to right.',
    'put': 'Dividing drops the digits to the right, and `% R` keeps the last digit of what is left.',
    'out.i': 'The next position of `a[]` to fill.',
    'out.for': 'Go through the buckets from 0 to 9.',
    'out.while': 'Empty the bucket completely.',
    'out': 'First in, first out. Keys with the same digit keep the order they had, which is the order of the earlier passes.',
    'pass.next': 'Move on to the next digit to the left.',
    'sort.end': 'Every digit has been used, so the array is in ascending order.',
  },
};

const counting = {
  java: `
// sort a[] of whole numbers that have at most d digits
public static void sort(int[] a, int d) { //@sort
    int n = a.length; //@sort.n
    int R = 10;   // one counter per digit //@sort.R
    int[] aux = new int[n]; //@sort.aux

    int divisor = 1; //@sort.divisor
    for (int pass = 0; pass < d; pass++) { //@pass

        // compute frequency counts
        int[] count = new int[R+1]; //@freq.new
        for (int i = 0; i < n; i++) //@freq.for
            count[(a[i] / divisor) % R + 1]++; //@freq

        // turn counts into starting positions
        for (int r = 0; r < R; r++) //@sum.for
            count[r+1] += count[r]; //@sum

        // move the keys
        for (int i = 0; i < n; i++) //@move.for
            aux[count[(a[i] / divisor) % R]++] = a[i]; //@move

        // copy back
        for (int i = 0; i < n; i++) //@copy.for
            a[i] = aux[i]; //@copy

        divisor *= R; //@pass.next
    }
} //@sort.end
`,
  pseudo: `
sort(a, d): //@sort
    n ← length of a //@sort.n
    R ← 10 //@sort.R
    aux ← new array of n //@sort.aux

    divisor ← 1 //@sort.divisor
    repeat d times: //@pass

        // compute frequency counts
        count ← new array of R + 1 zeros //@freq.new
        for i from 0 to n - 1: //@freq.for
            add 1 to count[current digit of a[i], plus 1] //@freq

        // turn counts into starting positions
        for r from 0 to R - 1: //@sum.for
            count[r+1] ← count[r+1] + count[r] //@sum

        // move the keys
        for i from 0 to n - 1: //@move.for
            r ← current digit of a[i]; aux[count[r]] ← a[i]; add 1 to count[r] //@move

        // copy back
        for i from 0 to n - 1: //@copy.for
            a[i] ← aux[i] //@copy

        divisor ← divisor × R //@pass.next
    done //@sort.end
`,
  help: {
    'sort': 'Sorts whole numbers one digit at a time, starting with the last digit.',
    'sort.n': 'The number of keys.',
    'sort.R': 'The radix, or base. A decimal digit has 10 possible values.',
    'sort.aux': 'Key-indexed counting needs a second array. It is created once and reused in every pass.',
    'sort.divisor': 'The place value of the current digit: 1, then 10, then 100.',
    'pass': 'One pass per digit, from right to left.',
    'freq.new': 'One counter per digit value, plus one extra at the start.',
    'freq.for': 'Look at the current digit of every key.',
    'freq': 'Dividing drops the digits to the right, and `% R` keeps the last digit of what is left. Count digit `r` in slot `r+1`, not in slot `r`. The shift makes the next step come out right.',
    'sum.for': 'Go through the counters from left to right.',
    'sum': 'Running totals. Afterward, `count[r]` is the number of keys whose digit is smaller than `r`, which is where the first `r` belongs.',
    'move.for': 'Go through the keys from top to bottom. This order is what makes the pass stable.',
    'move': '`count[r]` is the next free position for a key with digit `r`. Use it, then move it on by one.',
    'copy.for': 'Every position of `a[]` is overwritten.',
    'copy': 'The keys are now in order by all the digits used so far.',
    'pass.next': 'Move on to the next digit to the left.',
    'sort.end': 'Every digit has been used, so the array is in ascending order.',
  },
};

function run(keys, t, { version }) {
  const n = keys.length, w = String(Math.max(...keys)).length, a = keys.map((k, id) => ({ id, k })), aux = Array(n).fill(null), moved = new Set();
  const digit = (x, p) => Math.floor(x / 10 ** p) % 10, pad = k => String(k).padStart(w, '0'), text = x => x && { id: x.id, k: pad(x.k) };
  const place = p => ['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands'][p], counted = version === 'counting';
  const buckets = Array.from({ length: 10 }, () => []);
  const most = Math.max(...Array.from({ length: w }, (_, p) => Math.max(...buckets.map((_, r) => keys.filter(k => digit(k, p) === r).length))));
  const passes = [];
  let phase = '', bucket = -1, d = -1, count = Array(11).fill(0), placed = false; // d: position of the current digit, from the left
  const show = label => passes.push({ label, d: label === 'input' ? -1 : d, keys: a.map(x => pad(x.k)) });
  t.snapshot = ({ cur = [], to = [], id, c = -1, ptr = {} } = {}) => ({
    a: [...a], phase, passes: [...passes], len: w, total: w + 1,
    rows: { a: a.map(text), d, lo: 0, hi: n - 1, len: w, ptr, cls: a.map((_, i) => (moved.has(i) ? 'U' : 'E') + (cur.includes(i) ? ' cur' : '')) },
    boxes: counted ? null : { rows: buckets.map(b => b.map(text)), d, len: w, most, row: bucket, cur: id },
    aux: counted ? {
      a: aux.map(text), d, lo: 0, hi: n - 1, len: w, cls: aux.map((_, i) => 'E' + (to.includes(i) ? ' cur' : '')),
      ptr: placed ? starts([...new Set(a.map(x => digit(x.k, w - 1 - d)))].sort((x, y) => x - y).map(r => [r, count[r]]), ' →') : {},
    } : null,
    table: counted ? { cols: count.map((_, r) => r === 10 ? 'end' : r), rows: [{ name: 'count[]', cells: [...count], cls: count.map((_, r) => r === c ? 'ex' : '') }] } : null,
  });

  function queuePass(p) {
    for (let i = 0; i < n; i++) {
      const it = a[i], r = digit(it.k, p);
      buckets[r].push(it);
      bucket = r;
      t.set({ i });
      t.step('put', `The ${place(p)} digit of ${pad(it.k)} is ${r}, so it goes into bucket ${r}.`, { cur: [i], ptr: { i }, id: it.id });
      moved.add(i);
    }
    let i = 0;
    for (let r = 0; r < 10; r++) while (buckets[r].length) {
      const it = buckets[r].shift();
      a[i] = it;
      moved.delete(i);
      bucket = r;
      t.set({ r, i: i + 1 });
      t.step('out', `Take ${pad(it.k)} from the front of bucket ${r} and put it at position ${i}.`, { cur: [i] });
      i++;
    }
    bucket = -1;
  }

  function countingPass(p) {
    count = Array(11).fill(0);
    t.step('freq.new', `Sort by the ${place(p)} digit. All the counters start at 0.`);
    for (let i = 0; i < n; i++) {
      const r = digit(a[i].k, p);
      count[r + 1]++;
      t.set({ i });
      t.step('freq', `The ${place(p)} digit of ${pad(a[i].k)} is ${r}, so add 1 to \`count[${r} + 1]\`.`, { cur: [i], ptr: { i }, c: r + 1 });
    }
    for (let r = 0; r < 10; r++) count[r + 1] += count[r];
    placed = true;
    t.set({ i: undefined });
    const used = [...new Set(a.map(x => digit(x.k, p)))].sort((x, y) => x - y);
    t.step('sum', `Add up the counters, so that \`count[r]\` is where the first key with digit r goes. ${used[0]} starts at 0${used.length > 1 ? `, and ${used[1]} at ${count[used[1]]}` : ''}.`);
    for (let i = 0; i < n; i++) {
      const r = digit(a[i].k, p), to = count[r]++;
      aux[to] = a[i];
      t.set({ i });
      t.step('move', `The next free position for digit ${r} is ${to}. Move ${pad(a[i].k)} there, and add 1 to \`count[${r}]\`.`, { cur: [i], ptr: { i }, to: [to], c: r });
      moved.add(i);
    }
    for (let i = 0; i < n; i++) a[i] = aux[i];
    moved.clear();
    placed = false;
    t.set({ i: undefined });
    t.step('copy', 'Copy everything back.');
    aux.fill(null);
  }

  t.stack.push({ fn: 'sort', vars: { d: w, n } });
  show('input');
  t.step('sort.R', `The longest key has ${w} digit${w > 1 ? 's' : ''}, so there will be ${w} pass${w > 1 ? 'es' : ''}. Shorter keys count as starting with zeros.`);
  for (let p = 0; p < w; p++) {
    d = w - 1 - p;
    phase = `Pass ${p + 1}: ${place(p)}`;
    t.set({ pass: p, divisor: 10 ** p });
    (counted ? countingPass : queuePass)(p);
    t.set({ r: undefined, i: undefined });
    show(`pass ${p + 1}`);
    t.step('pass.next', p + 1 < w ? `The keys are now in order by their last ${p ? `${p + 1} digits` : 'digit'}.` : 'All the digits have been used.');
  }
  d = -1;
  phase = 'Sorted';
  t.step('sort.end', `All ${n} keys are in ascending order.`);
}

function parse(text) {
  const w = text.trim().split(/[\s,]+/).filter(Boolean), bad = w.find(x => !/^\d+$/.test(x));
  if (bad) throw Error(`"${bad}" is not a whole number.`);
  if (w.length < 2 || w.length > 14) throw Error('Enter 2 to 14 whole numbers, separated by spaces.');
  if (w.some(x => +x > 999999)) throw Error('Use numbers of at most 6 digits.');
  return w.map(Number);
}

const a = stringsView({ name: 'a[]', from: s => s.rows }), aux = stringsView({ name: 'aux[]', from: s => s.aux });
const of = o => o.version === 'counting' ? counting : queues;
export default {
  title: 'Radix sort',
  source: null, file: null,
  java: o => of(o).java, pseudo: o => of(o).pseudo, help: o => of(o).help, run, parse,
  options: [{ key: 'version', label: 'Version', choices: [['buckets', 'Buckets'], ['counting', 'Key-indexed counting']] }],
  helpers: {},
  sideBySide: true,
  views: { Sort: [a, aux, digitBucketsView(), tableView()], 'After each pass': [passesView()] },
  legend: [['', 'key'], ['U', 'already moved'], ['cmp', 'current']],
  input: { label: 'Numbers to sort', hint: '2 to 14 whole numbers of up to 6 digits, separated by spaces.' },
  demos: [
    { name: 'Mostly the same first digit', text: '9043 9512 1077 9540 9013 9577 9042 5512' },
    { name: 'Different lengths', text: '170 45 75 90 802 24 2 66' },
    { name: 'Why passes must be stable', text: '47 42 17 12' },
    { name: 'Already sorted', text: '101 102 103 201 202 203 301' },
    { name: 'Random numbers', text: () => Array.from({ length: 12 }, () => Math.floor(Math.random() * 1000)).join(' ') },
  ],
  notes: {
    about: 'Puts numbers in order without comparing them. It sorts them by their last digit, then by the one before it, and so on up to the first.',
    facts: [
      ['Time', 'O(d (n + R)) for n keys with d digits in base R. It is the same for every input of that size.'],
      ['Extra memory', 'O(n + R).'],
      ['Stable', 'Yes, because every pass is.'],
    ],
    watch: [
      'Going from the last digit to the first looks backward. It works because each pass keeps the order from the earlier passes whenever two digits are equal.',
      'After pass `i`, the keys are in order by their last `i` digits. The other view shows this.',
      'Both versions make the same passes. Key-indexed counting works out in advance where each bucket would start, so all of them fit in one array, `aux[]`. The digits beside it are the counters, and each one points to where the next key with that digit goes.',
      'Each bucket holds one digit value, so nothing ever has to be sorted inside a bucket.',
      'A larger base means fewer passes but more buckets.',
      'Counting sort does it all in one pass, but needs a counter for every possible value. Radix sort needs only one for each possible digit, and makes several passes. LSD string sort is the same idea for strings.',
    ],
  },
};
