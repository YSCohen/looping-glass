// Binary search trees made of { id, k, val, left, right, size, red } objects.
export const sizeOf = x => x ? x.size : 0;

// A place that holds a node: the root, or the left or right link of another node.
export const linkOf = (x, side) => ({ get: () => x[side], set: v => { x[side] = v; } });

const list = x => [x ?? []].flat();

// Returns a function that turns the tree into plain data for the views.
// A node's column is its place in the order of the keys, and its row is its depth.
//   focus   the subtree being worked on. Everything else is grayed out
//   frozen  keep every node where it was, for the middle of a rotation or a removal
//   loose   nodes that have to be drawn although the root no longer leads to them
export function drawer(sub) {
  let pos = new Map(), cols = 0, rows = 0, folded = null;
  return (root, { focus, frozen = false, loose = [], ex, cmp, done, hot, ptr = {} } = {}) => {
    const nodes = [], seen = new Set();
    const walk = x => {
      if (!x || seen.has(x)) return;
      seen.add(x);
      walk(x.left);
      nodes.push(x);
      walk(x.right);
    };
    [root, ...loose].forEach(walk);
    if (!frozen) {
      pos = new Map();
      rows = 0;
      const place = (x, row) => {
        if (!x) return;
        place(x.left, row + 1);
        rows = Math.max(rows, row + 1);
        pos.set(x.id, { col: pos.size, row });
        place(x.right, row + 1);
      };
      place(root, 0);
      cols = pos.size;
    }
    const inside = new Set();
    const mark = x => { if (x && !inside.has(x)) { inside.add(x); mark(x.left); mark(x.right); } };
    list(focus).forEach(mark);
    const has = (m, x) => list(m).includes(x);
    const cls = x => has(ex, x) ? 'ex' : (has(done, x) ? 'done' : focus !== undefined && !inside.has(x) ? 'dim' : '') + (has(cmp, x) ? ' cmp' : '');
    const items = nodes.map(x => ({ id: x.id, k: x.k, sub: sub?.(x), size: x.size, red: !!x.red, cls: cls(x), ...pos.get(x.id) }));
    if (!frozen) folded = fold(root, pos);
    return {
      cols, rows, items,
      links: nodes.flatMap(x => ['left', 'right'].flatMap(side => x[side] ? [{ a: x.id, b: x[side].id, side, cls: (x[side].red ? 'red' : '') + (has(hot, x[side]) ? ' hot' : '') }] : [])),
      ptr: Object.fromEntries(Object.entries(ptr).filter(([, x]) => x).map(([p, x]) => [p, x.id])),
      folded,
    };
  };
}

// The 2-3 tree that a red-black tree stands for: nodes joined by red links become one node.
function fold(root, pos) {
  const groups = [], links = [];
  const group = (top, row) => {
    const keys = [], kids = [], g = groups.length;
    const side = x => { if (x?.red) gather(x); else kids.push(x); };
    const gather = x => { side(x.left); keys.push(x.id); side(x.right); };
    gather(top);
    groups.push({ keys, row, col: keys.reduce((s, id) => s + pos.get(id).col, 0) / keys.length });
    kids.forEach((x, i) => { if (x) links.push({ from: g, gap: i, to: group(x, row + 1) }); });
    return g;
  };
  if (root) group(root, 0);
  return { groups, links, rows: Math.max(0, ...groups.map(g => g.row + 1)) };
}

// Inserts a node without recording anything, to set up an ordinary tree. Returns the root.
export function insertPlain(root, node) {
  const top = { root }, path = [];
  let link = linkOf(top, 'root');
  for (let x = link.get(); x; x = link.get()) {
    if (x.k === node.k) { x.val = node.val; return top.root; }
    path.push(x);
    link = linkOf(x, node.k < x.k ? 'left' : 'right');
  }
  link.set(node);
  for (const x of path) x.size++;
  return top.root;
}
