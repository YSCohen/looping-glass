import { parseGraph, adjacency, drawn, formatter, sources, tinyEWD, negativeEdge } from '../graphs.js';
import { minHeap } from '../heap.js';
import { graphView } from '../views/graph.js';
import { tableView } from '../views/table.js';

const java = `
public DijkstraSP(EdgeWeightedDigraph digraph, int s) { //@sp
    validateEdgeWeights(digraph); //@sp.validate

    distTo = new double[digraph.V()]; //@sp.dist
    edgeTo = new DirectedEdge[digraph.V()]; //@sp.edge

    validateVertex(s); //@sp.vertex

    for (int v = 0; v < digraph.V(); v++) //@sp.for
        distTo[v] = Double.POSITIVE_INFINITY; //@sp.inf
    distTo[s] = 0.0; //@sp.zero

    // relax vertices in order of distance from s
    pq = new IndexMinPQ<Double>(digraph.V()); //@sp.pq
    pq.insert(s, distTo[s]); //@sp.insert
    while (!pq.isEmpty()) { //@sp.while
        int v = pq.delMin(); //@sp.delMin
        for (DirectedEdge e : digraph.adj(v)) //@sp.adj
            relax(e); //@sp.relax
    }

    // check optimality conditions
    assert check(digraph, s); //@sp.check
}

// relax edge e and update pq if changed
private void relax(DirectedEdge e) { //@relax
    int v = e.from(), w = e.to(); //@relax.vw
    if (distTo[w] > distTo[v] + e.weight()) { //@relax.if
        distTo[w] = distTo[v] + e.weight(); //@relax.dist
        edgeTo[w] = e; //@relax.edge
        if (pq.contains(w)) pq.decreaseKey(w, distTo[w]); //@relax.decrease
        else                pq.insert(w, distTo[w]); //@relax.insert
    }
}
`;

const pseudo = `
DijkstraSP(digraph, s): //@sp
    if any edge has a negative weight: error //@sp.validate

    distTo ← new array of V //@sp.dist
    edgeTo ← new array of V //@sp.edge

    for each vertex v: //@sp.for
        distTo[v] ← ∞ //@sp.inf
    distTo[s] ← 0 //@sp.zero

    // relax vertices in order of distance from s
    pq ← new priority queue of vertices //@sp.pq
    insert s into pq with key 0 //@sp.insert
    while pq is not empty: //@sp.while
        v ← remove the vertex with the smallest key from pq //@sp.delMin
        for each edge e leaving v: //@sp.adj
            relax(e) //@sp.relax

    // check optimality conditions
    every distance is now the shortest //@sp.check

// relax edge e and update pq if changed
relax(e): //@relax
    v → w is the edge e //@relax.vw
    if distTo[w] > distTo[v] + weight of e: //@relax.if
        distTo[w] ← distTo[v] + weight of e //@relax.dist
        edgeTo[w] ← e //@relax.edge
        if w is on pq: decrease the key of w to distTo[w] //@relax.decrease
        else: insert w into pq with key distTo[w] //@relax.insert
`;

