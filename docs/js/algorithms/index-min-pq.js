import { lineActions } from '../actions.js';
import { compare } from '../keys.js';
import { minHeap } from '../heap.js';
import { heapTreeView } from '../views/heap-tree.js';
import { tableView } from '../views/table.js';

const java = `
public void insert(int i, Key key) { //@ins
    validateIndex(i); //@ins.validate
    if (key == null) throw new IllegalArgumentException("key is null");
    if (contains(i)) throw new IllegalArgumentException("index is already in the priority queue");
    n++; //@ins.n
    qp[i] = n; //@ins.qp
    pq[n] = i; //@ins.pq
    keys[i] = key; //@ins.key
    swim(n); //@ins.swim
} //@ins.end

public int delMin() { //@del
    if (n == 0) throw new NoSuchElementException("Priority queue underflow");
    int min = pq[1]; //@del.min
    exch(1, n--); //@del.exch
    sink(1); //@del.sink
    assert min == pq[n+1];
    qp[min] = -1;        // delete //@del.qp
    keys[min] = null;    // to help with garbage collection //@del.key
    pq[n+1] = -1;        // not needed //@del.pq
    return min; //@del.return
}

public void changeKey(int i, Key key) { //@chg
    validateIndex(i); //@chg.validate
    if (key == null) throw new IllegalArgumentException("key is null");
    if (!contains(i)) throw new NoSuchElementException("index is not in the priority queue");
    keys[i] = key; //@chg.key
    swim(qp[i]); //@chg.swim
    sink(qp[i]); //@chg.sink
} //@chg.end

public void delete(int i) { //@rem
    validateIndex(i); //@rem.validate
    if (!contains(i)) throw new NoSuchElementException("index is not in the priority queue");
    int index = qp[i]; //@rem.index
    exch(index, n--); //@rem.exch
    swim(index); //@rem.swim
    sink(index); //@rem.sink
    keys[i] = null; //@rem.key
    qp[i] = -1; //@rem.qp
} //@rem.end

private boolean greater(int i, int j) { //@greater
    return keys[pq[i]].compareTo(keys[pq[j]]) > 0; //@greater.ret
}

private void exch(int i, int j) { //@exch
    int swap = pq[i]; //@exch.save
    pq[i] = pq[j]; //@exch.first
    pq[j] = swap; //@exch.second
    qp[pq[i]] = i; //@exch.qpi
    qp[pq[j]] = j; //@exch.qpj
}

private void swim(int k) { //@swim
    while (k > 1 && greater(k/2, k)) { //@swim.while
        exch(k, k/2); //@swim.exch
        k = k/2; //@swim.k
    }
}

private void sink(int k) { //@sink
    while (k <= n/2) { //@sink.while
        int j = 2*k; //@sink.j
        if (j < n && greater(j, j+1)) j++; //@sink.child
        if (!greater(k, j)) break; //@sink.stop
        exch(k, j); //@sink.exch
        k = j; //@sink.k
    }
}
`;

const pseudo = `
insert(i, key): //@ins
    n ← n + 1 //@ins.n
    qp[i] ← n //@ins.qp
    pq[n] ← i //@ins.pq
    keys[i] ← key //@ins.key
    swim(n) //@ins.swim
    done //@ins.end

delMin(): //@del
    min ← pq[1] //@del.min
    exchange positions 1 and n, then n ← n - 1 //@del.exch
    sink(1) //@del.sink
    qp[min] ← -1 //@del.qp
    keys[min] ← nothing //@del.key
    pq[n+1] ← -1 //@del.pq
    return min //@del.return

changeKey(i, key): //@chg
    keys[i] ← key //@chg.key
    swim(qp[i]) //@chg.swim
    sink(qp[i]) //@chg.sink
    done //@chg.end

delete(i): //@rem
    index ← qp[i] //@rem.index
    exchange positions index and n, then n ← n - 1 //@rem.exch
    swim(index) //@rem.swim
    sink(index) //@rem.sink
    keys[i] ← nothing //@rem.key
    qp[i] ← -1 //@rem.qp
    done //@rem.end

greater(i, j): //@greater
    return whether keys[pq[i]] > keys[pq[j]] //@greater.ret

exch(i, j): //@exch
    swap ← pq[i] //@exch.save
    pq[i] ← pq[j] //@exch.first
    pq[j] ← swap //@exch.second
    qp[pq[i]] ← i //@exch.qpi
    qp[pq[j]] ← j //@exch.qpj

swim(k): //@swim
    while k > 1 and the parent's key is greater: //@swim.while
        exchange positions k and k/2 //@swim.exch
        k ← k/2 //@swim.k

sink(k): //@sink
    while k has a child (k ≤ n/2): //@sink.while
        j ← 2k //@sink.j
        if j < n and greater(j, j+1): j ← j + 1 //@sink.child
        if not greater(k, j): stop //@sink.stop
        exchange positions k and j //@sink.exch
        k ← j //@sink.k
`;

