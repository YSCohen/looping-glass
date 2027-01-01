import { lineActions } from '../actions.js';
import { compare } from '../keys.js';
import { parseTreeOps } from '../ops.js';
import { shuffled } from './bst.js';
import { drawer, sizeOf, insertPlain } from '../tree.js';
import { binaryTreeView } from '../views/binary-tree.js';
import { stripView } from '../views/strip.js';

const java = `
public Key floor(Key key) { //@flo0
    if (key == null) throw new IllegalArgumentException("argument to floor() is null");
    if (isEmpty()) throw new NoSuchElementException("calls floor() with empty symbol table");
    Node node = floor(root, key); //@flo0.root
    if (node == null) throw new NoSuchElementException("argument to floor() is too small"); //@flo0.none
    else return node.key; //@flo0.return
}

private Node floor(Node node, Key key) { //@flo
    if (node == null) return null; //@flo.null
    int cmp = key.compareTo(node.key); //@flo.cmp
    if (cmp == 0) return node; //@flo.hit
    if (cmp <  0) return floor(node.left, key); //@flo.left
    Node t = floor(node.right, key); //@flo.right
    if (t != null) return t; //@flo.t
    else return node; //@flo.node
}

public Key ceiling(Key key) { //@cei0
    if (key == null) throw new IllegalArgumentException("argument to ceiling() is null");
    if (isEmpty()) throw new NoSuchElementException("calls ceiling() with empty symbol table");
    Node node = ceiling(root, key); //@cei0.root
    if (node == null) throw new NoSuchElementException("argument to ceiling() is too large"); //@cei0.none
    else return node.key; //@cei0.return
}

private Node ceiling(Node node, Key key) { //@cei
    if (node == null) return null; //@cei.null
    int cmp = key.compareTo(node.key); //@cei.cmp
    if (cmp == 0) return node; //@cei.hit
    if (cmp < 0) {
        Node t = ceiling(node.left, key); //@cei.left
        if (t != null) return t; //@cei.t
        else return node; //@cei.node
    }
    return ceiling(node.right, key); //@cei.right
}

public Key select(int rank) { //@sel0
    if (rank < 0 || rank >= size()) {
        throw new IllegalArgumentException("argument to select() is invalid: " + rank); //@sel0.none
    }
    return select(root, rank); //@sel0.root
}

private Key select(Node node, int rank) { //@sel
    if (node == null) return null;
    int leftSize = size(node.left); //@sel.size
    if      (leftSize > rank) return select(node.left,  rank); //@sel.left
    else if (leftSize < rank) return select(node.right, rank - leftSize - 1); //@sel.right
    else                      return node.key; //@sel.hit
}

public int rank(Key key) { //@rank0
    if (key == null) throw new IllegalArgumentException("argument to rank() is null");
    return rank(key, root); //@rank0.root
}

private int rank(Key key, Node node) { //@rank
    if (node == null) return 0; //@rank.null
    int cmp = key.compareTo(node.key); //@rank.cmp
    if      (cmp < 0) return rank(key, node.left); //@rank.left
    else if (cmp > 0) return 1 + size(node.left) + rank(key, node.right); //@rank.right
    else              return size(node.left); //@rank.hit
}

public Iterable<Key> keys(Key lo, Key hi) { //@keys0
    if (lo == null) throw new IllegalArgumentException("first argument to keys() is null");
    if (hi == null) throw new IllegalArgumentException("second argument to keys() is null");

    Queue<Key> queue = new Queue<Key>(); //@keys0.queue
    keys(root, queue, lo, hi); //@keys0.root
    return queue; //@keys0.return
}

private void keys(Node node, Queue<Key> queue, Key lo, Key hi) { //@keys
    if (node == null) return; //@keys.null
    int cmplo = lo.compareTo(node.key); //@keys.lo
    int cmphi = hi.compareTo(node.key); //@keys.hi
    if (cmplo < 0) keys(node.left, queue, lo, hi); //@keys.left
    if (cmplo <= 0 && cmphi >= 0) queue.enqueue(node.key); //@keys.add
    if (cmphi > 0) keys(node.right, queue, lo, hi); //@keys.right
}
`;

