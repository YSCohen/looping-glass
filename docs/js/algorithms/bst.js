import { lineActions } from '../actions.js';
import { compare } from '../keys.js';
import { parseTreeOps } from '../ops.js';
import { drawer, linkOf, sizeOf, insertPlain } from '../tree.js';
import { binaryTreeView } from '../views/binary-tree.js';
import { stripView } from '../views/strip.js';

const java = `
public Value get(Key key) { //@get0
    return get(root, key); //@get0.root
}

private Value get(Node node, Key key) { //@get
    if (key == null) throw new IllegalArgumentException("calls get() with a null key");
    if (node == null) return null; //@get.null
    int cmp = key.compareTo(node.key); //@get.cmp
    if      (cmp < 0) return get(node.left, key); //@get.left
    else if (cmp > 0) return get(node.right, key); //@get.right
    else              return node.val; //@get.hit
}

public void put(Key key, Value val) { //@put0
    if (key == null) throw new IllegalArgumentException("calls put() with a null key");
    if (val == null) {
        delete(key); //@put0.delete
        return;
    }
    root = put(root, key, val); //@put0.root
    assert check();
}

private Node put(Node node, Key key, Value val) { //@put
    if (node == null) return new Node(key, val, 1); //@put.null
    int cmp = key.compareTo(node.key); //@put.cmp
    if      (cmp < 0) node.left  = put(node.left,  key, val); //@put.left
    else if (cmp > 0) node.right = put(node.right, key, val); //@put.right
    else              node.val   = val; //@put.val
    node.size = 1 + size(node.left) + size(node.right); //@put.size
    return node; //@put.return
}

public void delete(Key key) { //@del0
    if (key == null) throw new IllegalArgumentException("calls delete() with a null key");
    root = delete(root, key); //@del0.root
    assert check();
}

private Node delete(Node node, Key key) { //@del
    if (node == null) return null; //@del.null

    int cmp = key.compareTo(node.key); //@del.cmp
    if      (cmp < 0) node.left  = delete(node.left,  key); //@del.left
    else if (cmp > 0) node.right = delete(node.right, key); //@del.right
    else {
        if (node.right == null) return node.left; //@del.noRight
        if (node.left  == null) return node.right; //@del.noLeft
        Node temp = node; //@del.temp
        node = min(temp.right); //@del.min
        node.right = deleteMin(temp.right); //@del.newRight
        node.left = temp.left; //@del.newLeft
    }
    node.size = size(node.left) + size(node.right) + 1; //@del.size
    return node; //@del.return
}

private Node min(Node node) { //@min
    if (node.left == null) return node; //@min.hit
    else                   return min(node.left); //@min.left
}

private Node deleteMin(Node node) { //@dm
    if (node.left == null) return node.right; //@dm.hit
    node.left = deleteMin(node.left); //@dm.left
    node.size = size(node.left) + size(node.right) + 1; //@dm.size
    return node; //@dm.return
}
`;

const pseudo = `
get(key): //@get0
    return get(root, key) //@get0.root

get(node, key): //@get
    if there is no node: return nothing //@get.null
    compare key with the key of node //@get.cmp
    if smaller: return get(left child, key) //@get.left
    if larger: return get(right child, key) //@get.right
    if equal: return the value of node //@get.hit

put(key, val): //@put0
    root ← put(root, key, val) //@put0.root

put(node, key, val): //@put
    if there is no node: return a new node with key and val //@put.null
    compare key with the key of node //@put.cmp
    if smaller: left child ← put(left child, key, val) //@put.left
    if larger: right child ← put(right child, key, val) //@put.right
    if equal: value of node ← val //@put.val
    size of node ← 1 + sizes of its children //@put.size
    return node //@put.return

delete(key): //@del0
    root ← delete(root, key) //@del0.root

delete(node, key): //@del
    if there is no node: return nothing //@del.null
    compare key with the key of node //@del.cmp
    if smaller: left child ← delete(left child, key) //@del.left
    if larger: right child ← delete(right child, key) //@del.right
    if equal:
        if node has no right child: return its left child //@del.noRight
        if node has no left child: return its right child //@del.noLeft
        temp ← node //@del.temp
        node ← min(right child of temp) //@del.min
        right child of node ← deleteMin(right child of temp) //@del.newRight
        left child of node ← left child of temp //@del.newLeft
    size of node ← 1 + sizes of its children //@del.size
    return node //@del.return

min(node): //@min
    if node has no left child: return node //@min.hit
    else: return min(left child) //@min.left

deleteMin(node): //@dm
    if node has no left child: return its right child //@dm.hit
    left child ← deleteMin(left child) //@dm.left
    size of node ← 1 + sizes of its children //@dm.size
    return node //@dm.return
`;

