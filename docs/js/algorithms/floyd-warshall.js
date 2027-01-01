import { parseGraph, formatter, drawn, randomGraph, tinyEWD, negativeEdge } from '../graphs.js';
import { explorer } from '../explore.js';
import { graphView } from '../views/graph.js';
import { tableView } from '../views/table.js';

const java = `
public FloydWarshall(AdjMatrixEdgeWeightedDigraph G) { //@fw
    validateEdgeWeights(G); //@fw.weights

    int V = G.V(); //@fw.V
    distTo = new double[V][V]; //@fw.dist
    edgeTo = new DirectedEdge[V][V]; //@fw.edge

    // initialize distances to infinity
    for (int v = 0; v < V; v++) { //@inf.v
        for (int w = 0; w < V; w++) { //@inf.w
            distTo[v][w] = Double.POSITIVE_INFINITY; //@inf
        }
    }

    // initialize distances using the edge weights
    for (int v = 0; v < G.V(); v++) { //@one.v
        for (DirectedEdge e : G.adj(v)) { //@one.e
            distTo[e.from()][e.to()] = e.weight(); //@one.dist
            edgeTo[e.from()][e.to()] = e; //@one.edge
        }
        // in case of self-loops
        if (distTo[v][v] >= 0.0) { //@one.self
            distTo[v][v] = 0.0; //@one.zero
            edgeTo[v][v] = null; //@one.none
        }
    }

    // Floyd-Warshall updates
    for (int i = 0; i < V; i++) { //@for.i
        // compute shortest paths using only 0, 1, ..., i as intermediate vertices
        for (int v = 0; v < V; v++) { //@for.v
            if (edgeTo[v][i] == null) continue;  // optimization //@skip
            for (int w = 0; w < V; w++) { //@for.w
                if (distTo[v][w] > distTo[v][i] + distTo[i][w] + FLOATING_POINT_EPSILON) { //@up.if
                    distTo[v][w] = distTo[v][i] + distTo[i][w]; //@up.dist
                    edgeTo[v][w] = edgeTo[i][w]; //@up.edge
                }
            }
            // check for negative cycle
            if (distTo[v][v] < 0.0) { //@neg.if
                hasNegativeCycle = true; //@neg.yes
                return; //@neg.return
            }
        }
    }
    assert check(G); //@end
}
`;
const pseudo = `
FloydWarshall(G): //@fw
    distTo ← new V-by-V array, all ∞ //@inf
    edgeTo ← new V-by-V array, all empty //@fw.edge
    for each edge e from v to w: //@one.e
        distTo[v][w] ← weight of e //@one.dist
        edgeTo[v][w] ← e //@one.edge
    distTo[v][v] ← 0 for each vertex v //@one.zero
    for each vertex i: //@for.i
        for each vertex v: //@for.v
            skip v if it can't get to i //@skip
            for each vertex w: //@for.w
                if distTo[v][w] > distTo[v][i] + distTo[i][w]: //@up.if
                    distTo[v][w] ← distTo[v][i] + distTo[i][w] //@up.dist
                    edgeTo[v][w] ← edgeTo[i][w] //@up.edge
            if distTo[v][v] < 0: //@neg.if
                there is a negative cycle, so stop //@neg.return
    done //@end
`;
const help = {
  'fw': 'Finds the shortest paths between all pairs of vertices. Weights can be negative.',
  'fw.weights': 'Throws an exception if a weight is infinite or not a number.',
  'fw.V': 'The number of vertices.',
  'fw.dist': '`distTo[v][w]` is the length of the shortest path from `v` to `w` found so far.',
  'fw.edge': '`edgeTo[v][w]` is the last edge on that path.',
  'inf.v': 'Set up every row,',
  'inf.w': 'and every column.',
  'inf': 'Infinity means that no path has been found yet.',
  'one.v': 'Go through every vertex.',
  'one.e': 'Go through its edges.',
  'one.dist': 'A single edge is a path.',
  'one.edge': 'It is also the last edge of that path.',
  'one.self': 'This leaves a self-loop alone only if its weight is negative.',
  'one.zero': 'The empty path from `v` to itself has length 0.',
  'one.none': 'It has no last edge.',
  'for.i': 'Allow one more vertex in the middle of the paths each time.',
  'for.v': 'Go through every row.',
  'skip': 'If `v` can\'t get to `i`, then no path from `v` can go through `i`.',
  'for.w': 'Go through every column.',
  'up.if': 'Is it shorter to go from `v` to `i`, and from there to `w`?',
  'up.dist': 'Put the two paths together.',
  'up.edge': 'The new path ends the way the path from `i` to `w` does.',
  'neg.if': 'A path from `v` back to itself that is shorter than 0 has to contain a negative cycle.',
  'neg.yes': 'Remember that there is one.',
  'neg.return': 'Shortest paths don\'t exist, so stop.',
  'end': 'Every vertex has been allowed in the middle, so all the paths are the shortest.',
};

