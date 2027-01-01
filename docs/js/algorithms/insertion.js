import { parseKeys, randomLetters } from '../keys.js';
import { sorter, sortViews, lessJava, exchJava, lessPseudo, exchPseudo, lessHelp, exchHelp, assertHelp } from '../sorting.js';

const linearJava = `
public static void sort(Comparable[] a) { //@sort
    int n = a.length; //@sort.n
    for (int i = 1; i < n; i++) { //@sort.for
        for (int j = i; j > 0 && less(a[j], a[j-1]); j--) { //@sort.inner
            exch(a, j, j-1); //@sort.exch
        }
        assert isSorted(a, 0, i+1); //@assert
    }
    assert isSorted(a); //@sort.end
}
${lessJava}${exchJava}`;

const linearPseudo = `
sort(a): //@sort
    n ← length of a //@sort.n
    for i from 1 to n - 1: //@sort.for
        for j from i down, while j > 0 and a[j] < a[j-1]: //@sort.inner
            exchange a[j] and a[j-1] //@sort.exch
    done //@sort.end
${lessPseudo}${exchPseudo}`;

const linearHelp = {
  'sort': 'Sorts the array in place.',
  'sort.n': 'The number of keys.',
  'sort.for': 'Everything before `i` is in order. Insert `a[i]` into it. A single key is already in order, so `i` starts at 1.',
  'sort.inner': 'Keep moving the key left while it is smaller than its neighbor. The check `j > 0` comes first, because position 0 has no neighbor on its left.',
  'sort.exch': 'Swap the key with its larger neighbor.',
  'sort.end': 'The array is in ascending order.',
  ...assertHelp, ...lessHelp, ...exchHelp,
};

const binaryJava = `
public static void sort(Comparable[] a) { //@bin
    int n = a.length; //@bin.n
    for (int i = 1; i < n; i++) { //@bin.for

        // binary search to determine index j at which to insert a[i]
        Comparable v = a[i]; //@bin.v
        int lo = 0, hi = i; //@bin.lohi
        while (lo < hi) { //@bin.while
            int mid = lo + (hi - lo) / 2; //@bin.mid
            if (less(v, a[mid])) hi = mid; //@bin.left
            else                 lo = mid + 1; //@bin.right
        }

        // insertion sort with "half exchanges"
        // (insert a[i] at index j and shift a[j], ..., a[i-1] to right)
        for (int j = i; j > lo; --j) //@bin.shift
            a[j] = a[j-1]; //@bin.move
        a[lo] = v; //@bin.put
    }
    assert isSorted(a); //@bin.end
}
${lessJava}`;

const binaryPseudo = `
sort(a): //@bin
    n ← length of a //@bin.n
    for i from 1 to n - 1: //@bin.for
        v ← a[i] //@bin.v
        lo ← 0, and hi ← i //@bin.lohi
        while lo < hi: //@bin.while
            mid ← halfway between lo and hi //@bin.mid
            if v < a[mid]: hi ← mid //@bin.left
            otherwise: lo ← mid + 1 //@bin.right
        for j from i down to lo + 1: //@bin.shift
            a[j] ← a[j-1] //@bin.move
        a[lo] ← v //@bin.put
    done //@bin.end
${lessPseudo}`;

const binaryHelp = {
  'bin': 'Sorts the array in place.',
  'bin.n': 'The number of keys.',
  'bin.for': 'Everything before `i` is in order. Insert `a[i]` into it. A single key is already in order, so `i` starts at 1.',
  'bin.v': 'Save the key, because the shifting will overwrite its place.',
  'bin.lohi': 'The place for `v` is somewhere from `lo` to `hi`.',
  'bin.while': 'Go on until only one place is left.',
  'bin.mid': 'Look at the key in the middle.',
  'bin.left': '`v` is smaller, so its place is at `mid` or before it.',
  'bin.right': '`v` is not smaller, so its place is after `mid`. For equal keys, this keeps their order.',
  'bin.shift': 'Go from right to left, so that nothing is overwritten too early.',
  'bin.move': 'Move the key one place to the right. That is half the work of an exchange.',
  'bin.put': 'Put the saved key into the gap.',
  'bin.end': 'The array is in ascending order.',
  ...lessHelp,
};

