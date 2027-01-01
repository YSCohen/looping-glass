import { lineActions } from '../actions.js';
import { compare } from '../keys.js';
import { parseTreeOps } from '../ops.js';
import { shuffled } from './bst.js';
import { drawer, linkOf, sizeOf } from '../tree.js';
import { operations, insertQuietly, rotateJava, rotatePseudo, rotateHelp } from '../red-black.js';
import { binaryTreeView } from '../views/binary-tree.js';
import { twoThreeView } from '../views/two-three.js';

const java = `
public void put(Key key, Value val) { //@put0
    if (key == null) throw new IllegalArgumentException("first argument to put() is null");
    if (val == null) {
        delete(key); //@put0.delete
        return;
    }

    root = put(root, key, val); //@put0.root
    root.color = BLACK; //@put0.black
    // assert check();
}

// insert the key-value pair in the subtree rooted at h
private Node put(Node h, Key key, Value val) { //@put
    if (h == null) return new Node(key, val, RED, 1); //@put.null

    int cmp = key.compareTo(h.key); //@put.cmp
    if      (cmp < 0) h.left  = put(h.left,  key, val); //@put.left
    else if (cmp > 0) h.right = put(h.right, key, val); //@put.right
    else              h.val   = val; //@put.val

    // restore color invariants
    if (isRed(h.right) && !isRed(h.left))      h = rotateLeft(h); //@put.rl
    if (isRed(h.left)  &&  isRed(h.left.left)) h = rotateRight(h); //@put.rr
    if (isRed(h.left)  &&  isRed(h.right))     flipColors(h); //@put.flip
    h.size = size(h.left) + size(h.right) + 1; //@put.size

    return h; //@put.return
}

public void delete(Key key) { //@del0
    if (key == null) throw new IllegalArgumentException("argument to delete() is null");
    if (!contains(key)) return; //@del0.has

    // if both children of root are black, set root to red
    if (!isRed(root.left) && !isRed(root.right))
        root.color = RED; //@del0.red

    root = delete(root, key); //@del0.root
    if (!isEmpty()) root.color = BLACK; //@del0.black
    // assert check();
}

// delete the key-value pair with the given key rooted at h
private Node delete(Node h, Key key) { //@del
    // assert get(h, key) != null;

    if (key.compareTo(h.key) < 0)  { //@del.less
        if (!isRed(h.left) && !isRed(h.left.left))
            h = moveRedLeft(h); //@del.moveLeft
        h.left = delete(h.left, key); //@del.left
    }
    else {
        if (isRed(h.left))
            h = rotateRight(h); //@del.lean
        if (key.compareTo(h.key) == 0 && (h.right == null))
            return null; //@del.leaf
        if (!isRed(h.right) && !isRed(h.right.left))
            h = moveRedRight(h); //@del.moveRight
        if (key.compareTo(h.key) == 0) { //@del.equal
            Node x = min(h.right); //@del.min
            h.key = x.key; //@del.key
            h.val = x.val; //@del.val
            // h.val = get(h.right, min(h.right).key);
            // h.key = min(h.right).key;
            h.right = deleteMin(h.right); //@del.deleteMin
        }
        else h.right = delete(h.right, key); //@del.right
    }
    return balance(h); //@del.balance
}

public void deleteMin() { //@dm0
    if (isEmpty()) throw new NoSuchElementException("BST underflow");

    // if both children of root are black, set root to red
    if (!isRed(root.left) && !isRed(root.right))
        root.color = RED; //@dm0.red

    root = deleteMin(root); //@dm0.root
    if (!isEmpty()) root.color = BLACK; //@dm0.black
    // assert check();
}

// delete the key-value pair with the minimum key rooted at h
private Node deleteMin(Node h) { //@dm
    if (h.left == null)
        return null; //@dm.leaf

    if (!isRed(h.left) && !isRed(h.left.left))
        h = moveRedLeft(h); //@dm.move

    h.left = deleteMin(h.left); //@dm.left
    return balance(h); //@dm.balance
}

// Assuming that h is red and both h.left and h.left.left
// are black, make h.left or one of its children red.
private Node moveRedLeft(Node h) { //@ml
    // assert (h != null);
    // assert isRed(h) && !isRed(h.left) && !isRed(h.left.left);

    flipColors(h); //@ml.join
    if (isRed(h.right.left)) { //@ml.if
        h.right = rotateRight(h.right); //@ml.rr
        h = rotateLeft(h); //@ml.rl
        flipColors(h); //@ml.flip
    }
    return h; //@ml.return
}

// Assuming that h is red and both h.right and h.right.left
// are black, make h.right or one of its children red.
private Node moveRedRight(Node h) { //@mr
    // assert (h != null);
    // assert isRed(h) && !isRed(h.right) && !isRed(h.right.left);
    flipColors(h); //@mr.join
    if (isRed(h.left.left)) { //@mr.if
        h = rotateRight(h); //@mr.rr
        flipColors(h); //@mr.flip
    }
    return h; //@mr.return
}

// restore red-black tree invariant
private Node balance(Node h) { //@bal
    // assert (h != null);

    if (isRed(h.right) && !isRed(h.left))    h = rotateLeft(h); //@bal.rl
    if (isRed(h.left) && isRed(h.left.left)) h = rotateRight(h); //@bal.rr
    if (isRed(h.left) && isRed(h.right))     flipColors(h); //@bal.flip

    h.size = size(h.left) + size(h.right) + 1; //@bal.size
    return h; //@bal.return
}
${rotateJava}`;

