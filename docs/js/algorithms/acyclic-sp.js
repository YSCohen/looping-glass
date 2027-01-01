import { parseGraph, formatter, sources, drawn, randomGraph, negativeEdge, tinyEWDAG } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { queueOrder } from './topological.js';
import { graphView } from '../views/graph.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public AcyclicSP(EdgeWeightedDigraph digraph, int s) { //@sp
    distTo = new double[digraph.V()]; //@sp.dist
    edgeTo = new DirectedEdge[digraph.V()]; //@sp.edge

    validateEdgeWeights(digraph); //@sp.weights
    validateVertex(s); //@sp.vertex

    for (int v = 0; v < digraph.V(); v++) //@sp.each
        distTo[v] = Double.POSITIVE_INFINITY; //@sp.inf
    distTo[s] = 0.0; //@sp.zero

    // visit vertices in topological order
    TopologicalX topological = new TopologicalX(digraph); //@sp.top
    if (!topological.hasOrder()) //@sp.if
        throw new IllegalArgumentException("Digraph is not acyclic."); //@sp.throw
    for (int v : topological.order()) { //@sp.for
        for (DirectedEdge e : digraph.adj(v)) //@sp.adj
            relax(e); //@sp.relax
    }
} //@sp.end

// relax edge e
private void relax(DirectedEdge e) { //@relax
    int v = e.from(), w = e.to(); //@relax.vw
    if (distTo[w] > distTo[v] + e.weight()) { //@relax.if
        distTo[w] = distTo[v] + e.weight(); //@relax.dist
        edgeTo[w] = e; //@relax.edge
    }
}
`;
const longJava = `
public AcyclicLP(EdgeWeightedDigraph digraph, int s) { //@sp
    distTo = new double[digraph.V()]; //@sp.dist
    edgeTo = new DirectedEdge[digraph.V()]; //@sp.edge

    validateEdgeWeights(digraph); //@sp.weights
    validateVertex(s); //@sp.vertex

    for (int v = 0; v < digraph.V(); v++) //@sp.each
        distTo[v] = Double.NEGATIVE_INFINITY; //@sp.inf
    distTo[s] = 0.0; //@sp.zero

    // relax vertices in topological order
    TopologicalX topological = new TopologicalX(digraph); //@sp.top
    if (!topological.hasOrder()) //@sp.if
        throw new IllegalArgumentException("Digraph is not acyclic."); //@sp.throw
    for (int v : topological.order()) { //@sp.for
        for (DirectedEdge e : digraph.adj(v)) //@sp.adj
            relax(e); //@sp.relax
    }
} //@sp.end

// relax edge e, but update if you find a *longer* path
private void relax(DirectedEdge e) { //@relax
    int v = e.from(), w = e.to(); //@relax.vw
    if (distTo[w] < distTo[v] + e.weight()) { //@relax.if
        distTo[w] = distTo[v] + e.weight(); //@relax.dist
        edgeTo[w] = e; //@relax.edge
    }
}
`;
const pseudo = `
AcyclicSP(digraph, s): //@sp
    distTo ← new array of V //@sp.dist
    edgeTo ← new array of V //@sp.edge

    for each vertex v: //@sp.each
        distTo[v] ← ∞ //@sp.inf
    distTo[s] ← 0 //@sp.zero

    // visit vertices in topological order
    put the vertices in topological order //@sp.top
    if there is no such order: //@sp.if
        error //@sp.throw
    for each vertex v in topological order: //@sp.for
        for each edge e leaving v: //@sp.adj
            relax(e) //@sp.relax
    done //@sp.end

// relax edge e
relax(e): //@relax
    v → w is the edge e //@relax.vw
    if distTo[w] > distTo[v] + weight of e: //@relax.if
        distTo[w] ← distTo[v] + weight of e //@relax.dist
        edgeTo[w] ← e //@relax.edge
