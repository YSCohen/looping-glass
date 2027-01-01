import { parseKeys, compare, randomLetters } from '../keys.js';
import { arrayView } from '../views/array.js';
import { heapTreeView } from '../views/heap-tree.js';

const java = `
public static void sort(Comparable[] pq) { //@sort
    int n = pq.length; //@sort.n

    // heapify phase
    for (int k = n/2; k >= 1; k--) //@build.for
        sink(pq, k, n); //@build.sink

    // sortdown phase
    int k = n; //@down.k
    while (k > 1) { //@down.while
        exch(pq, 1, k--); //@down.exch
        sink(pq, 1, k); //@down.sink
    }
} //@sort.end

private static void sink(Comparable[] pq, int k, int n) { //@sink
    while (k <= n/2) { //@sink.while
        int j = 2*k; //@sink.j
        if (j < n && less(pq, j, j+1)) j++; //@sink.child
        if (!less(pq, k, j)) break; //@sink.stop
        exch(pq, k, j); //@sink.exch
        k = j; //@sink.k
    }
}

private static boolean less(Comparable[] pq, int i, int j) { //@less
    return pq[i-1].compareTo(pq[j-1]) < 0; //@less.ret
}

private static void exch(Object[] pq, int i, int j) { //@exch
    Object swap = pq[i-1]; //@exch.save
    pq[i-1] = pq[j-1]; //@exch.first
    pq[j-1] = swap; //@exch.second
}
`;

const pseudo = `
sort(pq): //@sort
    n ← length of pq //@sort.n

    // heapify phase
    for k from n/2 down to 1: //@build.for
        sink(pq, k, n) //@build.sink

    // sortdown phase
    k ← n //@down.k
    while k > 1: //@down.while
        exchange positions 1 and k, then k ← k - 1 //@down.exch
        sink(pq, 1, k) //@down.sink
    done //@sort.end

sink(pq, k, n): //@sink
    while k has a child (k ≤ n/2): //@sink.while
        j ← 2k //@sink.j
        if j < n and pq[j] < pq[j+1]: j ← j + 1 //@sink.child
        if not pq[k] < pq[j]: stop //@sink.stop
        exchange pq[k] and pq[j] //@sink.exch
        k ← j //@sink.k

less(pq, i, j): //@less
    return whether pq[i] < pq[j] //@less.ret

exch(pq, i, j): //@exch
    swap ← pq[i] //@exch.save
    pq[i] ← pq[j] //@exch.first
    pq[j] ← swap //@exch.second
`;

const help = {
  'sort': 'Sorts the array in place. The array itself is used as the heap, so no second array is needed.',
  'sort.n': 'The number of keys. Heap positions run from 1 to `n`.',
  'build.for': 'Work backward from the last position that has a child, `n/2`. Everything after it is a leaf, which is already a heap of size 1.',
  'build.sink': 'Both subtrees of `k` are already heaps, so sinking `k` makes the whole subtree at `k` a heap.',
  'down.k': 'From here on, `k` is the size of the heap. Positions after `k` hold keys in their final places.',
  'down.while': 'Repeat until one key is left. That key is the smallest, and it is already in position 1.',
  'down.exch': 'The largest key is at the root. Swap it with the last key in the heap, then shrink the heap by one. `k--` happens after `k` is used.',
  'down.sink': 'The key now at the root is probably too small to be there. Sink it to restore heap order.',
  'sort.end': 'The array is in ascending order.',
  'sink': 'Moves the key at position `k` down until it is at least as large as both of its children.',
  'sink.while': 'The children of `k` are at `2k` and `2k+1`. If `k` is more than `n/2`, then `2k` is past the end, so `k` has no children.',
  'sink.j': '`j` is the left child of `k`.',
  'sink.child': 'Make `j` the larger of the two children. The check `j < n` comes first, because without a right child there is no position `j+1` to look at.',
  'sink.stop': 'If the parent is not smaller than its larger child, it is not smaller than either child. Heap order holds, so stop.',
  'sink.exch': 'Swap the parent with its larger child. Using the larger one matters: it becomes the parent of the other.',
  'sink.k': 'Follow the key down to its new position and check again.',
  'less': 'Is the key at position `i` smaller than the key at position `j`?',
  'less.ret': 'Positions start at 1 but Java arrays start at 0, so position `i` is stored at index `i-1`. `compareTo` is negative when the first key is smaller.',
  'exch': 'Swaps the keys at positions `i` and `j`.',
  'exch.save': 'Save the first key, because the next line overwrites it.',
  'exch.first': 'Copy the second key over the first. For a moment it is in both places.',
  'exch.second': 'Put the saved key in the second place.',
};