const help = {
  'ins': 'Adds a key and ties it to index `i`. The caller uses `i` later to refer to this key.',
  'ins.validate': 'Throws an exception if `i` is not between 0 and `maxN-1`.',
  'ins.n': 'The heap grows by one position, at the end.',
  'ins.qp': 'Record that index `i` is at position `n` of the heap.',
  'ins.pq': 'Record that position `n` of the heap holds index `i`.',
  'ins.key': 'Store the key itself. The heap only moves indices around, so the key stays in this slot.',
  'ins.swim': 'The new key may be smaller than its parent, so let it swim up.',
  'ins.end': 'The key is in the heap, and heap order holds.',
  'del': 'Removes the smallest key and returns its index.',
  'del.min': 'The root always holds the index with the smallest key.',
  'del.exch': 'Swap the root with the last position, then shrink the heap by one. `n--` happens after `n` is used.',
  'del.sink': 'The key now at the root is probably too large to be there, so let it sink.',
  'del.qp': '−1 means that this index is not on the queue. `contains()` checks for it.',
  'del.key': 'Forget the key, so that Java can free its memory.',
  'del.pq': 'Position `n+1` is no longer part of the heap, so this is just tidying up.',
  'del.return': 'Return the index, not the key.',
  'chg': 'Gives index `i` a new key.',
  'chg.validate': 'Throws an exception if `i` is not between 0 and `maxN-1`.',
  'chg.key': 'Replace the key. Nothing else has changed yet, so the heap may be out of order at this one place.',
  'chg.swim': '`qp[i]` finds the position without searching. If the key got smaller, it moves up.',
  'chg.sink': 'If the key got larger, it moves down. At most one of the two calls does anything.',
  'chg.end': 'Heap order holds again.',
  'rem': 'Removes index `i`, wherever it is in the heap.',
  'rem.validate': 'Throws an exception if `i` is not between 0 and `maxN-1`.',
  'rem.index': '`qp[i]` finds the position without searching.',
  'rem.exch': 'Swap it with the last position, then shrink the heap by one.',
  'rem.swim': 'The key that was moved here came from another part of the tree, so it may be too small for this place.',
  'rem.sink': 'Or it may be too large.',
  'rem.key': 'Forget the key.',
  'rem.qp': '−1 means that this index is not on the queue.',
  'rem.end': 'Heap order holds again.',
  'greater': 'Is the key at heap position `i` larger than the one at position `j`?',
  'greater.ret': 'Two lookups: `pq[]` turns a position into an index, and `keys[]` turns the index into a key.',
  'exch': 'Swaps two heap positions. The keys stay where they are.',
  'exch.save': 'Save the first index, because the next line overwrites it.',
  'exch.first': 'Copy the second index over the first.',
  'exch.second': 'Put the saved index in the second place.',
  'exch.qpi': 'Keep `qp[]` in step, so that it still tells where each index is.',
  'exch.qpj': 'The same for the other position.',
  'swim': 'Moves the entry at position `k` up until its parent is not larger.',
  'swim.while': 'The parent of `k` is at `k/2`, rounded down. Position 1 is the root.',
  'swim.exch': 'The parent is larger, so they trade places.',
  'swim.k': 'Follow the entry up to its new position.',
  'sink': 'Moves the entry at position `k` down until it is not larger than either child.',
  'sink.while': 'The children of `k` are at `2k` and `2k+1`. If `k` is more than `n/2`, it has none.',
  'sink.j': '`j` is the left child of `k`.',
  'sink.child': 'Make `j` the smaller of the two children.',
  'sink.stop': 'If the parent is not larger than its smaller child, it is not larger than either child, so stop.',
  'sink.exch': 'Swap the parent with its smaller child.',
  'sink.k': 'Follow the entry down to its new position.',
};