const EPSILON = 1e-12, list = xs => xs.join(', ').replace(/, ([^,]*)$/, ' and $1');

function run(graph, t) {
  const { V, E } = graph, x = explorer(graph), fmt = formatter(E), all = [...Array(V).keys()];
  const dist = all.map(() => Array(V).fill(Infinity)), edgeTo = all.map(() => Array(V).fill(null));
  let phase = '', mid = null, negative = false;
  // The edges of the path from v to w, or as many as there can be without a cycle.
  const path = (v, w) => { const p = []; for (let y = w; edgeTo[v][y] !== null && p.length < V; y = E[edgeTo[v][y]].v) { p.push(edgeTo[v][y]); if (E[p.at(-1)].v === v) break; } return p; };
  t.snapshot = ({ v = null, w = null, better = [], hot = [] } = {}) => {
    const cls = (a, b, faint) => a === v && better.includes(b) ? 'ex' : mid !== null && v !== null && (a === v && b === mid || a === mid && b === w) ? 'cmp' : faint ? 'faint' : '';
    const grid = (name, cell) => ({ caption: name, cols: all, rows: all.map(a => ({ name: a, cells: all.map(b => cell(a, b)), cls: all.map(b => cls(a, b, dist[a][b] === Infinity)) })) });
    return {
      graph, fmt, phase, dist: dist.map(r => [...r]), negative,
      cls: all.map(u => (u === mid ? 'ex' : mid !== null && u < mid ? 'done' : '') + (u === v || u === w ? ' cmp' : '')),
      ecls: E.map((_, i) => hot.includes(i) ? 'hot' : ''),
      table: grid('distTo[][]', (a, b) => fmt(dist[a][b])), edges: grid('edgeTo[][]', (a, b) => edgeTo[a][b] === null ? '' : x.edge(edgeTo[a][b])),
    };
  };
  t.stack.push({ fn: 'FloydWarshall', vars: { V } });
  t.step('inf', 'Every distance starts at infinity, because no paths are known yet.');
  E.forEach((e, i) => { dist[e.v][e.w] = e.weight; edgeTo[e.v][e.w] = i; });
  t.step('one.dist', `Fill in the ${E.length} edges. Each one is a path from its row to its column.`);
  for (const v of all) dist[v][v] = 0;
  t.step('one.zero', 'The distance from every vertex to itself is 0.');
  for (const i of all) {
    mid = i;
    phase = `Through ${i}`;
    const from = all.filter(v => edgeTo[v][i] !== null), out = all.filter(v => v !== i && edgeTo[v][i] === null);
    t.set({ i });
    t.step('for.i', `Now paths may also go through ${i}.${i ? ` Until now, only ${i === 1 ? '0 was' : `0 to ${i - 1} were`} allowed in the middle.` : ''}`);
    if (out.length) t.step('skip', `${list(out)} can't get to ${i} yet, so ${out.length === 1 ? 'its row' : 'their rows'} can be skipped.`);
    for (const v of from) {
      t.set({ v });
      let hits = 0;
      for (const w of all) {
        const old = dist[v][w], a = dist[v][i], b = dist[i][w];
        t.count('sums compared');
        if (!(old > a + b + EPSILON)) continue;
        hits++;
        dist[v][w] = a + b;
        edgeTo[v][w] = edgeTo[i][w];
        t.set({ w });
        t.step('up.dist', `${v} to ${w}: going through ${i} takes \`${fmt(a)} ${b < 0 ? '−' : '+'} ${fmt(Math.abs(b))} = ${fmt(a + b)}\`, which is shorter than \`${fmt(old)}\`.`, { v, w, better: [w], hot: path(v, w) });
      }
      t.set({ w: undefined });
      t.step('for.w', hits ? `Those were all the paths from ${v} that get shorter by going through ${i}.` : `From ${v}, going through ${i} doesn't make any path shorter.`, { v, hot: path(v, i) });
      if (dist[v][v] < 0) {
        negative = true;
        phase = 'Negative cycle';
        t.step('neg.return', `The path from ${v} back to itself has length ${fmt(dist[v][v])}. So there is a negative cycle, and shortest paths don't exist.`, { v, better: [v], hot: path(v, v) });
        return;
      }
    }
    t.set({ v: undefined });
  }
  mid = null;
  phase = 'Finished';
  t.set({ i: undefined });
  const lost = dist.flat().filter(d => d === Infinity).length;
  t.step('end', `Every vertex has been allowed in the middle, so all the distances are final.${lost ? ` The pairs that still have ∞ have no path.` : ''}`);
}

