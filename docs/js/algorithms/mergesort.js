import { parseKeys, randomLetters } from '../keys.js';
import { arrayView } from '../views/array.js';
import { sorter, array, trace, lessJava, lessPseudo, lessHelp, assertHelp } from '../sorting.js';

const topDown = `
public static void sort(Comparable[] a) { //@main
    Comparable[] aux = new Comparable[a.length]; //@main.aux
    sort(a, aux, 0, a.length-1); //@main.sort
    assert isSorted(a); //@main.end
}

// mergesort a[lo..hi] using auxiliary array aux[lo..hi]
private static void sort(Comparable[] a, Comparable[] aux, int lo, int hi) { //@sort
    if (hi <= lo) return; //@sort.base
    int mid = lo + (hi - lo) / 2; //@sort.mid
    sort(a, aux, lo, mid); //@sort.left
    sort(a, aux, mid + 1, hi); //@sort.right
    merge(a, aux, lo, mid, hi); //@sort.merge
}
`;
const bottomUp = `
public static void sort(Comparable[] a) { //@main
    int n = a.length; //@main.n
    Comparable[] aux = new Comparable[n]; //@main.aux
    for (int len = 1; len < n; len *= 2) { //@main.len
        for (int lo = 0; lo < n-len; lo += len+len) { //@main.lo
            int mid  = lo+len-1; //@main.mid
            int hi = Math.min(lo+len+len-1, n-1); //@main.hi
            merge(a, aux, lo, mid, hi); //@main.merge
        }
    }
    assert isSorted(a); //@main.end
}
`;
const merge = bu => `
private static void merge(Comparable[] a, Comparable[] aux, int lo, int mid, int hi) { //@merge
${bu ? '' : `    // precondition: a[lo .. mid] and a[mid+1 .. hi] are sorted subarrays
    assert isSorted(a, lo, mid); //@assert
    assert isSorted(a, mid+1, hi); //@assert
`}
    // copy to aux[]
    for (int k = lo; k <= hi; k++) { //@merge.copy
        aux[k] = a[k]; //@merge.aux
    }

    // merge back to a[]
    int i = lo, j = mid+1; //@merge.ij
    for (int k = lo; k <= hi; k++) { //@merge.for
        if      (i > mid)              a[k] = aux[j++];${bu ? '  // this copying is unnecessary' : ''} //@merge.leftOut
        else if (j > hi)               a[k] = aux[i++]; //@merge.rightOut
        else if (less(aux[j], aux[i])) a[k] = aux[j++]; //@merge.right
        else                           a[k] = aux[i++]; //@merge.left
    }
${bu ? '\n' : `
    // postcondition: a[lo .. hi] is sorted
    assert isSorted(a, lo, hi); //@assert
`}}
`;

const topDownPseudo = `
sort(a): //@main
    aux ← new array as long as a //@main.aux
    sort(a, aux, 0, length of a - 1) //@main.sort
    done //@main.end

// mergesort a[lo..hi] using auxiliary array aux[lo..hi]
sort(a, aux, lo, hi): //@sort
    if hi ≤ lo: stop //@sort.base
    mid ← midpoint of lo and hi, rounded down //@sort.mid
    sort(a, aux, lo, mid) //@sort.left
    sort(a, aux, mid + 1, hi) //@sort.right
    merge(a, aux, lo, mid, hi) //@sort.merge
`;
const bottomUpPseudo = `
sort(a): //@main
    n ← length of a //@main.n
    aux ← new array of n //@main.aux
    for len = 1, 2, 4, ... while len < n: //@main.len
        for lo from 0, while lo < n - len, in steps of 2 len: //@main.lo
            mid ← lo + len - 1 //@main.mid
            hi ← smaller of lo + 2 len - 1 and n - 1 //@main.hi
            merge(a, aux, lo, mid, hi) //@main.merge
    done //@main.end
`;
const mergePseudo = `
merge(a, aux, lo, mid, hi): //@merge
    // copy to aux
    for k from lo to hi: //@merge.copy
        aux[k] ← a[k] //@merge.aux

    // merge back to a
    i ← lo, j ← mid + 1 //@merge.ij
    for k from lo to hi: //@merge.for
        if i > mid: a[k] ← aux[j], j ← j + 1 //@merge.leftOut
        else if j > hi: a[k] ← aux[i], i ← i + 1 //@merge.rightOut
        else if aux[j] < aux[i]: a[k] ← aux[j], j ← j + 1 //@merge.right
        else: a[k] ← aux[i], i ← i + 1 //@merge.left
`;