function run({ ops, maxN, room }, t) {
  const pq = Array(maxN + 1).fill(0), qp = Array(maxN + 1).fill(-1), keys = Array(maxN + 1).fill(null), out = [];
  let n = 0, extra = false, phase = ''; // extra: position n+1 still holds the removed index
  const at = k => `\`${keys[pq[k]]}\``;

  t.snapshot = ({ cmp = [], ex = [], ptr = {}, cells = {} } = {}) => {
    const all = Array.from({ length: maxN + 1 }, (_, i) => i), size = n + extra;
    const cls = name => all.map(i => cells[name]?.includes(i) ? 'ex' : '');
    return {
      a: all.slice(1, size + 1).map(k => ({ id: pq[k], k: keys[pq[k]] ?? '', sub: pq[k] })), n, room, phase, out: [...out],
      cls: all.slice(1, size + 1).map(k => ex.includes(k) ? 'ex' : cmp.includes(k) ? 'cmp' : k > n ? 'dim' : ''),
      ptr: Object.fromEntries(Object.entries(ptr).map(([p, k]) => [p, k - 1])),
      table: {
        cols: all,
        rows: [
          { name: 'pq[]', cells: pq.map((x, k) => k ? x : ''), cls: cls('pq').map((c, k) => c || (k > n ? 'faint' : cmp.includes(k) ? 'cmp' : '')) },
          { name: 'qp[]', cells: [...qp], cls: cls('qp').map((c, i) => c || (qp[i] < 0 ? 'faint' : '')) },
          { name: 'keys[]', cells: keys.map(x => x ?? ''), cls: cls('keys') },
        ],
      },
    };
  };

  const greater = (line, i, j, enter, after, ptr) => t.call(line, {
    helper: 'greater', fn: 'greater', vars: { i, j }, always: true, enter, marks: { cmp: [i, j], ptr },
    after: r => { const m = after(r); return [m, { cmp: [i, j], ptr }]; },
  }, () => {
    const r = compare(keys[pq[i]], keys[pq[j]]) > 0;
    t.count('compares');
    t.step('greater.ret', `Position ${i} holds index ${pq[i]}, with key ${at(i)}. Position ${j} holds index ${pq[j]}, with key ${at(j)}. Return ${r}.`, { cmp: [i, j], ptr: { i, j }, cells: { keys: [pq[i], pq[j]] } });
    return r;
  });

  const exch = (line, i, j, enter, after) => t.call(line, {
    helper: 'exch', fn: 'exch', vars: { i, j }, enter, marks: { ex: [i, j] },
    after: () => [after(), { ex: [i, j], cells: { pq: [i, j], qp: [pq[i], pq[j]] } }],
  }, () => {
    const m = cells => ({ ex: [i, j], ptr: i === j ? { 'i,j': i } : { i, j }, cells }), swap = pq[i];
    t.count('exchanges');
    t.set({ swap });
    t.step('exch.save', `Save index ${swap} in \`swap\`.`, m());
    pq[i] = pq[j];
    t.step('exch.first', `Copy index ${pq[j]} into position ${i}.`, m({ pq: [i] }));
    pq[j] = swap;
    t.step('exch.second', `Put index ${swap} into position ${j}.`, m({ pq: [j] }));
    qp[pq[i]] = i;
    t.step('exch.qpi', `Index ${pq[i]} is now at position ${i}.`, m({ qp: [pq[i]] }));
    qp[pq[j]] = j;
    t.step('exch.qpj', `Index ${pq[j]} is now at position ${j}.`, m({ qp: [pq[j]] }));
  });

  const moved = (path, verb) => path.length > 1 ? `${at(path.at(-1))} ${verb} from position ${path[0]} to position ${path.at(-1)}.` : `${at(path[0])} does not have to move ${verb === 'swims' ? 'up' : 'down'}.`;
  const mover = (name, body) => (line, k) => {
    const path = [k], key = at(k), verb = name + 's';
    t.call(line, {
      helper: name, fn: name, vars: { k }, enter: `Let ${key} ${name} from position ${k}.`, marks: { cmp: [k], ptr: { k } },
      after: () => [moved(path, verb), { ex: path.length > 1 ? path : [], cmp: path }],
    }, () => body(k, path));
  };
  const swim = mover('swim', (k, path) => {
    for (;;) {
      if (k === 1) { t.step('swim.while', `${at(1)} is at the root, so it stops here.`, { cmp: [1], ptr: { k } }); return; }
      const p = k >> 1;
      if (!greater('swim.while', p, k, `Is the parent, ${at(p)}, greater than ${at(k)}?`, r => r ? `The parent, ${at(p)}, is greater than ${at(k)}, so ${at(k)} has to move up.` : `The parent, ${at(p)}, is not greater than ${at(k)}, so stop.`, { k })) return;
      const [x, y] = [at(k), at(p)];
      exch('swim.exch', k, p, `Exchange ${x} with its parent ${y}.`, () => `${x} moves up and ${y} moves down.`);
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
      if (j < n) greater('sink.child', j, j + 1, `Which child is smaller, ${at(j)} or ${at(j + 1)}?`, r => {
        const [l, m] = [at(j), at(j + 1)];
        if (r) { j++; t.set({ j }); return `${l} is greater than ${m}, so \`j\` moves to the right child, position ${j}.`; }
        return `${l} is not greater than ${m}, so \`j\` stays on the left child.`;
      }, { k, j });
      else t.step('sink.child', '`j` is the last position, so there is no right child to compare.', { cmp: [j], ptr: { k, j } });
      if (!greater('sink.stop', k, j, `Is ${at(k)} greater than its smaller child, ${at(j)}?`, r => r ? `${at(k)} is greater than its child ${at(j)}, so it has to move down.` : `${at(k)} is not greater than ${at(j)}, so stop.`, { k, j })) return;
      const [x, y] = [at(k), at(j)];
      exch('sink.exch', k, j, `Exchange ${x} with its smaller child ${y}.`, () => `${y} moves up and ${x} moves down.`);
      k = j;
      path.push(k);
      t.set({ k });
      t.step('sink.k', `Continue from position ${k}.`, { cmp: [k], ptr: { k } });
    }
  });

  const status = () => n ? `The queue has ${n} key${n > 1 ? 's' : ''}, and the smallest is ${at(1)}, at index ${pq[1]}.` : 'The queue is empty.';
  // Swap position k with the last one and shrink the heap.
  const last = (line, k, i) => exch(line, k, n, `Exchange position ${k} with the last position, ${n}.`, () => {
    n--;
    extra = true;
    return k === n + 1 ? `Index ${i} is already in the last position, so just shrink the heap to ${n}.` : `Index ${i} is out of the way at position ${n + 1}, and the heap shrinks to ${n}.`;
  });
  for (const { op, i, key } of ops) {
    phase = op + (op === 'delMin' ? '()' : key === undefined ? `(${i})` : `(${i}, ${key})`);
    t.call(null, { fn: op, vars: op === 'delMin' ? {} : key === undefined ? { i } : { i, key } }, () => {
      if (op === 'insert') {
        n++;
        qp[i] = n;
        pq[n] = i;
        keys[i] = key;
        t.step('ins.key', `Put index ${i} at the end of the heap, position ${n}, and store \`${key}\` in \`keys[${i}]\`.`, { ex: [n], cells: { qp: [i], pq: [n], keys: [i] } });
        swim('ins.swim', n);
        t.step('ins.end', status());
      } else if (op === 'delMin') {
        const min = pq[1];
        t.set({ min });
        t.step('del.min', `The smallest key is ${at(1)}, at the root. Its index is ${min}.`, { cmp: [1] });
        out.push({ i: min, key: keys[min] });
        last('del.exch', 1, min);
        if (n) sink('del.sink', 1); else t.step('del.sink', 'The heap is empty, so there is nothing to sink.');
        qp[min] = -1;
        keys[min] = null;
        pq[n + 1] = -1;
        extra = false;
        t.step('del.qp', `Mark index ${min} as no longer on the queue, and clear its key.`, { cells: { qp: [min], keys: [min], pq: [n + 1] } });
        t.step('del.return', `Return index ${min}. ${status()}`);
      } else if (op === 'changeKey') {
        const old = at(qp[i]);
        keys[i] = key;
        t.step('chg.key', `Change the key of index ${i} from ${old} to \`${key}\`. It is at position ${qp[i]} of the heap.`, { ex: [qp[i]], cells: { keys: [i] } });
        swim('chg.swim', qp[i]);
        sink('chg.sink', qp[i]);
        t.step('chg.end', status());
      } else {
        const index = qp[i];
        t.set({ index });
        t.step('rem.index', `Index ${i}, with key ${at(index)}, is at position ${index} of the heap.`, { cmp: [index], cells: { qp: [i] } });
        last('rem.exch', index, i);
        if (index <= n) {
          swim('rem.swim', index);
          sink('rem.sink', index);
        } else t.step('rem.sink', 'Nothing was moved into the middle of the heap, so neither call changes anything.');
        keys[i] = null;
        qp[i] = -1;
        extra = false;
        t.step('rem.qp', `Clear the key of index ${i}, and mark it as no longer on the queue.`, { cells: { qp: [i], keys: [i] } });
        t.step('rem.end', status());
      }
    });
  }
}

