import { linkOf, sizeOf } from './tree.js';

// Rotations and color flips, shared by the two red-black pages.
export const rotateJava = `
// make a left-leaning link lean to the right
private Node rotateRight(Node h) { //@rr
    assert (h != null) && isRed(h.left);
    // assert (h != null) && isRed(h.left) &&  !isRed(h.right);  // for insertion only
    Node x = h.left; //@rr.x
    h.left = x.right; //@rr.move
    x.right = h; //@rr.down
    x.color = h.color; //@rr.color
    h.color = RED; //@rr.red
    x.size = h.size; //@rr.xsize
    h.size = size(h.left) + size(h.right) + 1; //@rr.size
    return x; //@rr.return
}

// make a right-leaning link lean to the left
private Node rotateLeft(Node h) { //@rl
    assert (h != null) && isRed(h.right);
    // assert (h != null) && isRed(h.right) && !isRed(h.left);  // for insertion only
    Node x = h.right; //@rl.x
    h.right = x.left; //@rl.move
    x.left = h; //@rl.down
    x.color = h.color; //@rl.color
    h.color = RED; //@rl.red
    x.size = h.size; //@rl.xsize
    h.size = size(h.left) + size(h.right) + 1; //@rl.size
    return x; //@rl.return
}

// flip the colors of a node and its two children
private void flipColors(Node h) { //@flip
    // h must have opposite color of its two children
    // assert (h != null) && (h.left != null) && (h.right != null);
    // assert (!isRed(h) &&  isRed(h.left) &&  isRed(h.right))
    //    || (isRed(h)  && !isRed(h.left) && !isRed(h.right));
    h.color = !h.color; //@flip.h
    h.left.color = !h.left.color; //@flip.left
    h.right.color = !h.right.color; //@flip.right
}
`;

export const rotatePseudo = `
// make a left-leaning link lean to the right
rotateRight(h): //@rr
    x ← left child of h //@rr.x
    left child of h ← right child of x //@rr.move
    right child of x ← h //@rr.down
    color of x ← color of h //@rr.color
    color of h ← red //@rr.red
    size of x ← size of h //@rr.xsize
    size of h ← sizes of its children + 1 //@rr.size
    return x //@rr.return

// make a right-leaning link lean to the left
rotateLeft(h): //@rl
    x ← right child of h //@rl.x
    right child of h ← left child of x //@rl.move
    left child of x ← h //@rl.down
    color of x ← color of h //@rl.color
    color of h ← red //@rl.red
    size of x ← size of h //@rl.xsize
    size of h ← sizes of its children + 1 //@rl.size
    return x //@rl.return

// flip the colors of a node and its two children
flipColors(h): //@flip
    switch the color of h //@flip.h
    switch the color of its left child //@flip.left
    switch the color of its right child //@flip.right
`;

const rotation = (p, from, to) => ({
  [p]: `Turns a red link that leans ${from} into one that leans ${to}. The order of the keys and the number of black links on every path stay the same.`,
  [`${p}.x`]: `\`x\` is the ${from} child, at the other end of the red link. It will move up into \`h\`'s place.`,
  [`${p}.move`]: `The keys between ${from === 'left' ? '`x` and `h`' : '`h` and `x`'} hang under \`x\`. They have to move over to \`h\`.`,
  [`${p}.down`]: '`h` goes under `x`.',
  [`${p}.color`]: 'A color belongs to the link from the parent. `x` now hangs where `h` did, so it takes over that color.',
  [`${p}.red`]: 'The link between `x` and `h` is still the red one.',
  [`${p}.xsize`]: '`x` is now on top of the same set of keys that `h` was.',
  [`${p}.size`]: '`h` has different children now, so count again.',
  [`${p}.return`]: 'The caller attaches `x` where `h` was.',
});
export const rotateHelp = {
  ...rotation('rr', 'left', 'right'), ...rotation('rl', 'right', 'left'),
  'flip': 'Splits a 4-node when `h` is black and both children are red. Deletion also uses it the other way around, to join three nodes into one.',
  'flip.h': 'The color of the link from the parent to `h`.',
  'flip.left': 'The color of the link from `h` to its left child.',
  'flip.right': 'The color of the link from `h` to its right child.',
};

const color = x => x.red ? 'red' : 'black';

