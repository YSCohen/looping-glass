import { lineActions } from '../actions.js';
import { compare } from '../keys.js';
import { parseTreeOps } from '../ops.js';
import { shuffled } from './bst.js';
import { drawer, linkOf, sizeOf } from '../tree.js';
import { binaryTreeView } from '../views/binary-tree.js';

const java = `
public void put(Key key, Value val) { //@put0
    if (key == null) throw new IllegalArgumentException("first argument to put() is null"); //@put0.check
    if (val == null) { //@put0.null
        delete(key); //@put0.delete
        return;
    }
    root = put(root, key, val); //@put0.root
    assert check(); //@put0.assert
}

private Node put(Node x, Key key, Value val) { //@put
    if (x == null) return new Node(key, val, 0, 1); //@put.new
    int cmp = key.compareTo(x.key); //@put.cmp
    if (cmp < 0) {
        x.left = put(x.left, key, val); //@put.left
    }
    else if (cmp > 0) {
        x.right = put(x.right, key, val); //@put.right
    }
    else {
        x.val = val; //@put.val
        return x; //@put.same
    }
    x.size = 1 + size(x.left) + size(x.right); //@put.size
    x.height = 1 + Math.max(height(x.left), height(x.right)); //@put.height
    return balance(x); //@put.balance
}

private Node balance(Node x) { //@bal
    if (balanceFactor(x) < -1) { //@bal.right
        if (balanceFactor(x.right) > 0) { //@bal.rightInner
            x.right = rotateRight(x.right); //@bal.rr1
        }
        x = rotateLeft(x); //@bal.rl
    }
    else if (balanceFactor(x) > 1) { //@bal.left
        if (balanceFactor(x.left) < 0) { //@bal.leftInner
            x.left = rotateLeft(x.left); //@bal.rl1
        }
        x = rotateRight(x); //@bal.rr
    }
    return x; //@bal.return
}

private int balanceFactor(Node x) { //@bf
    return height(x.left) - height(x.right); //@bf.return
}

private Node rotateRight(Node x) { //@rr
    Node y = x.left; //@rr.y
    x.left = y.right; //@rr.move
    y.right = x; //@rr.down
    y.size = x.size; //@rr.ysize
    x.size = 1 + size(x.left) + size(x.right); //@rr.xsize
    x.height = 1 + Math.max(height(x.left), height(x.right)); //@rr.xheight
    y.height = 1 + Math.max(height(y.left), height(y.right)); //@rr.yheight
    return y; //@rr.return
}

private Node rotateLeft(Node x) { //@rl
    Node y = x.right; //@rl.y
    x.right = y.left; //@rl.move
    y.left = x; //@rl.down
    y.size = x.size; //@rl.ysize
    x.size = 1 + size(x.left) + size(x.right); //@rl.xsize
    x.height = 1 + Math.max(height(x.left), height(x.right)); //@rl.xheight
    y.height = 1 + Math.max(height(y.left), height(y.right)); //@rl.yheight
    return y; //@rl.return
}

public void delete(Key key) { //@del0
    if (key == null) throw new IllegalArgumentException("argument to delete() is null"); //@del0.check
    if (!contains(key)) return; //@del0.has
    root = delete(root, key); //@del0.root
    assert check(); //@del0.assert
}

private Node delete(Node x, Key key) { //@del
    int cmp = key.compareTo(x.key); //@del.cmp
    if (cmp < 0) {
        x.left = delete(x.left, key); //@del.left
    }
    else if (cmp > 0) {
        x.right = delete(x.right, key); //@del.right
    }
    else {
        if (x.left == null) { //@del.noLeft
            return x.right; //@del.useRight
        }
        else if (x.right == null) { //@del.noRight
            return x.left; //@del.useLeft
        }
        else {
            Node y = x; //@del.y
            x = min(y.right); //@del.min
            x.right = deleteMin(y.right); //@del.newRight
            x.left = y.left; //@del.newLeft
        }
    }
    x.size = 1 + size(x.left) + size(x.right); //@del.size
    x.height = 1 + Math.max(height(x.left), height(x.right)); //@del.height
    return balance(x); //@del.balance
}

private Node deleteMin(Node x) { //@dm
    if (x.left == null) return x.right; //@dm.hit
    x.left = deleteMin(x.left); //@dm.left
    x.size = 1 + size(x.left) + size(x.right); //@dm.size
    x.height = 1 + Math.max(height(x.left), height(x.right)); //@dm.height
    return balance(x); //@dm.balance
}

private Node min(Node x) { //@min
    if (x.left == null) return x; //@min.hit
    return min(x.left); //@min.left
}
`;
const pseudo = `
put(key, val): //@put0
    root ← put(root, key, val) //@put0.root

put(x, key, val): //@put
    if there is no x: return a new node with key and val //@put.new
    compare key with the key of x //@put.cmp
    if smaller: left child ← put(left child, key, val) //@put.left
    if larger: right child ← put(right child, key, val) //@put.right
    if equal: change the value of x, and return x //@put.val
    size of x ← 1 + sizes of its children //@put.size
    height of x ← 1 + height of its taller child //@put.height
    return balance(x) //@put.balance

balance(x): //@bal
    if the right side of x is taller by 2: //@bal.right
        if its inner side is the taller one: //@bal.rightInner
            right child ← rotateRight(right child) //@bal.rr1
        x ← rotateLeft(x) //@bal.rl
    if the left side of x is taller by 2: //@bal.left
        if its inner side is the taller one: //@bal.leftInner
            left child ← rotateLeft(left child) //@bal.rl1
        x ← rotateRight(x) //@bal.rr
    return x //@bal.return

rotateRight(x): //@rr
    y ← left child of x //@rr.y
    left child of x ← right child of y //@rr.move
    right child of y ← x //@rr.down
    update the sizes and heights of x and y //@rr.yheight
    return y //@rr.return

rotateLeft(x): //@rl
    y ← right child of x //@rl.y
    right child of x ← left child of y //@rl.move
    left child of y ← x //@rl.down
    update the sizes and heights of x and y //@rl.yheight
    return y //@rl.return

delete(key): //@del0
    if key is not in the tree: stop //@del0.has
    root ← delete(root, key) //@del0.root

delete(x, key): //@del
    compare key with the key of x //@del.cmp
    if smaller: left child ← delete(left child, key) //@del.left
    if larger: right child ← delete(right child, key) //@del.right
    if equal:
        if x has no left child: return its right child //@del.useRight
        if x has no right child: return its left child //@del.useLeft
        y ← x //@del.y
        x ← min(right child of y) //@del.min
        right child of x ← deleteMin(right child of y) //@del.newRight
        left child of x ← left child of y //@del.newLeft
    size of x ← 1 + sizes of its children //@del.size
    height of x ← 1 + height of its taller child //@del.height
    return balance(x) //@del.balance

deleteMin(x): //@dm
    if x has no left child: return its right child //@dm.hit
    left child ← deleteMin(left child) //@dm.left
    size of x ← 1 + sizes of its children //@dm.size
    height of x ← 1 + height of its taller child //@dm.height
    return balance(x) //@dm.balance

min(x): //@min
    if x has no left child: return x //@min.hit
    return min(left child) //@min.left
`;
const help = {
  'put0': 'Adds a key with a value, or changes the value of a key.',
  'put0.check': 'A key can\'t be null.',
  'put0.null': 'Putting null means deleting the key.',
  'put0.delete': 'Delete it.',
  'put0.root': 'A rotation can change the root, so set it again.',
  'put0.assert': 'A sanity check, which only runs when Java assertions are turned on.',
  'put': 'Puts the key in the subtree under `x`, and returns the top of that subtree.',
  'put.new': 'This is where a search for the key ends, so this is where it belongs. A single node has height 0 and size 1.',
  'put.cmp': 'Go the same way as a search would.',
  'put.left': 'The left link is set to whatever comes back. After a rotation, that is a different node.',
  'put.right': 'The right link is set to whatever comes back. After a rotation, that is a different node.',
  'put.val': 'The key is already in the tree, so only its value changes.',
  'put.same': 'No height has changed, so there is nothing to balance.',
  'put.size': 'This runs on the way back up, so the sizes below are already right.',
  'put.height': 'One more than the height of the taller side. An empty side counts as −1.',
  'put.balance': 'If the two sides differ too much now, rotate.',
  'bal': 'Makes sure that the heights of the two sides of `x` differ by at most 1.',
  'bal.right': 'The right side is taller by 2.',
  'bal.rightInner': 'Its left side, the inner one, is the taller part. A single rotation would only move the problem to the other side.',
  'bal.rr1': 'So first rotate the child to the right.',
  'bal.rl': 'Bring the right child up.',
  'bal.left': 'The left side is taller by 2.',
  'bal.leftInner': 'Its right side, the inner one, is the taller part. A single rotation would only move the problem to the other side.',
  'bal.rl1': 'So first rotate the child to the left.',
  'bal.rr': 'Bring the left child up.',
  'bal.return': 'This is the top of the subtree now.',
  'bf': 'How much taller the left side is than the right side. It is negative if the right side is taller.',
  'bf.return': 'Every node stores its height, so this takes one step.',
  'rr': 'Brings the left child up, and `x` down to the right. The order of the keys stays the same.',
  'rr.y': 'The left child will move up into the place of `x`.',
  'rr.move': 'The keys between `y` and `x` hang under `y`. They have to move over to `x`.',
  'rr.down': '`x` goes under `y`.',
  'rr.ysize': '`y` is now on top of the same keys that `x` was.',
  'rr.xsize': '`x` has different children now, so count again.',
  'rr.xheight': 'Work out the height of `x` first, because it is below `y`.',
  'rr.yheight': 'Then the height of `y`.',
  'rr.return': 'The caller attaches `y` where `x` was.',
  'rl': 'Brings the right child up, and `x` down to the left. The order of the keys stays the same.',
  'rl.y': 'The right child will move up into the place of `x`.',
  'rl.move': 'The keys between `x` and `y` hang under `y`. They have to move over to `x`.',
  'rl.down': '`x` goes under `y`.',
  'rl.ysize': '`y` is now on top of the same keys that `x` was.',
  'rl.xsize': '`x` has different children now, so count again.',
  'rl.xheight': 'Work out the height of `x` first, because it is below `y`.',
  'rl.yheight': 'Then the height of `y`.',
  'rl.return': 'The caller attaches `y` where `x` was.',
  'del0': 'Removes a key and its value.',
  'del0.check': 'A key can\'t be null.',
  'del0.has': 'If the key is not there, nothing changes.',
  'del0.root': 'A rotation can change the root, so set it again.',
  'del0.assert': 'A sanity check, which only runs when Java assertions are turned on.',
  'del': 'Removes the key from the subtree under `x`, and returns the top of what is left.',
  'del.cmp': 'Go the same way as a search would.',
  'del.left': 'The left link is set to whatever comes back.',
  'del.right': 'The right link is set to whatever comes back.',
  'del.noLeft': 'With at most one child, the child simply takes the place of the node.',
  'del.useRight': 'This also covers a node without any children.',
  'del.noRight': 'The same on the other side.',
  'del.useLeft': 'The left child takes the place of the node.',
  'del.y': 'Keep hold of the node that is being removed. Its two subtrees are still needed.',
  'del.min': 'The next larger key is the smallest one in the right subtree. It can take this place without upsetting the order.',
  'del.newRight': 'Take it out of the right subtree. That subtree is balanced on the way back up.',
  'del.newLeft': 'The left subtree stays as it was.',
  'del.size': 'This runs on the way back up, so the sizes below are already right.',
  'del.height': 'One more than the height of the taller side.',
  'del.balance': 'If the two sides differ too much now, rotate.',
  'dm': 'Removes the smallest key from the subtree under `x`.',
  'dm.hit': 'This node is the smallest. Its right subtree takes its place.',
  'dm.left': 'Go left until there is no left child.',
  'dm.size': 'One key less on the way back up.',
  'dm.height': 'One more than the height of the taller side.',
  'dm.balance': 'If the two sides differ too much now, rotate.',
  'min': 'Finds the smallest key in the subtree under `x`.',
  'min.hit': 'Nothing is to the left, so nothing is smaller.',
  'min.left': 'Smaller keys are always to the left.',
};

