import { compare } from '../keys.js';
import { parseInOut } from '../ops.js';
import { heapTreeView } from '../views/heap-tree.js';
import { arrayView } from '../views/array.js';
import { stripView } from '../views/strip.js';

// MaxPQ and MinPQ differ only in a few names and in the direction of one comparison.
const names = o => o.min
  ? { M: 'Min', m: 'min', less: 'greater', op: '>', most: 'smallest', more: 'smaller', cmp: 'greater', no: 'not greater' }
  : { M: 'Max', m: 'max', less: 'less', op: '<', most: 'largest', more: 'larger', cmp: 'less', no: 'not less' };

const java = o => { const { M, m, less, op } = names(o); return `
public void insert(Key x) { //@ins
    if (x == null) throw new IllegalArgumentException("key is null");

    // double size of array if necessary
    if (n == pq.length - 1) resize(2 * pq.length); //@ins.resize

    // add x, and percolate it up to maintain heap invariant
    pq[++n] = x; //@ins.add
    swim(n); //@ins.swim
    assert is${M}Heap(); //@ins.end
}

public Key del${M}() { //@del
    if (isEmpty()) throw new NoSuchElementException("Priority queue underflow"); //@del.empty
    Key ${m} = pq[1]; //@del.top
    exch(1, n--); //@del.exch
    sink(1); //@del.sink
    pq[n+1] = null;     // to avoid loitering and help with garbage collection //@del.null
    if ((n > 0) && (n == (pq.length - 1) / 4)) resize(pq.length / 2); //@del.resize
    assert is${M}Heap();
    return ${m}; //@del.return
}

private void swim(int k) { //@swim
    while (k > 1 && ${less}(k/2, k)) { //@swim.while
        exch(k/2, k); //@swim.exch
        k = k/2; //@swim.k
    }
}

private void sink(int k) { //@sink
    while (k <= n/2) { //@sink.while
        int j = 2*k; //@sink.j
        if (j < n && ${less}(j, j+1)) j++; //@sink.child
        if (!${less}(k, j)) break; //@sink.stop
        exch(k, j); //@sink.exch
        k = j; //@sink.k
    }
}

private boolean ${less}(int i, int j) { //@less
    if (comparator == null) {
        return ((Comparable<Key>) pq[i]).compareTo(pq[j]) ${op} 0; //@less.ret
    }
    else {
        return comparator.compare(pq[i], pq[j]) ${op} 0;
    }
}

private void exch(int i, int j) { //@exch
    Key swap = pq[i]; //@exch.save
    pq[i] = pq[j]; //@exch.first
    pq[j] = swap; //@exch.second
}

// resize the underlying array to have the given capacity
private void resize(int capacity) { //@resize
    assert capacity > n;
    Key[] temp = (Key[]) new Object[capacity]; //@resize.new
    for (int i = 1; i <= n; i++) { //@resize.for
        temp[i] = pq[i]; //@resize.copy
    }
    pq = temp; //@resize.pq
}
`; };

const pseudo = o => { const { M, m, less, op } = names(o); return `
insert(x): //@ins
    if pq is full: resize(2 × length of pq) //@ins.resize
    n ← n + 1, then pq[n] ← x //@ins.add
    swim(n) //@ins.swim
    // heap order holds again //@ins.end

del${M}(): //@del
    if the queue is empty: error //@del.empty
    ${m} ← pq[1] //@del.top
    exch(1, n), then n ← n - 1 //@del.exch
    sink(1) //@del.sink
    clear pq[n+1] //@del.null
    if pq is only a quarter full: resize(half the length of pq) //@del.resize
    return ${m} //@del.return

swim(k): //@swim
    while k > 1 and ${less}(k/2, k): //@swim.while
        exch(k/2, k) //@swim.exch
        k ← k/2 //@swim.k

sink(k): //@sink
    while k ≤ n/2: //@sink.while
        j ← 2k //@sink.j
        if j < n and ${less}(j, j+1): j ← j + 1 //@sink.child
        if not ${less}(k, j): stop //@sink.stop
        exch(k, j) //@sink.exch
        k ← j //@sink.k

${less}(i, j): //@less
    return whether pq[i] ${op} pq[j] //@less.ret

exch(i, j): //@exch
    swap ← pq[i] //@exch.save
    pq[i] ← pq[j] //@exch.first
    pq[j] ← swap //@exch.second

// resize the underlying array to have the given capacity
resize(capacity): //@resize
    temp ← new array with that many slots //@resize.new
    for i from 1 to n: //@resize.for
        temp[i] ← pq[i] //@resize.copy
    pq ← temp //@resize.pq
`; };

