import { formatter } from '../graphs.js';
import { minHeap } from '../heap.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { tableView } from '../views/table.js';
import { mstParse, mstInput, mstDemos } from './kruskal.js';

const java = `
public PrimMST(EdgeWeightedGraph graph) { //@init
    edgeTo = new Edge[graph.V()]; //@init.edge
    distTo = new double[graph.V()]; //@init.dist
    marked = new boolean[graph.V()]; //@init.marked
    pq = new IndexMinPQ<Double>(graph.V()); //@init.pq
    for (int v = 0; v < graph.V(); v++) //@init.each
        distTo[v] = Double.POSITIVE_INFINITY; //@init.inf

    for (int v = 0; v < graph.V(); v++)      // run from each vertex to find //@init.for
        if (!marked[v]) prim(graph, v);      // minimum spanning forest //@init.prim

    // check optimality conditions
    assert check(graph); //@init.end
}

// run Prim's algorithm in graph, starting from vertex s
private void prim(EdgeWeightedGraph graph, int s) { //@prim
    distTo[s] = 0.0; //@prim.zero
    pq.insert(s, distTo[s]); //@prim.insert
    while (!pq.isEmpty()) { //@prim.while
        int v = pq.delMin(); //@prim.delMin
        scan(graph, v); //@prim.scan
    }
}

// scan vertex v
private void scan(EdgeWeightedGraph graph, int v) { //@scan
    marked[v] = true; //@scan.mark
    for (Edge e : graph.adj(v)) { //@scan.for
        int w = e.other(v); //@scan.w
        if (marked[w]) continue;         // v-w is obsolete edge //@scan.skip
        if (edgeTo[w] == null || e.compareTo(edgeTo[w]) < 0) { //@scan.if
            distTo[w] = e.weight(); //@scan.dist
            edgeTo[w] = e; //@scan.edge
            if (pq.contains(w)) pq.decreaseKey(w, distTo[w]); //@scan.decrease
            else                pq.insert(w, distTo[w]); //@scan.insert
        }
    }
}
`;
const pseudo = `
PrimMST(graph): //@init
    edgeTo ← new array of V //@init.edge
    distTo ← new array of V //@init.dist
    marked ← new array of V, all false //@init.marked
    pq ← new priority queue of vertices //@init.pq
    for each vertex v: //@init.each
        distTo[v] ← ∞ //@init.inf

    for each vertex v: //@init.for
        if v is not marked: prim(graph, v) //@init.prim

    the edges in edgeTo are a minimum spanning tree //@init.end

// run Prim's algorithm, starting from vertex s
prim(graph, s): //@prim
    distTo[s] ← 0 //@prim.zero
    insert s into pq with key 0 //@prim.insert
    while pq is not empty: //@prim.while
        v ← remove the vertex with the smallest key from pq //@prim.delMin
        scan(graph, v) //@prim.scan

// scan vertex v
scan(graph, v): //@scan
    marked[v] ← true //@scan.mark
    for each edge e of v: //@scan.for
        w ← the other end of e //@scan.w
        if w is marked: skip e //@scan.skip
        if w has no edge yet, or e is lighter than edgeTo[w]: //@scan.if
            distTo[w] ← weight of e //@scan.dist
            edgeTo[w] ← e //@scan.edge
            if w is on pq: decrease the key of w to distTo[w] //@scan.decrease
            else: insert w into pq with key distTo[w] //@scan.insert
`;
const help = {
  'init': 'Finds a minimum spanning tree by growing a single tree, one vertex at a time.',
  'init.edge': '`edgeTo[w]` is the lightest edge known from the tree to `w`.',
  'init.dist': '`distTo[w]` is the weight of that edge.',
  'init.marked': '`marked[v]` says whether `v` is in the tree.',
  'init.pq': 'Vertices outside the tree that have an edge to it. The key is the weight of the lightest one.',
  'init.each': 'Set up every vertex.',
  'init.inf': 'Infinity means that no edge from the tree is known yet.',
  'init.for': 'One round is enough if the graph is connected.',
  'init.prim': 'Otherwise, grow a new tree in each part that has not been reached.',
  'init.end': 'A sanity check, which only runs when Java assertions are turned on.',
  'prim': 'Grows a tree from `s` until nothing more can be reached.',
  'prim.zero': 'The starting vertex needs no edge.',
  'prim.insert': 'It is the first vertex to be scanned.',
  'prim.while': 'When the queue is empty, no edges lead out of the tree.',
  'prim.delMin': 'Take the vertex with the lightest edge to the tree. That edge, `edgeTo[v]`, is now final.',
  'prim.scan': 'Add `v` to the tree and look at its edges.',
  'scan': 'Adds `v` to the tree and updates its neighbors.',
  'scan.mark': '`v` is now in the tree.',
  'scan.for': 'Look at every edge of `v`. algs4 gives the most recently added edge first.',
  'scan.w': 'The vertex at the other end.',
  'scan.skip': 'Both ends are in the tree, so this edge would close a cycle.',
  'scan.if': 'Is this better than the best edge known to `w`? Only the weight of this one edge matters, not a whole path.',
  'scan.dist': 'Record the smaller weight.',
  'scan.edge': 'Record the edge. The old one is dropped, because it can never be needed again.',
  'scan.decrease': '`w` is already on the queue, so only its key changes.',
  'scan.insert': 'This is the first edge from the tree to `w`, so `w` joins the queue.',
};