const help = bu => ({
  'main': 'Sorts the array.',
  'main.aux': 'Merging needs a second array of the same length. It is created once and reused by every merge.',
  'main.end': 'The array is in ascending order.',
  ...(bu ? {
    'main.n': 'The number of keys.',
    'main.len': '`len` is the length of the sorted pieces to merge. It doubles after each pass over the array.',
    'main.lo': '`lo` is the start of a pair of pieces. The loop stops when no second piece is left to merge with.',
    'main.mid': 'The first piece is `a[lo..mid]`.',
    'main.hi': 'The second piece is `a[mid+1..hi]`. The last one can be shorter than `len`.',
    'main.merge': 'Merge the two pieces into one that is twice as long.',
  } : {
    'main.sort': 'Sort the whole array.',
    'sort': 'Sorts `a[lo..hi]`.',
    'sort.base': 'One key is already sorted.',
    'sort.mid': 'Split the subarray in the middle. Writing it this way avoids overflow for huge arrays.',
    'sort.left': 'Sort the left half.',
    'sort.right': 'Sort the right half.',
    'sort.merge': 'Both halves are sorted. Merge them into one sorted subarray.',
    ...assertHelp,
  }),
  'merge': 'Combines two sorted pieces, `a[lo..mid]` and `a[mid+1..hi]`, into one.',
  'merge.copy': 'Copy both pieces, because `a[]` is about to be overwritten.',
  'merge.aux': 'Copy one key.',
  'merge.ij': '`i` is the next key of the left piece, and `j` is the next key of the right piece.',
  'merge.for': 'Fill `a[]` from left to right.',
  'merge.leftOut': 'The left piece is used up, so take the next key of the right piece.',
  'merge.rightOut': 'The right piece is used up, so take the next key of the left piece.',
  'merge.right': 'The right key is strictly smaller, so take it.',
  'merge.left': 'Otherwise take the left key. That includes ties, which is what makes the sort stable.',
  ...lessHelp,
});

function run(keys, t, { bottomUp: bu }) {
  const n = keys.length, aux = Array(n).fill(null), used = new Set();
  let lo = 0, hi = n - 1, k = 0, merging = false;
  const s = sorter(keys, t, i => i < lo || i > hi ? 'dim' : ''), { a, K, range } = s;
  t.snapshot = (m = {}) => ({
    ...s.marks({ ...m, ptr: { ...(merging && k <= hi ? { k } : {}), ...m.ptr } }),
    aux: { a: [...aux], ptr: m.auxPtr ?? {}, cls: aux.map((_, i) => used.has(i) ? 'dim' : m.auxCmp?.includes(i) ? 'cmp' : '') },
  });
  const X = i => '`' + aux[i].k + '`';

  const doMerge = (line, l, mid, h) => {
    [lo, hi] = [l, h];
    t.call(line, {
      helper: 'merge', fn: 'merge', vars: { lo, mid, hi },
      enter: `Merge ${range(lo, mid)} with ${range(mid + 1, hi)}.`,
      after: () => [`Merged ${range(l, mid)} with ${range(mid + 1, h)}. ${range(l, h)} is now in order.`, {}],
    }, () => {
      used.clear();
      aux.fill(null);
      for (let q = lo; q <= hi; q++) aux[q] = a[q];
      let i = lo, j = mid + 1;
      const at = () => ({ ...(i <= mid ? { i } : {}), ...(j <= hi ? { j } : {}) });
      t.step('merge.aux', `Copy ${range(lo, hi)} to \`aux[]\`.`);
      merging = true;
      k = lo;
      t.set({ i, j });
      t.step('merge.ij', `The left piece starts at ${i} and the right piece at ${j}.`, { auxPtr: at() });
      for (; k <= hi; k++) {
        t.set({ k });
        const take = (q, tag, why) => {
          const x = X(q);
          a[k] = aux[q];
          if (q <= mid) i++; else j++;
          used.add(q);
          t.set({ i, j });
          t.step(tag, `${why} Copy ${x} to position ${k}.`, { ex: [k], auxPtr: at() });
        };
        if (i > mid) take(j, 'merge.leftOut', 'The left piece is used up.');
        else if (j > hi) take(i, 'merge.rightOut', 'The right piece is used up.');
        else {
          const [x, y] = [X(i), X(j)];
          if (s.less('merge.right', aux[j], aux[i], { marks: { auxCmp: [i, j], auxPtr: at() } })) take(j, 'merge.right', `${y} on the right is smaller than ${x} on the left.`);
          else take(i, 'merge.left', `${x} on the left is not larger than ${y} on the right.`);
        }
      }
      merging = false;
      used.clear();
      aux.fill(null);
    });
  };

  t.stack.push({ fn: 'sort', vars: { n } });
  if (bu) {
    a.forEach((_, i) => s.show(null, { row: 0, lo: i, hi: i, label: i ? '' : 'len=1' }));
    t.step('main.aux', `There are ${n} keys. Each one is a sorted piece of length 1.`);
    let row = 0;
    for (let len = 1; len < n; len *= 2) {
      row++;
      s.phase = `len = ${len}`;
      [lo, hi] = [0, n - 1];
      s.box = -1;
      t.set({ len, lo: undefined, mid: undefined, hi: undefined });
      t.step('main.len', `Merge neighboring pieces of length ${len}.`);
      let l = 0;
      for (; l < n - len; l += 2 * len) {
        const mid = l + len - 1, h = Math.min(l + 2 * len - 1, n - 1);
        t.set({ lo: l, mid, hi: h });
        doMerge('main.merge', l, mid, h);
        s.box = s.show(null, { row, lo: l, hi: h, label: l ? '' : `len=${Math.min(2 * len, n)}` });
      }
      if (l < n) s.show(null, { row, lo: l, hi: n - 1 }); // no partner in this pass
    }
  } else {
    t.step('main.aux', `Create a second array with room for ${n} keys.`);
    const sort = (line, msg, l, h, row) => {
      t.step(line, msg);
      const outer = [lo, hi, s.box];
      t.call(null, { fn: 'sort', vars: { lo: l, hi: h } }, () => {
        [lo, hi] = [l, h];
        const box = s.box = s.show(null, { row, lo, hi, cls: Array(h - l + 1).fill(l === h ? '' : 'dim') });
        if (hi <= lo) { t.step('sort.base', `${K(lo)} is one key, so it is already sorted.`, { cmp: [lo] }); return; }
        const mid = l + Math.floor((h - l) / 2);
        t.set({ mid });
        t.step('sort.mid', `Split ${range(l, h)} into ${range(l, mid)} and ${range(mid + 1, h)}.`);
        sort('sort.left', `Sort the left half, ${range(l, mid)}.`, l, mid, row + 1);
        sort('sort.right', `Sort the right half, ${range(mid + 1, h)}.`, mid + 1, h, row + 1);
        doMerge('sort.merge', l, mid, h);
        s.show(box, {});
      });
      [lo, hi, s.box] = outer;
    };
    sort('main.sort', 'Sort the whole array.', 0, n - 1, 0);
  }
  [lo, hi] = [0, n - 1];
  s.box = -1;
  s.phase = 'Sorted';
  t.step('main.end', `All ${n} keys are in ascending order.`);
}

