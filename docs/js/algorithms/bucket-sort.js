import { exchJava, exchHelp } from '../sorting.js';
import { arrayView } from '../views/array.js';
import { bucketsView } from '../views/buckets.js';
import { tableView } from '../views/table.js';
import { starts } from '../starts.js';

const lists = {
  java: `
// sort a[] of keys between 0 and k-1, using m buckets
public static void sort(int[] a, int k, int m) { //@sort
    int n = a.length; //@sort.n
    List<Integer>[] buckets = (List<Integer>[]) new List[m]; //@sort.buckets
    for (int b = 0; b < m; b++) //@sort.make
        buckets[b] = new ArrayList<Integer>(); //@sort.empty

    // put each key into its bucket
    for (int i = 0; i < n; i++) //@put.for
        buckets[a[i] * m / k].add(a[i]); //@put

    // sort each bucket and copy it back
    int i = 0; //@out.i
    for (int b = 0; b < m; b++) { //@out.for
        insertion(buckets[b]); //@out.sort
        for (int x : buckets[b]) //@out.inner
            a[i++] = x; //@out
    }
} //@sort.end

// insertion sort
private static void insertion(List<Integer> list) { //@ins
    for (int i = 1; i < list.size(); i++) //@ins.for
        for (int j = i; j > 0 && list.get(j) < list.get(j-1); j--) //@ins.inner
            Collections.swap(list, j, j-1); //@ins.swap
}
`,
  pseudo: `
sort(a, k, m): //@sort
    n ← length of a //@sort.n
    buckets ← new array of m //@sort.buckets
    for b from 0 to m - 1: //@sort.make
        buckets[b] ← empty list //@sort.empty

    // put each key into its bucket
    for i from 0 to n - 1: //@put.for
        add a[i] to the end of buckets[a[i] × m / k, rounded down] //@put

    // sort each bucket and copy it back
    i ← 0 //@out.i
    for b from 0 to m - 1: //@out.for
        insertion(buckets[b]) //@out.sort
        for each x in buckets[b]: //@out.inner
            a[i] ← x, i ← i + 1 //@out
    done //@sort.end

insertion(list): //@ins
    for i from 1 to the end of list: //@ins.for
        for j from i down, while j > 0 and list[j] < list[j-1]: //@ins.inner
            exchange list[j] and list[j-1] //@ins.swap
`,
  help: {
    'sort': 'Sorts whole numbers from 0 to `k-1` by first splitting them into `m` ranges.',
    'sort.n': 'The number of keys.',
    'sort.buckets': 'One list per bucket. Java needs the cast because it can\'t create arrays of a generic type.',
    'sort.make': 'Set up every bucket.',
    'sort.empty': 'Each bucket starts empty.',
    'put.for': 'Look at every key once.',
    'put': '`a[i] / k` says how far along the range the key is, and multiplying by `m` turns that into a bucket. The multiplication comes first because integer division drops the fraction. Adding at the end keeps equal keys in order.',
    'out.i': 'The next position of `a[]` to fill.',
    'out.for': 'Go through the buckets from the lowest range to the highest.',
    'out.sort': 'Different keys can share a bucket, so each bucket has to be sorted.',
    'out.inner': 'Take the keys in order.',
    'out': 'Everything in this bucket is smaller than everything in the next one, so the buckets just follow each other.',
    'sort.end': 'The array is in ascending order.',
    'ins': 'Insertion sort works well here, because buckets are usually tiny.',
    'ins.for': 'Everything before `i` is in order. Insert the next key into it.',
    'ins.inner': 'Move the key toward the front while it is smaller than the one before it.',
    'ins.swap': 'Swap the two keys.',
  },
};