`;
const help = {
  'sp': 'Finds a shortest path from `s` to every other vertex it can reach, in a digraph with no cycles.',
  'sp.dist': '`distTo[v]` is the length of the shortest path from `s` to `v` found so far.',
  'sp.edge': '`edgeTo[v]` is the last edge on that path.',
  'sp.weights': 'Throws an exception if a weight is infinite or not a number. Negative weights are fine.',
  'sp.vertex': 'Throws an exception if `s` is not one of the vertices.',
  'sp.each': 'Set up every vertex.',
  'sp.inf': 'Infinity means that no path has been found yet.',
  'sp.zero': 'The empty path from `s` to itself has length 0.',
  'sp.top': 'In topological order, every edge points forward. `TopologicalX` finds such an order by repeatedly taking a vertex that nothing left points to.',
  'sp.if': 'A digraph with a cycle has no topological order.',
  'sp.throw': 'The algorithm can\'t run.',
  'sp.for': 'When the loop gets to `v`, every edge into `v` has already been relaxed, so `distTo[v]` is final.',
  'sp.adj': 'Look at every edge leaving `v`. algs4 gives the most recently added edge first.',
  'sp.relax': 'See whether going through `v` gives a shorter path to the other end of the edge.',
  'sp.end': 'Every edge has been relaxed exactly once.',
  'relax': 'Checks whether the best known path to `w` can be improved by going to `v` first and then along `e`.',
  'relax.vw': 'The edge goes from `v` to `w`.',
  'relax.if': 'Compare the best distance to `w` so far with the distance through `v`.',
  'relax.dist': 'The path through `v` is shorter, so record its length.',
  'relax.edge': 'Record that the best path to `w` now arrives along `e`.',
};

const longPseudo = pseudo.replace('AcyclicSP', 'AcyclicLP').replace('distTo[v] ← ∞', 'distTo[v] ← -∞').replace('distTo[w] > ', 'distTo[w] < ');
const longHelp = {
  ...help,
  'sp': 'Finds a longest path from `s` to every other vertex it can reach, in a digraph with no cycles.',
  'sp.dist': '`distTo[v]` is the length of the longest path from `s` to `v` found so far.',
  'sp.inf': 'Minus infinity means that no path has been found yet.',
  'sp.relax': 'See whether going through `v` gives a longer path to the other end of the edge.',
  'relax.dist': 'The path through `v` is longer, so record its length.',
};

function run(graph, t, { s, long }) {
  const none = long ? -Infinity : Infinity, best = long ? 'longest' : 'shortest', more = long ? 'longer' : 'shorter';
  const { V, E } = graph, x = explorer(graph), fmt = formatter(E), dist = Array(V).fill(none), edgeTo = Array(V).fill(null);
  let phase = '', now = null, line = null;
  const D = v => '`' + fmt(dist[v]) + '`';
  t.snapshot = (m = {}) => {
    const st = x.state({ ...m, e: now }), tree = new Set(edgeTo);
    return {
      ...st, fmt, phase, line, dist: [...dist], under: dist.map(fmt),
      cls: st.cls.map((c, v) => c === 'dim' && dist[v] !== none ? '' : c),
      ecls: st.ecls.map((c, i) => c === 'hot' ? c : tree.has(i) ? 'tree' : c),
      strips: [{ name: 'order', items: (line ?? []).map(v => ({ label: v, cls: v === x.cur ? 'ex' : x.done.has(v) ? 'done' : '' })) }],
      table: { cols: [...dist.keys()], rows: [row('distTo[]', dist.map(fmt), m.dc), row('edgeTo[]', edgeTo.map(i => i === null ? '' : x.edge(i)), m.ec)] },
    };
  };
  t.stack.push({ fn: long ? 'AcyclicLP' : 'AcyclicSP', vars: { s } });
  t.step('sp.inf', `Every distance starts at ${long ? 'minus ' : ''}infinity, because no paths are known yet.`);
  dist[s] = 0;
  t.step('sp.zero', `The source is ${s}, at distance 0 from itself.`, { cmp: [s], dc: [s] });
  const order = queueOrder(graph);
  if (!order) {
    phase = 'Error';
    t.step('sp.throw', 'This digraph has a cycle, so it has no topological order. The real code throws an exception here.');
    return;
  }
  line = order;
  t.step('sp.top', `Put the vertices in topological order: ${order.join(', ')}. Now every edge points to the right.`);
  for (const v of order) {
    x.cur = v;
    phase = `Vertex ${v}`;
    t.set({ v });
    const out = x.adj[v].length;
    t.step('sp.for', dist[v] === none ? `Next is ${v}, which can't be reached from ${s}.${out ? ' Relaxing its edges will change nothing.' : ''}`
      : `Next is ${v}. Every edge into it has been relaxed, so its distance, ${D(v)}, is final.${out ? '' : ' It has no edges out.'}`);
    x.scan(v, (w, i) => {
      const c = E[i].weight, old = dist[w], sum = dist[v] + c, name = x.edge(i);
      now = i;
      t.call('sp.relax', {
        helper: 'relax', fn: 'relax', vars: { e: name }, enter: `Relax ${name}, which has weight ${fmt(c)}.`, marks: { cmp: [w] },
        after: ([m, better]) => [`${name}: ${m}`, { cmp: [w], ...(better ? { dc: [w], ec: [w] } : {}) }],
      }, () => {
        const calc = `\`${fmt(dist[v])} ${c < 0 ? '−' : '+'} ${fmt(Math.abs(c))} = ${fmt(sum)}\``, m = { cmp: [w] };
        t.count('edges relaxed');
        t.set({ v, w });
        if (!(long ? old < sum : old > sum)) {
          const msg = dist[v] === none ? `${v} can't be reached, so this edge does not help.` : `Through ${v}, the distance to ${w} would be ${calc}. That is not ${more} than ${D(w)}, so nothing changes.`;
          t.step('relax.if', msg, m);
          return [msg, false];
        }
        t.step('relax.if', `Through ${v}, the distance to ${w} is ${calc}, which is ${more} than ${D(w)}.`, m);
        dist[w] = sum;
        t.step('relax.dist', `Record the ${more} distance, ${D(w)}.`, { ...m, dc: [w] });
        const before = edgeTo[w];
        edgeTo[w] = i;
        t.step('relax.edge', `The best path to ${w} now ends with ${name}${before === null ? '' : `, instead of ${x.edge(before)}`}.`, { ...m, ec: [w] });
        return [`${calc} is ${more} than \`${fmt(old)}\`. The best path to ${w} now goes through ${v}.`, true];
      });
    });
    now = null;
    x.done.add(v);
  }
  x.cur = null;
  phase = 'Finished';
  t.set({ v: undefined });
  const lost = dist.filter(d => d === none).length;
  t.step('sp.end', `Every edge was relaxed once. The thick edges are the ${best}-paths tree from ${s}.${lost ? ` ${lost === 1 ? '1 vertex' : `${lost} vertices`} can't be reached.` : ''}`);
}