const help = {
  'sp': 'Finds a shortest path from `s` to every other vertex it can reach.',
  'sp.validate': 'Throws an exception if any weight is negative, because the algorithm depends on weights never being negative.',
  'sp.dist': '`distTo[v]` is the length of the shortest path from `s` to `v` found so far.',
  'sp.edge': '`edgeTo[v]` is the last edge on that path. Following these edges backward from `v` gives the whole path.',
  'sp.vertex': 'Throws an exception if `s` is not one of the vertices.',
  'sp.for': 'Set up every vertex.',
  'sp.inf': 'Infinity means that no path has been found yet.',
  'sp.zero': 'The empty path from `s` to itself has length 0.',
  'sp.pq': 'An indexed priority queue holds the vertices that have been reached but not finished, with their distances as keys.',
  'sp.insert': 'The source is the first vertex to process.',
  'sp.while': 'When the queue is empty, every vertex that can be reached is finished.',
  'sp.delMin': 'Take the closest unfinished vertex. Every other route to it goes through a vertex at least as far away, so with no negative weights its distance is final.',
  'sp.adj': 'Look at every edge leaving `v`. An algs4 adjacency list gives the most recently added edge first.',
  'sp.relax': 'See whether going through `v` gives a shorter path to the other end of the edge.',
  'sp.check': 'A sanity check, which only runs when Java assertions are turned on. No edge offers a shorter path, which proves that the distances are right.',
  'relax': 'Checks whether the best known path to `w` can be improved by going to `v` first and then along `e`.',
  'relax.vw': 'The edge goes from `v` to `w`.',
  'relax.if': 'Compare the best distance to `w` so far with the distance through `v`.',
  'relax.dist': 'The path through `v` is shorter, so record its length.',
  'relax.edge': 'Record that the best path to `w` now arrives along `e`. This replaces any earlier edge.',
  'relax.decrease': '`w` is already waiting on the queue, so only its key changes. That can move it ahead of other vertices.',
  'relax.insert': '`w` has been reached for the first time, so it joins the queue.',
};

