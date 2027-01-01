import { parseKeys, compare } from '../keys.js';
import { sorter, sortViews, exchJava, exchPseudo, exchHelp, assertHelp } from '../sorting.js';

const java = `
public static void sort(Comparable[] a) { //@main
    StdRandom.shuffle(a); //@main.shuffle
    sort(a, 0, a.length - 1); //@main.sort
    assert isSorted(a); //@main.end
}

// quicksort the subarray a[lo .. hi] using 3-way partitioning
private static void sort(Comparable[] a, int lo, int hi) { //@sort
    if (hi <= lo) return; //@sort.base
    int lt = lo, gt = hi; //@sort.ltgt
    Comparable v = a[lo]; //@sort.v
    int i = lo + 1; //@sort.i
    while (i <= gt) { //@sort.while
        int cmp = a[i].compareTo(v); //@sort.cmp
        if      (cmp < 0) exch(a, lt++, i++); //@sort.less
        else if (cmp > 0) exch(a, i, gt--); //@sort.greater
        else              i++; //@sort.equal
    }

    // a[lo..lt-1] < v = a[lt..gt] < a[gt+1..hi].
    sort(a, lo, lt-1); //@sort.left
    sort(a, gt+1, hi); //@sort.right
    assert isSorted(a, lo, hi); //@assert
}
${exchJava}`;

const pseudo = `
sort(a): //@main
    shuffle a //@main.shuffle
    sort(a, 0, length of a - 1) //@main.sort
    done //@main.end

// quicksort a[lo..hi] using 3-way partitioning
sort(a, lo, hi): //@sort
    if hi ≤ lo: stop //@sort.base
    lt ← lo, gt ← hi //@sort.ltgt
    v ← a[lo] //@sort.v
    i ← lo + 1 //@sort.i
    while i ≤ gt: //@sort.while
        compare a[i] with v //@sort.cmp
        if less: exchange a[lt] and a[i], lt ← lt + 1, i ← i + 1 //@sort.less
        else if greater: exchange a[i] and a[gt], gt ← gt - 1 //@sort.greater
        else: i ← i + 1 //@sort.equal

    // a[lo..lt-1] < v = a[lt..gt] < a[gt+1..hi]
    sort(a, lo, lt-1) //@sort.left
    sort(a, gt+1, hi) //@sort.right
${exchPseudo}`;

const help = {
  'main': 'Sorts the array in place.',
  'main.shuffle': 'A random order makes the slow case very unlikely. This page skips the shuffle, so that a run is the same every time.',
  'main.sort': 'Sort the whole array.',
  'main.end': 'The array is in ascending order.',
  'sort': 'Sorts `a[lo..hi]`.',
  'sort.base': 'A subarray with one key, or none, is already sorted.',
  'sort.ltgt': 'Everything before `lt` will be less than the pivot, and everything after `gt` will be greater.',
  'sort.v': 'The pivot is the first key.',
  'sort.i': '`a[lo]` is the pivot itself, so start with the next key.',
  'sort.while': 'Keys from `i` to `gt` have not been examined yet.',
  'sort.cmp': 'One call to `compareTo` gives all three answers: negative for less, zero for equal, positive for greater.',
  'sort.less': 'Swap it into the red part. The key that comes back equals the pivot and was already examined, so `i` can move on.',
  'sort.greater': 'Swap it into the blue part. The key that comes back has not been examined, so `i` stays.',
  'sort.equal': 'It is already in the right part.',
  'sort.left': 'Sort the keys less than the pivot.',
  'sort.right': 'Sort the keys greater than the pivot. The ones equal to it are finished.',
  ...assertHelp, ...exchHelp,
};