const counting = {
  java: `
// sort a[] of keys between 0 and k-1, using m buckets
public static void sort(int[] a, int k, int m) { //@sort
    int n = a.length; //@sort.n
    int[] count = new int[m+1]; //@sort.count
    int[] aux = new int[n]; //@sort.aux

    // count the keys in each bucket
    for (int i = 0; i < n; i++) //@freq.for
        count[a[i] * m / k + 1]++; //@freq

    // turn counts into starting positions
    for (int b = 0; b < m; b++) //@sum.for
        count[b+1] += count[b]; //@sum

    // move each key into its bucket
    for (int i = 0; i < n; i++) //@move.for
        aux[count[a[i] * m / k]++] = a[i]; //@move

    // copy back
    for (int i = 0; i < n; i++) //@copy.for
        a[i] = aux[i]; //@copy

    // sort each bucket, which now ends before count[b]
    int lo = 0; //@sub.lo
    for (int b = 0; b < m; b++) { //@sub.for
        insertion(a, lo, count[b]); //@sub.sort
        lo = count[b]; //@sub.next
    }
} //@sort.end

// insertion sort from a[lo] to a[hi-1]
private static void insertion(int[] a, int lo, int hi) { //@ins
    for (int i = lo + 1; i < hi; i++) //@ins.for
        for (int j = i; j > lo && a[j] < a[j-1]; j--) //@ins.inner
            exch(a, j, j-1); //@ins.swap
}
${exchJava.replace('Object[] a', 'int[] a').replace('Object swap', 'int swap')}`,
  pseudo: `
sort(a, k, m): //@sort
    n ← length of a //@sort.n
    count ← new array of m + 1 zeros //@sort.count
    aux ← new array of n //@sort.aux

    // count the keys in each bucket
    for i from 0 to n - 1: //@freq.for
        add 1 to count[bucket of a[i], plus 1] //@freq

    // turn counts into starting positions
    for b from 0 to m - 1: //@sum.for
        count[b+1] ← count[b+1] + count[b] //@sum

    // move each key into its bucket
    for i from 0 to n - 1: //@move.for
        b ← bucket of a[i]; aux[count[b]] ← a[i]; add 1 to count[b] //@move

    // copy back
    for i from 0 to n - 1: //@copy.for
        a[i] ← aux[i] //@copy

    // sort each bucket, which now ends before count[b]
    lo ← 0 //@sub.lo
    for b from 0 to m - 1: //@sub.for
        insertion(a, lo, count[b]) //@sub.sort
        lo ← count[b] //@sub.next
    done //@sort.end

// insertion sort from a[lo] to a[hi-1]
insertion(a, lo, hi): //@ins
    for i from lo + 1 to hi - 1: //@ins.for
        for j from i down, while j > lo and a[j] < a[j-1]: //@ins.inner
            exchange a[j] and a[j-1] //@ins.swap
`,
  help: {
    'sort': 'Sorts whole numbers from 0 to `k-1` by first splitting them into `m` ranges.',
    'sort.n': 'The number of keys.',
    'sort.count': 'One counter per bucket, plus one extra at the start.',
    'sort.aux': 'All the buckets share this one array, one after the other.',
    'freq.for': 'Look at every key once.',
    'freq': '`a[i] * m / k` is the bucket of the key. Count bucket `b` in slot `b+1`, not in slot `b`. The shift makes the next step come out right.',
    'sum.for': 'Go through the counters from left to right.',
    'sum': 'Running totals. Afterward, `count[b]` is the number of keys in the buckets before `b`, which is where bucket `b` starts.',
    'move.for': 'Go through the keys from left to right. This order keeps equal keys in order.',
    'move': '`count[b]` is the next free position in bucket `b`. Use it, then move it on by one.',
    'copy.for': 'Every position of `a[]` is overwritten.',
    'copy': 'The buckets are now in the right order, but the keys inside them are not.',
    'sub.lo': 'The first bucket starts at position 0.',
    'sub.for': 'Go through the buckets from the lowest range to the highest.',
    'sub.sort': 'Different keys can share a bucket, so each bucket has to be sorted. `count[b]` started at the beginning of bucket `b` and moved on once for every key, so now it is just past the end.',
    'sub.next': 'The next bucket starts where this one ends.',
    'sort.end': 'The array is in ascending order.',
    'ins': 'Insertion sort works well here, because buckets are usually tiny. Position `hi` is not part of the bucket.',
    'ins.for': 'Everything in the bucket before `i` is in order. Insert the next key into it.',
    'ins.inner': 'Move the key toward the front of the bucket while it is smaller than the one before it.',
    'ins.swap': 'Exchange the two keys.',
    ...exchHelp,
  },
};

function run(input, t, { m, version }) {
  (version === 'counting' ? runCounting : runLists)(input, t, m);
}