// `link` is the place that holds h. `why` says why the operation is needed.
export function operations(t) {
  const rotate = (name, p, near, far) => (line, link, why) => {
    const h = link.get(), x = h[near];
    t.call(line, {
      helper: name, fn: name, vars: { h: h.k }, enter: why, marks: { cmp: [h, x], hot: x },
      after: () => [`${why} \`${x.k}\` moves up into the place of \`${h.k}\`.`, { ex: [h, x], hot: h }],
    }, () => {
      const m = { frozen: true, loose: [x], focus: [h, x], ex: [h, x], ptr: { h, x } };
      t.count('rotations');
      t.set({ x: x.k });
      t.step(`${p}.x`, `\`x\` is the ${near} child of \`${h.k}\`, which is \`${x.k}\`.`, m);
      h[near] = x[far];
      t.step(`${p}.move`, h[near] ? `The ${far} subtree of \`${x.k}\`, with \`${h[near].k}\` on top, moves over to \`${h.k}\`.` : `\`${x.k}\` has no ${far} child, so \`${h.k}\` now has no ${near} child.`, m);
      x[far] = h;
      t.step(`${p}.down`, `\`${h.k}\` becomes the ${far} child of \`${x.k}\`.`, m);
      x.red = h.red;
      t.step(`${p}.color`, `\`${x.k}\` takes over the color of \`${h.k}\`, which is ${color(h)}.`, m);
      h.red = true;
      t.step(`${p}.red`, `The link from \`${x.k}\` to \`${h.k}\` is red.`, m);
      x.size = h.size;
      h.size = sizeOf(h.left) + sizeOf(h.right) + 1;
      t.step(`${p}.size`, `The size of \`${x.k}\` is ${x.size}, and the size of \`${h.k}\` is ${h.size}.`, m);
      link.set(x);
      t.step(`${p}.return`, `\`${x.k}\` is now where \`${h.k}\` was.`, { ex: [h, x], hot: h, ptr: { h, x } });
    });
  };
  const flipColors = (line, link, why) => {
    const h = link.get();
    t.call(line, {
      helper: 'flipColors', fn: 'flipColors', vars: { h: h.k }, enter: why, marks: { cmp: h, hot: [h.left, h.right] },
      after: () => [why, { ex: h, hot: [h.left, h.right] }],
    }, () => {
      t.count('flips');
      h.red = !h.red;
      t.step('flip.h', `The link to \`${h.k}\` turns ${color(h)}.`, { ex: h, ptr: { h } });
      h.left.red = !h.left.red;
      t.step('flip.left', `The link to \`${h.left.k}\` turns ${color(h.left)}.`, { ex: h.left, ptr: { h } });
      h.right.red = !h.right.red;
      t.step('flip.right', `The link to \`${h.right.k}\` turns ${color(h.right)}.`, { ex: h.right, ptr: { h } });
    });
  };
  const rotateLeft = rotate('rotateLeft', 'rl', 'right', 'left'), rotateRight = rotate('rotateRight', 'rr', 'left', 'right');

  // The three repairs on the way back up. Returns how many were needed.
  function repair(link, lines) {
    const red = x => !!x?.red;
    let n = 0, h = link.get();
    if (red(h.right) && !red(h.left)) { n++; rotateLeft(lines.left, link, `The red link from \`${h.k}\` to \`${h.right.k}\` leans right, so rotate it left.`); }
    h = link.get();
    if (red(h.left) && red(h.left.left)) { n++; rotateRight(lines.right, link, `\`${h.k}\`, \`${h.left.k}\` and \`${h.left.left.k}\` are joined by two red links in a row, so rotate right.`); }
    h = link.get();
    if (red(h.left) && red(h.right)) { n++; flipColors(lines.flip, link, `Both links under \`${h.k}\` are red, which makes a 4-node. Flip the colors to split it, and pass \`${h.k}\` up.`); }
    return n;
  }
  return { rotateLeft, rotateRight, flipColors, repair };
}

// Inserts a node without recording anything, to set up a tree. Returns the root.
export function insertQuietly(root, node) {
  const { repair } = operations({ step() {}, set() {}, count() {}, call: (line, how, body) => body() }), top = { root };
  const put = link => {
    const h = link.get();
    if (!h) { link.set(node); return; }
    if (node.k === h.k) { h.val = node.val; return; }
    put(linkOf(h, node.k < h.k ? 'left' : 'right'));
    repair(link, {});
    const x = link.get();
    x.size = sizeOf(x.left) + sizeOf(x.right) + 1;
  };
  put(linkOf(top, 'root'));
  top.root.red = false;
  return top.root;
}