const help = {
  'get0': 'Returns the value that is stored with `key`, or null.',
  'get0.root': 'Start at the root.',
  'get': 'Looks for `key` in the subtree under `node`.',
  'get.null': 'The search has run off the tree. If `key` were in the tree, it would have been here.',
  'get.cmp': 'One compare tells which subtree `key` has to be in.',
  'get.left': 'All smaller keys are in the left subtree.',
  'get.right': 'All larger keys are in the right subtree.',
  'get.hit': 'Found it.',
  'put0': 'Stores `val` with `key`. If `key` is already in the tree, its value is replaced.',
  'put0.delete': 'Putting null means removing the key.',
  'put0.root': 'The root changes only when the tree is empty. Otherwise, `put` returns the same root.',
  'put': 'Puts `key` in the subtree under `node`, and returns the top of that subtree.',
  'put.null': 'This is where a search for `key` ends, so this is where it belongs. The caller attaches the new node.',
  'put.cmp': 'Go the same way as a search would.',
  'put.left': 'The left link is set to whatever comes back. Usually that is the same node as before.',
  'put.right': 'The right link is set to whatever comes back. Usually that is the same node as before.',
  'put.val': '`key` is already in the tree, so only the value changes.',
  'put.size': 'This runs on the way back up, so the sizes below are already right.',
  'put.return': 'The caller sets its link to this node.',
  'del0': 'Removes `key` and its value, if it is in the tree.',
  'del0.root': 'The root changes only if it is the one that is removed.',
  'del': 'Removes `key` from the subtree under `node`, and returns the top of what is left.',
  'del.null': '`key` is not in the tree, so nothing changes.',
  'del.cmp': 'Go the same way as a search would.',
  'del.left': 'The left link is set to whatever comes back.',
  'del.right': 'The right link is set to whatever comes back.',
  'del.noRight': 'With at most one child, the child simply takes the node\'s place. This also covers a node without any children.',
  'del.noLeft': 'The same on the other side.',
  'del.temp': 'Keep hold of the node that is being removed. Its two subtrees are still needed.',
  'del.min': 'The next larger key, the successor, is the smallest one in the right subtree. It can take this place without upsetting the order.',
  'del.newRight': 'Take the successor out of the right subtree. What is left of that subtree goes under it.',
  'del.newLeft': 'The left subtree stays as it was. All its keys are smaller than the successor.',
  'del.size': 'This runs on the way back up, so the sizes below are already right.',
  'del.return': 'The caller sets its link to this node.',
  'min': 'Finds the smallest key in the subtree under `node`.',
  'min.hit': 'Nothing is to the left, so nothing is smaller.',
  'min.left': 'Smaller keys are always to the left.',
  'dm': 'Removes the smallest key from the subtree under `node`.',
  'dm.hit': 'This node is the smallest. Its right subtree takes its place.',
  'dm.left': 'Go left until there is no left child.',
  'dm.size': 'One key less on the way back up.',
  'dm.return': 'The caller sets its link to this node.',
};

const K = x => `\`${x.k}\``, name = x => x ? x.k : 'null', keys = n => `${n} key${n === 1 ? '' : 's'}`;