const pseudo = `
put(key, val): //@put0
    root ← put(root, key, val) //@put0.root
    color of root ← black //@put0.black

// insert the key-value pair in the subtree rooted at h
put(h, key, val): //@put
    if there is no h: return a new red node with key and val //@put.null
    compare key with the key of h //@put.cmp
    if smaller: left child ← put(left child, key, val) //@put.left
    if larger: right child ← put(right child, key, val) //@put.right
    if equal: value of h ← val //@put.val

    // restore color invariants
    if only the right link is red: h ← rotateLeft(h) //@put.rl
    if the left link and the one below it are red: h ← rotateRight(h) //@put.rr
    if both links are red: flipColors(h) //@put.flip
    size of h ← 1 + sizes of its children //@put.size
    return h //@put.return

delete(key): //@del0
    if key is not in the tree: stop //@del0.has
    if both links of the root are black: color of root ← red //@del0.red
    root ← delete(root, key) //@del0.root
    if the tree is not empty: color of root ← black //@del0.black

// delete the key-value pair with the given key rooted at h
delete(h, key): //@del
    if key < key of h: //@del.less
        if the left child is a 2-node: h ← moveRedLeft(h) //@del.moveLeft
        left child ← delete(left child, key) //@del.left
    else:
        if the left link is red: h ← rotateRight(h) //@del.lean
        if key is in h, and h has no right child: return nothing //@del.leaf
        if the right child is a 2-node: h ← moveRedRight(h) //@del.moveRight
        if key is in h: //@del.equal
            x ← min(right child) //@del.min
            key of h ← key of x //@del.key
            value of h ← value of x //@del.val
            right child ← deleteMin(right child) //@del.deleteMin
        else: right child ← delete(right child, key) //@del.right
    return balance(h) //@del.balance

deleteMin(): //@dm0
    if both links of the root are black: color of root ← red //@dm0.red
    root ← deleteMin(root) //@dm0.root
    if the tree is not empty: color of root ← black //@dm0.black

// delete the key-value pair with the minimum key rooted at h
deleteMin(h): //@dm
    if h has no left child: return nothing //@dm.leaf
    if the left child is a 2-node: h ← moveRedLeft(h) //@dm.move
    left child ← deleteMin(left child) //@dm.left
    return balance(h) //@dm.balance

// make h.left or one of its children red
moveRedLeft(h): //@ml
    flipColors(h) //@ml.join
    if the left link of the right child is red: //@ml.if
        right child ← rotateRight(right child) //@ml.rr
        h ← rotateLeft(h) //@ml.rl
        flipColors(h) //@ml.flip
    return h //@ml.return

// make h.right or one of its children red
moveRedRight(h): //@mr
    flipColors(h) //@mr.join
    if the left link of the left child is red: //@mr.if
        h ← rotateRight(h) //@mr.rr
        flipColors(h) //@mr.flip
    return h //@mr.return

// restore red-black tree invariant
balance(h): //@bal
    if only the right link is red: h ← rotateLeft(h) //@bal.rl
    if the left link and the one below it are red: h ← rotateRight(h) //@bal.rr
    if both links are red: flipColors(h) //@bal.flip
    size of h ← 1 + sizes of its children //@bal.size
    return h //@bal.return
${rotatePseudo}`;

