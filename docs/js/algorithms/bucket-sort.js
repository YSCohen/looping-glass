import { bucketsView } from '../views/buckets.js';

const java = `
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
`;
const pseudo = `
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
`;
const help = {
  'sort': 'Sorts whole numbers from 0 to k-1 by first splitting them into m ranges.',
  'sort.n': 'The number of keys.',
  'sort.buckets': 'One list per bucket. Java needs the cast because it cannot create arrays of a generic type.',
  'sort.make': 'Set up every bucket.',
  'sort.empty': 'Each bucket starts empty.',
  'put.for': 'Look at every key once.',
  'put': 'a[i] / k says how far along the range the key is, and multiplying by m turns that into a bucket. The multiplication comes first because integer division drops the fraction. Adding at the end keeps equal keys in order.',
  'out.i': 'The next position of a[] to fill.',
  'out.for': 'Go through the buckets from the lowest range to the highest.',
  'out.sort': 'Different keys can share a bucket, so each bucket has to be sorted.',
  'out.inner': 'Take the keys in order.',
  'out': 'Everything in this bucket is smaller than everything in the next one, so the buckets just follow each other.',
  'sort.end': 'The array is in ascending order.',
  'ins': 'Insertion sort works well here, because buckets are usually tiny.',
  'ins.for': 'Everything before i is in order. Insert the next key into it.',
  'ins.inner': 'Move the key toward the front while it is smaller than the one before it.',
  'ins.swap': 'Swap the two keys.',
};

function run({ k, keys }, t, { m }) {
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
  if (keys.length > 16) throw Error('Use at most 16 keys, so the picture stays readable.');
  if (k > 10000) throw Error('Use a k of 10000 or less.');
  const out = keys.find(x => x >= k);
  if (out != null) throw Error(`${out} is too big. Keys have to be smaller than k, which is ${k}.`);
  return { k, keys };
}

const view = bucketsView();
export default {
  title: 'Bucket sort',
  source: null, file: null,
  java, pseudo, help, run, parse,
  options: [{ key: 'm', label: 'Buckets', choices: [10, 5, 3, 1].map(m => [m, String(m)]) }],
  helpers: { insertion: true },
  views: { Buckets: [view] },
  legend: [['', 'key'], ['ex', 'moving'], ['cmp', 'being compared'], ['done', 'final place']],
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
      'With one bucket per possible value, the keys in a bucket are all equal. That is counting sort with lists in place of counters.',
      'Radix sort also uses buckets, but goes by one digit at a time and never sorts inside a bucket. Bucket sort makes one pass, and is fast only when the numbers are spread out evenly.',
    ],
  },
};