const pseudo = `
floor(key): //@flo0
    node ← floor(root, key) //@flo0.root
    if there is no node: error, key is too small //@flo0.none
    else: return the key of node //@flo0.return

floor(node, key): //@flo
    if there is no node: return nothing //@flo.null
    compare key with the key of node //@flo.cmp
    if equal: return node //@flo.hit
    if smaller: return floor(left child, key) //@flo.left
    t ← floor(right child, key) //@flo.right
    if t is a node: return t //@flo.t
    else: return node //@flo.node

ceiling(key): //@cei0
    node ← ceiling(root, key) //@cei0.root
    if there is no node: error, key is too large //@cei0.none
    else: return the key of node //@cei0.return

ceiling(node, key): //@cei
    if there is no node: return nothing //@cei.null
    compare key with the key of node //@cei.cmp
    if equal: return node //@cei.hit
    if smaller:
        t ← ceiling(left child, key) //@cei.left
        if t is a node: return t //@cei.t
        else: return node //@cei.node
    return ceiling(right child, key) //@cei.right

select(rank): //@sel0
    if there is no such rank: error //@sel0.none
    return select(root, rank) //@sel0.root

select(node, rank): //@sel
    leftSize ← size of the left subtree //@sel.size
    if leftSize > rank: return select(left child, rank) //@sel.left
    if leftSize < rank: return select(right child, rank - leftSize - 1) //@sel.right
    else: return the key of node //@sel.hit

rank(key): //@rank0
    return rank(key, root) //@rank0.root

rank(key, node): //@rank
    if there is no node: return 0 //@rank.null
    compare key with the key of node //@rank.cmp
    if smaller: return rank(key, left child) //@rank.left
    if larger: return 1 + size of the left subtree + rank(key, right child) //@rank.right
    if equal: return size of the left subtree //@rank.hit

keys(lo, hi): //@keys0
    queue ← empty queue //@keys0.queue
    keys(root, queue, lo, hi) //@keys0.root
    return queue //@keys0.return

keys(node, queue, lo, hi): //@keys
    if there is no node: return //@keys.null
    compare lo with the key of node //@keys.lo
    compare hi with the key of node //@keys.hi
    if lo is smaller: keys(left child, queue, lo, hi) //@keys.left
    if the key is from lo to hi: add it to the queue //@keys.add
    if hi is larger: keys(right child, queue, lo, hi) //@keys.right
`;

const help = {
  'flo0': 'Returns the largest key that is less than or equal to `key`.',
  'flo0.root': 'Start at the root.',
  'flo0.none': 'Every key in the tree is larger than `key`.',
  'flo0.return': 'Return the key of the node that was found.',
  'flo': 'Looks for the floor of `key` in the subtree under `node`.',
  'flo.null': 'There is nothing here. A node further up may still be the answer.',
  'flo.cmp': 'One compare tells where the floor can be.',
  'flo.hit': 'The key itself is in the tree, and nothing can be closer.',
  'flo.left': 'This node is too large, and so is everything to its right. The floor must be on the left.',
  'flo.right': 'This node is small enough, but there may be a larger key on the right that is also small enough.',
  'flo.t': 'A better one was found on the right.',
  'flo.node': 'Nothing on the right is small enough, so this node is the answer.',
  'cei0': 'Returns the smallest key that is greater than or equal to `key`.',
  'cei0.root': 'Start at the root.',
  'cei0.none': 'Every key in the tree is smaller than `key`.',
  'cei0.return': 'Return the key of the node that was found.',
  'cei': 'Looks for the ceiling of `key` in the subtree under `node`. It is `floor` with left and right exchanged.',
  'cei.null': 'There is nothing here. A node further up may still be the answer.',
  'cei.cmp': 'One compare tells where the ceiling can be.',
  'cei.hit': 'The key itself is in the tree, and nothing can be closer.',
  'cei.left': 'This node is large enough, but there may be a smaller key on the left that is also large enough.',
  'cei.t': 'A better one was found on the left.',
  'cei.node': 'Nothing on the left is large enough, so this node is the answer.',
  'cei.right': 'This node is too small, and so is everything to its left. The ceiling must be on the right.',
  'sel0': 'Returns the key that has exactly `rank` smaller keys.',
  'sel0.none': 'Ranks go from 0 to one less than the number of keys.',
  'sel0.root': 'Start at the root.',
  'sel': 'Looks for the key with the given rank in the subtree under `node`.',
  'sel.size': 'This many keys in the subtree come before `node`.',
  'sel.left': 'There are more keys on the left than have to be skipped, so the answer is one of them.',
  'sel.right': 'Skip the left subtree and `node` itself. Among the keys on the right, the rank is that much lower.',
  'sel.hit': 'Exactly `rank` keys come before `node`, so this is the one.',
  'rank0': 'Returns the number of keys that are less than `key`.',
  'rank0.root': 'Start at the root.',
  'rank': 'Counts the keys less than `key` in the subtree under `node`.',
  'rank.null': 'No keys here.',
  'rank.cmp': 'One compare tells which keys are certainly smaller.',
  'rank.left': '`node` and everything to its right are larger, so none of them count.',
  'rank.right': '`node` and its whole left subtree are smaller, so count them all at once. Then count the smaller ones on the right.',
  'rank.hit': 'Only the keys on the left are smaller than `node`.',
  'keys0': 'Returns all keys from `lo` to `hi`, in order.',
  'keys0.queue': 'The keys are collected here.',
  'keys0.root': 'Start at the root.',
  'keys0.return': 'Return the collected keys.',
  'keys': 'Collects the keys from `lo` to `hi` in the subtree under `node`.',
  'keys.null': 'No keys here.',
  'keys.lo': 'Is `lo` to the left of `node`?',
  'keys.hi': 'Is `hi` to the right of `node`?',
  'keys.left': 'There can be keys in the range on the left only if `lo` is less than this key.',
  'keys.add': 'This comes between the two calls, so the keys are added in order.',
  'keys.right': 'There can be keys in the range on the right only if `hi` is greater than this key.',
};

