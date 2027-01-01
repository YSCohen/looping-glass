import { parseGraph, adjacency, formatter, randomGraph, drawn, tinyEWG } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public KruskalMST(EdgeWeightedGraph graph) { //@init

    // create array of edges, sorted by weight
    Edge[] edges = new Edge[graph.E()]; //@sort.new
    int t = 0; //@sort.t
    for (Edge e: graph.edges()) { //@sort.for
        edges[t++] = e; //@sort.add
    }
    Arrays.sort(edges); //@sort

    // run greedy algorithm
    UF uf = new UF(graph.V()); //@uf
    for (int i = 0; i < graph.E() && mst.size() < graph.V() - 1; i++) { //@for
        Edge e = edges[i]; //@edge
        int v = e.either(); //@v
        int w = e.other(v); //@w

        // v-w does not create a cycle
        if (uf.find(v) != uf.find(w)) { //@if
            uf.union(v, w);     // merge v and w components //@union
            mst.enqueue(e);     // add edge e to mst //@add
            weight += e.weight(); //@weight
        }
    }

    // check optimality conditions
    assert check(graph); //@end
}
`;
const pseudo = `
KruskalMST(graph): //@init

    // create array of edges, sorted by weight
    edges ← new array of all the edges of graph //@sort.new
    sort edges by weight //@sort

    // run greedy algorithm
    uf ← union-find with one set per vertex //@uf
    for each edge e in edges, while mst has fewer than V - 1 edges: //@for
        v-w is the edge e //@edge

        // v-w does not create a cycle
        if find(v) ≠ find(w): //@if
            union(v, w) //@union
            add e to mst //@add
            weight ← weight + weight of e //@weight

    mst is a minimum spanning tree //@end