const auxArray = arrayView({ name: 'aux[]', from: s => s.aux });

export default {
  title: 'Mergesort',
  source: o => `https://algs4.cs.princeton.edu/22mergesort/${o.bottomUp ? 'MergeBU' : 'Merge'}.java.html`,
  section: 'https://algs4.cs.princeton.edu/22mergesort/',
  file: o => `22mergesort/${o.bottomUp ? 'MergeBU' : 'Merge'}.java`,
  java: o => (o.bottomUp ? bottomUp : topDown) + merge(o.bottomUp) + lessJava,
  pseudo: o => (o.bottomUp ? bottomUpPseudo : topDownPseudo) + mergePseudo + lessPseudo,
  help: o => help(o.bottomUp), run,
  options: [{ key: 'bottomUp', label: 'Version', choices: [[false, 'Top-down'], [true, 'Bottom-up']] }],
  helpers: { merge: true, less: false },
  views: { Both: [array, auxArray, trace], Arrays: [array, auxArray], Tree: [trace] },
  legend: [['', 'current subarray'], ['dim', 'not in use'], ['cmp', 'being compared'], ['ex', 'just copied']],
  parse: text => parseKeys(text, { max: 16 }),
  input: { label: 'Keys to sort', hint: '2 to 16 words or numbers, separated by spaces.' },
  demos: [
    { name: 'Textbook', text: 'M E R G E S O R T E X A M P L E' },
    { name: 'Textbook: merging two sorted halves', text: 'E E G M R A C E R T' },
    { name: 'Bottom-up, not a power of 2', text: 'M E R G E S O R T E X', opts: { bottomUp: true } },
    { name: 'Already sorted', text: 'A B C D E F G H' },
    { name: 'Reverse order', text: 'H G F E D C B A' },
    { name: 'Halves that alternate', text: 'A C E G I K M O B D F H J L N P' },
    { name: 'Random letters', text: () => randomLetters(13) },
  ],
  notes: {
    about: 'Puts an array in order. It sorts the two halves separately, and then merges them into one sorted array.',
    facts: [
      ['Time', 'O(n log n), even in the worst case. At most n lg n compares.'],
      ['Extra memory', 'O(n), for `aux[]`.'],
      ['Stable', 'Yes. In a tie, `merge` takes the key from the left piece.'],
    ],
    watch: [
      'All the work is in `merge`. The recursion only decides which pieces to merge, and in what order.',
      'Each level of the tree merges every key once, and there are about lg n levels.',
      'If one piece runs out early, the rest of the other is copied with no more compares.',
      'The bottom-up version does the same kind of merges with no recursion: all the pieces of length 1, then 2, then 4.',
      'Quicksort needs no second array and is usually faster. Mergesort is stable, and it never takes more than about n lg n compares, whatever the input is.',
    ],
  },
};
