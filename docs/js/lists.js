// Singly linked lists made of { id, k, next } objects.
export function chain(items) {
  const nodes = items.map((k, id) => ({ id, k, next: null }));
  nodes.forEach((x, i) => { x.next = nodes[i + 1] ?? null; });
  return nodes;
}

const has = (m, x) => [m ?? []].flat().includes(x);

// Plain data for the view. `nodes` gives the order from left to right, whatever the links say.
//   hot  nodes whose link is being changed
//   ptr  variables that lead to a node or to null
export const drawList = (nodes, { ex, cmp, done, dim, hot, ptr = {} } = {}) => ({
  nodes: nodes.map(x => ({
    id: x.id, k: x.k, next: x.next?.id ?? null, hot: has(hot, x),
    cls: (has(ex, x) ? 'ex' : has(done, x) ? 'done' : has(dim, x) ? 'dim' : '') + (has(cmp, x) ? ' cmp' : ''),
  })),
  ptr: Object.fromEntries(Object.entries(ptr).map(([p, x]) => [p, x ? x.id : null])),
});

export function parseItems(text, { min = 1, max = 10 } = {}) {
  const items = text.trim().split(/[\s,]+/).filter(Boolean), long = items.find(w => w.length > 5);
  if (items.length < min) throw Error(`Enter at least ${min} item${min === 1 ? '' : 's'}, separated by spaces.`);
  if (items.length > max) throw Error(`Use at most ${max} items, so that the picture stays readable.`);
  if (long) throw Error(`"${long}" is too long to draw. Use at most 5 characters.`);
  return items;
}

export const randomItems = (n = 8) => Array.from({ length: n }, () => Math.floor(Math.random() * 100)).join(' ');