function run(graph, t) {
  const { V, E } = graph, x = explorer(graph), fmt = formatter(E), pq = minHeap();
  const dist = Array(V).fill(Infinity), edgeTo = Array(V).fill(null);
  let now = null, phase = '';
  t.snapshot = (m = {}) => {
    const s = x.state({ ...m, e: now }), best = new Set(edgeTo.filter((i, v) => i !== null && !x.done.has(v)));
    return {
      ...s, fmt, phase, under: dist.map((d, v) => fmt(d)), mst: edgeTo.filter(i => i !== null), weight: edgeTo.reduce((sum, i) => sum + (i === null ? 0 : E[i].weight), 0),
      cls: s.cls.map((c, v) => c === 'dim' && pq.has(v) ? '' : c),
      ecls: s.ecls.map((c, i) => c === 'hot' ? c : best.has(i) ? 'best' : c),
      table: { cols: [...dist.keys()], rows: [
        row('marked[]', dist.map((_, v) => x.marked.has(v)), m.mc),
        row('edgeTo[]', edgeTo.map(i => i === null ? '' : x.edge(i)), m.c),
        row('distTo[]', dist.map(fmt), m.c),
        row('pq keys', dist.map((_, v) => pq.has(v) ? fmt(pq.key(v)) : ''), m.c),
      ] },
    };
  };
  const queue = () => `On the queue: ${pq.sorted().map(v => `${v} (${fmt(pq.key(v))})`).join(', ')}.`;
  t.stack.push({ fn: 'PrimMST', vars: {} });
  t.step('init.inf', 'Every distance starts at infinity, because the tree is empty.');
  for (let s = 0; s < V; s++) {
    if (x.marked.has(s)) continue;
    if (s) t.step('init.prim', `The queue is empty, but ${s} was not reached. Grow another tree from ${s}.`, { cmp: [s] });
    t.call(null, { fn: 'prim', vars: { s } }, () => {
      phase = `Start at ${s}`;
      dist[s] = 0;
      pq.set(s, 0);
      t.step('prim.insert', `Start with ${s}. Put it on the queue with key 0.`, { cmp: [s], c: [s] });
      while (pq.size) {
        phase = '';
        t.set({ v: undefined });
        t.step('prim.while', queue());
        const v = pq.delMin(), e = edgeTo[v];
        x.cur = v;
        x.done.add(v);
        if (e !== null) x.tree.add(e);
        phase = `Vertex ${v}`;
        t.set({ v });
        t.count('vertices in the tree');
        t.step('prim.delMin', e === null ? `Take ${v} off the queue. It is the first vertex of the tree.` : `${v} has the lightest edge to the tree. Take it off the queue, and ${x.edge(e)} becomes part of the tree.`);
        t.call('prim.scan', { helper: 'scan', fn: 'scan', vars: { v }, enter: `Scan the edges of ${v}.`,
          after: hit => [hit.length ? `Scan ${v}. It gives a lighter edge to ${hit.join(', ')}.` : `Scan ${v}. None of its edges improves anything.`, { cmp: hit, c: hit }],
        }, () => {
          const hit = [];
          x.marked.add(v);
          t.step('scan.mark', `Mark ${v}. It is in the tree now.`, { mc: [v] });
          x.scan(v, (w, i) => {
            now = i;
            const c = E[i].weight, old = edgeTo[w], name = x.edge(i, v);
            t.set({ w });
            t.count('edges scanned');
            if (x.marked.has(w)) { t.step('scan.skip', `${w} is already in the tree, so skip ${name}.`, { cmp: [w] }); return; }
            if (old !== null && !(c < E[old].weight)) { t.step('scan.if', `${name} has weight ${fmt(c)}. That is not lighter than ${x.edge(old)}, at ${fmt(E[old].weight)}, so nothing changes.`, { cmp: [w] }); return; }
            t.step('scan.if', old === null ? `${w} has no edge to the tree yet, so ${name} is the best so far.` : `${name} has weight ${fmt(c)}, which is lighter than ${x.edge(old)}, at ${fmt(E[old].weight)}.`, { cmp: [w] });
            dist[w] = c;
            edgeTo[w] = i;
            hit.push(w);
            const had = pq.has(w);
            pq.set(w, c);
            t.step(had ? 'scan.decrease' : 'scan.insert', had ? `Record ${name} for ${w}, and lower its key to ${fmt(c)}.` : `Record ${name} for ${w}, and put ${w} on the queue with key ${fmt(c)}.`, { cmp: [w], c: [w] });
          });
          now = null;
          return hit;
        });
        x.cur = null;
      }
      t.set({ v: undefined });
      t.step('prim.while', 'The queue is empty, so this tree is finished.');
    });
  }
  phase = 'Finished';
  const mst = edgeTo.filter(i => i !== null), total = fmt(mst.reduce((s, i) => s + E[i].weight, 0));
  t.step('init.end', mst.length === V - 1 ? `The minimum spanning tree has weight ${total}.` : `The graph is not connected, so the result is a forest of ${V - mst.length} trees, with weight ${total}.`);
}