const K = x => `\`${x.k}\``, name = x => x ? x.k : 'null', many = n => `${n} key${n === 1 ? '' : 's'}`;

function run({ start, ops }, t) {
  const draw = drawer(x => x.size), results = [];
  let root = null, id = 0, phase = '', queue = null, sure = []; // sure: nodes shown as best so far, or as counted
  start.forEach(k => { root = insertPlain(root, { id: id++, k, left: null, right: null, size: 1 }); });
  t.snapshot = marks => ({
    tree: draw(root, { done: sure, ...marks }), phase, results: [...results],
    strips: [{ name: queue ? 'queue' : 'returned', items: (queue ?? results).map(label => ({ label })) }],
  });
  const down = (fn, line, x, side, vars, enter, body) => t.call(line, { fn, vars: { node: name(x[side]), ...vars }, enter, marks: { cmp: x, focus: x } }, () => body(x[side]));
  const under = x => { const out = []; const walk = y => { if (y) { walk(y.left); out.push(y); walk(y.right); } }; walk(x); return out; };

  // floor and ceiling are the same with left and right exchanged. `p` is the prefix of the tags.
  function nearest(fn, p, x, key) {
    const lower = fn === 'floor', near = lower ? 'left' : 'right', far = lower ? 'right' : 'left';
    if (!x) { t.step(`${p}.null`, 'There is nothing here.', { focus: null }); return null; }
    t.count('compares');
    const c = compare(key, x.k), than = c < 0 ? 'less' : 'greater', again = side => y => nearest(fn, p, y, key);
    if (!c) { t.step(`${p}.hit`, `\`${key}\` itself is in the tree, so that is the answer.`, { ex: x, focus: x }); return x; }
    if (c < 0 === lower) return down(fn, `${p}.${near}`, x, near, { key }, `\`${key}\` is ${than} than ${K(x)}, so ${K(x)} is too ${lower ? 'large' : 'small'}. Go ${near}.`, again());
    const old = sure;
    sure = [x];
    const r = down(fn, `${p}.${far}`, x, far, { key }, `\`${key}\` is ${than} than ${K(x)}, so ${K(x)} is possible. Go ${far} to look for something closer.`, again());
    t.set({ t: name(r) });
    sure = old;
    if (r) t.step(`${p}.t`, `${K(r)} is closer to \`${key}\` than ${K(x)} is, so return ${K(r)}.`, { ex: r, focus: x });
    else t.step(`${p}.node`, `Nothing closer was found on the ${far}, so return ${K(x)}.`, { ex: x, focus: x });
    return r ?? x;
  }

  function select(x, rank) {
    const leftSize = sizeOf(x.left);
    t.set({ leftSize });
    const here = `The left subtree of ${K(x)} has ${many(leftSize)}`;
    if (leftSize > rank) return down('select', 'sel.left', x, 'left', { rank }, `${here}, more than ${rank}, so the answer is on the left.`, y => select(y, rank));
    if (leftSize < rank) return down('select', 'sel.right', x, 'right', { rank: rank - leftSize - 1 }, `${here}. Skip ${leftSize ? 'those and ' : ''}${K(x)} itself, and look on the right for rank \`${rank} − ${leftSize} − 1 = ${rank - leftSize - 1}\`.`, y => select(y, rank - leftSize - 1));
    t.step('sel.hit', `${here}, exactly as many as have to come before the answer. So it is ${K(x)}.`, { ex: x, focus: x });
    return x.k;
  }

  function rank(x, key) {
    if (!x) { t.step('rank.null', 'There is nothing here, so return 0.', { focus: null }); return 0; }
    t.count('compares');
    const c = compare(key, x.k), left = sizeOf(x.left);
    if (!c) {
      sure = [...sure, ...under(x.left)];
      t.step('rank.hit', `Found \`${key}\`. ${left ? `The ${many(left)} in its left subtree ${left > 1 ? 'are' : 'is'} smaller` : 'Nothing is in its left subtree'}, so return ${left}.`, { ex: x, focus: x });
      return left;
    }
    if (c < 0) return down('rank', 'rank.left', x, 'left', { key }, `\`${key}\` is less than ${K(x)}, so nothing from ${K(x)} on counts. Go left.`, y => rank(y, key));
    sure = [...sure, x, ...under(x.left)];
    const r = down('rank', 'rank.right', x, 'right', { key }, `\`${key}\` is greater than ${K(x)}. Count ${K(x)}${left ? ` and the ${left} in its left subtree` : ''}, then go right.`, y => rank(y, key));
    t.step('rank.right', `Back at ${K(x)}: \`1 + ${left} + ${r} = ${1 + left + r}\`.`, { cmp: x, focus: x });
    return 1 + left + r;
  }

  function range(x, lo, hi) {
    if (!x) return;
    t.count('compares');
    t.count('compares');
    const a = compare(lo, x.k), b = compare(hi, x.k), inside = a <= 0 && b >= 0, args = { lo, hi };
    if (a < 0 && x.left) down('keys', 'keys.left', x, 'left', args, `${K(x)} is greater than \`${lo}\`, so there can be keys in the range on the left.`, y => range(y, lo, hi));
    else t.step('keys.left', a < 0 ? `${K(x)} has no left child.` : `${K(x)} is not greater than \`${lo}\`, so skip everything on the left.`, { cmp: x, focus: x });
    if (inside) { queue.push(x.k); sure = [...sure, x]; }
    t.step('keys.add', inside ? `${K(x)} is in the range, so add it to the queue.` : `${K(x)} is not in the range.`, { cmp: x, focus: x });
    if (b > 0 && x.right) down('keys', 'keys.right', x, 'right', args, `${K(x)} is less than \`${hi}\`, so there can be keys in the range on the right.`, y => range(y, lo, hi));
    else t.step('keys.right', b > 0 ? `${K(x)} has no right child.` : `${K(x)} is not less than \`${hi}\`, so skip everything on the right.`, { cmp: x, focus: x });
  }

  for (const { op, args: [x, y] } of ops) {
    phase = `${op}(${op === 'keys' ? `${x}, ${y}` : x})`;
    sure = [];
    queue = null;
    t.call(null, { fn: op, vars: op === 'keys' ? { lo: x, hi: y } : op === 'select' ? { rank: x } : { key: x } }, () => {
      const go = (line, vars, enter, body) => t.call(line, { fn: op, vars: { node: name(root), ...vars }, enter }, body);
      if (op === 'floor' || op === 'ceiling') {
        const p = op.slice(0, 3), lower = op === 'floor';
        const r = go(`${p}0.root`, { key: x }, `Look for the ${lower ? 'largest key that is at most' : 'smallest key that is at least'} \`${x}\`.`, () => nearest(op, p, root, x));
        t.set({ node: name(r) });
        results.push(r ? r.k : 'error');
        if (r) t.step(`${p}0.return`, `The ${op} of \`${x}\` is ${K(r)}.`, { ex: r });
        else t.step(`${p}0.none`, `Every key in the tree is ${lower ? 'larger' : 'smaller'} than \`${x}\`, so it has no ${op}. The real code throws an exception here.`);
      } else if (op === 'select') {
        if (x >= root.size) {
          results.push('error');
          t.step('sel0.none', `The tree has ${many(root.size)}, so the ranks go from 0 to ${root.size - 1}. The real code throws an exception here.`);
          return;
        }
        const r = go('sel0.root', { rank: x }, `Look for the key with exactly ${x} smaller key${x === 1 ? '' : 's'}.`, () => select(root, x));
        results.push(r);
        t.step('sel0.root', `The key of rank ${x} is \`${r}\`.`);
      } else if (op === 'rank') {
        const r = go('rank0.root', { key: x }, `Count the keys that are less than \`${x}\`.`, () => rank(root, x));
        results.push(r);
        t.step('rank0.root', `${r} key${r === 1 ? ' is' : 's are'} less than \`${x}\`.`);
      } else {
        queue = [];
        t.step('keys0.queue', 'Start with an empty queue.');
        go('keys0.root', { lo: x, hi: y }, `Collect the keys from \`${x}\` to \`${y}\`, starting at the root.`, () => range(root, x, y));
        results.push(queue.join(' '));
        t.step('keys0.return', queue.length ? `Found ${many(queue.length)}, in order.` : 'No keys are in this range.');
      }
    });
  }
}