const red = 'A key can be removed at the bottom without harm only if its link is red. So the way down makes sure that there is always a red link nearby. This is where it starts.';
const help = {
  'put0': 'Stores `val` with `key`. If `key` is already in the tree, its value is replaced.',
  'put0.delete': 'Putting null means removing the key.',
  'put0.root': 'The root can change, because a rotation at the top brings up another node.',
  'put0.black': 'A flip at the top makes the root red. Coloring it black adds one black link to every path at once. This is the only way the tree gets taller in black links.',
  'put': 'Puts `key` in the subtree under `h`, and returns the top of that subtree.',
  'put.null': 'The new node has a red link, so it joins the 2-3 node above it. The number of black links on the path does not change.',
  'put.cmp': 'Go down exactly as in an ordinary search tree.',
  'put.left': 'The left link is set to whatever comes back.',
  'put.right': 'The right link is set to whatever comes back.',
  'put.val': '`key` is already in the tree, so only the value changes.',
  'put.rl': 'Red links have to lean left.',
  'put.rr': 'Two red links in a row make a 4-node that leans to one side. Rotating puts the middle key on top.',
  'put.flip': 'A 4-node with the middle key on top. Split it into two 2-nodes, and pass the middle key up to the parent.',
  'put.size': 'This runs on the way back up, so the sizes below are already right.',
  'put.return': 'The caller sets its link to this node. If its link turned red, the caller may have to make repairs too.',
  'del0': 'Removes `key` and its value.',
  'del0.has': 'The code below relies on finding the key.',
  'del0.red': red,
  'del0.root': 'The root can change, because a rotation at the top brings up another node.',
  'del0.black': 'The root is always black between operations.',
  'del': 'Removes `key` from the subtree under `h`. Either `h` or its left child is red, so `h` is not a 2-node.',
  'del.less': 'As in any search tree, smaller keys are on the left.',
  'del.moveLeft': 'The left child is a 2-node, so give it another key before going there.',
  'del.left': 'The left link is set to whatever comes back.',
  'del.lean': 'Make the red link lean to the right, the way we are going.',
  'del.leaf': 'The key is at the bottom, and its link is red. Removing it leaves the number of black links on every path as it was.',
  'del.moveRight': 'The right child is a 2-node, so give it another key before going there.',
  'del.equal': 'The key is here, but not at the bottom.',
  'del.min': 'As in an ordinary search tree, the successor is the smallest key on the right.',
  'del.key': 'Copy the successor over the key that is being deleted. The node, its links and its color stay.',
  'del.val': 'Copy the value too.',
  'del.deleteMin': 'Now the successor is there twice. Remove the old one, which is at the bottom.',
  'del.right': 'The right link is set to whatever comes back.',
  'del.balance': 'On the way back up, repair what the way down left behind.',
  'dm0': 'Removes the smallest key.',
  'dm0.red': red,
  'dm0.root': 'The root can change, because a rotation at the top brings up another node.',
  'dm0.black': 'The root is always black between operations.',
  'dm': 'Removes the smallest key under `h`. Either `h` or its left child is red, so `h` is not a 2-node.',
  'dm.leaf': 'This is the smallest key. Its link is red, so it can simply go. It can\'t have a right child, because red links lean left.',
  'dm.move': 'The left child is a 2-node, so give it another key before going there.',
  'dm.left': 'Go left until there is no left child.',
  'dm.balance': 'On the way back up, repair what the way down left behind.',
  'ml': 'Makes sure that the left child is not a 2-node. It gets another key from its sibling, or joins with it.',
  'ml.join': 'Join `h`, its left child and its right child into one node.',
  'ml.if': 'Is the sibling on the right a 3-node? Then it has a key to spare, and the joined node would have too many keys.',
  'ml.rr': 'The first of two rotations that move the smallest key of the sibling up.',
  'ml.rl': 'The second one. The key of the sibling takes the place of `h`, and `h` goes down to the left.',
  'ml.flip': 'Split the node again. The left side now has one key more than before.',
  'ml.return': 'The caller sets its link to this node.',
  'mr': 'Makes sure that the right child is not a 2-node. It gets another key from its sibling, or joins with it.',
  'mr.join': 'Join `h`, its left child and its right child into one node.',
  'mr.if': 'Is the sibling on the left a 3-node? Then it has a key to spare, and the joined node would have too many keys.',
  'mr.rr': 'The largest key of the sibling takes the place of `h`, and `h` goes down to the right. One rotation is enough, because red links lean left.',
  'mr.flip': 'Split the node again. The right side now has one key more than before.',
  'mr.return': 'The caller sets its link to this node.',
  'bal': 'Repairs `h` on the way back up. The repairs are the same as for insertion.',
  'bal.rl': 'Red links have to lean left.',
  'bal.rr': 'Two red links in a row make a 4-node that leans to one side. Rotating puts the middle key on top.',
  'bal.flip': 'Split a 4-node, and pass the middle key up to the parent.',
  'bal.size': 'The sizes below are already right.',
  'bal.return': 'The caller sets its link to this node.',
  ...rotateHelp,
};