const quiet = { step() {}, set() {}, count() {}, call: (line, how, body) => body() };
const K = x => `\`${x.k}\``, tall = x => x ? x.height : -1, name = x => x ? x.k : 'null', n1 = h => h < 0 ? '−1' : String(h);

function run({ start, ops }, recorder) {
  const top = { root: null }, root = linkOf(top, 'root'), draw = drawer(x => x.height);
  let t = quiet, id = 0, phase = '', val = 0;
  const copy = x => x && { k: x.k, val: x.val, size: x.size, height: x.height, left: copy(x.left), right: copy(x.right) };
  recorder.snapshot = marks => ({ tree: draw(top.root, marks), root: copy(top.root), phase });
  const update = x => { x.size = 1 + sizeOf(x.left) + sizeOf(x.right); x.height = 1 + Math.max(tall(x.left), tall(x.right)); };
  const sides = x => `its left side has height ${n1(tall(x.left))} and its right side ${n1(tall(x.right))}`;

  const rotate = (fn, p, near, far) => (line, link, why) => {
    const x = link.get(), y = x[near];
    t.call(line, {
      helper: fn, fn, vars: { x: x.k }, enter: why, marks: { cmp: [x, y], hot: y },
      after: () => [`${why} ${K(y)} moves up into the place of ${K(x)}.`, { ex: [x, y], hot: x }],
    }, () => {
      const m = { frozen: true, loose: [y], focus: [x, y], ex: [x, y], ptr: { x, y } };
      t.count('rotations');
      t.set({ y: y.k });
      t.step(`${p}.y`, `\`y\` is the ${near} child of ${K(x)}, which is ${K(y)}.`, m);
      x[near] = y[far];
      t.step(`${p}.move`, x[near] ? `The ${far} subtree of ${K(y)}, with ${K(x[near])} on top, moves over to ${K(x)}.` : `${K(y)} has no ${far} child, so ${K(x)} now has no ${near} child.`, m);
      y[far] = x;
      t.step(`${p}.down`, `${K(x)} becomes the ${far} child of ${K(y)}.`, m);
      update(x);
      update(y);
      t.step(`${p}.yheight`, `The height of ${K(x)} is now ${x.height}, and the height of ${K(y)} is ${y.height}.`, m);
      link.set(y);
      t.step(`${p}.return`, `${K(y)} is now where ${K(x)} was.`, { ex: [x, y], hot: x, ptr: { x, y } });
    });
  };
  const rotateRight = rotate('rotateRight', 'rr', 'left', 'right'), rotateLeft = rotate('rotateLeft', 'rl', 'right', 'left');

  // Updates a node on the way back up, and balances it.
  function finish(p, link) {
    const x = link.get();
    update(x);
    const by = tall(x.left) - tall(x.right), off = Math.abs(by) > 1;
    t.set({ x: x.k });
    t.step(`${p}.height`, `On the way back up: ${K(x)} has height ${x.height}, because ${sides(x)}. ${off ? 'That is a difference of 2, so it is out of balance.' : 'That is balanced.'}`, { cmp: x, focus: x });
    if (!off) return;
    const side = by > 0 ? 'left' : 'right', other = by > 0 ? 'right' : 'left', y = x[side], [out, back] = by > 0 ? [rotateRight, rotateLeft] : [rotateLeft, rotateRight];
    const tags = by > 0 ? { inner: 'bal.leftInner', first: 'bal.rl1', second: 'bal.rr' } : { inner: 'bal.rightInner', first: 'bal.rr1', second: 'bal.rl' };
    t.call(`${p}.balance`, {
      helper: 'balance', fn: 'balance', vars: { x: x.k }, enter: `The ${side} side of ${K(x)} is too tall. Balance it.`, marks: { cmp: x, focus: x },
      after: r => [`The ${side} side of ${K(x)} was too tall. After ${r} rotation${r > 1 ? 's' : ''}, ${K(link.get())} is on top.`, { ex: link.get(), focus: link.get() }],
    }, () => {
      const inner = tall(y[other]) > tall(y[side]);
      t.step(tags.inner, `Look at the ${side} child, ${K(y)}: ${sides(y)}. ${inner ? `So its inner side, toward ${K(x)}, is the taller one, and it takes two rotations.` : 'So one rotation is enough.'}`, { cmp: y, focus: x });
      if (inner) back(tags.first, linkOf(x, side), `Rotate ${K(y)} to the ${side} first, so that the outer side is the taller one.`);
      out(tags.second, link, `Rotate ${K(x)} to the ${other}.`);
      t.set({ x: link.get().k });
      return inner ? 2 : 1;
    });
  }

  const down = (fn, p, x, key, body) => {
    const side = compare(key, x.k) < 0 ? 'left' : 'right', link = linkOf(x, side), before = link.get();
    t.count('compares');
    const r = t.call(`${p}.${side}`, { fn, vars: { x: name(before), key }, enter: `\`${key}\` is ${side === 'left' ? 'less' : 'greater'} than ${K(x)}, so go ${side}.`, marks: { cmp: x, focus: x } }, () => body(link));
    if (before && !link.get()) t.step(`${p}.${side}`, `${K(x)} no longer has a ${side} child.`, { cmp: x, focus: x });
    return r;
  };

  function put(link, key, v) { // returns whether a node was added
    const x = link.get();
    if (!x) {
      const n = { id: id++, k: key, val: v, left: null, right: null, size: 1, height: 0 };
      link.set(n);
      t.step('put.new', `There is nothing here, so this is the place for \`${key}\`. A new node has height 0.`, { ex: n, hot: n });
      return true;
    }
    if (key === x.k) {
      t.count('compares');
      x.val = v;
      t.step('put.val', `\`${key}\` is already in the tree, so only its value changes. The shape stays the same.`, { ex: x, focus: x });
      return false;
    }
    const added = down('put', 'put', x, key, l => put(l, key, v));
    if (added) finish('put', link);
    return added;
  }

  const min = x => {
    if (!x.left) { t.step('min.hit', `${K(x)} has no left child, so it is the smallest.`, { cmp: x, focus: x }); return x; }
    return t.call('min.left', { fn: 'min', vars: { x: x.left.k }, enter: `${K(x)} has a left child, so go left.`, marks: { cmp: x, focus: x } }, () => min(x.left));
  };
  function deleteMin(link) {
    const x = link.get();
    if (!x.left) {
      t.step('dm.hit', `${K(x)} is the smallest. ${x.right ? `Its right child, ${K(x.right)}, takes its place.` : 'It has no right child, so its place stays empty.'}`, { ex: x, focus: x });
      link.set(x.right);
      return;
    }
    t.call('dm.left', { fn: 'deleteMin', vars: { x: x.left.k }, enter: `${K(x)} has a left child, so go left.`, marks: { cmp: x, focus: x } }, () => deleteMin(linkOf(x, 'left')));
    if (!x.left) t.step('dm.left', `${K(x)} no longer has a left child.`, { cmp: x, focus: x });
    finish('dm', link);
  }

  function del(link, key) {
    const x = link.get();
    if (key !== x.k) { down('delete', 'del', x, key, l => del(l, key)); finish('del', link); return; }
    t.count('compares');
    if (!x.left || !x.right) {
      const child = x.left ?? x.right;
      t.step(x.left ? 'del.useLeft' : 'del.useRight', `Found \`${key}\`. ${child ? `It has only one child, ${K(child)}, which takes its place.` : 'It has no children, so it can simply go.'}`, { ex: x, cmp: child, hot: child });
      link.set(child);
      return;
    }
    t.set({ y: key });
    t.step('del.y', `Found \`${key}\`. It has two children, so another key has to take its place. Call this node \`y\`.`, { ex: x, ptr: { y: x } });
    const s = t.call('del.min', {
      helper: 'min', fn: 'min', vars: { x: x.right.k }, enter: `Look for the smallest key in the right subtree of \`${key}\`.`, marks: { cmp: x.right, focus: x.right }, always: true,
      after: m => [`${K(m)} is the smallest key in the right subtree, so it will take over this place.`, { ex: m, ptr: { y: x } }],
    }, () => min(x.right));
    const right = linkOf(x, 'right');
    t.call('del.newRight', { helper: 'deleteMin', fn: 'deleteMin', vars: { x: x.right.k }, enter: `Take ${K(s)} out of the right subtree.`, marks: { cmp: x.right, focus: x.right } }, () => deleteMin(right));
    [s.right, s.left] = [right.get(), x.left];
    link.set(s);
    update(s);
    t.set({ x: s.k, y: undefined });
    t.step('del.newLeft', `${K(s)} takes the place of \`${key}\`, with the two subtrees that were there.`, { ex: s, focus: s });
    finish('del', link);
  }

  for (const k of start) put(root, k, val++);
  t = recorder;
  const status = () => top.root ? `The tree has ${top.root.size} key${top.root.size > 1 ? 's' : ''}, and height ${top.root.height}.` : 'The tree is empty.';
  for (const { op, args: [key] } of ops) {
    phase = `${op}(${key}${op === 'put' ? `, ${val}` : ''})`;
    t.call(null, { fn: op, vars: op === 'put' ? { key, val } : { key } }, () => {
      if (op === 'put') {
        t.call('put0.root', { fn: 'put', vars: { x: name(top.root), key }, enter: `Put \`${key}\` in the tree. Start at the root.`, after: () => [status(), {}] }, () => put(root, key, val++));
        return;
      }
      let x = top.root;
      while (x && x.k !== key) x = compare(key, x.k) < 0 ? x.left : x.right;
      t.step('del0.has', x ? `\`${key}\` is in the tree, so go on.` : `\`${key}\` is not in the tree, so nothing changes.`, x ? { cmp: x } : {});
      if (x) t.call('del0.root', { fn: 'delete', vars: { x: top.root.k, key }, enter: `Delete \`${key}\`. Start at the root.`, after: () => [status(), {}] }, () => del(root, key));
    });
  }
}