function parse(text) {
  const input = parseTreeOps(text, {
    floor: { kinds: ['key'], example: 'floor G' }, ceiling: { kinds: ['key'], example: 'ceiling Q' }, select: { kinds: ['rank'], example: 'select 3' },
    rank: { kinds: ['key'], example: 'rank M' }, keys: { kinds: ['key', 'key'], example: 'keys F T' },
  });
  if (!input.start.length) throw Error('The first line has to give the keys of the tree, such as: tree S E X A R C H M');
  return input;
}
const random = () => {
  const c = shuffled('ABCDEFGHIJKLMNOP'), r = Math.floor(Math.random() * 11);
  return `tree ${c.slice(0, 11).join(' ')}\nfloor ${c[12]}\nceiling ${c[13]}\nselect ${r}\nrank ${c[r]}\nkeys ${[c[14], c[15]].sort().join(' ')}`;
};
const tree = 'tree S E X A R C H M\n';

export default {
  title: 'Ordered operations in a BST',
  source: 'https://algs4.cs.princeton.edu/32bst/BST.java.html',
  section: 'https://algs4.cs.princeton.edu/32bst/',
  file: '32bst/BST.java',
  java, pseudo, help, run, parse,
  actions: lineActions({ floor: ['key'], ceiling: ['key'], select: ['rank'], rank: ['key'], keys: ['low key', 'high key'] }),
  helpers: {},
  views: { Tree: [binaryTreeView(), stripView()] },
  legend: [['', 'key, with subtree size below'], ['cmp', 'being looked at'], ['done', 'possible answer, or counted'], ['ex', 'answer'], ['dim', 'outside this subtree']],
  input: { label: 'A tree, then one operation per line', hint: 'The first line gives the keys, in the order they are added. Then floor, ceiling or rank with a key, select with a number, or keys with two keys. Up to 16 different keys of at most 4 characters.', rows: 8 },
  demos: [
    { name: 'Floor', text: tree + 'floor G\nfloor D\nfloor S' },
    { name: 'Ceiling', text: tree + 'ceiling Q\nceiling F' },
    { name: 'Select', text: tree + 'select 3\nselect 0\nselect 7' },
    { name: 'Rank', text: tree + 'rank M\nrank T\nrank A' },
    { name: 'Range search', text: tree + 'keys F T' },
    { name: 'Keys that are not there', text: tree + 'floor 0\nceiling Z\nrank Z\nselect 8\nkeys I L' },
    { name: 'rank and select undo each other', text: tree + 'rank H\nselect 4' },
    { name: 'Random operations', text: random },
  ],
  notes: {
    title: 'Ordered operations in a binary search tree',
    about: 'Answers questions about the order of the keys: the nearest key below or above a given one, how many keys are smaller, which key has a given rank, and which keys are in a range.',
    facts: [
      ['floor, ceiling, rank, select', 'O(h), where h is the height of the tree.'],
      ['keys(lo, hi)', 'O(h) plus the number of keys in the range.'],
      ['Extra memory', '`rank` and `select` need the size of every subtree, which `put` and `delete` keep up to date.'],
    ],
    watch: [
      '`floor` goes left when a key is too large. When a key is small enough, it is a possible answer, but something closer can still be on the right.',
      '`rank` counts whole subtrees at once, using their sizes. It never looks at the keys inside them.',
      'A range search skips every subtree that can\'t hold a key in the range.',
      'A hash table has no quick way of doing any of these.',
    ],
  },
};
