// The heap inside IndexMinPQ.java and MinPQ.java, without any recording. Pages that only use a
// priority queue need it so that ties come out in the same order as in the real code.
export function minHeap(compare = (a, b) => a - b) {
  const pq = [null], keys = new Map(); // pq[1..n] holds items, and keys gives their priorities
  const greater = (i, j) => compare(keys.get(pq[i]), keys.get(pq[j])) > 0;
  const exch = (i, j) => { [pq[i], pq[j]] = [pq[j], pq[i]]; };
  const swim = k => { while (k > 1 && greater(k >> 1, k)) { exch(k, k >> 1); k >>= 1; } };
  const sink = k => {
    const n = pq.length - 1;
    while (k <= n >> 1) {
      let j = 2 * k;
      if (j < n && greater(j, j + 1)) j++;
      if (!greater(k, j)) break;
      exch(k, j);
      k = j;
    }
  };
  // Takes out the item in position k.
  const remove = k => {
    const it = pq[k];
    exch(k, pq.length - 1);
    pq.pop();
    if (k < pq.length) { swim(k); sink(k); }
    keys.delete(it);
    return it;
  };
  return {
    get size() { return pq.length - 1; },
    has: it => keys.has(it),
    key: it => keys.get(it),
    // Inserts an item, or changes its key.
    set(it, key) {
      const had = keys.has(it);
      keys.set(it, key);
      if (!had) pq.push(it);
      swim(pq.indexOf(it));
      sink(pq.indexOf(it));
    },
    delMin: () => remove(1),
    delete: it => { remove(pq.indexOf(it)); },
    items: () => pq.slice(1),
    sorted: () => pq.slice(1).sort((a, b) => compare(keys.get(a), keys.get(b))),
  };
}

// What the pages with an insert and a delMin have in common: "P Q E -" inserts keys, and - removes one.
export const heapActions = {
  ops: { insert: ['key'], delMin: [] },
  split: text => ({ head: [], ops: text.trim().split(/[\s,]+/) }),
  join: ' ',
  write: (op, args) => args[0] ?? '-',
};
export function randomInOut() {
  const out = [], r = n => Math.floor(Math.random() * n);
  for (let n = 0, i = 0; i < 14; i++) if (n > 4 && r(3) === 0) { out.push('-'); n--; } else { out.push(r(50)); n++; }
  return [...out, '-'].join(' ');
}
