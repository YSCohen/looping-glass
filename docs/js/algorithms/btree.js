import { lineActions } from '../actions.js';
import { compare } from '../keys.js';
import { parseTreeOps } from '../ops.js';
import { shuffled } from './bst.js';
import { btreeView } from '../views/btree.js';
import { stripView } from '../views/strip.js';

const java = `
public Value get(Key key) { //@get0
    if (key == null) throw new IllegalArgumentException("argument to get() is null"); //@get0.check
    return search(root, key, height); //@get0.search
}

private Value search(Node x, Key key, int ht) { //@sea
    Entry[] children = x.children; //@sea.children

    // external node
    if (ht == 0) { //@sea.if
        for (int j = 0; j < x.m; j++) { //@sea.for
            if (eq(key, children[j].key)) return (Value) children[j].val; //@sea.hit
        }
    }

    // internal node
    else {
        for (int j = 0; j < x.m; j++) { //@sea.for2
            if (j+1 == x.m || less(key, children[j+1].key)) //@sea.range
                return search(children[j].next, key, ht-1); //@sea.next
        }
    }
    return null; //@sea.null
}

public void put(Key key, Value val) { //@put0
    if (key == null) throw new IllegalArgumentException("argument key to put() is null"); //@put0.check
    Node u = insert(root, key, val, height); //@put0.insert
    n++; //@put0.n
    if (u == null) return; //@put0.return

    // need to split root
    Node t = new Node(2); //@put0.new
    t.children[0] = new Entry(root.children[0].key, null, root); //@put0.left
    t.children[1] = new Entry(u.children[0].key, null, u); //@put0.right
    root = t; //@put0.root
    height++; //@put0.height
}

private Node insert(Node h, Key key, Value val, int ht) { //@ins
    int j;
    Entry t = new Entry(key, val, null); //@ins.t

    // external node
    if (ht == 0) { //@ins.if
        for (j = 0; j < h.m; j++) { //@ins.for
            if (less(key, h.children[j].key)) break; //@ins.place
        }
    }

    // internal node
    else {
        for (j = 0; j < h.m; j++) { //@ins.for2
            if ((j+1 == h.m) || less(key, h.children[j+1].key)) { //@ins.range
                Node u = insert(h.children[j++].next, key, val, ht-1); //@ins.next
                if (u == null) return null; //@ins.null
                t.key = u.children[0].key; //@ins.key
                t.val = null; //@ins.val
                t.next = u; //@ins.link
                break; //@ins.break
            }
        }
    }

    for (int i = h.m; i > j; i--) //@ins.shift
        h.children[i] = h.children[i-1]; //@ins.move
    h.children[j] = t; //@ins.put
    h.m++; //@ins.m
    if (h.m < M) return null; //@ins.room
    else         return split(h); //@ins.split
}

// split node in half
private Node split(Node h) { //@split
    Node t = new Node(M/2); //@split.new
    h.m = M/2; //@split.m
    for (int j = 0; j < M/2; j++) //@split.for
        t.children[j] = h.children[M/2+j]; //@split.move
    return t; //@split.return
}
`;
const pseudo = `
get(key): //@get0
    return search(root, key, height) //@get0.search

search(x, key, ht): //@sea
    if ht = 0: //@sea.if
        if an entry of x has this key: return its value //@sea.hit
    otherwise:
        find the entry of x whose range key is in //@sea.range
        return search(child of that entry, key, ht - 1) //@sea.next
    return null //@sea.null

put(key, val): //@put0
    u ← insert(root, key, val, height) //@put0.insert
    if there is no u: stop //@put0.return
    // need to split root
    root ← new node with the old root and u as its children //@put0.root
    height ← height + 1 //@put0.height

insert(h, key, val, ht): //@ins
    t ← new entry with key and val //@ins.t
    if ht = 0: //@ins.if
        j ← position of the first larger key in h //@ins.place
    otherwise:
        find the entry of h whose range key is in //@ins.range
        u ← insert(child of that entry, key, val, ht - 1) //@ins.next
        if there is no u: return null //@ins.null
        t ← new entry with the smallest key of u, and a link to u //@ins.key
        j ← the position right after that child //@ins.link
    put t at position j of h //@ins.put
    if h has fewer than M entries: return null //@ins.room
    return split(h) //@ins.split

// split node in half
split(h): //@split
    t ← new node with the right half of the entries of h //@split.move
    h keeps the left half //@split.m
    return t //@split.return
`;
const help = {
  'get0': 'Returns the value of the key, or null if it is not there.',
  'get0.check': 'A key can\'t be null.',
  'get0.search': 'Start at the root. The height tells when the bottom is reached.',
  'sea': 'Looks for the key in the part of the tree below `x`, which has height `ht`.',
  'sea.children': 'The entries of this node.',
  'sea.if': 'Height 0 is the bottom level, where the keys and values are.',
  'sea.for': 'Look at every entry.',
  'sea.hit': 'Found it.',
  'sea.for2': 'Look for the child whose range the key is in.',
  'sea.range': 'Entry `j` covers the keys from its own up to the next entry\'s. The last entry has no upper limit.',
  'sea.next': 'Go down to that child.',
  'sea.null': 'The key is not in the only node where it could be.',
  'put0': 'Adds a key with a value. It does not check whether the key is already there.',
  'put0.check': 'A key can\'t be null.',
  'put0.insert': 'Start at the root. If the root was split, `u` is its new right half.',
  'put0.n': 'One more key.',
  'put0.return': 'The root was not split, so this is all.',
  'put0.new': 'The new root starts with two children.',
  'put0.left': 'The left child is the old root.',
  'put0.right': 'The right child is the half that was split off.',
  'put0.root': 'The tree grows at the top.',
  'put0.height': 'So every path from the root to the bottom gets longer by one.',
  'ins': 'Adds the key below `h`. If `h` had to be split, it returns the new half.',
  'ins.t': 'The entry that will go into this node.',
  'ins.if': 'The bottom level is where new keys go.',
  'ins.for': 'Look for the first larger key.',
  'ins.place': 'The new key goes in front of it.',
  'ins.for2': 'Look for the child whose range the key is in.',
  'ins.range': 'Entry `j` covers the keys from its own up to the next entry\'s. The last entry has no upper limit.',
  'ins.next': 'Go down to that child. `j++` makes `j` the place right after it, in case it has to be split.',
  'ins.null': 'The child was not split, so nothing changes in this node.',
  'ins.key': 'The child was split. The smallest key of the new half marks where its range begins.',
  'ins.val': 'Only the bottom level has values.',
  'ins.link': 'The new entry leads to the new half.',
  'ins.break': 'The place has been found.',
  'ins.shift': 'Move the larger entries one place to the right.',
  'ins.move': 'Start with the last one, so that nothing is overwritten.',
  'ins.put': 'Put the new entry in the gap.',
  'ins.m': 'The node has one more entry.',
  'ins.room': 'A node with fewer than `M` entries is fine.',
  'ins.split': 'A node with `M` entries is full, so split it now.',
  'split': 'Moves the right half of a full node to a new one.',
  'split.new': 'The new node gets `M/2` entries.',
  'split.m': 'The old node keeps the other `M/2`.',
  'split.for': 'Go through the right half.',
  'split.move': 'Copy the entries to the new node.',
  'split.return': 'The parent still has to make a link to it.',
};