const small = drawn('5\n9\n0 1 4\n0 2 8\n1 2 -2\n2 3 3\n3 1 5\n3 4 2\n4 0 1\n1 4 9\n2 0 6', [[0, .1], [.5, 0], [.35, .9], [1, 1], [1, .15]]);
const view = graphView(), dist = tableView({ beside: true }), edges = tableView({ from: s => s.edges, beside: true });
export default {
  title: 'Floyd–Warshall algorithm',
  source: 'https://algs4.cs.princeton.edu/44sp/FloydWarshall.java.html',
  section: 'https://algs4.cs.princeton.edu/44sp/',
  file: '44sp/FloydWarshall.java',
  java, pseudo, help, run,
  parse: text => parseGraph(text, { maxV: 8 }),
  helpers: {},
  sideBySide: true,
  views: { Both: [view, dist], Arrays: [dist, edges] },
  legend: [['', 'vertex'], ['ex', 'in the middle, or new distance'], ['cmp', 'the two paths being joined'], ['done', 'was in the middle']],
  input: { label: 'Edges: from, to, weight', hint: 'One edge per line. Up to 8 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Five vertices', text: small },
    { name: 'No negative weights (tinyEWD)', text: tinyEWD },
    { name: 'A path that grows step by step', text: '6\n5\n0 1 1\n1 2 1\n2 3 1\n3 4 1\n4 5 1' },
    { name: 'A negative edge', text: negativeEdge },
    { name: 'A negative cycle', text: drawn('4\n5\n0 1 3\n1 2 -4\n2 3 2\n3 1 1\n0 3 5', [[0, .1], [.6, 0], [1, .8], [.35, 1]]) },
    { name: 'Random digraph', text: () => randomGraph({ V: 6, extra: 6, weighted: true }) },
  ],
  notes: {
    title: 'Floyd–Warshall all-pairs shortest paths algorithm',
    about: 'Finds the shortest path from every vertex to every other one, in a single table. Weights can be negative.',
    facts: [
      ['Time', 'O(V³), however many edges there are.'],
      ['Extra memory', 'O(V²).'],
      ['Requires', 'No negative cycles. If there is one, the algorithm notices.'],
    ],
    watch: [
      'After the round for `i`, every distance is the shortest one that uses only vertices 0 to `i` in the middle. After the last round, that is no limit any more.',
      'The loop over the middle vertex has to be the outer one. In any other order, some paths would be put together before their halves are ready.',
      'Row `i` and column `i` don\'t change during round `i`, so it is safe to write into the same array.',
      'With few edges, running Dijkstra\'s algorithm from every vertex is faster, as long as no weight is negative.',
      'Dijkstra\'s algorithm and the Bellman–Ford algorithm start from one source. This one finds the paths from all of them together.',
    ],
  },
};