function run(keys, t) {
  const a = keys.map((k, id) => ({ id, k })), N = a.length;
  let size = N, heapFrom = N + 1, phase = '';
  const K = p => '`' + a[p - 1].k + '`';

  // Slots at or after heapFrom are roots of valid heaps. Slots past `size` are sorted.
  t.snapshot = ({ cmp = [], ex = [], ptr = {} }) => ({
    a: [...a], n: size, phase,
    cls: a.map((_, i) => ex.includes(i + 1) ? 'ex' : cmp.includes(i + 1) ? 'cmp'
      : i + 1 > size ? 'done' : i + 1 < heapFrom ? 'dim' : ''),
    ptr: Object.fromEntries(Object.entries(ptr).map(([p, k]) => [p, k - 1])),
  });

  const less = (line, i, j, enter, after, ptr) => t.call(line, {
    helper: 'less', fn: 'less', vars: { i, j }, always: true,
    enter, marks: { cmp: [i, j], ptr },
    after: r => { const m = after(r); return [m, { cmp: [i, j], ptr }]; },
  }, () => {
    const r = compare(a[i - 1].k, a[j - 1].k) < 0;
    t.count('compares');
    t.step('less.ret', `${K(i)} is ${r ? '' : 'not '}smaller than ${K(j)}, so return ${r}.`, { cmp: [i, j], ptr: { i, j } });
    return r;
  });

  const exch = (line, i, j, enter, after) => t.call(line, {
    helper: 'exch', fn: 'exch', vars: { i, j }, enter, marks: { ex: [i, j] },
    after: () => [after(), { ex: [i, j] }],
  }, () => {
    const m = { ex: [i, j], ptr: { i, j } }, swap = a[i - 1];
    t.count('exchanges');
    t.set({ swap: swap.k });
    t.step('exch.save', `Save ${K(i)} in \`swap\`.`, m);
    a[i - 1] = a[j - 1];
    t.step('exch.first', `Copy ${K(j)} into position ${i}. \`${swap.k}\` is only in \`swap\` for now.`, m);
    a[j - 1] = swap;
    t.step('exch.second', `Put \`${swap.k}\` into position ${j}.`, m);
  });

  const sink = (line, k, n, enter, after) => {
    const path = [k];
    t.call(line, {
      helper: 'sink', fn: 'sink', vars: { k, n }, enter, marks: { cmp: [k], ptr: { k } },
      after: () => [after(path), { ex: path.length > 1 ? path : [], cmp: path }],
    }, () => {
      for (;;) {
        t.set({ j: undefined });
        if (k > n >> 1) {
          t.step('sink.while', `Position ${k} has no children${2 * k <= N ? ' left in the heap' : ''}, so ${K(k)} stops here.`, { cmp: [k], ptr: { k } });
          break;
        }
        t.step('sink.while', `Position ${k} has ${2 * k < n ? 'two children' : 'one child'}, so check whether ${K(k)} has to move down.`, { cmp: [k], ptr: { k } });
        let j = 2 * k;
        t.set({ j });
        t.step('sink.j', `The left child is ${K(j)}, at position ${j}.`, { cmp: [j], ptr: { k, j } });
        if (j < n) {
          less('sink.child', j, j + 1, `Which child is larger, ${K(j)} or ${K(j + 1)}?`, r => {
            const [l, m] = [K(j), K(j + 1)];
            if (r) { j++; t.set({ j }); return `${l} is smaller than ${m}, so \`j\` moves to the right child, position ${j}.`; }
            return `${l} is not smaller than ${m}, so \`j\` stays on the left child.`;
          }, { k, j });
        } else t.step('sink.child', `\`j\` is the last position, so there is no right child to compare.`, { cmp: [j], ptr: { k, j } });
        const ok = less('sink.stop', k, j, `Is ${K(k)} smaller than its larger child, ${K(j)}?`,
          r => r ? `${K(k)} is smaller than its child ${K(j)}, so it has to move down.`
            : `${K(k)} is not smaller than ${K(j)}. Heap order holds here, so stop.`, { k, j });
        if (!ok) break;
        const [p, q] = [K(k), K(j)];
        exch('sink.exch', k, j, `Exchange ${p} with its larger child ${q}.`, () => `${q} moves up and ${p} moves down.`);
        k = j;
        path.push(k);
        t.set({ k });
        t.step('sink.k', `Continue from position ${k}, where ${K(k)} is now.`, { cmp: [k], ptr: { k } });
      }
    });
  };
  const sank = (key, path) => path.length > 1
    ? `${key} sinks from position ${path[0]} to position ${path.at(-1)}.`
    : `${key} is already in place at position ${path[0]}.`;

  t.stack.push({ fn: 'sort', vars: {} });
  t.set({ n: N });
  t.step('sort.n', `There are ${N} keys, in positions 1 to ${N}.`);

  phase = 'Heap construction';
  heapFrom = (N >> 1) + 1;
  for (let k = N >> 1; k >= 1; k--) {
    t.set({ k });
    t.step('build.for', k === N >> 1
      ? `Start at position ${k}, the last one with a child. The leaves after it are already heaps of size 1.`
      : `Next, position ${k}. The subtrees below it are already heaps.`, { cmp: [k], ptr: { k } });
    const key = K(k);
    sink('build.sink', k, N, `Sink ${key} to make the subtree at position ${k} a heap.`, path => {
      heapFrom = k;
      return `${sank(key, path)} The subtree at position ${k} is a heap.`;
    });
    heapFrom = k;
  }

  phase = 'Sortdown';
  let k = N;
  t.set({ k });
  t.step('down.k', `The whole array is a heap, with the largest key, ${K(1)}, at the root.`, { cmp: [1] });
  while (k > 1) {
    t.step('down.while', `The heap has ${k} keys. ${K(1)} is the largest of them.`, { cmp: [1], ptr: { k } });
    const [max, last] = [K(1), K(k)], pos = k;
    exch('down.exch', 1, k, `Exchange the largest key, ${max}, with the last key in the heap, ${last}.`, () => {
      size = pos - 1;
      t.set({ k: size });
      return `${max} is in its final place, position ${pos}. The heap shrinks to ${size}.`;
    });
    k--;
    size = k;
    t.set({ k });
    const root = K(1);
    sink('down.sink', 1, k, `${root} is now at the root. Sink it to restore heap order.`, path => sank(root, path));
  }
  size = 0;
  t.step('down.while', `One key is left. ${K(1)} is the smallest, so it is already in place.`);
  phase = 'Sorted';
  t.step('sort.end', `All ${N} keys are in ascending order.`);
  return a.map(x => x.k);
}