const help = o => { const { most, more, cmp } = names(o), other = o.min ? 'larger' : 'smaller'; return {
  'ins': 'Adds a key to the queue.',
  'ins.resize': 'Slot 0 is never used, so an array of this length has room for one key less.',
  'ins.add': 'The new key goes in the first free slot, which is the next place on the lowest level of the tree.',
  'ins.swim': 'Only the new key can be out of order, so move it up as far as it has to go.',
  'ins.end': 'Heap order holds again.',
  'del': `Removes the ${most} key and returns it.`,
  'del.empty': 'There is nothing to take from an empty queue.',
  'del.top': `In a heap, the ${most} key is always at the root.`,
  'del.exch': 'Swap the root with the last key, then shrink the heap by one. n-- passes the old n to exch and then makes it smaller.',
  'del.sink': 'The key that is now at the root came from the bottom, so it probably has to go back down.',
  'del.null': 'The slot is no longer part of the heap. If it still held the key, Java could not free its memory.',
  'del.resize': 'It waits until the array is a quarter full, and not half. Otherwise, adding and removing around the limit would resize every time.',
  'del.return': `Return the ${most} key.`,
  'swim': 'Moves the key at position k up until it is in the right place.',
  'swim.while': `The parent of k is at k/2, rounded down. Position 1 is the root. Go on while the parent is ${cmp} than the key.`,
  'swim.exch': 'Swap the key with its parent.',
  'swim.k': 'Follow the key up to its new position.',
  'sink': 'Moves the key at position k down until it is in the right place.',
  'sink.while': 'The children of k are at 2k and 2k+1. If k is more than n/2, it has none.',
  'sink.j': 'j is the left child of k.',
  'sink.child': `Make j the ${more} of the two children. If j = n there is no right child.`,
  'sink.stop': `If the key is not ${cmp} than its ${more} child, it is in order with both children, so stop.`,
  'sink.exch': `Swap the key with its ${more} child. If the ${other} one went up instead, it would be out of order with the other child.`,
  'sink.k': 'Follow the key down to its new position.',
  'less': `Is the key at position i ${cmp} than the one at position j?`,
  'less.ret': 'Compare the keys themselves. The other branch is for when the queue was given its own way of comparing.',
  'exch': 'Swaps two keys.',
  'exch.save': 'Save the first key, because the next line overwrites it.',
  'exch.first': 'Copy the second key over the first.',
  'exch.second': 'Put the saved key in the second place.',
  'resize': 'Moves the keys to a new array with a different number of slots.',
  'resize.new': 'An array can\'t change its length, so make another one.',
  'resize.for': 'Go through the keys in the heap. Slot 0 is not used.',
  'resize.copy': 'Every key keeps its position.',
  'resize.pq': 'From now on, use the new array. Java frees the old one.',
}; };

