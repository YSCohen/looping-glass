import { parseKeys, randomLetters } from '../keys.js';
import { assertHelp } from '../sorting.js';
import { partitionJava, partitionPseudo, partitionHelp, partitioner, views, legend } from '../partition.js';

const java = `
public static void sort(Comparable[] a) { //@main
    StdRandom.shuffle(a); //@main.shuffle
    sort(a, 0, a.length - 1); //@main.sort
    assert isSorted(a); //@main.end
}

// quicksort the subarray from a[lo] to a[hi]
private static void sort(Comparable[] a, int lo, int hi) { //@sort
    if (hi <= lo) return; //@sort.base
    int j = partition(a, lo, hi); //@sort.part
    sort(a, lo, j-1); //@sort.left
    sort(a, j+1, hi); //@sort.right
    assert isSorted(a, lo, hi); //@assert
}
${partitionJava}`;

const pseudo = `
sort(a): //@main
    shuffle a //@main.shuffle
    sort(a, 0, length of a - 1) //@main.sort
    done //@main.end

// quicksort the subarray from a[lo] to a[hi]
sort(a, lo, hi): //@sort
    if hi ≤ lo: stop //@sort.base
    j ← partition(a, lo, hi) //@sort.part
    sort(a, lo, j-1) //@sort.left
    sort(a, j+1, hi) //@sort.right
${partitionPseudo}`;

const help = {
  'main': 'Sorts the array in place.',
  'main.shuffle': 'A random order makes the slow case very unlikely. This page skips the shuffle, so that a run is the same every time.',
  'main.sort': 'Sort the whole array.',
  'main.end': 'The array is in ascending order.',
  'sort': 'Sorts `a[lo..hi]`.',
  'sort.base': 'A subarray with one key, or none, is already sorted.',
  'sort.part': 'Put one key in its final place, with smaller keys before it and larger keys after it.',
  'sort.left': 'Sort the keys before the pivot.',
  'sort.right': 'Sort the keys after the pivot.',
  ...assertHelp, ...partitionHelp,
};

function run(keys, t) {
  const n = keys.length, s = partitioner(keys, t), { a, K, p, range } = s;
  function sort(line, msg, lo, hi, row) {
    t.step(line, msg);
    if (lo > hi) return; // the message says that this call returns at once
    const outer = { ...p, box: s.box };
    t.count('calls to sort');
    t.call(null, { fn: 'sort', vars: { lo, hi } }, () => {
      Object.assign(p, { lo, hi, i: null, j: null });
      const box = s.box = s.show(null, { row, lo, hi, cls: Array(hi - lo + 1).fill('dim') });
      if (hi === lo) {
        p.fin.add(lo);
        s.show(box, { cls: ['done'] });
        t.step('sort.base', `${K(lo)} is one key, so it is in its final place.`);
        return;
      }
      const j = s.partition('sort.part', `Partition ${range(lo, hi)}.`, j => {
        s.show(box, { cls: a.slice(lo, hi + 1).map((_, q) => lo + q === j ? 'done' : lo + q < j ? 'L' : 'G') });
        t.set({ j });
        return `${K(j)} is in its final place, position ${j}. Smaller or equal keys are before it, and larger or equal keys are after it.`;
      });
      sort('sort.left', j === lo ? 'Nothing is before the pivot, so this call returns at once.' : `Sort the part before the pivot, ${range(lo, j - 1)}.`, lo, j - 1, row + 1);
      sort('sort.right', j === hi ? 'Nothing is after the pivot, so this call returns at once.' : `Sort the part after the pivot, ${range(j + 1, hi)}.`, j + 1, hi, row + 1);
    });
    Object.assign(p, { lo: outer.lo, hi: outer.hi, i: null, j: null });
    s.box = outer.box;
  }
  t.stack.push({ fn: 'sort', vars: { n } });
  t.step('main.shuffle', 'The real code shuffles the array here. This page keeps your order, so that a run is the same every time.');
  sort('main.sort', `Sort all ${n} keys.`, 0, n - 1, 0);
  t.step('main.end', `All ${n} keys are in ascending order.`);
}

export default {
  title: 'Quicksort',
  source: 'https://algs4.cs.princeton.edu/23quicksort/Quick.java.html',
  section: 'https://algs4.cs.princeton.edu/23quicksort/',
  file: '23quicksort/Quick.java',
  java, pseudo, help, run,
  helpers: { partition: true, less: false, exch: false },
  views, legend,
  parse: text => parseKeys(text, { max: 16 }),
  input: { label: 'Keys to sort', hint: '2 to 16 words or numbers, separated by spaces.' },
  demos: [
    { name: 'Textbook (already shuffled)', text: 'K R A T E L E P U I M Q C X O S' },
    { name: 'Already sorted (worst case)', text: 'A B C D E F G H I J' },
    { name: 'Reverse order', text: 'J I H G F E D C B A' },
    { name: 'All keys equal', text: 'A A A A A A A A' },
    { name: 'Only two different keys', text: 'B A B B A B A A B A' },
    { name: 'Up, then down', text: 'A B C D E F E D C B A' },
    { name: 'Even splits', text: 'H D B A C F E G L J I K N M O' },
    { name: 'Random letters', text: () => randomLetters(14) },
  ],
  notes: {
    about: 'Puts an array in order. It picks one key as the pivot, moves smaller keys to its left and larger keys to its right, and then sorts the two parts the same way.',
    facts: [
      ['Time', 'About 1.39 n lg n compares on average. O(n²) in the worst case, which the shuffle makes very unlikely.'],
      ['Extra memory', 'O(log n) on average, for the call stack.'],
      ['Stable', 'No. Partitioning moves keys over long distances.'],
    ],
    watch: [
      'After each partition, the pivot is in its final place and never moves again.',
      'Both scans stop at keys equal to the pivot. That looks wasteful, but it keeps the splits even when many keys are equal.',
      'If the pivot is always the smallest or largest key, each call removes only one key. A sorted array without a shuffle does exactly that.',
      'Mergesort splits first and does its work when it merges. Quicksort does its work first, so there is nothing left to do after the two parts are sorted. It needs no second array, but it is not stable.',
    ],
  },
};