function parse(text) {
  const names = { insert: 2, delmin: 0, changekey: 2, delete: 1 }, ops = [];
  for (const raw of text.split('\n')) {
    const [name, ...args] = raw.trim().split(/[\s,()]+/).filter(Boolean);
    if (!name) continue;
    const op = { insert: 'insert', delmin: 'delMin', changekey: 'changeKey', delete: 'delete' }[name.toLowerCase()];
    if (!op) throw Error(`Can't read the line "${raw.trim()}". Start it with insert, delMin, changeKey or delete.`);
    if (args.length !== names[name.toLowerCase()]) throw Error(`Can't read the line "${raw.trim()}". Write it like this: ${{ insert: 'insert 3 K', delMin: 'delMin', changeKey: 'changeKey 3 B', delete: 'delete 3' }[op]}`);
    if (args.length && !(/^\d+$/.test(args[0]) && +args[0] < 15)) throw Error(`"${args[0]}" can't be an index here. Use a whole number from 0 to 14.`);
    if (args[1]?.length > 5) throw Error(`"${args[1]}" is too long to draw. Use keys of at most 5 characters.`);
    ops.push({ op, ...(args.length ? { i: +args[0] } : {}), ...(args.length > 1 ? { key: args[1] } : {}) });
  }
  if (!ops.length) throw Error('Enter at least one line, such as: insert 0 it');
  if (ops.length > 100) throw Error('Use at most 100 lines.');
  const given = ops.filter(o => o.key !== undefined);
  if (given.every(o => /^-?\d+(\.\d+)?$/.test(o.key))) for (const o of given) o.key = +o.key;
  // Try it out, so that mistakes are reported here and not as exceptions in the run.
  const h = minHeap(compare);
  let room = 1;
  for (const { op, i, key } of ops) {
    if (op === 'delMin') { if (!h.size) throw Error('One of the delMin lines comes when the queue is empty.'); h.delMin(); continue; }
    if (op === 'insert' && h.has(i)) throw Error(`insert ${i} ${key}: index ${i} is already on the queue.`);
    if (op !== 'insert' && !h.has(i)) throw Error(`${op} ${i}: index ${i} is not on the queue at that point.`);
    if (op === 'delete') h.delete(i); else h.set(i, key);
    room = Math.max(room, h.size);
  }
  return { ops, room, maxN: Math.max(...ops.map(o => o.i ?? 0)) + 1 };
}