function run(ops, t, o) {
  const { M, m, less, most, more, cmp, no } = names(o), before = (x, y) => (o.min ? compare(y, x) : compare(x, y)) < 0;
  let pq = Array(2).fill(null), n = 0, id = 0, phase = '', extra = false, temp = null; // extra: slot n+1 still holds the removed key
  let size = 0, room = 1;
  for (const { item } of ops) room = Math.max(room, size += item === undefined ? -1 : 1);
  const out = [], at = k => `\`${pq[k].k}\``;

  t.snapshot = ({ cmp: look = [], ex = [], ptr = {}, to = [] } = {}) => {
    const cls = i => ex.includes(i) ? 'ex' : look.includes(i) ? 'cmp' : i > n && pq[i] ? 'dim' : '';
    return {
      phase, n, room, out: [...out], length: pq.length,
      a: pq.slice(1, n + extra + 1), cls: pq.slice(1).map((_, i) => cls(i + 1)), ptr: Object.fromEntries(Object.entries(ptr).map(([p, k]) => [p, k - 1])),
      pq: { a: [...pq], cls: pq.map((_, i) => cls(i)), ptr },
      temp: temp && { a: [...temp], cls: temp.map((_, i) => to.includes(i) ? 'ex' : ''), ptr: {} },
      strips: [{ name: 'removed', items: out.map(label => ({ label })) }],
    };
  };

  const test = (line, i, j, enter, after, ptr) => t.call(line, {
    helper: 'less/greater', fn: less, vars: { i, j }, always: true, enter, marks: { cmp: [i, j], ptr },
    after: r => [after(r), { cmp: [i, j], ptr }],
  }, () => {
    const r = before(pq[i].k, pq[j].k);
    t.count('compares');
    t.step('less.ret', `Is ${at(i)} ${cmp} than ${at(j)}? ${r ? 'Yes' : 'No'}, so return ${r}.`, { cmp: [i, j], ptr: { i, j } });
    return r;
  });
  const exch = (line, i, j, enter, after) => t.call(line, {
    helper: 'exch', fn: 'exch', vars: { i, j }, enter, marks: { ex: [i, j] }, after: () => [after(), { ex: [i, j] }],
  }, () => {
    const mk = { ex: [i, j], ptr: i === j ? { 'i,j': i } : { i, j } }, swap = pq[i];
    t.count('exchanges');
    t.set({ swap: swap.k });
    t.step('exch.save', `Save \`${swap.k}\` in \`swap\`.`, mk);
    pq[i] = pq[j];
    t.step('exch.first', `Copy ${at(j)} into position ${i}.`, mk);
    pq[j] = swap;
    t.step('exch.second', `Put \`${swap.k}\` into position ${j}.`, mk);
  });
  const resize = (line, capacity, why) => t.call(line, {
    helper: 'resize', fn: 'resize', vars: { capacity }, enter: `${why} Resize it to ${capacity} slots.`,
    after: () => [`${why} Copy all the keys to an array with ${capacity} slots.`, { ex: Array.from({ length: n }, (_, i) => i + 1) }],
  }, () => {
    temp = Array(capacity).fill(null);
    t.step('resize.new', `Make a new array with ${capacity} slots.`);
    for (let i = 1; i <= n; i++) {
      temp[i] = pq[i];
      t.set({ i });
      t.step('resize.copy', `Copy ${at(i)} to slot ${i} of the new array.`, { cmp: [i], to: [i] });
    }
    t.set({ i: undefined });
    [pq, temp] = [temp, null];
    t.step('resize.pq', `The new array takes over. It has room for ${capacity - 1} keys, because slot 0 is not used.`);
  });

  const mover = (name, body) => (line, k) => {
    const path = [k], key = at(k);
    t.call(line, {
      helper: name, fn: name, vars: { k }, enter: `Let ${key} ${name} from position ${k}.`, marks: { cmp: [k], ptr: { k } },
      after: () => [path.length > 1 ? `${key} ${name}s from position ${path[0]} to position ${path.at(-1)}.` : `${key} does not have to move ${name === 'swim' ? 'up' : 'down'}.`, { ex: path.length > 1 ? path : [], cmp: path }],
    }, () => body(k, path));
  };
  const swim = mover('swim', (k, path) => {
    for (;;) {
      if (k === 1) { t.step('swim.while', `${at(1)} is at the root, so it stops here.`, { cmp: [1], ptr: { k } }); return; }
      const p = k >> 1;
      if (!test('swim.while', p, k, `Is the parent, ${at(p)}, ${cmp} than ${at(k)}?`, r => r ? `The parent, ${at(p)}, is ${cmp} than ${at(k)}, so ${at(k)} has to move up.` : `The parent, ${at(p)}, is ${no} than ${at(k)}, so stop.`, { k })) return;
      const [x, y] = [at(k), at(p)];
      exch('swim.exch', p, k, `Exchange ${x} with its parent ${y}.`, () => `${x} moves up and ${y} moves down.`);
      k = p;
      path.push(k);
      t.set({ k });
      t.step('swim.k', `Continue from position ${k}.`, { cmp: [k], ptr: { k } });
    }
  });
  const sink = mover('sink', (k, path) => {
    for (;;) {
      t.set({ j: undefined });
      if (k > n >> 1) { t.step('sink.while', `Position ${k} has no children, so ${at(k)} stops here.`, { cmp: [k], ptr: { k } }); return; }
      let j = 2 * k;
      t.set({ j });
      t.step('sink.j', `The left child of ${at(k)} is ${at(j)}, at position ${j}.`, { cmp: [j], ptr: { k, j } });
      if (j < n) test('sink.child', j, j + 1, `Which child is ${more}, ${at(j)} or ${at(j + 1)}?`, r => {
        const [l, q] = [at(j), at(j + 1)];
        if (r) { j++; t.set({ j }); return `${l} is ${cmp} than ${q}, so \`j\` moves to the right child, position ${j}.`; }
        return `${l} is ${no} than ${q}, so \`j\` stays on the left child.`;
      }, { k, j });
      else t.step('sink.child', '`j` is the last position, so there is no right child to compare.', { cmp: [j], ptr: { k, j } });
      if (!test('sink.stop', k, j, `Is ${at(k)} ${cmp} than its ${more} child, ${at(j)}?`, r => r ? `${at(k)} is ${cmp} than its child ${at(j)}, so it has to move down.` : `${at(k)} is ${no} than ${at(j)}, so stop.`, { k, j })) return;
      const [x, y] = [at(k), at(j)];
      exch('sink.exch', k, j, `Exchange ${x} with its ${more} child ${y}.`, () => `${y} moves up and ${x} moves down.`);
      k = j;
      path.push(k);
      t.set({ k });
      t.step('sink.k', `Continue from position ${k}.`, { cmp: [k], ptr: { k } });
    }
  });

  const status = () => n ? `The queue has ${n} key${n > 1 ? 's' : ''}, and the ${most} is ${at(1)}.` : 'The queue is empty.';
  for (const { item } of ops) {
    phase = item === undefined ? `del${M}()` : `insert(${item})`;
    if (item !== undefined) t.call(null, { fn: 'insert', vars: { x: item } }, () => {
      if (n === pq.length - 1) resize('ins.resize', 2 * pq.length, n ? `The array is full, with ${n} key${n > 1 ? 's' : ''}.` : 'The array is full.');
      pq[++n] = { id: id++, k: item };
      t.step('ins.add', `Put \`${item}\` at the end of the heap, position ${n}.`, { ex: [n] });
      swim('ins.swim', n);
      t.step('ins.end', status());
    });
    else t.call(null, { fn: `del${M}` }, () => {
      const top = pq[1].k, last = pq[n].k;
      t.set({ [m]: top });
      t.step('del.top', `The ${most} key is \`${top}\`, at the root.`, { cmp: [1] });
      exch('del.exch', 1, n, `Exchange \`${top}\` with the last key, \`${last}\`.`, () => {
        n--;
        extra = true;
        return n ? `\`${top}\` is out of the way at position ${n + 1}, \`${last}\` is at the root, and the heap shrinks to ${n}.` : `\`${top}\` is the only key, so just shrink the heap to 0.`;
      });
      if (n) sink('del.sink', 1); else t.step('del.sink', 'The heap is empty, so there is nothing to sink.');
      pq[n + 1] = null;
      extra = false;
      t.step('del.null', `Clear position ${n + 1}.`);
      if (n > 0 && n === pq.length - 1 >> 2) resize('del.resize', pq.length >> 1, `Only ${n} of ${pq.length} slots ${n > 1 ? 'are' : 'is'} taken.`);
      out.push(top);
      t.step('del.return', `Return \`${top}\`. ${status()}`);
    });
  }
}