const quiet = { step() {}, set() {}, count() {}, call: (line, how, body) => body() };
const many = (n, what) => `${n} ${n === 1 ? what : what === 'entry' ? 'entries' : what + 's'}`;

function run({ start, ops }, recorder, { M }) {
  let t = quiet, id = 0, height = 0, n = 0, phase = '', path = [], loose = null; // loose = [node, its new half], before the parent knows
  const node = entries => ({ id: 'n' + id++, entries }), entry = (k, val, next) => ({ id: id++, k, val, next }), results = [];
  let root = node([]);
  const K = x => `\`${x}\``;

  recorder.snapshot = ({ ex = [], cmp = [], at = null } = {}) => {
    const nodes = [], links = [];
    let cols = 0, rows = 0;
    const place = (h, ht, row) => { // returns the middle of the node
      const mine = { id: h.id, row, cls: h === at ? 'cmp' : '', cells: h.entries.map((e, i) => ({ id: e.id, k: e.k, sub: ht ? '' : e.val, cls: ex.includes(e) ? 'ex' : (ht && !i ? 'dim' : ht ? 'U' : '') + (cmp.includes(e) ? ' cmp' : '') })) };
      nodes.push(mine);
      rows = Math.max(rows, row + 1);
      const wide = Math.max(1, h.entries.length);
      if (!ht) { mine.x = cols; cols += wide + .6; return mine.x + wide / 2; }
      const mids = h.entries.flatMap((e, i) => {
        links.push({ a: h.id, i, b: e.next.id, cls: path.includes(h) && path.includes(e.next) ? 'hot' : '' });
        const m = place(e.next, ht - 1, row + 1);
        return loose?.[0] === e.next ? [m, place(loose[1], ht - 1, row + 1)] : [m];
      });
      mine.x = (mids[0] + mids.at(-1)) / 2 - wide / 2;
      cols = Math.max(cols, mine.x + wide + .6);
      return mine.x + wide / 2;
    };
    place(root, height, 0);
    if (loose?.[0] === root) place(loose[1], height, 0);
    const from = Math.min(0, ...nodes.map(x => x.x));
    return {
      phase, results: [...results], height, n,
      btree: { nodes: nodes.map(x => ({ ...x, x: x.x - from })), links, cols: cols - .6 - from, rows },
      strips: [{ name: 'returned', items: results.map(label => ({ label })) }],
    };
  };

  // The entry whose range has key in it, and why.
  const range = (h, key) => {
    let j = 0;
    while (j + 1 < h.entries.length && compare(key, h.entries[j + 1].k) >= 0) { t.count('compares'); j++; }
    if (j + 1 < h.entries.length) t.count('compares');
    const next = h.entries[j + 1], here = h.entries[j];
    const why = !j ? `${K(key)} is less than ${K(next.k)}, so it is in the range of the first child.`
      : next ? `${K(key)} is between ${K(here.k)} and ${K(next.k)}, so follow the link of ${K(here.k)}.` : `${K(key)} is not less than ${K(here.k)}, the last key here, so follow its link.`;
    return { j, why: key === here.k && j ? `The range of ${K(key)} begins with that key itself, so follow its link.` : why };
  };

  function search(x, key, ht) {
    path.push(x);
    t.count('nodes visited');
    if (!ht) {
      const e = x.entries.find(e => { t.count('compares'); return e.k === key; });
      if (e) t.step('sea.hit', `This is the bottom level, and ${K(key)} is here. Its value is ${e.val}.`, { at: x, ex: [e] });
      else t.step('sea.null', `This is the bottom level, and ${K(key)} is not in this node. So it is not in the tree.`, { at: x });
      return e ? e.val : 'null';
    }
    const { j, why } = range(x, key);
    return t.call('sea.next', { fn: 'search', vars: { key, ht: ht - 1 }, enter: why, marks: { at: x, cmp: [x.entries[j]] } }, () => search(x.entries[j].next, key, ht - 1));
  }

  function insert(h, key, val, ht) {
    path.push(h);
    t.count('nodes visited');
    let j, e;
    if (!ht) {
      j = h.entries.findIndex(x => { t.count('compares'); return compare(key, x.k) < 0; });
      if (j < 0) j = h.entries.length;
      t.set({ j });
      t.step('ins.place', !h.entries.length ? `The node is empty, so ${K(key)} goes in position 0.` : `This is the bottom level. ${K(key)} goes ${j < h.entries.length ? `in front of ${K(h.entries[j].k)}` : 'after all the other keys'}, in position ${j}.`, { at: h, cmp: h.entries[j] ? [h.entries[j]] : [] });
      e = entry(key, val, null);
    } else {
      const { j: i, why } = range(h, key), child = h.entries[i].next;
      const u = t.call('ins.next', { fn: 'insert', vars: { key, val, ht: ht - 1 }, enter: why, marks: { at: h, cmp: [h.entries[i]] } }, () => insert(child, key, val, ht - 1));
      path.pop();
      if (!u) { t.step('ins.null', 'The child still has room, so nothing changes here.', { at: h }); return null; }
      j = i + 1;
      t.set({ j });
      e = entry(u.entries[0].k, null, u);
      t.step('ins.key', `The child was split, so this node needs an entry for the new half. It gets the smallest key there, ${K(e.k)}.`, { at: h, cmp: [u.entries[0]] });
      loose = null;
    }
    h.entries.splice(j, 0, e);
    t.step('ins.put', `Put ${K(e.k)} in position ${j}. The node now has ${many(h.entries.length, 'entry')}.`, { at: h, ex: [e] });
    if (h.entries.length < M) { t.step('ins.room', `That is less than ${M}, so there is no need to split it.`, { at: h }); return null; }
    return t.call('ins.split', {
      helper: 'split', fn: 'split', vars: { M }, enter: `With ${M} entries, the node is full. Split it in half.`, marks: { at: h, cmp: h.entries },
      after: u => [`With ${M} entries, the node is full. Split it: ${u.entries.map(x => K(x.k)).join(', ')} ${u.entries.length > 1 ? 'move' : 'moves'} to a new node.`, { ex: u.entries }],
    }, () => {
      const u = node(h.entries.splice(M / 2));
      loose = [h, u];
      t.count('splits');
      t.step('split.move', `Move the last ${M / 2} entries to a new node.`, { ex: u.entries });
      t.step('split.return', 'No link leads to the new node yet. The parent has to add one.', { cmp: u.entries });
      return u;
    });
  }

  function put(key, val) {
    const u = t.call('put0.insert', { fn: 'insert', vars: { key, val, ht: height }, enter: `Put ${K(key)} in the tree, with value ${val}. Start at the root.`, marks: { at: root } }, () => insert(root, key, val, height));
    path = [];
    n++;
    if (!u) { t.step('put0.return', `The root was not split, so this is all. The tree has ${many(n, 'key')}.`); return; }
    loose = null;
    root = node([entry(root.entries[0].k, null, root), entry(u.entries[0].k, null, u)]);
    height++;
    t.set({ height });
    t.step('put0.root', `The root itself was split. Make a new root above the two halves. The height is now ${height}.`, { ex: root.entries });
  }
  start.forEach((k, i) => put(k, String(i)));
  t = recorder;

  for (const { op, args: [key, val] } of ops) {
    phase = `${op}(${key}${op === 'put' ? `, ${val}` : ''})`;
    path = [];
    t.call(null, { fn: op, vars: op === 'put' ? { key, val, height } : { key, height } }, () => {
      if (op === 'put') { put(key, val); return; }
      const r = t.call('get0.search', { fn: 'search', vars: { key, ht: height }, enter: `Look for ${K(key)}, starting at the root.`, marks: { at: root } }, () => search(root, key, height));
      results.push(r);
      t.step('get0.search', r === 'null' ? `${K(key)} is not in the tree.` : `The value of ${K(key)} is ${r}. The search visited ${many(height + 1, 'node')}.`);
    });
  }
}