const inserts = words => words.map((w, i) => `insert ${i} ${w}`);
const random = () => {
  const r = n => Math.floor(Math.random() * n), letter = () => String.fromCharCode(65 + r(26));
  const on = [0, 1, 2, 3, 4, 5, 6, 7, 8], lines = inserts(on.map(letter));
  for (let q = 0; q < 4; q++) lines.push(`changeKey ${r(9)} ${letter()}`);
  lines.push(`delete ${r(9)}`, 'delMin', 'delMin');
  return lines.join('\n');
};
const tree = heapTreeView(), table = tableView();

export default {
  title: 'Indexed priority queue',
  source: 'https://algs4.cs.princeton.edu/24pq/IndexMinPQ.java.html',
  section: 'https://algs4.cs.princeton.edu/24pq/',
  file: '24pq/IndexMinPQ.java',
  java, pseudo, help, run, parse,
  actions: lineActions({ insert: ['index', 'key'], delMin: [], changeKey: ['index', 'key'], delete: ['index'] }),
  helpers: { swim: true, sink: true, greater: false, exch: false },
  views: { Both: [tree, table], Heap: [tree], Arrays: [table] },
  legend: [['', 'key, with its index below'], ['cmp', 'being looked at'], ['ex', 'moving'], ['dim', 'being removed']],
  input: { label: 'One operation per line', hint: 'insert, delMin, changeKey or delete. Indices go from 0 to 14, and keys are words or numbers.', rows: 8 },
  demos: [
    { name: 'algs4 example', text: [...inserts(['it', 'was', 'the', 'best', 'of', 'times', 'it', 'was', 'the', 'worst']), 'delMin', 'delMin', 'delMin'].join('\n') },
    { name: 'Changing keys', text: [...inserts([20, 35, 50, 40, 60, 70, 55]), 'changeKey 5 10', 'changeKey 0 65', 'changeKey 3 38'].join('\n') },
    { name: 'As used by Prim and Dijkstra', text: ['insert 0 0', 'delMin', 'insert 7 8', 'insert 4 9', 'insert 1 5', 'delMin', 'insert 3 20', 'insert 2 17', 'delMin', 'changeKey 2 15', 'insert 5 14', 'delMin', 'delMin', 'changeKey 2 14', 'delMin', 'delMin'].join('\n') },
    { name: 'Deleting from the middle', text: [...inserts([1, 10, 2, 11, 12, 3, 4, 13, 14]), 'delete 3', 'delete 1', 'delete 8'].join('\n') },
    { name: 'Random operations', text: random },
  ],
  notes: {
    title: 'Indexed minimum priority queue',
    about: 'Holds a collection of keys, each with an index of its own, and gives back the smallest one. The index makes it possible to change or delete any key while it is waiting.',
    facts: [
      ['insert, delMin, changeKey, delete', 'O(log n) each.'],
      ['contains, smallest key', 'O(1).'],
      ['Extra memory', 'Three arrays of length `maxN + 1`.'],
    ],
    watch: [
      '`pq[]` goes from a heap position to an index, and `qp[]` goes back from the index to the position. `exch` has to update both.',
      'The keys never move. Only the indices in `pq[]` do.',
      'An ordinary heap can only find its smallest key quickly. Here, `qp[]` finds any key at once, which is what makes `changeKey` fast.',
      'After `delete`, the key that fills the gap comes from another branch, so it may have to go up or down. That is why there is a `swim` and also a `sink`.',
      'Values in gray are left over, or mean "not on the queue". The columns of `pq[]` are heap positions, and the columns of the other two arrays are indices.',
    ],
  },
};