const file = o => `${names(o).M}PQ.java`;
const tree = heapTreeView(), strip = stripView();
const pq = arrayView({ name: 'pq[]', above: i => i, from: s => s.pq }), temp = arrayView({ name: 'temp', above: i => i, from: s => s.temp });
const random = () => {
  const out = [], r = n => Math.floor(Math.random() * n);
  for (let n = 0, i = 0; i < 16; i++) if (n > 2 && (n === 15 || r(3) === 0)) { out.push('-'); n--; } else { out.push(String.fromCharCode(65 + r(26))); n++; }
  return out.join(' ');
};

export default {
  title: 'Heap priority queue',
  source: o => `https://algs4.cs.princeton.edu/24pq/${file(o)}.html`,
  section: 'https://algs4.cs.princeton.edu/24pq/',
  file: o => `24pq/${file(o)}`,
  java, pseudo, help, run,
  parse: text => parseInOut(text, { max: 15, what: 'queue', numbers: true }),
  options: [{ key: 'min', label: 'Removes the', choices: [[false, 'largest key (MaxPQ)'], [true, 'smallest key (MinPQ)']] }],
  actions: {
    ops: o => ({ insert: ['key'], [`del${names(o).M}`]: [] }),
    split: text => ({ head: [], ops: text.trim().split(/[\s,]+/) }),
    join: ' ',
    write: (op, args) => args[0] ?? '-',
  },
  helpers: { swim: true, sink: true, 'less/greater': false, exch: false, resize: false },
  views: { Both: [tree, pq, temp, strip], Tree: [tree, strip], Array: [pq, temp, strip] },
  legend: [['', 'key'], ['cmp', 'being looked at'], ['ex', 'moving'], ['dim', 'being removed']],
  input: { label: 'Keys to insert, and - to remove one', hint: 'Separate them with spaces. Keys are words or numbers. Up to 100 operations, 15 keys at once, and 5 characters per key.' },
  demos: [
    { name: 'Textbook', text: 'P Q E - X A M - P L E -' },
    { name: 'Every key swims to the top', text: '1 2 3 4 5 6 7 8', opts: { min: false } },
    { name: 'No key has to swim', text: '8 7 6 5 4 3 2 1 - -', opts: { min: false } },
    { name: 'Coming out in order', text: 'S O R T E X A - - - - - - -', opts: { min: true } },
    { name: 'Equal keys', text: 'B B A B B A - - -' },
    { name: 'Keeping the 3 largest', text: '12 5 30 8 - 41 - 17 - 3 - 25 -', opts: { min: true } },
    { name: 'Random', text: random },
  ],
  notes: {
    about: 'Holds a collection of keys. A key can be added at any time, and the largest one (or the smallest) can be removed at any time. The keys are kept in a binary heap, which is a tree stored in an array.',
    facts: [
      ['insert', 'O(log n). At most 1 + lg n compares.'],
      ['delMax, delMin', 'O(log n). At most 2 lg n compares.'],
      ['Largest key (or smallest)', 'O(1), because it is at the root.'],
    ],
    watch: [
      'The tree is only a way of looking at the array. The parent of position k is at k/2, and its children are at 2k and 2k+1.',
      'A new key goes at the bottom and swims up. After a removal, a key from the bottom goes to the root and sinks.',
      'The array is not sorted. Heap order only says that no key is out of order with its parent.',
      'To keep the largest few keys out of many, use the queue that removes the smallest, and remove one whenever there is one too many.',
      'A sorted array would give the largest key at once, but adding a key would be slow. An unsorted array has the opposite problem. A heap is fast at both.',
    ],
  },
};