function run(keys, t) {
  const n = keys.length, fin = new Set();
  let now = { lo: 0, hi: n - 1 };
  const s = sorter(keys, t, k => fin.has(k) ? 'done' : k < now.lo || k > now.hi ? 'out'
    : now.lt == null ? 'U' : k < now.lt ? 'L' : k > now.gt ? 'G' : k < now.i ? '' : 'U'), { a, K, range } = s;
  const marks = t.snapshot;
  t.snapshot = (m = {}) => marks({ ptr: now.lt == null ? {} : { lt: now.lt, i: now.i, gt: now.gt }, ...m });

  function sort(line, msg, lo, hi, row) {
    t.step(line, msg);
    if (lo > hi) return; // the message says that this call returns at once
    const outer = now, outerBox = s.box;
    t.count('calls to sort');
    t.call(null, { fn: 'sort', vars: { lo, hi } }, () => {
      now = { lo, hi };
      const box = s.box = s.show(null, { row, lo, hi, cls: Array(hi - lo + 1).fill('dim') });
      if (lo === hi) {
        fin.add(lo);
        s.show(box, { cls: ['done'] });
        t.step('sort.base', `${K(lo)} is one key, so it is in its final place.`);
        return;
      }
      let lt = lo, gt = hi, i = lo + 1;
      const v = a[lo].k, V = K(lo);
      const sync = () => { Object.assign(now, { lt, i, gt }); t.set({ lt, i, gt }); };
      t.set({ v });
      sync();
      t.step('sort.v', `The pivot is ${V}, the first key.`, { cmp: [lo] });
      while (i <= gt) {
        const c = compare(a[i].k, v), x = K(i);
        t.set({ cmp: c });
        t.count('compares');
        t.step('sort.cmp', `${x} is ${c < 0 ? 'less than' : c > 0 ? 'greater than' : 'equal to'} the pivot, ${V}.`, { cmp: [i] });
        if (c < 0) {
          s.exch('sort.less', lt, i, { after: () => { lt++; i++; sync(); return `${x} goes into the red part. Both \`lt\` and \`i\` advance.`; } });
        } else if (c > 0) {
          const same = i === gt;
          s.exch('sort.greater', i, gt, { after: () => { gt--; sync(); return same ? `${x} was already at \`gt\`, so it stays put and turns blue.` : `${x} goes into the blue part. \`i\` stays, to examine the key that came back.`; } });
        } else { i++; sync(); t.step('sort.equal', `${x} is equal, so it stays in the white part. \`i\` advances.`, { cmp: [i - 1] }); }
        t.set({ cmp: undefined });
      }
      for (let k = lt; k <= gt; k++) fin.add(k);
      s.show(box, { cls: a.slice(lo, hi + 1).map((_, q) => lo + q < lt ? 'L' : lo + q > gt ? 'G' : 'done') });
      t.step('sort.while', `\`i\` has passed \`gt\`. ${lt === gt ? `${V} is` : `All ${gt - lt + 1} keys equal to ${V} are`} in ${lt === gt ? 'its' : 'their'} final place${lt === gt ? '' : 's'}.`);
      const mine = now;
      sort('sort.left', lt === lo ? `Nothing is less than ${V}, so this call returns at once.` : `Sort the red part, ${range(lo, lt - 1)}.`, lo, lt - 1, row + 1);
      now = mine;
      sort('sort.right', gt === hi ? `Nothing is greater than ${V}, so this call returns at once.` : `Sort the blue part, ${range(gt + 1, hi)}.`, gt + 1, hi, row + 1);
    });
    now = outer;
    s.box = outerBox;
  }

  t.stack.push({ fn: 'sort', vars: { n } });
  t.step('main.shuffle', 'The real code shuffles the array here. This page keeps your order, so that a run is the same every time.');
  sort('main.sort', `Sort all ${n} keys.`, 0, n - 1, 0);
  t.step('main.end', `All ${n} keys are in ascending order.`);
}

const colors = () => Array.from({ length: 14 }, () => 'RWB'[Math.floor(Math.random() * 3)]).join(' ');

export default {
  title: '3-way quicksort',
  source: 'https://algs4.cs.princeton.edu/23quicksort/Quick3way.java.html',
  section: 'https://algs4.cs.princeton.edu/23quicksort/',
  file: '23quicksort/Quick3way.java',
  java, pseudo, help, run,
  helpers: { exch: false },
  views: { Both: sortViews.Both, Array: sortViews.Array, Tree: sortViews.Trace },
  legend: [['L', 'less'], ['', 'equal'], ['G', 'greater'], ['U', 'not examined'], ['cmp', 'being compared'], ['done', 'final place']],
  parse: text => parseKeys(text),
  input: { label: 'Keys to sort', hint: '2 to 20 words or numbers, separated by spaces.' },
  demos: [
    { name: 'Textbook (Dutch flag)', text: 'R B W W R W B R R W B R' },
    { name: 'Many copies of the pivot', text: 'M T C M X M A S M M F M W' },
    { name: 'All keys equal', text: 'A A A A A A A A A A' },
    { name: 'No equal keys', text: 'K R A T E L P U I M Q C X O S' },
    { name: 'Already sorted (bad pivots)', text: 'A B C D E F G H I J' },
    { name: 'Random colors', text: colors },
  ],
  notes: {
    about: 'Puts an array in order, and is especially fast when many keys are equal. It works like quicksort, but splits the array into three parts: smaller than the pivot, equal to it, and larger.',
    facts: [
      ['Time', 'O(n) when there are only a few different keys. Otherwise the same as quicksort: O(n log n) on average, O(n²) in the worst case.'],
      ['Extra memory', 'O(log n) on average, for the call stack.'],
      ['Stable', 'No. Exchanges can reorder equal keys.'],
    ],
    watch: [
      'Every key equal to the pivot is finished after one partition. With all keys equal, a single pass sorts the array.',
      '`i` does not move after a swap into blue, because the key that came back has not been examined.',
      'With no equal keys, it does more exchanges than ordinary quicksort.',
    ],
  },
};
