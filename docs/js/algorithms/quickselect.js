import { parseKeys, randomLetters } from '../keys.js';
import { partitionJava, partitionPseudo, partitionHelp, partitioner, array, legend } from '../partition.js';
import { trace } from '../sorting.js';

const java = `
public static Comparable select(Comparable[] a, int k) { //@sel
    if (k < 0 || k >= a.length) { //@sel.check
        throw new IllegalArgumentException("invalid rank " + k + " for array length " + a.length); //@sel.throw
    }
    StdRandom.shuffle(a); //@sel.shuffle
    int lo = 0, hi = a.length - 1; //@sel.lohi
    while (hi > lo) { //@sel.while
        int i = partition(a, lo, hi); //@sel.part
        if      (i > k) hi = i - 1; //@sel.left
        else if (i < k) lo = i + 1; //@sel.right
        else return a[i]; //@sel.found
    }
    return a[lo]; //@sel.last
}
${partitionJava}`;

const pseudo = `
select(a, k): //@sel
    if k is not a position in a: error //@sel.check
    shuffle a //@sel.shuffle
    lo ← 0, hi ← length of a - 1 //@sel.lohi
    while hi > lo: //@sel.while
        i ← partition(a, lo, hi) //@sel.part
        if i > k: hi ← i - 1 //@sel.left
        else if i < k: lo ← i + 1 //@sel.right
        else: return a[i] //@sel.found
    return a[lo] //@sel.last
${partitionPseudo}`;

const help = {
  'sel': 'Returns the key of rank `k`, which is the key that would be at position `k` if the array were sorted. Rank 0 is the smallest.',
  'sel.check': '`k` has to be a position in the array.',
  'sel.throw': 'Report the mistake.',
  'sel.shuffle': 'A random order makes the slow case very unlikely. This page skips the shuffle, so that a run is the same every time.',
  'sel.lohi': 'The key of rank `k` is somewhere in `a[lo..hi]`. At first, that is the whole array.',
  'sel.while': 'Stop when only one key is left.',
  'sel.part': 'Put one key in its final place, position `i`.',
  'sel.left': 'The answer is before the pivot, so forget the rest.',
  'sel.right': 'The answer is after the pivot, so forget the rest.',
  'sel.found': 'The pivot landed exactly at position `k`, so it is the answer.',
  'sel.last': 'One key is left, and it is at position `k`.',
  ...partitionHelp,
};

function run(keys, t, { k }) {
  const n = keys.length, s = partitioner(keys, t), { a, K, p, range } = s;
  let answer = null, row = 0;
  const marks = t.snapshot;
  t.snapshot = (m = {}) => ({ ...marks({ ...m, ptr: { k, ...m.ptr } }), answer });
  t.stack.push({ fn: 'select', vars: { k } });
  s.show(null, { row, lo: 0, hi: n - 1, label: 'input' });
  t.step('sel.shuffle', 'The real code shuffles the array here. This page keeps your order, so that a run is the same every time.');
  t.set({ lo: 0, hi: n - 1 });
  t.step('sel.lohi', `Find the key of rank ${k}, which has ${k} key${k === 1 ? '' : 's'} before it in sorted order. It can be anywhere.`);
  while (p.hi > p.lo) {
    const { lo, hi } = p;
    s.phase = `${hi - lo + 1} keys left`;
    t.set({ i: undefined });
    const i = s.partition('sel.part', `Partition ${range(lo, hi)}.`, i => {
      s.box = s.show(null, { row: ++row, lo, hi, cls: a.slice(lo, hi + 1).map((_, q) => lo + q === i ? 'done' : lo + q < i ? 'L' : 'G') });
      t.set({ i });
      return `The pivot ${K(i)} is in its final place, position ${i}.`;
    });
    if (i > k) {
      p.hi = i - 1;
      t.set({ hi: p.hi });
      t.step('sel.left', `${i} is more than ${k}, so the answer is before the pivot. Keep only ${range(p.lo, p.hi)}.`);
    } else if (i < k) {
      p.lo = i + 1;
      t.set({ lo: p.lo });
      t.step('sel.right', `${i} is less than ${k}, so the answer is after the pivot. Keep only ${range(p.lo, p.hi)}.`);
    } else {
      answer = a[i].k;
      s.phase = 'Found';
      t.step('sel.found', `The pivot is exactly at position ${k}, so the answer is ${K(i)}.`, { ex: [i] });
      return;
    }
  }
  answer = a[p.lo].k;
  s.phase = 'Found';
  t.step('sel.last', `Only one key is left, so the answer is ${K(p.lo)}.`, { ex: [p.lo] });
}

export default {
  title: 'Quick-select',
  source: 'https://algs4.cs.princeton.edu/23quicksort/Quick.java.html',
  section: 'https://algs4.cs.princeton.edu/23quicksort/',
  file: '23quicksort/Quick.java',
  java, pseudo, help, run,
  options: [{ key: 'k', label: 'Rank k', choices: keys => keys.map((_, k) => [k, String(k)]) }],
  helpers: { partition: true, less: false, exch: false },
  views: { Both: [array, trace], Array: [array], Trace: [trace] },
  legend,
  parse: text => parseKeys(text, { max: 16 }),
  input: { label: 'Keys to choose from', hint: '2 to 16 words or numbers, separated by spaces. Pick the rank at the top of the page.' },
  demos: [
    { name: 'Median of the quicksort example', text: 'K R A T E L E P U I M Q C X O S', opts: { k: 8 } },
    { name: 'Found on the first try', text: 'E B A D C H G F', opts: { k: 4 } },
    { name: 'Smallest key', text: '42 7 93 18 65 3 71 56 29 84', opts: { k: 0 } },
    { name: 'Largest of a sorted array (worst case)', text: 'A B C D E F G H I J', opts: { k: 9 } },
    { name: 'Many equal keys', text: 'C A B C C A C B C C', opts: { k: 5 } },
    { name: 'Random letters', text: () => randomLetters(15), opts: { k: 7 } },
  ],
  notes: {
    about: 'Finds the key that would be at position `k` if the array were sorted, such as the median, without sorting the whole array.',
    facts: [
      ['Time', 'O(n) on average. O(n²) in the worst case, which the shuffle makes very unlikely.'],
      ['Extra memory', 'O(1). It works in place, with no recursion.'],
    ],
    watch: [
      'It uses the same partition as quicksort, but then continues in only one of the two parts.',
      'The parts shrink by about half on average. n + n/2 + n/4 and so on adds up to about 2n.',
      'The array is not sorted at the end. Only the positions around `k` are known to be right.',
    ],
  },
};