function runCounting({ k, keys }, t, m) {
  const n = keys.length, home = x => Math.floor(x * m / k), a = keys.map((x, id) => ({ id, k: x }));
  const aux = Array(n).fill(null), count = Array(m + 1).fill(0), used = [...new Set(keys.map(home))].sort((x, y) => x - y), moved = new Set();
  let phase = '', placed = false, fin = 0, end = n; // a[fin..end-1] is the part in use
  // The counters of the buckets in use, as pointers above aux[]. One of them can lead just past the end.
  const next = past => placed ? starts(used.filter(b => count[b] === n === past).map(b => [b, count[b]]), '↓') : {};
  t.snapshot = ({ cur = [], cmp = [], ptr = {}, c = [], cc = [], at = [] } = {}) => ({
    a: [...a], phase,
    rows: { a: [...a], ptr, cls: a.map((_, i) => cur.includes(i) ? 'ex' : (i < fin ? 'done' : moved.has(i) || i >= end ? 'dim' : '') + (cmp.includes(i) ? ' cmp' : '')) },
    table: {
      cols: count.map((_, b) => b === m ? 'end' : b),
      rows: [{ name: 'count[]', cells: [...count], cls: count.map((_, b) => c.includes(b) ? 'ex' : cc.includes(b) ? 'cmp' : '') }],
    },
    aux: { a: [...aux], ptr: next(false), end: Object.keys(next(true))[0], cls: aux.map((_, i) => at.includes(i) ? 'ex' : '') },
  });
  t.stack.push({ fn: 'sort', vars: { k, m, n } });
  t.step('sort.count', `Keys are between 0 and ${k - 1}. ${m === 1 ? 'The only bucket covers that range.' : `${m} buckets divide up that range.`} Create ${m + 1} counters.`);
  phase = 'Count';
  for (let i = 0; i < n; i++) {
    const x = a[i].k, b = home(x);
    count[b + 1]++;
    t.set({ i });
    t.step('freq', `\`${x} * ${m} / ${k}\` is ${b}${x * m % k ? ' after rounding down' : ''}, so ${x} belongs in bucket ${b}. Add 1 to \`count[${b} + 1]\`.`, { cur: [i], ptr: { i }, c: [b + 1] });
  }
  t.set({ i: undefined });
  phase = 'Add up';
  for (let b = 0; b < m; b++) {
    const was = count[b + 1];
    count[b + 1] += count[b];
    placed = b === m - 1;
    t.set({ b });
    t.step('sum', `\`count[${b + 1}]\` becomes \`${was} + ${count[b]} = ${count[b + 1]}\`. ${b + 1 < m ? `Bucket ${b + 1} starts at position ${count[b + 1]}.` : 'That is the total number of keys.'}`, { c: [b + 1], cc: [b] });
  }
  t.set({ b: undefined });
  phase = 'Move';
  for (let i = 0; i < n; i++) {
    const b = home(a[i].k), to = count[b]++;
    aux[to] = a[i];
    t.set({ i });
    t.step('move', `The next free position in bucket ${b} is ${to}. Move ${a[i].k} there, and add 1 to \`count[${b}]\`.`, { cur: [i], ptr: { i }, c: [b], at: [to] });
    moved.add(i);
  }
  moved.clear();
  for (let i = 0; i < n; i++) a[i] = aux[i];
  phase = 'Copy back';
  t.set({ i: undefined });
  t.step('copy', 'Copy all the keys back into `a[]`. Every counter is now just past the end of its bucket.');
  placed = false;
  let lo = 0;
  for (let b = 0; b < m; b++) {
    const hi = count[b], size = hi - lo, from = lo;
    phase = `Bucket ${b}`;
    end = hi;
    t.set({ lo, b });
    if (!size) { t.step('sub.for', `Bucket ${b} is empty.`, { cc: [b] }); continue; }
    t.call('sub.sort', {
      helper: 'insertion', fn: 'insertion', vars: { lo, hi }, always: true, marks: { cc: [b] },
      enter: size > 1 ? `Bucket ${b} ends before position \`count[${b}]\`, which is ${hi}. Sort \`a[${lo}..${hi - 1}]\`.` : undefined,
      after: () => {
        fin = hi;
        return [size > 1 ? `Bucket ${b} is in order: ${a.slice(from, hi).map(x => x.k).join(', ')}.` : `Bucket ${b} has only one key, so there is nothing to sort.`, { cc: [b] }];
      },
    }, () => {
      for (let i = from + 1; i < hi; i++) {
        t.set({ i });
        for (let j = i; ; j--) {
          t.set({ j });
          if (j === from) { t.step('ins.inner', `${a[j].k} has reached the front of the bucket.`, { cmp: [j], ptr: { j } }); break; }
          const [x, y] = [a[j], a[j - 1]];
          t.count('compares');
          t.step('ins.inner', x.k < y.k ? `${x.k} is smaller than ${y.k}, so it has to move left.` : `${x.k} is not smaller than ${y.k}, so it stays.`, { cmp: [j, j - 1], ptr: { j } });
          if (!(x.k < y.k)) break;
          [a[j], a[j - 1]] = [y, x];
          t.step('ins.swap', `Exchange ${x.k} and ${y.k}.`, { cur: [j, j - 1], ptr: { j } });
        }
      }
    });
    lo = hi;
  }
  phase = 'Sorted';
  t.step('sort.end', `All ${n} keys are in ascending order.`);
}