const spots = [[0, .5], [.22, 0], [.4, 1], [.6, 0], [.8, 1], [1, .5]];
const improving = drawn('6\n10\n0 1 3\n0 2 9\n0 3 15\n1 2 4\n1 3 10\n2 3 2\n2 4 8\n3 4 3\n3 5 9\n4 5 2', spots);
const negated = improving.split('\n').map((l, i) => i < 2 ? l : l.replace(/ (\S+)$/, ' -$1')).join('\n');
const graph = graphView(), asDrawn = graphView({ mayLineUp: false }), strip = stripView(), table = tableView();
export default {
  title: 'Acyclic shortest paths',
  source: o => `https://algs4.cs.princeton.edu/44sp/${o.long ? 'AcyclicLP' : 'AcyclicSP'}.java.html`,
  section: 'https://algs4.cs.princeton.edu/44sp/',
  file: o => o.long ? '44sp/AcyclicLP.java' : '44sp/AcyclicSP.java',
  java: o => o.long ? longJava : java, pseudo: o => o.long ? longPseudo : pseudo, help: o => o.long ? longHelp : help, run,
  parse: text => parseGraph(text),
  options: [{ key: 'long', label: 'Find', choices: [[false, 'Shortest paths'], [true, 'Longest paths']] }, { key: 's', label: 'Source', choices: sources }],
  helpers: { relax: true },
  views: { 'Lined up': [graph, strip, table], 'As drawn': [asDrawn, strip, table], Arrays: [strip, table] },
  legend: [['dim', 'not reached'], ['', 'reached'], ['ex', 'current'], ['cmp', 'being looked at'], ['done', 'finished']],
  input: { label: 'Edges: from, to, weight', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Textbook (tinyEWDAG)', text: tinyEWDAG, opts: { long: false, s: 5 } },
    { name: 'Distances that keep improving', text: improving, opts: { s: 0 } },
    { name: "A negative edge (breaks Dijkstra's algorithm)", text: negativeEdge, opts: { s: 0 } },
    { name: 'Longest paths', text: improving, opts: { long: true, s: 0 } },
    { name: 'Longest paths, by negating the weights', text: negated, opts: { long: false, s: 0 } },
    { name: 'Some vertices out of reach', text: improving, opts: { s: 2 } },
    { name: 'Has a cycle', text: '5\n5\n0 1 1\n1 2 2\n2 3 1\n3 1 1\n3 4 2', opts: { s: 0 } },
    { name: 'Random DAG', text: () => randomGraph({ V: 8, extra: 7, weighted: true, dag: true }), opts: { s: 0 } },
  ],
  notes: {
    title: 'Shortest and longest paths in a DAG',
    about: 'Finds the shortest or longest path from a source vertex to every other vertex, in a digraph without cycles. It goes through the vertices in topological order.',
    facts: [
      ['Time', 'O(V + E). Each edge is relaxed once.'],
      ['Extra memory', 'O(V).'],
      ['Requires', 'No cycles. Negative weights are fine.'],
    ],
    watch: [
      'Nothing later in the order can point back to `v`. So once the loop gets to `v`, its distance can\'t change any more.',
      'No priority queue is needed, which makes it faster than Dijkstra\'s algorithm.',
      'Longest paths need only the opposite comparison. Negating every weight and finding shortest paths does the same. Both work only without cycles.',
      '`TopologicalX` can give a different order from the depth-first one on the topological sort page. The distances are the same either way.',
    ],
  },
};
