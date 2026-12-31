import { adjacency } from './graphs.js';

// What the graph pages have in common: which vertices and edges have been visited, and how far
// the run has got in each adjacency list.
export function explorer(graph) {
  const { V, E, directed } = graph, adj = adjacency(graph);
  const at = Array(V).fill(-1); // the list entry being examined, or the length of the list once it is done
  const x = {
    adj, cur: null, marked: new Set(), done: new Set(), tree: new Set(), seen: new Set(),
    other: (i, v) => E[i].v === v ? E[i].w : E[i].v,
    // Written the way algs4 would show it. `from` picks the end of an undirected edge to start at.
    edge: (i, from = E[i].v) => directed ? `${E[i].v}→${E[i].w}` : `${from}-${x.other(i, from)}`,
    scan(v, body) {
      adj[v].forEach((i, k) => { at[v] = k; body(x.other(i, v), i); x.seen.add(i); });
      at[v] = adj[v].length;
    },
    // Goes one entry further in the list of v, and returns that edge. The last call gives undefined.
    next(v) {
      if (at[v] >= 0) x.seen.add(adj[v][at[v]]);
      return adj[v][++at[v]];
    },
    state: ({ cmp = [], e = null } = {}) => ({
      graph,
      cls: at.map((_, v) => v === x.cur ? 'ex' : cmp.includes(v) ? 'cmp' : x.done.has(v) ? 'done' : x.marked.has(v) ? '' : 'dim'),
      ecls: E.map((_, i) => i === e ? 'hot' : x.tree.has(i) ? 'tree' : x.seen.has(i) ? 'seen' : ''),
      lists: adj.map((l, v) => l.map((i, k) => ({ label: x.other(i, v), cls: k < at[v] ? 'past' : k === at[v] ? 'here' : '' }))),
    }),
  };
  return x;
}

// A row of a vertex-indexed table. Entries still at their Java default are gray.
export const row = (name, values, hot = [], unset = () => false) => ({
  name, cells: values.map(x => typeof x === 'boolean' ? x ? 'T' : 'F' : x),
  cls: values.map((x, v) => hot.includes(v) ? 'ex' : x === false || unset(v) ? 'faint' : ''),
});
