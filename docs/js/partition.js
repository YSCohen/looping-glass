// The partition method of Quick.java, used by quicksort and by quick-select.
import { arrayView } from './views/array.js';
import { exchJava, exchPseudo, exchHelp, trace, sorter } from './sorting.js';

export const partitionJava = `
// partition the subarray a[lo..hi] so that a[lo..j-1] <= a[j] <= a[j+1..hi]
// and return the index j.
private static int partition(Comparable[] a, int lo, int hi) { //@part
    int i = lo; //@part.i
    int j = hi + 1; //@part.j
    Comparable v = a[lo]; //@part.v
    while (true) { //@part.while

        // find item on lo to swap
        while (less(a[++i], v)) { //@part.up
            if (i == hi) break; //@part.upEnd
        }

        // find item on hi to swap
        while (less(v, a[--j])) { //@part.down
            if (j == lo) break;      // redundant since a[lo] acts as sentinel //@part.downEnd
        }

        // check if pointers cross
        if (i >= j) break; //@part.cross

        exch(a, i, j); //@part.exch
    }

    // put partitioning item v at a[j]
    exch(a, lo, j); //@part.pivot

    // now, a[lo .. j-1] <= a[j] <= a[j+1 .. hi]
    return j; //@part.return
}

// is v < w ?
private static boolean less(Comparable v, Comparable w) { //@less
    if (v == w) return false;   // optimization when reference equals //@less.same
    return v.compareTo(w) < 0; //@less.ret
}
${exchJava}`;

export const partitionPseudo = `
// partition a[lo..hi] so that a[lo..j-1] ≤ a[j] ≤ a[j+1..hi]
partition(a, lo, hi): //@part
    i ← lo //@part.i
    j ← hi + 1 //@part.j
    v ← a[lo] //@part.v
    repeat: //@part.while
        // find an item on the left to swap
        repeat i ← i + 1 while a[i] < v //@part.up
            if i = hi: stop scanning //@part.upEnd
        // find an item on the right to swap
        repeat j ← j - 1 while v < a[j] //@part.down
        if i ≥ j: leave the loop //@part.cross
        exchange a[i] and a[j] //@part.exch
    exchange a[lo] and a[j] //@part.pivot
    return j //@part.return

less(v, w): //@less
    return whether v < w //@less.ret
${exchPseudo}`;

export const partitionHelp = {
  'part': 'Rearranges `a[lo..hi]` around one of its keys, the pivot, and returns where the pivot ends up.',
  'part.i': '`i` scans from the left. It is moved before each use, so it starts one position early.',
  'part.j': '`j` scans from the right. It also starts one position early, just past the end.',
  'part.v': 'The pivot is the first key. The shuffle beforehand makes that a random choice.',
  'part.while': 'Repeat until the two scans meet.',
  'part.up': '`++i` moves `i` first and then uses it. Keep going past keys smaller than the pivot, and stop at one that belongs on the right.',
  'part.upEnd': 'Don\'t run off the right end of the subarray.',
  'part.down': '`--j` moves `j` first and then uses it. Keep going past keys larger than the pivot, and stop at one that belongs on the left.',
  'part.downEnd': 'This never matters. The scan always stops at the pivot itself, which is at `a[lo]`.',
  'part.cross': 'The scans have met or crossed, so every key is on a correct side.',
  'part.exch': 'Both keys are on the wrong side, or equal to the pivot. Swap them.',
  'part.pivot': '`j` is at the last key that is not larger than the pivot. Swapping it with the pivot puts the pivot between the two parts.',
  'part.return': 'The pivot is at position `j`, which is its final place.',
  'less': 'Is `v` smaller than `w`?',
  'less.same': 'A shortcut for when both are the same object.',
  'less.ret': '`compareTo` is negative when the first key is smaller.',
  ...exchHelp,
};

export const array = arrayView({ name: 'a[]', above: i => i });
export const views = { Both: [array, trace], Array: [array], Tree: [trace] };
export const legend = [['', 'pivot'], ['L', 'at most the pivot'], ['G', 'at least the pivot'], ['U', 'not examined'], ['cmp', 'being looked at'], ['done', 'final place']];

// A sorter whose subarray [lo, hi] is being partitioned: slots before i are red, slots after j are blue.
export function partitioner(keys, t) {
  const p = { lo: 0, hi: keys.length - 1, i: null, j: null, fin: new Set() };
  const s = sorter(keys, t, q => {
    if (p.fin.has(q)) return 'done';
    if (q < p.lo || q > p.hi) return 'out';
    if (p.i === null) return 'U';
    return q === p.lo ? '' : q < p.i ? 'L' : q > p.j ? 'G' : 'U';
  });
  const { a, K } = s;

  s.partition = (line, enter, after) => t.call(line, {
    helper: 'partition', fn: 'partition', vars: { lo: p.lo, hi: p.hi }, always: true, enter,
    after: j => {
      p.fin.add(j);
      p.i = p.j = null;
      const m = after(j);
      return [m, { cmp: [j], ptr: { j } }];
    },
  }, () => {
    const { lo, hi } = p, v = a[lo], V = '`' + v.k + '`';
    let i = lo, j = hi + 1;
    const ptr = () => i === j ? { 'i,j': i } : { ...(i > lo ? { i } : {}), ...(j <= hi ? { j } : {}) };
    p.i = lo;
    p.j = hi;
    t.set({ v: v.k, i, j });
    t.step('part.v', `The pivot is ${V}, the first key.`, { cmp: [lo] });
    for (;;) {
      for (;;) {
        i++;
        t.set({ i });
        const small = s.less('part.up', a[i], v, {
          marks: { cmp: [i], ptr: ptr() },
          after: r => r ? `${K(i)} is smaller than ${V}, so it belongs on the left. Keep scanning.` : `${K(i)} is not smaller than ${V}, so \`i\` stops here.`,
        });
        if (!small) break;
        p.i = i + 1;
        if (i === hi) { t.step('part.upEnd', '`i` is at the end of the subarray, so stop.', { cmp: [i], ptr: ptr() }); break; }
      }
      for (;;) {
        j--;
        t.set({ j });
        const big = s.less('part.down', v, a[j], {
          marks: { cmp: [j], ptr: ptr() },
          after: r => r ? `${K(j)} is larger than ${V}, so it belongs on the right. Keep scanning.` : `${K(j)} is not larger than ${V}, so \`j\` stops here.`,
        });
        if (!big) break;
        p.j = j - 1;
      }
      if (i >= j) { t.step('part.cross', i === j ? '`i` and `j` have met, so the scans are done.' : '`i` and `j` have crossed, so the scans are done.', { ptr: ptr() }); break; }
      const [x, y] = [K(i), K(j)];
      s.exch('part.exch', i, j, { enter: `Exchange ${x} and ${y}.`, after: () => { p.i = i + 1; p.j = j - 1; return `${x} and ${y} were both on the wrong side, so they trade places.`; }, marks: { ptr: ptr() } });
      p.i = i + 1;
      p.j = j - 1;
    }
    p.i = Math.min(p.i, j + 1);
    p.j = j;
    const last = K(j);
    s.exch('part.pivot', lo, j, { enter: `Exchange the pivot, ${V}, with ${last} at position ${j}.`, after: () => { p.fin.add(j); return j === lo ? `${V} is the smallest key here, so it stays at position ${j}.` : `The pivot ${V} trades places with ${last}. It is now between the two parts.`; } });
    p.fin.add(j);
    t.step('part.return', `The pivot is in its final place, so return ${j}.`, { cmp: [j], ptr: { j } });
    return j;
  });
  s.p = p;
  return s;
}