function run(keys, t, { binary } = {}) { (binary ? runBinary : runLinear)(keys, t); }

function runBinary(keys, t) {
  const n = keys.length;
  let upTo = 0, area = null; // area = [lo, hi], where v may still go
  const s = sorter(keys, t, i => i > upTo ? 'dim' : area && (i < area[0] || i >= area[1]) && i !== upTo ? 'dim' : ''), { a, K } = s;
  t.stack.push({ fn: 'sort', vars: { n } });
  s.show(null, { row: 0, lo: 0, hi: n - 1, label: 'input' });
  t.step('bin.n', `There are ${n} keys. The first one is in order by itself.`);
  for (let i = 1; i < n; i++) {
    const v = a[i], key = '`' + v.k + '`';
    let lo = 0, hi = i;
    upTo = i;
    area = [lo, hi];
    s.phase = `i = ${i}`;
    t.set({ i, v: v.k, lo, hi, mid: undefined, j: undefined });
    t.step('bin.v', `Insert ${key} among the ${i === 1 ? 'key' : `${i} keys`} to its left. First, find its place.`, { cmp: [i], ptr: { i } });
    while (lo < hi) {
      const mid = lo + (hi - lo >> 1), ptr = { i, lo, hi: hi === i ? null : hi, mid };
      t.set({ mid });
      const less = s.less('bin.mid', v, a[mid], { marks: { cmp: [i, mid], ptr }, enter: `The key in the middle is ${K(mid)}. Is ${key} smaller?` });
      if (less) hi = mid; else lo = mid + 1;
      area = [lo, hi];
      t.set({ lo, hi });
      t.step(less ? 'bin.left' : 'bin.right', less ? `${key} is smaller than ${K(mid)}, so its place is at position ${mid} or before it.` : `${key} is not smaller than ${K(mid)}, so its place is after position ${mid}.`, { cmp: [i, mid], ptr: { i, lo, mid } });
    }
    area = null;
    if (lo === i) t.step('bin.shift', `${key} belongs at position ${i}, where it already is.`, { cmp: [i], ptr: { i, lo } });
    for (let j = i; j > lo; j--) {
      a[j] = a[j - 1];
      t.count('keys moved');
      t.set({ j });
      t.step('bin.move', `${key} belongs at position ${lo}. Move ${K(j)} one place to the right.`, { ex: [j], ptr: { lo, j } });
    }
    a[lo] = v;
    if (lo < i) t.step('bin.put', `Put ${key} into the gap at position ${lo}.`, { ex: [lo], ptr: { lo } });
    s.box = s.show(null, { row: i, lo: 0, hi: n - 1, label: `i=${i}`, cls: a.map((_, q) => q === lo ? 'ex' : q > i ? 'dim' : '') });
  }
  t.set({ i: undefined, v: undefined, lo: undefined, hi: undefined, mid: undefined, j: undefined });
  s.phase = 'Sorted';
  t.step('bin.end', `All ${n} keys are in ascending order.`);
}

