import { formatter } from '../graphs.js';
import { minHeap } from '../heap.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';
import { mstParse, mstInput, mstDemos } from './kruskal.js';

const java = `
public LazyPrimMST(EdgeWeightedGraph graph) { //@init
    mst = new Queue<Edge>(); //@init.mst
    pq = new MinPQ<Edge>(); //@init.pq
    marked = new boolean[graph.V()]; //@init.marked
    for (int v = 0; v < graph.V(); v++)     // run Prim from all vertices to //@init.for
        if (!marked[v]) prim(graph, v);     // get a minimum spanning forest //@init.prim

    // check optimality conditions
    assert check(graph); //@init.end
}

// run Prim's algorithm
private void prim(EdgeWeightedGraph graph, int s) { //@prim
    scan(graph, s); //@prim.scan
    while (!pq.isEmpty()) {                        // better to stop when mst has V-1 edges //@prim.while
        Edge e = pq.delMin();                      // smallest edge on pq //@prim.delMin
        int v = e.either(), w = e.other(v);        // two endpoints //@prim.vw
        assert marked[v] || marked[w]; //@prim.assert
        if (marked[v] && marked[w]) continue;      // lazy, both v and w already scanned //@prim.lazy
        mst.enqueue(e);                            // add e to MST //@prim.add
        weight += e.weight(); //@prim.weight
        if (!marked[v]) scan(graph, v);            // v becomes part of tree //@prim.v
        if (!marked[w]) scan(graph, w);            // w becomes part of tree //@prim.w
    }
}

// add all edges e incident to v onto pq if the other endpoint has not yet been scanned
private void scan(EdgeWeightedGraph graph, int v) { //@scan
    assert !marked[v]; //@scan.assert
    marked[v] = true; //@scan.mark
    for (Edge e : graph.adj(v)) //@scan.for
        if (!marked[e.other(v)]) pq.insert(e); //@scan.if
}
`;
const pseudo = `
LazyPrimMST(graph): //@init
    mst ← new queue //@init.mst
    pq ← new priority queue of edges, by weight //@init.pq
    marked ← new array of V, all false //@init.marked
    for each vertex v: //@init.for
        if v is not marked: prim(graph, v) //@init.prim

    mst is a minimum spanning tree //@init.end

// run Prim's algorithm
prim(graph, s): //@prim
    scan(graph, s) //@prim.scan
    while pq is not empty: //@prim.while
        e ← remove the lightest edge from pq //@prim.delMin
        v-w is the edge e //@prim.vw
        if v and w are both marked: skip e //@prim.lazy
        add e to mst //@prim.add
        weight ← weight + weight of e //@prim.weight
        if v is not marked: scan(graph, v) //@prim.v
        if w is not marked: scan(graph, w) //@prim.w

// put the edges from v to vertices outside the tree onto pq
scan(graph, v): //@scan
    marked[v] ← true //@scan.mark
    for each edge e of v: //@scan.for
        if the other end is not marked: insert e into pq //@scan.if
`;
const help = {
  'init': 'Finds a minimum spanning tree by growing a single tree, one edge at a time.',
  'init.mst': 'The edges of the tree.',
  'init.pq': 'Edges with at least one end in the tree, with the lightest one first.',
  'init.marked': '`marked[v]` says whether `v` is in the tree.',
  'init.for': 'One round is enough if the graph is connected.',
  'init.prim': 'Otherwise, grow a new tree in each part that has not been reached.',
  'init.end': 'A sanity check, which only runs when Java assertions are turned on.',
  'prim': 'Grows a tree from `s` until nothing more can be reached.',
  'prim.scan': 'The tree starts as the single vertex `s`.',
  'prim.while': 'This also takes all the leftover edges off the queue at the end. Stopping at `V-1` edges would save that work.',
  'prim.delMin': 'Take the lightest edge.',
  'prim.vw': 'Its two ends.',
  'prim.assert': 'A sanity check. Every edge on the queue was put there because one end was in the tree.',
  'prim.lazy': 'The other end joined the tree after this edge was put on the queue, so the edge is no longer useful. This is the lazy part: such edges are only thrown away here.',
  'prim.add': 'The lightest edge that leaves the tree always belongs in a minimum spanning tree.',
  'prim.weight': 'Add up the total weight.',
  'prim.v': 'One of the two ends is new. If it is `v`, add it to the tree.',
  'prim.w': 'If it is `w`, add that.',
  'scan': 'Adds `v` to the tree and its edges to the queue.',
  'scan.assert': 'A sanity check. A vertex is never scanned twice.',
  'scan.mark': '`v` is now in the tree.',
  'scan.for': 'Look at every edge of `v`. algs4 gives the most recently added edge first.',
  'scan.if': 'An edge to another tree vertex would close a cycle, so leave it out.',
};