const tree = heapTreeView();
const array = arrayView({ name: 'pq[]', above: i => i + 1 });

export default {
  title: 'Heapsort',
  source: 'https://algs4.cs.princeton.edu/24pq/Heap.java.html',
  section: 'https://algs4.cs.princeton.edu/24pq/',
  file: '24pq/Heap.java',
  java, pseudo, help, run,
  helpers: { sink: true, less: false, exch: false },
  views: { Both: [tree, array], Tree: [tree], Array: [array] },
  legend: [['', 'heap-ordered'], ['dim', 'not a heap yet'], ['cmp', 'being looked at'], ['ex', 'moving'], ['done', 'final place']],
  parse: text => parseKeys(text),
  input: { label: 'Keys to sort', hint: '2 to 20 words or numbers, separated by spaces.' },
  demos: [
    { name: 'Textbook', text: 'S O R T E X A M P L E' },
    { name: 'Already sorted', text: 'A B C D E F G H I J K L' },
    { name: 'Reverse order (already a heap)', text: 'L K J I H G F E D C B A' },
    { name: 'All keys equal', text: 'A A A A A A A A A A' },
    { name: 'Few distinct keys', text: 'B A C B A B C A C B A B C' },
    { name: 'Numbers', text: '42 7 93 18 65 3 71 56 29 84' },
    { name: 'Random letters', text: () => randomLetters(15) },
  ],
  notes: {
    about: 'Puts an array in order. It first turns the array into a heap with the largest key on top, and then moves the largest key to the end again and again.',
    facts: [
      ['Time', 'O(n log n), even in the worst case. At most 2n lg n compares.'],
      ['Extra memory', 'O(1). It sorts in place.'],
      ['Stable', 'No. Long-distance exchanges can reorder equal keys.'],
    ],
    watch: [
      'Construction runs right to left, so every sink starts above two finished heaps. It takes linear time in total.',
      'During sortdown, the key moved to the root came from the bottom, so it usually sinks almost all the way back down.',
      'With all keys equal, `less` is never true, so nothing sinks and every sink stops after its first check.',
      'Positions are numbered from 1 so that the children of `k` are `2k` and `2k+1`. Only `less` and `exch` subtract 1 to reach the Java array.',
      'Mergesort has the same guarantee of about n log n steps, but needs a second array. Quicksort needs little extra space, but has a slow worst case. Heapsort avoids both problems, though in practice it is usually slower than quicksort.',
    ],
  },
};