`;
const help = {
  'init': 'Finds a minimum spanning tree: edges that connect every vertex, with the smallest possible total weight.',
  'sort.new': 'Room for every edge of the graph.',
  'sort.t': 'The next free position.',
  'sort.for': '`edges()` gives each edge once.',
  'sort.add': 'Copy the edge into the array.',
  'sort': 'Edges compare by weight. After this line, the order never changes.',
  'uf': 'Union-find keeps track of which vertices are already connected by the chosen edges.',
  'for': 'Go from the lightest edge to the heaviest. A spanning tree always has `V-1` edges, so stop when there are that many.',
  'edge': 'The lightest edge that has not been looked at.',
  'v': 'One end of the edge.',
  'w': 'The other end.',
  'if': 'If `v` and `w` are already connected, the edge would close a cycle. Then it is the heaviest edge of that cycle, so the tree does not need it.',
  'union': '`v` and `w` are now connected, and so is everything connected to them.',
  'add': 'This is the lightest edge between its two pieces, so it belongs in a minimum spanning tree.',
  'weight': 'Add up the total weight.',
  'end': 'A sanity check, which only runs when Java assertions are turned on.',
};

// All edges in the order of EdgeWeightedGraph.edges().
const edgeOrder = graph => adjacency(graph).flatMap((l, v) => l.filter(i => (graph.E[i].v === v ? graph.E[i].w : graph.E[i].v) > v));

function run(graph, t) {
  const { V, E } = graph, x = explorer(graph), fmt = formatter(E), mst = [], skipped = new Set();
  const root = Array.from({ length: V }, (_, v) => v), rank = Array(V).fill(0);
  const find = p => { while (p !== root[p]) { root[p] = root[root[p]]; p = root[p]; } return p; }; // as in UF.java
  const top = p => p === root[p] ? p : top(root[p]);
  let edges = edgeOrder(graph), weight = 0, now = null, phase = '';
  const chip = i => `${x.edge(i)} ${fmt(E[i].weight)}`;
  t.snapshot = (m = {}) => ({
    ...x.state({ ...m, e: now }), fmt, phase, mst: [...mst], weight,
    cls: root.map((_, v) => now !== null && (E[now].v === v || E[now].w === v) ? 'cmp' : ''),
    strips: [{ name: 'edges[]', lines: Math.ceil(E.length / 6), items: edges.map(i => ({ label: chip(i), cls: i === now ? 'ex' : x.tree.has(i) ? 'done' : skipped.has(i) ? 'faint' : '' })) }],
    table: { cols: [...root.keys()], rows: [row('find(v)', root.map((_, v) => top(v)), m.f)] },
  });
  t.stack.push({ fn: 'KruskalMST', vars: {} });
  t.step('sort.new', `Collect the ${E.length} edges in an array.`);
  edges = [...edges].sort((a, b) => E[a].weight - E[b].weight);
  t.step('sort', 'Sort them by weight.');
  t.step('uf', 'Every vertex starts in a set of its own.');
  t.set({ weight: fmt(0) });
  for (let i = 0; i < E.length && mst.length < V - 1; i++) {
    now = edges[i];
    const { v, w } = E[now], [p, q] = [find(v), find(w)];
    phase = `Edge ${i + 1} of ${E.length}`;
    t.set({ i, v, w });
    t.count('edges examined');
    t.step('edge', `The next lightest edge is ${x.edge(now)}, with weight ${fmt(E[now].weight)}.`);
    if (p === q) {
      skipped.add(now);
      x.seen.add(now);
      t.step('if', `${v} and ${w} are already connected, because both are in set ${p}. ${x.edge(now)} would close a cycle, so skip it.`, { f: [v, w] });
      continue;
    }
    t.step('if', `${v} is in set ${p} and ${w} is in set ${q}, so they are not connected yet.`, { f: [v, w] });
    if (rank[p] < rank[q]) root[p] = q; else { root[q] = p; if (rank[p] === rank[q]) rank[p]++; }
    mst.push(now);
    x.tree.add(now);
    weight += E[now].weight;
    t.set({ weight: fmt(weight) });
    t.step('add', `Add ${x.edge(now)} to the tree and merge the two sets. ${mst.length} of ${V - 1} edges found.`, { f: root.flatMap((_, y) => top(y) === top(p) ? [y] : []) });
  }
  now = null;
  phase = 'Finished';
  t.set({ i: undefined, v: undefined, w: undefined });
  if (mst.length === V - 1) {
    const rest = E.length - mst.length - skipped.size;
    t.step('for', `The tree has all ${V - 1} edges, so stop.${rest ? ` ${rest === 1 ? 'The heaviest edge was' : `The ${rest} heaviest edges were`} never examined.` : ''}`);
  }
  t.step('end', mst.length === V - 1 ? `The minimum spanning tree has weight ${fmt(weight)}.` : `No edges are left. The graph is not connected, so the result is a forest of ${V - mst.length} trees, with weight ${fmt(weight)}.`);
}

export const twoTowns = drawn('8\n11\n0 1 2\n1 2 3\n2 3 2\n3 0 4\n0 2 5\n4 5 3\n5 6 2\n6 7 4\n7 4 3\n1 4 20\n2 7 18', [[0, 0], [.33, 0], [.33, 1], [0, 1], [.67, 0], [1, 0], [1, 1], [.67, 1]]);
export const mstDemos = [
  { name: 'Textbook (tinyEWG)', text: tinyEWG },
  { name: 'Two groups, far apart', text: twoTowns },
  { name: 'All weights equal', text: '6\n9\n0 1 1\n1 2 1\n2 3 1\n3 4 1\n4 5 1\n5 0 1\n0 3 1\n1 4 1\n2 5 1' },
  { name: 'Negative weights', text: '5\n7\n0 1 4\n1 2 -3\n2 3 2\n3 4 -1\n4 0 5\n0 2 1\n1 3 -2' },
  { name: 'Not connected', text: '7\n7\n0 1 3\n1 2 1\n0 2 2\n3 4 4\n4 5 2\n5 6 1\n3 6 5' },
  { name: 'Random graph', text: () => randomGraph({ V: 9, extra: 8, weighted: true }) },
];
export const mstInput = { label: 'Edges: two vertices, weight', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 };
export const mstParse = text => parseGraph(text, { directed: false });

const view = graphView(), strip = stripView(), table = tableView();
export default {
  title: "Kruskal's algorithm",
  source: 'https://algs4.cs.princeton.edu/43mst/KruskalMST.java.html',
  section: 'https://algs4.cs.princeton.edu/43mst/',
  file: '43mst/KruskalMST.java',
  java, pseudo, help, run, parse: mstParse, input: mstInput, demos: mstDemos,
  helpers: {},
  views: { Both: [view, strip, table], Graph: [view], Arrays: [strip, table] },
  legend: [['', 'vertex'], ['cmp', 'end of the current edge'], ['done', 'edge in the tree']],
  notes: {
    title: 'Kruskal\'s minimum spanning tree algorithm',
    about: 'Connects all the vertices of a graph with the smallest possible total weight. It goes through the edges from lightest to heaviest, and takes each one that doesn\'t close a cycle.',
    facts: [
      ['Time', 'O(E log E), nearly all of it for sorting.'],
      ['Extra memory', 'O(E).'],
    ],
    watch: [
      'The chosen edges form several separate trees at first. They join into one only at the end.',
      'An edge is skipped only if its two ends are already connected by lighter edges.',
      'Union-find makes that check fast. Searching the graph each time would be much slower.',
      'If several edges have the same weight, there can be more than one minimum spanning tree. They all have the same total weight.',
      'Prim\'s algorithm grows a single tree from one vertex, and only ever looks at edges that touch it. Kruskal\'s algorithm considers the edges of the whole graph in order of weight.',
    ],
  },
};