function run(graph, t) {
  const { V, E } = graph, x = explorer(graph), fmt = formatter(E), pq = minHeap(), mst = [];
  let weight = 0, now = null, phase = '';
  const chip = i => `${x.edge(i)} ${fmt(E[i].weight)}`, inside = i => x.marked.has(E[i].v) && x.marked.has(E[i].w);
  t.snapshot = (m = {}) => {
    const s = x.state({ ...m, e: now });
    return {
      ...s, fmt, phase, mst: [...mst], weight,
      ecls: s.ecls.map((c, i) => c || (pq.has(i) ? '' : 'idle')),
      strips: [
        { name: 'pq', lines: 2, items: pq.sorted().map(i => ({ label: chip(i), cls: i === now ? 'ex' : inside(i) ? 'faint' : '' })) },
        { name: 'mst', lines: Math.ceil((V - 1) / 7), items: mst.map(i => ({ label: chip(i), cls: 'done' })) },
      ],
      table: { cols: [...x.adj.keys()], rows: [row('marked[]', x.adj.map((_, v) => x.marked.has(v)), m.c)] },
    };
  };
  const scan = (line, v) => t.call(line, {
    helper: 'scan', fn: 'scan', vars: { v }, enter: `Scan ${v}, to add it to the tree.`, marks: { cmp: [v] },
    after: added => { x.cur = null; return [`${v} joins the tree. ${added.length ? `Its edges to vertices outside the tree go on the queue: ${added.map(i => x.edge(i, v)).join(', ')}.` : 'None of its edges lead out of the tree.'}`, { cmp: [v], c: [v] }]; },
  }, () => {
    const added = [];
    x.marked.add(v);
    x.done.add(v);
    x.cur = v;
    t.step('scan.mark', `Mark ${v}. It is in the tree now.`, { c: [v] });
    x.scan(v, (w, i) => {
      now = i;
      if (x.marked.has(w)) t.step('scan.if', `${w} is already in the tree, so leave ${x.edge(i, v)} out.`, { cmp: [w] });
      else {
        pq.set(i, E[i].weight);
        added.push(i);
        t.count('edges put on pq');
        t.step('scan.if', `${w} is not in the tree, so put ${x.edge(i, v)} on the queue, with weight ${fmt(E[i].weight)}.`, { cmp: [w] });
      }
    });
    x.seen.clear();
    now = null;
    x.cur = null;
    return added;
  });
  t.stack.push({ fn: 'LazyPrimMST', vars: { weight: fmt(0) } });
  t.step('init.marked', 'The tree is empty, and so is the queue.');
  for (let s = 0; s < V; s++) {
    if (x.marked.has(s)) continue;
    if (s) t.step('init.prim', `The queue is empty, but ${s} was not reached. Grow another tree from ${s}.`, { cmp: [s] });
    t.call(null, { fn: 'prim', vars: { s } }, () => {
      phase = `Start at ${s}`;
      scan('prim.scan', s);
      while (pq.size) {
        const i = pq.delMin(), { v, w, weight: c } = E[i];
        now = i;
        phase = `Edge ${x.edge(i)}`;
        t.set({ e: x.edge(i) });
        t.count('edges removed from pq');
        t.step('prim.delMin', `Take the lightest edge off the queue. It is ${x.edge(i)}, with weight ${fmt(c)}.`, { cmp: [v, w] });
        if (inside(i)) {
          t.step('prim.lazy', `${v} and ${w} are both in the tree already, so ${x.edge(i)} is useless. Skip it.`, { cmp: [v, w] });
          now = null;
          continue;
        }
        mst.push(i);
        x.tree.add(i);
        weight += c;
        t.stack[0].vars.weight = fmt(weight);
        t.step('prim.add', `It leads out of the tree, so add it. ${mst.length} of ${V - 1} edges found.`, { cmp: [v, w] });
        now = null;
        if (!x.marked.has(v)) scan('prim.v', v); else scan('prim.w', w);
      }
      t.set({ e: undefined });
      t.step('prim.while', `The queue is empty, so this tree is finished.`);
    });
  }
  phase = 'Finished';
  t.step('init.end', mst.length === V - 1 ? `The minimum spanning tree has weight ${fmt(weight)}.` : `The graph is not connected, so the result is a forest of ${V - mst.length} trees, with weight ${fmt(weight)}.`);
}

const view = graphView(), strip = stripView(), table = tableView();
export default {
  title: "Prim's algorithm (lazy)",
  source: 'https://algs4.cs.princeton.edu/43mst/LazyPrimMST.java.html',
  section: 'https://algs4.cs.princeton.edu/43mst/',
  file: '43mst/LazyPrimMST.java',
  java, pseudo, help, run, parse: mstParse, input: mstInput, demos: mstDemos,
  helpers: { scan: true },
  views: { Both: [view, strip, table], Graph: [view], 'Queue and arrays': [strip, table] },
  legend: [['dim', 'not in the tree'], ['ex', 'being scanned'], ['cmp', 'end of the current edge'], ['done', 'in the tree']],
  notes: {
    title: 'Prim\'s minimum spanning tree algorithm (lazy version)',
    about: 'Connects all the vertices of a graph with the smallest possible total weight. It grows one tree, always adding the lightest edge that leads out of it. Edges that have become useless stay on the queue until they come up.',
    facts: [
      ['Time', 'O(E log E).'],
      ['Extra memory', 'O(E), because every edge can be on the queue.'],
    ],
    watch: [
      'The solid thin edges are on the queue. The faint ones have not been reached, or have been taken off.',
      'A crossed-out edge on the queue has both ends in the tree. It will be skipped when it comes off.',
      'The tree always stays in one piece, unlike in Kruskal\'s algorithm.',
      'The eager version keeps only the best edge to each vertex, so its queue is much smaller.',
      'The queue is drawn in sorted order. The real one is a heap, which only guarantees that the lightest edge comes off first.',
    ],
  },
};