function run({ start, ops }, t) {
  const top = { root: null }, root = linkOf(top, 'root'), draw = drawer(x => x.val), results = [];
  let id = 0, phase = '';
  const make = (k, val) => ({ id: id++, k, val, left: null, right: null, size: 1 });
  start.forEach((k, i) => { top.root = insertPlain(top.root, make(k, i)); });
  t.snapshot = marks => ({ tree: draw(top.root, marks), phase, results: [...results], strips: [{ name: 'returned', items: results.map(r => ({ label: r })) }] });
  const total = () => top.root ? `The tree has ${keys(top.root.size)}.` : 'The tree is empty.';

  // Compares and goes down one side. Returns what the call returned.
  const descend = (fn, x, key, tags, args, body) => {
    const side = compare(key, x.k) < 0 ? 'left' : 'right', line = tags[side], link = linkOf(x, side), before = link.get();
    t.count('compares');
    const r = t.call(line, {
      fn, vars: { node: name(before), key, ...args }, marks: { cmp: x, focus: x },
      enter: `\`${key}\` is ${side === 'left' ? 'less' : 'greater'} than ${K(x)}, so go ${side}.`,
    }, () => body(link));
    return { r, line, side, changed: link.get() !== before, now: link.get() };
  };

  function get(x, key) {
    if (!x) { t.step('get.null', `There is nothing here, so \`${key}\` is not in the tree.`, { focus: null }); return 'null'; }
    if (key !== x.k) return descend('get', x, key, { left: 'get.left', right: 'get.right' }, {}, l => get(l.get(), key)).r;
    t.count('compares');
    t.step('get.hit', `Found \`${key}\`. Its value is ${x.val}.`, { ex: x, focus: x });
    return x.val;
  }

  function put(link, key, val) {
    const x = link.get();
    if (!x) {
      const n = make(key, val);
      link.set(n);
      t.step('put.null', `There is nothing here, so this is the place for \`${key}\`. Make a new node.`, { ex: n, hot: n });
      return true;
    }
    if (key === x.k) {
      const old = x.val;
      t.count('compares');
      x.val = val;
      t.step('put.val', `\`${key}\` is already in the tree, so change its value from ${old} to ${val}.`, { ex: x, focus: x });
      return false;
    }
    const { r: added } = descend('put', x, key, { left: 'put.left', right: 'put.right' }, { val }, l => put(l, key, val));
    if (added) {
      x.size++;
      t.step('put.size', `On the way back up: the subtree of ${K(x)} now has ${keys(x.size)}.`, { cmp: x, focus: x });
    }
    return added;
  }

  const min = x => {
    if (!x.left) { t.step('min.hit', `${K(x)} has no left child, so it is the smallest.`, { cmp: x, focus: x }); return x; }
    return t.call('min.left', { fn: 'min', vars: { node: x.left.k }, enter: `${K(x)} has a left child, so go left.`, marks: { cmp: x, focus: x } }, () => min(x.left));
  };
  // `marks` keeps the picture still while the successor is lifted out.
  const deleteMin = (link, marks) => {
    const x = link.get();
    if (!x.left) {
      t.step('dm.hit', `${K(x)} is the smallest. Its place goes to ${x.right ? `its right child, ${K(x.right)}` : 'nothing, because it has no right child'}.`, { ...marks, ex: x });
      link.set(x.right);
      return;
    }
    t.call('dm.left', { fn: 'deleteMin', vars: { node: x.left.k }, enter: `${K(x)} has a left child, so go left.`, marks: { ...marks, cmp: x } }, () => deleteMin(linkOf(x, 'left'), marks));
    x.size--;
    t.step('dm.size', `The subtree of ${K(x)} now has ${keys(x.size)}.`, { ...marks, cmp: x });
  };

  function del(link, key) {
    const x = link.get();
    if (!x) { t.step('del.null', `There is nothing here, so \`${key}\` is not in the tree. Nothing changes.`, { focus: null }); return false; }
    if (key !== x.k) {
      const { r: removed, line, side, changed, now } = descend('delete', x, key, { left: 'del.left', right: 'del.right' }, {}, l => del(l, key));
      if (changed) t.step(line, now ? `The ${side} link of ${K(x)} now leads to ${K(now)}.` : `${K(x)} no longer has a ${side} child.`, { cmp: x, ex: now, hot: now });
      if (removed) {
        x.size--;
        t.step('del.size', `On the way back up: the subtree of ${K(x)} now has ${keys(x.size)}.`, { cmp: x, focus: x });
      }
      return removed;
    }
    t.count('compares');
    if (!x.right || !x.left) {
      const child = x.right ?? x.left, none = x.right ? 'left' : 'right';
      t.step(x.right ? 'del.noLeft' : 'del.noRight', `Found \`${key}\`. It has no ${none} child, so ${child ? `its ${x.right ? 'right' : 'left'} child, ${K(child)}, takes its place` : 'its place goes to its left child, but it has none of those either'}.`, { ex: x, cmp: child, hot: child });
      link.set(child);
      return true;
    }
    t.set({ temp: key });
    t.step('del.temp', `Found \`${key}\`. It has two children, so another key has to take its place. Call this node \`temp\`.`, { ex: x, ptr: { temp: x } });
    const s = t.call('del.min', {
      helper: 'min', fn: 'min', vars: { node: x.right.k }, enter: `Look for the smallest key in the right subtree of \`${key}\`.`, marks: { cmp: x.right, focus: x.right, ptr: { temp: x } }, always: true,
      after: m => [`${K(m)} is the smallest key in the right subtree, so it comes right after \`${key}\` in order. It will take over this place.`, { ex: m, ptr: { temp: x, node: m } }],
    }, () => min(x.right));
    t.set({ node: s.k });
    const marks = { frozen: true, loose: [s], ptr: { temp: x, node: s } }, right = linkOf(x, 'right');
    t.call('del.newRight', {
      helper: 'deleteMin', fn: 'deleteMin', vars: { node: x.right.k }, enter: `Take ${K(s)} out of the right subtree.`, marks: { ...marks, cmp: x.right },
    }, () => deleteMin(right, marks));
    s.right = right.get();
    t.step('del.newRight', s.right ? `${K(s)} is out of the right subtree. The rest of that subtree, with ${K(s.right)} on top, goes to its right.` : `${K(s)} was the only key in the right subtree, so nothing goes to its right.`, { ...marks, ex: s, hot: s.right });
    s.left = x.left;
    t.step('del.newLeft', `The left subtree of \`${key}\`, with ${K(s.left)} on top, goes to the left of ${K(s)}.`, { ...marks, ex: s, hot: s.left });
    s.size = 1 + sizeOf(s.left) + sizeOf(s.right);
    link.set(s);
    t.set({ temp: undefined });
    t.step('del.size', `${K(s)} takes the place of \`${key}\`, on top of a subtree with ${keys(s.size)}.`, { ex: s, focus: s });
    return true;
  }

  for (const { op, args: [key, val] } of ops) {
    phase = `${op}(${key}${op === 'put' ? `, ${val}` : ''})`;
    t.call(null, { fn: op, vars: op === 'put' ? { key, val } : { key } }, () => {
      if (op === 'get') {
        const r = t.call('get0.root', { fn: 'get', vars: { node: name(top.root), key }, enter: `Look for \`${key}\`, starting at the root.` }, () => get(top.root, key));
        results.push(String(r));
        t.step('get0.root', r === 'null' ? `\`${key}\` is not in the tree.` : `The value of \`${key}\` is ${r}.`);
      } else if (op === 'put') {
        t.call('put0.root', { fn: 'put', vars: { node: name(top.root), key, val }, enter: `Put \`${key}\` in the tree, with value ${val}. Start at the root.`, after: () => [total(), {}] }, () => put(root, key, val));
      } else {
        t.call('del0.root', { fn: 'delete', vars: { node: name(top.root), key }, enter: `Delete \`${key}\`. Start at the root.`, after: () => [total(), {}] }, () => del(root, key));
      }
    });
  }
}