const K = x => `\`${x.k}\``, name = x => x ? x.k : 'null', isRed = x => !!x?.red;
// A plain copy of the tree for the tests.
const copy = x => x && { k: x.k, val: x.val, size: x.size, red: x.red, left: copy(x.left), right: copy(x.right) };

function run({ start, ops }, t) {
  const top = { root: null }, root = linkOf(top, 'root'), draw = drawer(), { rotateLeft, rotateRight, flipColors, repair } = operations(t);
  let id = 0, phase = '';
  start.forEach((k, val) => { top.root = insertQuietly(top.root, { id: id++, k, val, left: null, right: null, size: 1, red: true }); });
  t.snapshot = marks => ({ tree: draw(top.root, marks), root: copy(top.root), phase });
  const now = link => t.set({ h: link.get().k });

  function put(link, key, val) {
    const h = link.get();
    if (!h) {
      const n = { id: id++, k: key, val, left: null, right: null, size: 1, red: true };
      link.set(n);
      t.step('put.null', `There is nothing here, so this is the place for \`${key}\`. Make a new node with a red link.`, { ex: n, hot: n });
      return true;
    }
    t.count('compares');
    const c = compare(key, h.k);
    if (!c) { h.val = val; t.step('put.val', `\`${key}\` is already in the tree, so only its value changes, to ${val}.`, { ex: h, focus: h }); return false; }
    const side = c < 0 ? 'left' : 'right';
    const added = t.call(`put.${side}`, {
      fn: 'put', vars: { h: name(h[side]), key, val }, enter: `\`${key}\` is ${c < 0 ? 'less' : 'greater'} than ${K(h)}, so go ${side}.`, marks: { cmp: h, focus: h },
    }, () => put(linkOf(h, side), key, val));
    if (!added) return false;
    const n = repair(link, { left: 'put.rl', right: 'put.rr', flip: 'put.flip' }), x = link.get();
    t.set({ h: x.k });
    x.size = sizeOf(x.left) + sizeOf(x.right) + 1;
    t.step('put.size', `${n ? `${K(x)} is in order again` : `Back at ${K(x)}, no repair is needed`}. Its subtree has ${x.size} keys.`, { cmp: x, focus: x });
    return true;
  }

  function balance(line, link) {
    const h = link.get();
    t.call(line, {
      helper: 'balance', fn: 'balance', vars: { h: h.k }, enter: `Back at ${K(h)}. Check whether it needs repairs.`, marks: { cmp: h, focus: h },
      after: n => { const x = link.get(); return [n ? `Repair the links around ${K(h)}. ${K(x)} is now on top.` : `Back at ${K(h)}, no repair is needed.`, { cmp: x, focus: x }]; },
    }, () => {
      const n = repair(link, { left: 'bal.rl', right: 'bal.rr', flip: 'bal.flip' }), x = link.get();
      now(link);
      x.size = sizeOf(x.left) + sizeOf(x.right) + 1;
      t.step('bal.size', `${n ? `${K(x)} is in order` : `No repair is needed at ${K(x)}`}. Its subtree has ${x.size} key${x.size > 1 ? 's' : ''}.`, { cmp: x, focus: x });
      return n;
    });
    now(link);
  }

  // Before going down to a 2-node, give it another key.
  const move = (fn, p, side, change) => (line, link) => {
    const h = link.get(), other = side === 'left' ? 'right' : 'left', why = `${K(h[side])} is a 2-node, so it has no key to spare.`, rich = isRed(h[other].left);
    const how = rich ? `Its sibling, a 3-node, passes a key over through ${K(h)}.` : `Join it with ${K(h)} and its sibling ${K(h[other])}, which is also a 2-node.`;
    t.call(line, {
      helper: fn, fn, vars: { h: h.k }, enter: `${why} Give it another key before going ${side}.`, marks: { cmp: [h, h[side]], focus: h },
      after: () => [`${why} ${how}`, { ex: link.get(), focus: link.get() }],
    }, () => {
      flipColors(`${p}.join`, link, `Join ${K(h)} with its children ${K(h.left)} and ${K(h.right)}.`);
      if (rich) change(link);
      else t.step(`${p}.if`, `The sibling ${K(h[other])} is a 2-node too, so the joined node is just large enough.`, { cmp: h[other], focus: h });
      now(link);
    });
    now(link);
  };
  const split = link => `Split the node again, with ${K(link.get())} in the middle.`;
  const moveRedLeft = move('moveRedLeft', 'ml', 'left', link => {
    const h = link.get();
    rotateRight('ml.rr', linkOf(h, 'right'), `The sibling ${K(h.right)} is a 3-node, so it can give up ${K(h.right.left)}. First bring that key to the top of the sibling.`);
    rotateLeft('ml.rl', link, `Now move ${K(h.right)} up, and ${K(h)} down to the left.`);
    now(link);
    flipColors('ml.flip', link, split(link));
  });
  const moveRedRight = move('moveRedRight', 'mr', 'right', link => {
    const h = link.get();
    rotateRight('mr.rr', link, `The sibling ${K(h.left)} is a 3-node, so it can give up a key. Move ${K(h.left)} up, and ${K(h)} down to the right.`);
    now(link);
    flipColors('mr.flip', link, split(link));
  });

  // Shows the link that a removal left empty.
  const gone = (line, h, side) => t.step(line, `${K(h)} no longer has a ${side} child.`, { cmp: h, focus: h });

  function deleteMin(link) {
    const h = link.get();
    if (!h.left) {
      t.step('dm.leaf', `${K(h)} has no left child, so it is the smallest. ${h.red ? 'Its link is red, so it can go.' : 'It can go.'}`, { ex: h, focus: h });
      link.set(null);
      return;
    }
    if (!isRed(h.left) && !isRed(h.left.left)) moveRedLeft('dm.move', link);
    const x = link.get();
    t.call('dm.left', { fn: 'deleteMin', vars: { h: x.left.k }, enter: `${K(x.left)} is smaller than ${K(x)}, so go left.`, marks: { cmp: x, focus: x } }, () => deleteMin(linkOf(x, 'left')));
    if (!x.left) gone('dm.left', x, 'left');
    balance('dm.balance', link);
  }

  function del(link, key) {
    let h = link.get();
    t.count('compares');
    const go = side => {
      h = link.get();
      t.call(`del.${side}`, { fn: 'delete', vars: { h: h[side].k, key }, enter: `\`${key}\` is ${side === 'left' ? 'less' : 'greater'} than ${K(h)}, so go ${side}.`, marks: { cmp: h, focus: h } }, () => del(linkOf(h, side), key));
      if (!h[side]) gone(`del.${side}`, h, side);
    };
    if (compare(key, h.k) < 0) {
      t.step('del.less', `\`${key}\` is less than ${K(h)}, so it is on the left.`, { cmp: h, focus: h });
      if (!isRed(h.left) && !isRed(h.left.left)) moveRedLeft('del.moveLeft', link);
      go('left');
    } else {
      t.step('del.less', key === h.k ? `Found \`${key}\`.` : `\`${key}\` is greater than ${K(h)}, so it is on the right.`, { cmp: h, focus: h });
      if (isRed(h.left)) {
        rotateRight('del.lean', link, `The red link under ${K(h)} leans left, but we are going right, so rotate it.`);
        now(link);
        h = link.get();
      }
      if (key === h.k && !h.right) {
        t.step('del.leaf', `\`${key}\` is at the bottom. ${h.red ? 'Its link is red, so it can go.' : 'It can go.'}`, { ex: h, focus: h });
        link.set(null);
        return;
      }
      if (!isRed(h.right) && !isRed(h.right.left)) { moveRedRight('del.moveRight', link); h = link.get(); }
      if (key === h.k) {
        let x = h.right;
        while (x.left) x = x.left;
        t.set({ x: x.k });
        t.step('del.min', `\`${key}\` is not at the bottom. The next larger key is ${K(x)}, the smallest one on its right.`, { cmp: h, ex: x, focus: h, ptr: { h, x } });
        [h.k, h.val] = [x.k, x.val];
        t.set({ h: h.k });
        t.step('del.key', `Copy ${K(x)} over \`${key}\`. For now, ${K(x)} is in the tree twice.`, { ex: h, cmp: x, focus: h, ptr: { h, x } });
        t.call('del.deleteMin', {
          helper: 'deleteMin', fn: 'deleteMin', vars: { h: h.right.k }, enter: `Remove the old ${K(x)}, the smallest key on the right.`, marks: { cmp: h, focus: h.right },
          after: () => [`Remove the old ${K(x)} from the right subtree.`, { cmp: h, focus: h }],
        }, () => deleteMin(linkOf(h, 'right')));
        if (!h.right) t.step('del.deleteMin', `${K(h)} no longer has a right child.`, { cmp: h, focus: h }, ['deleteMin']);
        t.set({ x: undefined });
      } else go('right');
    }
    balance('del.balance', link);
  }

  let val = start.length; // each key gets its place in the input as its value
  for (const { op, args: [key] } of ops) {
    if (op === 'put') {
      phase = `put(${key}, ${val})`;
      t.call(null, { fn: 'put', vars: { key, val } }, () => {
        t.call('put0.root', { fn: 'put', vars: { h: name(top.root), key, val }, enter: top.root ? `Put \`${key}\` in the tree. Start at the root.` : `Put \`${key}\` in the empty tree.` }, () => put(root, key, val));
        const was = top.root.red;
        top.root.red = false;
        t.step('put0.black', was ? `The root, ${K(top.root)}, turned red. Color it black.` : `The root, ${K(top.root)}, is already black. The tree has ${top.root.size} key${top.root.size > 1 ? 's' : ''}.`, was ? { ex: top.root } : {});
      });
      val++;
      continue;
    }
    const p = op === 'delete' ? 'del' : 'dm';
    phase = op === 'delete' ? `delete(${key})` : 'deleteMin()';
    t.call(null, { fn: op, vars: op === 'delete' ? { key } : {} }, () => {
      if (op === 'delete') {
        let x = top.root;
        while (x && x.k !== key) x = key < x.k ? x.left : x.right;
        t.step('del0.has', x ? `\`${key}\` is in the tree, so go on.` : `\`${key}\` is not in the tree, so nothing changes.`, x ? { cmp: x } : {});
        if (!x) return;
      }
      if (!isRed(top.root.left)) {
        top.root.red = true;
        t.step(`${p}0.red`, `The root, ${K(top.root)}, is a 2-node. Color it red, so that the way down starts with a red link.`, { ex: top.root });
      }
      t.call(`${p}0.root`, { fn: op, vars: op === 'delete' ? { h: top.root.k, key } : { h: top.root.k }, enter: op === 'delete' ? `Go down to find \`${key}\`, starting at the root.` : 'Go down to the smallest key, starting at the root.' }, () => op === 'delete' ? del(root, key) : deleteMin(root));
      if (top.root) top.root.red = false;
      t.step(`${p}0.black`, top.root ? `The root, ${K(top.root)}, is black. The tree has ${top.root.size} key${top.root.size > 1 ? 's' : ''}.` : 'The tree is empty.');
    });
  }
}