function runLists({ k, keys }, t, m) {
  const n = keys.length, home = x => Math.floor(x * m / k), first = b => Math.ceil(b * k / m);
  const a = keys.map((x, id) => ({ id, k: x })), last = b => first(b + 1) - 1;
  const range = b => last(b) < first(b) ? '' : last(b) === first(b) ? String(first(b)) : `${first(b)}–${last(b)}`;
  const buckets = Array.from({ length: m }, (_, b) => ({ label: range(b), items: [] }));
  const most = Math.max(...buckets.map((_, b) => keys.filter(x => home(x) === b).length));
  let phase = '', bucket = -1;
  const fin = new Set();
  t.snapshot = ({ cur = [], cmp = [] } = {}) => ({
    a: [...a], phase, bucket, most, buckets: buckets.map(b => ({ ...b, items: [...b.items] })),
    cls: Object.fromEntries(keys.map((_, id) => [id, cur.includes(id) ? 'ex' : (fin.has(id) ? 'done' : '') + (cmp.includes(id) ? ' cmp' : '')])),
  });
  t.stack.push({ fn: 'sort', vars: { k, m, n } });
  t.step('sort.buckets', `Keys are between 0 and ${k - 1}. The ${m === 1 ? 'only bucket covers' : `${m} buckets divide up`} that range.`);
  phase = 'Fill the buckets';
  for (let i = 0; i < n; i++) {
    const it = a[i], b = home(it.k);
    a[i] = null;
    buckets[b].items.push(it);
    bucket = b;
    t.set({ i });
    t.step('put', `\`${it.k} * ${m} / ${k}\` is ${b}${it.k * m % k ? ' after rounding down' : ''}, so ${it.k} goes into bucket ${b}, for ${range(b)}.`, { cur: [it.id] });
  }
  t.set({ i: 0 });
  let i = 0;
  for (let b = 0; b < m; b++) {
    const list = buckets[b].items;
    bucket = b;
    phase = `Bucket ${b}`;
    t.set({ b });
    if (!list.length) { t.step('out.for', `Bucket ${b} is empty.`); continue; }
    t.call('out.sort', {
      helper: 'insertion', fn: 'insertion', vars: {}, always: true,
      enter: list.length > 1 ? `Sort the ${list.length} keys in bucket ${b}.` : undefined,
      after: () => [list.length > 1 ? `Bucket ${b} is in order: ${list.map(x => x.k).join(', ')} from the bottom up.` : `Bucket ${b} has only one key, so there is nothing to sort.`, {}],
    }, () => {
      for (let q = 1; q < list.length; q++) {
        t.set({ i: q });
        for (let j = q; ; j--) {
          t.set({ j });
          if (j === 0) { t.step('ins.inner', `${list[0].k} has reached the bottom of the bucket.`, { cmp: [list[0].id] }); break; }
          const [x, y] = [list[j], list[j - 1]];
          t.count('compares');
          t.step('ins.inner', x.k < y.k ? `${x.k} is smaller than ${y.k}, so it has to move down.` : `${x.k} is not smaller than ${y.k}, so it stays.`, { cmp: [x.id, y.id] });
          if (!(x.k < y.k)) break;
          [list[j], list[j - 1]] = [y, x];
          t.step('ins.swap', `Swap ${x.k} and ${y.k}.`, { cur: [x.id, y.id] });
        }
      }
    });
    while (list.length) {
      const it = list.shift();
      a[i] = it;
      fin.add(it.id);
      t.set({ i: i + 1 });
      t.step('out', `Copy ${it.k} to position ${i}.`, { cur: [it.id] });
      i++;
    }
  }
  bucket = -1;
  phase = 'Sorted';
  t.step('sort.end', `All ${n} keys are in ascending order.`);
}

