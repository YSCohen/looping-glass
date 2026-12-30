import { bucketsView } from '../views/buckets.js';
import { traceView } from '../views/trace.js';

const java = `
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
`;
const pseudo = `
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
`;
const help = {
  'sort': 'Sorts whole numbers one digit at a time, starting with the last digit.',
  'sort.n': 'The number of keys.',
  'sort.R': 'The radix, or base. A decimal digit has 10 possible values.',
  'sort.buckets': 'One queue per digit value. Java needs the cast because it cannot create arrays of a generic type.',
  'sort.make': 'Set up every bucket.',
  'sort.empty': 'Each bucket starts empty.',
  'sort.divisor': 'The place value of the current digit: 1, then 10, then 100.',
  'pass': 'One pass per digit, from right to left.',
  'put.for': 'Go through the keys from left to right.',
  'put': 'Dividing drops the digits to the right, and % R keeps the last digit of what is left.',
  'out.i': 'The next position of a[] to fill.',
  'out.for': 'Go through the buckets from 0 to 9.',
  'out.while': 'Empty the bucket completely.',
  'out': 'First in, first out. Keys with the same digit keep the order they had, which is the order of the earlier passes.',
  'pass.next': 'Move on to the next digit to the left.',
  'sort.end': 'Every digit has been used, so the array is in ascending order.',
};

function run(keys, t) {
  const n = keys.length, d = String(Math.max(...keys)).length, a = keys.map((k, id) => ({ id, k })), boxes = [];
  const buckets = Array.from({ length: 10 }, (_, r) => ({ label: r, items: [] }));
  const digit = (x, p) => Math.floor(x / 10 ** p) % 10;
  const most = Math.max(...Array.from({ length: d }, (_, p) => Math.max(...buckets.map((_, r) => keys.filter(k => digit(k, p) === r).length))));
  const pad = k => String(k).padStart(d, '0'), place = p => ['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands'][p];
  let phase = '', bucket = -1, pass = null;
  const show = (row, label) => boxes.push({ row, lo: 0, hi: n - 1, label, versions: [{ step: t.steps.length, keys: a.map(x => pad(x.k)) }] });
  t.snapshot = ({ cur = [] } = {}) => ({
    a: [...a], n, phase, bucket, most, width: d, digit: pass, boxes, box: pass === null ? -1 : pass, now: t.steps.length,
    buckets: buckets.map(b => ({ ...b, items: [...b.items] })),
    cls: Object.fromEntries(keys.map((_, id) => [id, cur.includes(id) ? 'ex' : ''])),
  });
  t.stack.push({ fn: 'sort', vars: { d, n } });
  show(0, 'input');
  t.step('sort.R', `The longest key has ${d} digit${d > 1 ? 's' : ''}, so there will be ${d} pass${d > 1 ? 'es' : ''}. Shorter keys count as starting with zeros.`);
  for (let p = 0; p < d; p++) {
    pass = p;
    phase = `Pass ${p + 1}: ${place(p)}`;
    t.set({ pass: p, divisor: 10 ** p });
    for (let i = 0; i < n; i++) {
      const it = a[i], r = digit(it.k, p);
      a[i] = null;
      buckets[r].items.push(it);
      bucket = r;
      t.set({ i });
      t.step('put', `The ${place(p)} digit of ${pad(it.k)} is ${r}, so it goes into bucket ${r}.`, { cur: [it.id] });
    }
    let i = 0;
    for (let r = 0; r < 10; r++) while (buckets[r].items.length) {
      const it = buckets[r].items.shift();
      a[i] = it;
      bucket = r;
      t.set({ r, i: i + 1 });
      t.step('out', `Take ${pad(it.k)} from the bottom of bucket ${r} and put it at position ${i}.`, { cur: [it.id] });
      i++;
    }
    bucket = -1;
    t.set({ r: undefined, i: undefined });
    show(p + 1, `pass ${p + 1}`);
    t.step('pass.next', p + 1 < d ? `The keys are now in order by their last ${p ? `${p + 1} digits` : 'digit'}.` : 'All the digits have been used.');
  }
  pass = null;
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

const buckets = bucketsView(), passes = traceView();
export default {
  title: 'Radix sort',
  source: null, file: null,
  java, pseudo, help, run, parse,
  helpers: {},
  views: { Buckets: [buckets], 'After each pass': [passes] },
  legend: [['', 'key'], ['ex', 'moving']],
  input: { label: 'Numbers to sort', hint: '2 to 14 whole numbers of up to 6 digits, separated by spaces' },
  demos: [
    { name: 'Mostly the same first digit', text: '9043 9512 1077 9540 9013 9577 9042 5512' },
    { name: 'Different lengths', text: '170 45 75 90 802 24 2 66' },
    { name: 'Why passes must be stable', text: '47 42 17 12' },
    { name: 'Already sorted', text: '101 102 103 201 202 203 301' },
    { name: 'Random numbers', text: () => Array.from({ length: 12 }, () => Math.floor(Math.random() * 1000)).join(' ') },
  ],
  notes: {
    facts: [
      ['Time', 'O(d (n + R)) for n keys with d digits in base R. It is the same for every input of that size.'],
      ['Extra memory', 'O(n + R).'],
      ['Stable', 'Yes, because every pass is.'],
    ],
    watch: [
      'Going from the last digit to the first looks backward. It works because each pass keeps the order from the earlier passes whenever two digits are equal.',
      'After pass i, the keys are in order by their last i digits. The other view shows this.',
      'Each bucket holds one digit value, so nothing ever has to be sorted inside a bucket.',
      'A larger base means fewer passes but more buckets.',
    ],
  },
};