const puts = letters => [...letters].map((c, i) => `put ${c} ${i}`).join('\n');
export const shuffled = s => { const a = [...s]; for (let i = a.length; i > 1;) { const j = Math.floor(Math.random() * i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const random = () => {
  const c = shuffled('ABCDEFGHIJKLMNOP').slice(0, 11), one = () => c[Math.floor(Math.random() * 11)];
  return `tree ${c.slice(0, 9).join(' ')}\nput ${c[9]} 9\nget ${one()}\ndelete ${one()}\ndelete ${one()}\nput ${c[10]} 10`;
};

export default {
  title: 'Binary search tree',
  source: 'https://algs4.cs.princeton.edu/32bst/BST.java.html',
  section: 'https://algs4.cs.princeton.edu/32bst/',
  file: '32bst/BST.java',
  java, pseudo, help, run,
  parse: text => parseTreeOps(text, {
    put: { kinds: ['key', 'value'], example: 'put K 10' }, get: { kinds: ['key'], example: 'get K' }, delete: { kinds: ['key'], example: 'delete K' },
  }),
  actions: lineActions({ put: ['key', 'value'], get: ['key'], delete: ['key'] }),
  helpers: { min: true, deleteMin: true },
  views: { Tree: [binaryTreeView(), stripView()] },
  legend: [['', 'key, with its value below'], ['cmp', 'being looked at'], ['ex', 'found or new'], ['dim', 'outside this subtree']],
  input: { label: 'One operation per line', hint: 'put with a key and a value, get with a key, or delete with a key. A first line such as "tree S E X A R" builds a tree before the run starts. Up to 16 different keys of at most 4 characters.', rows: 8 },
  demos: [
    { name: 'Textbook', text: puts('SEARCHEXAMPLE') },
    { name: 'Search hit and miss', text: 'tree S E X A R C H M\nget R\nget T' },
    { name: 'Deleting a node with two children', text: 'tree S E X A R C H M\ndelete E' },
    { name: 'Deleting with no child or one', text: 'tree S E X A R C H M\ndelete M\ndelete R\ndelete X' },
    { name: 'Deleting the root, again and again', text: 'tree H D L B F J N\ndelete H\ndelete J\ndelete L' },
    { name: 'Keys in order (worst case)', text: puts('ABCDEF') + '\nget F' },
    { name: 'A balanced tree', text: puts('HCSAERX') + '\nget X' },
    { name: 'Random operations', text: random },
  ],
  notes: {
    about: 'Stores keys with values, and finds, adds and deletes them by key. Each step down the tree compares two keys and goes left or right.',
    facts: [
      ['get, put', 'O(h), where h is the height of the tree. About 1.39 lg n compares on average, if the keys come in random order. n in the worst case.'],
      ['delete', 'O(h), but after many deletions the tree tends to become unbalanced, with a height of about √n.'],
      ['Extra memory', 'Two links and a size for every key, and a call stack as deep as the tree.'],
    ],
    watch: [
      'Everything to the left of a node is smaller, and everything to the right is larger. Reading the keys from left to right gives them in order.',
      'The same keys can make very different trees. The shape depends only on the order in which they were added.',
      'A new key always goes at the bottom, exactly where a search for it would have ended.',
      'A key with two children is replaced by its successor. The successor has no left child, so it is easy to take out.',
      'algs4 always uses the successor, and never the next smaller key. That is why many deletions make the tree lopsided.',
      'A red-black tree does the same but keeps itself balanced, so it can\'t get tall and thin. A hash table is usually faster, but doesn\'t keep the keys in order.',
    ],
  },
};