const puts = letters => [...letters].map(c => `put ${c}`).join('\n');
const random = () => {
  const c = shuffled('ABCDEFGHIJKLMNOP').slice(0, 13), one = () => c[Math.floor(Math.random() * 13)];
  return `tree ${c.slice(0, 9).join(' ')}\nput ${c[9]}\nput ${c[10]}\ndelete ${one()}\ndelete ${one()}\nput ${c[11]}\nput ${c[12]}\ndelete ${one()}`;
};

export default {
  title: 'AVL tree',
  source: 'https://algs4.cs.princeton.edu/code/edu/princeton/cs/algs4/AVLTreeST.java.html',
  section: 'https://algs4.cs.princeton.edu/code/',
  file: 'code/edu/princeton/cs/algs4/AVLTreeST.java',
  java, pseudo, help, run,
  parse: text => parseTreeOps(text, { put: { kinds: ['key'], example: 'put K' }, delete: { kinds: ['key'], example: 'delete K' } }),
  actions: lineActions({ put: ['key'], delete: ['key'] }),
  helpers: { balance: true, rotateLeft: false, rotateRight: false, min: false, deleteMin: true },
  views: { Tree: [binaryTreeView()] },
  legend: [['', 'key, with its height below'], ['cmp', 'being looked at'], ['ex', 'new or moving'], ['dim', 'outside this subtree']],
  input: { label: 'One operation per line', hint: 'put or delete with a key. A first line such as "tree S E X A R" builds a tree before the run starts. Up to 16 different keys of at most 4 characters.', rows: 8 },
  demos: [
    { name: 'Keys in random order', text: puts('SEARCHXMPL') },
    { name: 'Keys in order', text: puts('ABCDEFG') },
    { name: 'One rotation', text: 'tree C B\nput A' },
    { name: 'Two rotations', text: 'tree C A\nput B' },
    { name: 'Moving a subtree over', text: 'tree H D L B F\nput A' },
    { name: 'Deleting makes it lopsided', text: 'tree D B F A C E G H\ndelete E\ndelete C\ndelete A' },
    { name: 'One deletion, two repairs', text: 'tree H E K C F J L B D G I A\ndelete L' },
    { name: 'Random operations', text: random },
  ],
  notes: {
    title: 'AVL tree symbol table',
    about: 'A binary search tree that keeps itself balanced. At every node, the heights of the left and right sides differ by at most 1. When adding or deleting a key breaks that rule, rotations restore it.',
    facts: [
      ['get, put, delete', 'O(log n). The height is never more than about 1.44 lg n.'],
      ['Rotations', 'At most 2 for a put. A delete can need some at every level.'],
      ['Extra memory', 'Two links, a height and a size for every key.'],
    ],
    watch: [
      'The small number in each node is its height. A node at the bottom has height 0, and an empty side counts as −1.',
      'If the outer side of the child is the taller one, one rotation is enough. If it is the inner side, it takes two.',
      'After a put, the subtree that was rotated is just as tall as it was before. So nothing above it has to be repaired.',
      'A red-black tree allows a height of up to 2 lg n. An AVL tree is stricter, so searches can be a little faster, but it may rotate more often.',
      'An ordinary binary search tree does the same without the heights and rotations, and can end up as tall as the number of keys.',
    ],
  },
};