function parse(text) {
  const input = parseTreeOps(text, { put: { kinds: ['key', 'value'], example: 'put K 10' }, get: { kinds: ['key'], example: 'get K' } }), seen = new Set();
  for (const k of [...input.start, ...input.ops.filter(o => o.op === 'put').map(o => o.args[0])]) {
    if (seen.has(k)) throw Error(`"${k}" is put in twice. This class doesn't look for keys that are already there, so it would store both.`);
    seen.add(k);
  }
  return input;
}
const puts = letters => [...letters].map((c, i) => `put ${c} ${i}`).join('\n');

export default {
  title: 'B-tree',
  source: 'https://algs4.cs.princeton.edu/62btree/BTree.java.html',
  section: 'https://algs4.cs.princeton.edu/62btree/',
  file: '62btree/BTree.java',
  java, pseudo, help, run, parse,
  options: [{ key: 'M', label: 'M', choices: [[4, '4'], [6, '6']] }],
  actions: lineActions({ put: ['key', 'value'], get: ['key'] }),
  helpers: { split: false },
  views: { Tree: [btreeView(), stripView()] },
  legend: [['', 'key and value'], ['U', 'where a range begins'], ['cmp', 'being looked at'], ['ex', 'found or new']],
  input: { label: 'One operation per line', hint: 'put with a key and a value, or get with a key. A first line such as "tree S E X A R" builds a tree before the run starts. Up to 16 different keys of at most 4 characters.', rows: 8 },
  demos: [
    { name: 'Keys in random order', text: puts('SEARCHXMPLT') },
    { name: 'Keys in order', text: puts('ABCDEFGHIJ') },
    { name: 'A split all the way to the root', text: 'tree A B C D E F G H I\nput J 9' },
    { name: 'Search hit and miss', text: 'tree S E A R C H X M P L T\nget M\nget T\nget G' },
    { name: 'Larger nodes', text: puts('SEARCHXMPLTBDF'), opts: { M: 6 } },
    { name: 'Random operations', text: () => { const c = shuffled('ABCDEFGHIJKLMNOPQRSTUVWXYZ'); return `tree ${c.slice(0, 8).join(' ')}\n${puts(c.slice(8, 13).join(''))}\nget ${c[4]}\nget ${c[20]}`; } },
  ],
  notes: {
    title: 'B-tree symbol table',
    about: 'Stores keys with values in a tree whose nodes hold many keys each. It is meant for data on a disk, where reading a block takes long, but a block can hold a lot. Databases and file systems use it.',
    facts: [
      ['get, put', 'Between log n to the base M and log n to the base M/2 nodes, each of which is one block. With M = 1000, a billion keys need only 3 or 4.'],
      ['Extra memory', 'Every node except the root is at least half full.'],
    ],
    watch: [
      'All the keys are on the bottom level. The levels above have copies of some of them, which only show the way.',
      'The first key of an inner node is grayed out, because the code never compares anything with it. Everything smaller than the second key goes to the first child.',
      'The tree grows at the top. That is why all the paths from the root to the bottom always have the same length.',
      '`M` is 4 here so that nodes split often. In real use, a node is as large as a block on the disk, and `M` can be over a thousand.',
      'This `put` doesn\'t check whether a key is already there. The page doesn\'t let you add one twice.',
      'A red-black tree is balanced too, but has only one key in each node. With the data on a disk, it would have to read many more blocks.',
    ],
  },
};