const view = graphView(), table = tableView();
export default {
  title: "Prim's algorithm (eager)",
  source: 'https://algs4.cs.princeton.edu/43mst/PrimMST.java.html',
  section: 'https://algs4.cs.princeton.edu/43mst/',
  file: '43mst/PrimMST.java',
  java, pseudo, help, run, parse: mstParse, input: mstInput, demos: mstDemos,
  helpers: { scan: true },
  views: { Both: [view, table], Graph: [view], Arrays: [table] },
  legend: [['dim', 'not reached'], ['', 'on the queue'], ['ex', 'current'], ['cmp', 'being looked at'], ['done', 'in the tree']],
  notes: {
    title: 'Prim\'s minimum spanning tree algorithm (eager version)',
    about: 'Connects all the vertices of a graph with the smallest possible total weight. It grows one tree, always adding the lightest edge that leads out of it. For each vertex outside the tree, it keeps only the best edge.',
    facts: [
      ['Time', 'O(E log V), with a binary heap as the queue.'],
      ['Extra memory', 'O(V), because the queue holds vertices and not edges.'],
    ],
    watch: [
      'The dashed thick edges are the best ones known to vertices outside the tree. They can still be replaced. The solid ones are final.',
      'The code is almost the same as in Dijkstra\'s algorithm. The difference is the key: here it is the weight of one edge, and there it is the length of a whole path.',
      'Changing a key needs an indexed priority queue, which has its own page.',
      'Lazy Prim keeps edges that have become useless. This version replaces them at once.',
      'Kruskal\'s algorithm finds a tree of the same weight by going through all the edges in order, joining many small trees instead of growing one.',
    ],
  },
};