function runLinear(keys, t) {
  const n = keys.length;
  let upTo = 0;
  const s = sorter(keys, t, i => i <= upTo ? '' : 'dim'), { a, K } = s;
  t.stack.push({ fn: 'sort', vars: { n } });
  s.show(null, { row: 0, lo: 0, hi: n - 1, label: 'input' });
  t.step('sort.n', `There are ${n} keys. The first one is in order by itself.`);
  for (let i = 1; i < n; i++) {
    upTo = i;
    s.phase = `i = ${i}`;
    t.set({ i, j: undefined });
    const key = K(i);
    t.step('sort.for', `Insert ${key} among the ${i === 1 ? 'key' : `${i} keys`} to its left.`, { cmp: [i], ptr: { i } });
    let j = i;
    for (; ; j--) {
      t.set({ j });
      if (j === 0) { t.step('sort.inner', `${key} has reached the start of the array.`, { cmp: [0], ptr: { j } }); break; }
      const left = K(j - 1);
      if (!s.less('sort.inner', a[j], a[j - 1], {
        marks: { cmp: [j, j - 1], ptr: { j } },
        after: r => r ? `${key} is smaller than ${left}, so it has to move left.` : `${key} is not smaller than ${left}, so it stays at position ${j}.`,
      })) break;
      s.exch('sort.exch', j, j - 1, { after: () => `${key} moves to position ${j - 1}.` });
    }
    s.box = s.show(null, { row: i, lo: 0, hi: n - 1, label: `i=${i}`, cls: a.map((_, q) => q === j ? 'ex' : q > i ? 'dim' : '') });
  }
  s.phase = 'Sorted';
  t.step('sort.end', `All ${n} keys are in ascending order.`);
}

const file = o => `21elementary/${o?.binary ? 'Binary' : ''}Insertion.java`;

export default {
  title: 'Insertion sort',
  source: o => `https://algs4.cs.princeton.edu/${file(o)}.html`,
  section: 'https://algs4.cs.princeton.edu/21elementary/',
  file,
  java: o => o.binary ? binaryJava : linearJava, pseudo: o => o.binary ? binaryPseudo : linearPseudo, help: o => o.binary ? binaryHelp : linearHelp, run,
  options: [{ key: 'binary', label: 'Find the place', choices: [[false, 'One step at a time'], [true, 'By binary search']] }],
  helpers: { less: false, exch: false },
  views: sortViews,
  legend: [['', 'in order so far'], ['dim', 'not reached yet, or ruled out'], ['cmp', 'being compared'], ['ex', 'moving']],
  parse: text => parseKeys(text, { max: 16 }),
  input: { label: 'Keys to sort', hint: '2 to 16 words or numbers, separated by spaces.' },
  demos: [
    { name: 'Textbook', text: 'S O R T E X A M P L E' },
    { name: 'Numbers', text: '42 7 93 18 65 3 71 56 29 84' },
    { name: 'Already sorted (best case)', text: 'A B C D E F G H I J' },
    { name: 'Reverse order (worst case)', text: 'J I H G F E D C B A' },
    { name: 'Almost sorted', text: 'A B D C E F G I H J K L' },
    { name: 'Only the last key is out of place', text: 'B C D E F G H I J A' },
    { name: 'All keys equal', text: 'A A A A A A A A' },
    { name: 'With a binary search', text: 'S O R T E X A M P L E', opts: { binary: true } },
    { name: 'Random letters', text: () => randomLetters(12) },
  ],
  notes: {
    about: 'Puts an array in order, the way many people sort a hand of cards. It takes the keys one at a time and moves each one left until it fits among the ones before it.',
    facts: [
      ['Time', 'O(n²). About n²/4 compares on average, and n − 1 if the array is already sorted.'],
      ['Extra memory', 'O(1). It sorts in place.'],
      ['Stable', 'Yes. A key never moves past one equal to it.'],
    ],
    watch: [
      'Each exchange fixes exactly one pair of keys that is out of order. The number of exchanges is the number of such pairs.',
      'The keys on the left are in order, but not in their final places. A smaller key can still arrive.',
      'It is fast on tiny or almost sorted arrays. That is why other sorts switch to it for small subarrays.',
      'A binary search needs far fewer compares, only about n lg n in all. But the keys still have to be moved one by one, so it is still O(n²).',
      'Selection sort always does the same number of compares. Insertion sort stops early when a key is already in place, but it can need many more exchanges.',
    ],
  },
};