function parse(text) {
  const input = parseTreeOps(text, { put: { kinds: ['key'], example: 'put K' }, delete: { kinds: ['key'], example: 'delete K' }, deleteMin: { kinds: [], example: 'deleteMin' } });
  const on = new Set(input.start);
  for (const { op, args: [key] } of input.ops) {
    if (op === 'put') on.add(key);
    else if (op === 'delete') on.delete(key);
    else if (!on.size) throw Error('One of the deleteMin lines comes when the tree is empty.');
    else on.delete([...on].sort(compare)[0]);
  }
  return input;
}

const tree = binaryTreeView(), two = twoThreeView();
const puts = keys => keys.split(' ').map(k => `put ${k}`).join('\n');

export default {
  title: 'Red-black tree',
  source: 'https://algs4.cs.princeton.edu/33balanced/RedBlackBST.java.html',
  section: 'https://algs4.cs.princeton.edu/33balanced/',
  file: '33balanced/RedBlackBST.java',
  java, pseudo, help, run, parse,
  actions: lineActions({ put: ['key'], delete: ['key'], deleteMin: [] }),
  helpers: { rotateLeft: true, rotateRight: true, flipColors: true, moveRedLeft: true, moveRedRight: true, balance: true, deleteMin: true },
  views: { Both: [tree, two], 'Red-black tree': [tree], '2-3 tree': [two] },
  legend: [['', 'key'], ['red', 'red link'], ['cmp', 'being looked at'], ['ex', 'changing'], ['dim', 'outside this subtree']],
  input: { label: 'One operation per line', hint: 'put with a key, delete with a key, or deleteMin. A first line such as "tree S E A R C H" builds a tree before the run starts. Up to 100 operations and 16 different keys of at most 4 characters.', rows: 8 },
  demos: [
    { name: 'Insert: textbook', text: puts('S E A R C H X M P L') },
    { name: 'Insert: equal keys', text: puts('S E A R C H E X A M P L E') },
    { name: 'Insert: keys in order', text: puts('A C E H L M P R S X') },
    { name: 'Insert: keys in reverse order', text: puts('X S R P M L H E C A') },
    { name: 'Insert: one of each repair', text: puts('20 10 30 5 7') },
    { name: 'Insert: repairs all the way up', text: 'tree 10 20 30 40 50 60 70\nput 80' },
    { name: 'Delete: smallest keys first', text: 'tree S E A R C H X M P L\ndeleteMin\ndeleteMin\ndeleteMin\ndeleteMin' },
    { name: 'Delete: a key at the bottom', text: 'tree S E A R C H X M P L\ndelete L\ndelete X' },
    { name: 'Delete: a key in the middle', text: 'tree S E A R C H X M P L\ndelete M\ndelete R' },
    { name: 'Delete: the sibling has a key to spare', text: 'tree 20 10 30 25\ndeleteMin' },
    { name: 'Delete: the sibling has none', text: 'tree 10 20 30 40 50 60 70\ndeleteMin' },
    { name: 'Delete: down to empty', text: 'tree D B F A C E G\ndelete D\ndelete B\ndelete F\ndelete A\ndelete C\ndelete E\ndelete G' },
    { name: 'Random operations', text: () => { const c = shuffled('ABCDEFGHIJKLMNOP').slice(0, 13); return `tree ${c.slice(0, 10).join(' ')}\nput ${c[10]}\ndelete ${c[2]}\nput ${c[11]}\ndelete ${c[7]}\nput ${c[12]}\ndeleteMin`; } },
  ],
  notes: {
    title: 'Left-leaning red-black tree',
    about: 'Stores keys with values, like a binary search tree, but rearranges itself after every change so that it is never much taller than it has to be.',
    facts: [
      ['get, put, delete, deleteMin', 'O(log n) in the worst case. The height is at most 2 lg n.'],
      ['Extra memory', 'One bit per node for the color, on top of an ordinary search tree.'],
    ],
    watch: [
      'A red link joins two keys into one node of a 2-3 tree. In that view, every repair turns into something simple: a key joins a node, or a full node splits.',
      'Three rules always hold between operations: red links lean left, no two red links come in a row, and every path from the root to the bottom has the same number of black links.',
      'The order of the three repairs matters. A rotation to the left can make a rotation to the right necessary, and that one always leads to a flip.',
      'Keys in increasing order give an ordinary search tree its worst shape. Here the tree stays balanced.',
      'Removing a black node would leave one path with too few black links. A red one can go without any harm. In the 2-3 tree, this means that a key is only ever removed from a node that has at least two.',
      'So on the way down, a delete gives every 2-node another key. If its sibling is a 3-node, a key moves over through the parent. Otherwise, the two of them and a key of the parent join.',
      'On the way back up, `balance()` makes the same repairs as an insertion.',
    ],
  },
};