function parse(text) {
  const w = text.trim().split(/[\s,]+/).filter(Boolean), bad = w.find(x => !/^\d+$/.test(x));
  if (bad) throw Error(`"${bad}" is not a whole number.`);
  const [k, ...keys] = w.map(Number);
  if (keys.length < 2) throw Error('Enter k first, and then at least 2 keys.');
  if (keys.length > 16) throw Error('Use at most 16 keys, so that the picture stays readable.');
  if (k > 10000) throw Error('Use a k of 10000 or less.');
  const out = keys.find(x => x >= k);
  if (out != null) throw Error(`${out} is too big. Keys have to be smaller than k, which is ${k}.`);
  return { k, keys };
}

const a = arrayView({ name: 'a[]', above: i => i, from: s => s.rows }), aux = arrayView({ name: 'aux[]', above: i => i, from: s => s.aux });
const of = o => o.version === 'counting' ? counting : lists;
export default {
  title: 'Bucket sort',
  source: null, file: null,
  java: o => of(o).java, pseudo: o => of(o).pseudo, help: o => of(o).help, run, parse,
  options: [{ key: 'version', label: 'Version', choices: [['lists', 'Lists'], ['counting', 'Key-indexed counting']] }, { key: 'm', label: 'Buckets', choices: [10, 5, 3, 1].map(m => [m, String(m)]) }],
  helpers: { insertion: true },
  views: { Buckets: [a, tableView(), aux, bucketsView()] },
  legend: [['', 'key'], ['ex', 'moving'], ['cmp', 'being compared'], ['dim', 'not in use'], ['done', 'final place']],
  input: { label: 'k, then the keys to sort', hint: 'First k, the size of the range. Then 2 to 16 whole numbers from 0 to k − 1, separated by spaces.' },
  demos: [
    { name: 'Uneven buckets', text: '50  31 8 33 12 47 30 9 34 2', opts: { m: 10 } },
    { name: 'All in one bucket (worst case)', text: '1000  742 715 790 703 768 721', opts: { m: 10 } },
    { name: 'One value per bucket', text: '10  7 3 9 3 0 7 5 1 3 8', opts: { m: 10 } },
    { name: 'Evenly spread', text: '100  42 7 93 18 65 31 71 56 29 84', opts: { m: 10 } },
    { name: 'Random keys', text: () => ['100 ', ...Array.from({ length: 14 }, () => Math.floor(Math.random() * 100))].join(' '), opts: { m: 10 } },
  ],
  notes: {
    about: 'Puts numbers in order. It divides the range of values into equal parts, puts each number into the bucket for its part, sorts each bucket, and then joins them.',
    facts: [
      ['Time', 'O(n + m) on average, if the keys are spread evenly and there are about as many buckets as keys. O(n²) if they all share a bucket, because of insertion sort.'],
      ['Extra memory', 'O(n + m).'],
      ['Stable', 'Yes, because keys are added at the end of a bucket and insertion sort is stable.'],
    ],
    watch: [
      'Keys arrive in a bucket in input order, not in sorted order. That is why the buckets have to be sorted.',
      'When all the keys land in one bucket, the buckets did nothing, and insertion sort does all the work.',
      'With one bucket per possible value, the keys in a bucket are all equal. So the buckets come out sorted, and the result is counting sort.',
      'Both versions fill the same buckets. Key-indexed counting works out in advance where each bucket starts, so all of them fit in one array, `aux[]`. The numbers above it are the counters, and each one points to where the next key of that bucket goes. At the end, each one is just past its bucket.',
      'Radix sort also uses buckets, but goes by one digit at a time and never sorts inside a bucket. Bucket sort makes one pass, and is fast only when the numbers are spread out evenly.',
    ],
  },
};