function run(graph, t, { s }) {
  const { V, E } = graph, adj = adjacency(graph), fmt = formatter(E);
  const dist = Array(V).fill(Infinity), edgeTo = Array(V).fill(null), pq = minHeap(), done = new Set(), seen = new Set();
  const edge = i => `${E[i].v}→${E[i].w}`;
  const D = v => '`' + fmt(dist[v]) + '`';
  let phase = '', cur = null;

  t.snapshot = ({ cmp = [], e = null, dc = [], ec = [], qc = [] }) => {
    const tree = new Set(edgeTo.filter(x => x !== null)), all = [...Array(V).keys()];
    const mark = xs => all.map(v => xs.includes(v) ? 'ex' : '');
    return {
      graph, phase, fmt, dist: [...dist],
      under: dist.map(fmt),
      cls: all.map(v => v === cur ? 'ex' : cmp.includes(v) ? 'cmp' : pq.has(v) ? '' : done.has(v) ? 'done' : 'dim'),
      ecls: E.map((_, i) => i === e ? 'hot' : tree.has(i) ? 'tree' : seen.has(i) ? 'seen' : ''),
      table: {
        cols: all,
        rows: [
          { name: 'distTo[]', cells: dist.map(fmt), cls: mark(dc) },
          { name: 'edgeTo[]', cells: edgeTo.map(x => x === null ? '' : edge(x)), cls: mark(ec) },
          { name: 'pq keys', cells: all.map(v => pq.has(v) ? fmt(pq.key(v)) : ''), cls: mark(qc) },
        ],
      },
    };
  };
  const queue = () => pq.size ? `On the queue: ${pq.sorted().map(v => `${v} (${fmt(pq.key(v))})`).join(', ')}.` : 'The queue is empty.';

  const relax = i => t.call('sp.relax', {
    helper: 'relax', fn: 'relax', vars: { e: edge(i) },
    enter: `Relax ${edge(i)}, which has weight ${fmt(E[i].weight)}.`, marks: { e: i, cmp: [E[i].w] },
    after: ([m, better]) => [m, { e: i, cmp: [E[i].w], ...(better ? { dc: [E[i].w], ec: [E[i].w], qc: [E[i].w] } : {}) }],
  }, () => {
    const { v, w, weight } = E[i], old = dist[w], sum = dist[v] + weight, m = { e: i, cmp: [w] };
    t.count('edges relaxed');
    t.set({ v, w });
    t.step('relax.vw', `The edge goes from ${v} to ${w}, with weight ${fmt(weight)}.`, m);
    const calc = `\`${fmt(dist[v])} ${weight < 0 ? '−' : '+'} ${fmt(Math.abs(weight))} = ${fmt(sum)}\``;
    seen.add(i);
    if (!(old > sum)) {
      const msg = `Through ${v}, the distance to ${w} would be ${calc}. That is not shorter than ${D(w)}, so nothing changes.`;
      t.step('relax.if', msg, m);
      return [`${edge(i)}: ${msg}`, false];
    }
    t.step('relax.if', `Through ${v}, the distance to ${w} is ${calc}, which is shorter than ${D(w)}.`, m);
    dist[w] = sum;
    t.step('relax.dist', `Record the shorter distance, ${D(w)}.`, { ...m, dc: [w] });
    const before = edgeTo[w];
    edgeTo[w] = i;
    t.step('relax.edge', before === null ? `The best path to ${w} now ends with ${edge(i)}.` : `The best path to ${w} now ends with ${edge(i)}, instead of ${edge(before)}.`, { ...m, ec: [w] });
    const had = pq.has(w), again = !had && done.has(w);
    pq.set(w, sum);
    if (had) t.step('relax.decrease', `${w} is on the queue, so lower its key from ${fmt(old)} to ${fmt(sum)}.`, { ...m, qc: [w] });
    else t.step('relax.insert', again ? `${w} was already removed from the queue, so its distance was supposed to be final. It has to go back on.`
      : `${w} is not on the queue yet, so insert it with key ${fmt(sum)}.`, { ...m, qc: [w] });
    return [`${edge(i)}: ${calc} is shorter than \`${fmt(old)}\`. ${again ? `${w} was already finished, but now it has to go back on the queue.` : had ? `Lower the key of ${w}.` : `${w} joins the queue.`}`, true];
  });

  const negative = E.findIndex(e => e.weight < 0);
  t.stack.push({ fn: 'DijkstraSP', vars: { s } });
  t.step('sp.validate', negative < 0 ? 'No weight is negative, so the algorithm can run.'
    : `${edge(negative)} has a negative weight, so the real code throws an exception here. This page carries on, to show what goes wrong.`, negative < 0 ? {} : { e: negative });
  t.step('sp.inf', 'Every distance starts at infinity, because no paths are known yet.', { dc: [...dist.keys()] });
  dist[s] = 0;
  t.step('sp.zero', `The source is ${s}, at distance 0 from itself.`, { cmp: [s], dc: [s] });
  pq.set(s, 0);
  t.step('sp.insert', `Put ${s} on the queue.`, { cmp: [s], qc: [s] });

  let repeats = 0;
  while (pq.size) {
    phase = '';
    t.step('sp.while', queue());
    const v = pq.delMin();
    const again = done.has(v);
    repeats += again;
    done.add(v);
    cur = v;
    phase = `Vertex ${v}`;
    t.set({ v });
    t.count('removed from pq');
    t.step('sp.delMin', again ? `Remove ${v} for a second time, now at distance ${D(v)}.`
      : `Remove ${v}, the closest vertex on the queue. ${negative < 0 ? `Its distance, ${D(v)}, is final.` : `Its distance is ${D(v)}, but a negative weight could still lower it.`}`);
    if (!adj[v].length) t.step('sp.adj', `No edges leave ${v}, so there is nothing to relax.`);
    for (const i of adj[v]) relax(i);
    cur = null;
    t.set({ v: undefined });
  }
  t.step('sp.while', 'The queue is empty, so every vertex that can be reached is finished.');
  phase = 'Finished';
  const lost = V - done.size;
  t.step('sp.check', repeats ? `The distances came out right, but only because this version puts vertices back on the queue. ${repeats === 1 ? '1 removal was a repeat' : `${repeats} of the removals were repeats`}. Versions that never revisit a vertex would give wrong answers.`
    : `The thick edges are the shortest-paths tree from ${s}.${lost ? ` ${lost === 1 ? '1 vertex' : `${lost} vertices`} can't be reached.` : ''}`);
}

function parse(text) {
  const g = parseGraph(text);
  // Bellman-Ford from everywhere at once: still improving after V passes means a negative cycle.
  const d = Array(g.V).fill(0);
  let changed = true;
  for (let i = 0; i <= g.V && changed; i++) {
    changed = false;
    for (const { v, w, weight } of g.E) if (d[w] > d[v] + weight + 1e-9) { d[w] = d[v] + weight; changed = true; }
  }
  if (changed) throw Error('This graph has a cycle with a negative total weight, so there are no shortest paths. The run would never end.');
  return g;
}

const improving = drawn(`5
10
0 1 1
0 2 5
0 3 9
0 4 14
1 2 2
1 3 6
1 4 11
2 3 3
2 4 7
3 4 2`, [[0, .5], [.25, 0], [.6, 1], [.8, .1], [1, .75]]);
const grid = drawn(`9
12
0 1 1
1 2 1
3 4 1
4 5 1
6 7 1
7 8 1
0 3 1
3 6 1
1 4 1
4 7 1
2 5 1
5 8 1`, Array.from({ length: 9 }, (_, i) => [.1 + .4 * (i % 3), Math.floor(i / 3) / 2]));
const oneWay = drawn(`7
8
0 1 2
0 2 6
1 2 3
2 3 1
4 3 1
4 5 2
5 6 2
6 4 3`, [[0, .2], [.22, .8], [.42, .2], [.6, .8], [.76, .2], [1, .1], [.95, .85]]);

const graph = graphView(), table = tableView();

export default {
  title: "Dijkstra's algorithm",
  source: 'https://algs4.cs.princeton.edu/44sp/DijkstraSP.java.html',
  section: 'https://algs4.cs.princeton.edu/44sp/',
  file: '44sp/DijkstraSP.java',
  java, pseudo, help, run, parse,
  options: [{ key: 's', label: 'Source', choices: sources }],
  helpers: { relax: true },
  views: { Both: [graph, table], Graph: [graph], Arrays: [table] },
  legend: [['dim', 'not reached'], ['', 'on the queue'], ['ex', 'current'], ['cmp', 'being looked at'], ['done', 'finished']],
  input: { label: 'Edges: from, to, weight', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Textbook (tinyEWD)', text: tinyEWD, opts: { s: 0 } },
    { name: 'Distances that keep improving', text: improving, opts: { s: 0 } },
    { name: 'All weights equal', text: grid, opts: { s: 0 } },
    { name: 'Some vertices out of reach', text: oneWay, opts: { s: 0 } },
    { name: 'A negative edge', text: negativeEdge, opts: { s: 0 } },
  ],
  notes: {
    title: 'Dijkstra\'s shortest paths algorithm',
    about: 'Finds the shortest path from a source vertex to every other vertex, when no edge has a negative weight. It always goes on from the closest vertex that is not finished yet.',
    facts: [
      ['Time', 'O(E log V) in the worst case, with a binary heap as the queue.'],
      ['Extra memory', 'O(V).'],
      ['Requires', 'No negative weights. Cycles are fine.'],
    ],
    watch: [
      'Vertices leave the queue in order of their distance from the source.',
      'A distance can improve several times while its vertex is on the queue. Once the vertex is removed, it is final.',
      '`edgeTo[]` always holds one edge into each reached vertex, so those edges form a tree. A shorter path replaces an edge of the tree.',
      'With equal weights, the vertices are processed level by level, as in breadth-first search.',
      'With a negative edge, a vertex can get a shorter path after it was removed. The algs4 class refuses such graphs. Its `relax` method would put the vertex back on the queue, which can take exponential time. A version that never revisits vertices ends with wrong distances.',
      'Without cycles, taking the vertices in topological order is faster and allows negative weights. With both cycles and negative weights, the Bellman–Ford algorithm is needed, which is slower in the worst case.',
    ],
  },
};
