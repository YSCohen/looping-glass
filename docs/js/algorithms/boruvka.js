import { formatter } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { mstDemos, mstInput, mstParse } from './kruskal.js';
import { graphView } from '../views/graph.js';
import { tableView } from '../views/table.js';

const java = `
public BoruvkaMST(EdgeWeightedGraph graph) { //@init
    UF uf = new UF(graph.V()); //@init.uf

    // repeat at most ceil(log_2 V) times or until we have V-1 edges
    for (long t = 1; t < graph.V() && mst.size() < graph.V() - 1; t = t + t) { //@round

        // for each tree in the forest, find a minimum-weight outgoing edge
        // break ties in favor of the first edge encountered
        Edge[] closest = new Edge[graph.V()]; //@new
        for (int v = 0; v < graph.V(); v++) { //@scan.v
            for (Edge e : graph.adj(v)) { //@scan.e
                int w = e.other(v); //@scan.w
                if (v >= w) continue; //@scan.once

                int i = uf.find(v); //@scan.i
                int j = uf.find(w); //@scan.j
                if (i == j) continue;   // same tree //@scan.same

                if (closest[i] == null || less(e, closest[i])) closest[i] = e; //@scan.ci
                if (closest[j] == null || less(e, closest[j])) closest[j] = e; //@scan.cj
            }
        }

        // add newly discovered edges to MST
        for (int i = 0; i < graph.V(); i++) { //@add.for
            Edge e = closest[i]; //@add.e
            if (e != null) { //@add.if
                int v = e.either(), w = e.other(v); //@add.vw
                // don't add the same edge twice
                if (uf.find(v) != uf.find(w)) { //@add.twice
                    mst.enqueue(e); //@add
                    weight += e.weight(); //@add.weight
                    uf.union(v, w); //@add.union
                }
            }
        }
    }

    // check optimality conditions
    assert check(graph);
} //@end
`;
const pseudo = `
BoruvkaMST(graph): //@init
    uf ← every vertex in its own tree //@init.uf
    repeat until the tree has V - 1 edges, at most log2(V) times: //@round
        closest ← new array of V //@new
        for each vertex v: //@scan.v
            for each edge e between v and some w: //@scan.e
                skip e if v > w, to look at each edge once //@scan.once
                i, j ← the trees of v and w //@scan.i
                skip e if i = j //@scan.same
                if e is lighter than closest[i]: closest[i] ← e //@scan.ci
                if e is lighter than closest[j]: closest[j] ← e //@scan.cj
        for each tree i: //@add.for
            e ← closest[i], if there is one //@add.e
            if the ends of e are still in different trees: //@add.twice
                add e to the spanning tree //@add
                join the two trees //@add.union
    done //@end
`;
const help = {
  'init': 'Finds a minimum spanning tree by letting every tree grow at the same time.',
  'init.uf': 'Every vertex starts as a tree of its own.',
  'round': 'Every round at least halves the number of trees, so `t` can double.',
  'new': '`closest[i]` will be the lightest edge that leaves tree `i`.',
  'scan.v': 'Look at every edge of the graph.',
  'scan.e': 'Go through the edges of `v`.',
  'scan.w': 'The other end of the edge.',
  'scan.once': 'Every edge is in two lists, so skip one of the two times.',
  'scan.i': 'The tree of one end,',
  'scan.j': 'and the tree of the other.',
  'scan.same': 'The edge stays inside one tree, so adding it would close a cycle.',
  'scan.ci': 'It leaves tree `i`. Remember it if it is the lightest so far.',
  'scan.cj': 'It leaves tree `j` too.',
  'add.for': 'Now add the edge that each tree has chosen.',
  'add.e': 'The lightest edge that leaves tree `i`.',
  'add.if': 'A tree has no such edge if it is a whole piece of the graph.',
  'add.vw': 'The two ends of the edge.',
  'add.twice': 'Two trees often choose the same edge. After the first time, it is already inside one tree.',
  'add': 'The lightest edge that leaves a tree has to be in the minimum spanning tree.',
  'add.weight': 'Keep track of the total.',
  'add.union': 'The two trees are one now.',
  'end': 'All the trees have joined, or no edges are left between them.',
};

function run(graph, t) {
  const { V, E } = graph, x = explorer(graph), fmt = formatter(E), mst = [];
  const root = Array.from({ length: V }, (_, v) => v), rank = Array(V).fill(0);
  const find = p => { while (p !== root[p]) { root[p] = root[root[p]]; p = root[p]; } return p; }; // as in UF.java
  const top = p => p === root[p] ? p : top(root[p]), all = i => root.flatMap((_, v) => top(v) === i ? [v] : []);
  let closest = Array(V).fill(null), weight = 0, now = null, phase = '';
  t.snapshot = (m = {}) => {
    const s = x.state({ e: now }), cols = [...root.keys()], ends = now === null ? [] : [E[now].v, E[now].w];
    return {
      ...s, fmt, phase, mst: [...mst], weight, under: cols.map(top),
      cls: cols.map(v => ends.includes(v) ? 'cmp' : ''),
      ecls: s.ecls.map((c, i) => c || (closest.includes(i) ? 'best' : top(E[i].v) === top(E[i].w) ? 'seen' : '')),
      table: { cols, rows: [row('find(v)', cols.map(top), m.f), row('closest[]', closest.map(i => i === null ? '' : x.edge(i)), m.c)] },
    };
  };
  const trees = () => root.filter((_, v) => top(v) === v).length;
  t.stack.push({ fn: 'BoruvkaMST', vars: { weight: fmt(0) } });
  t.step('init.uf', 'Every vertex starts as a tree of its own.');
  for (let s = 1, r = 1; s < V && mst.length < V - 1; s += s, r++) {
    phase = `Round ${r}: look`;
    closest = Array(V).fill(null);
    t.set({ t: s });
    t.step('new', `There are ${trees()} trees. For each one, look for the lightest edge that leaves it.`);
    for (let v = 0; v < V; v++) for (const e of x.adj[v]) {
      const w = x.other(e, v);
      if (v >= w) continue;
      now = e;
      const i = find(v), j = find(w), name = `${x.edge(e, v)} (${fmt(E[e].weight)})`;
      t.set({ v, w, i, j });
      t.count('edges examined');
      if (i === j) { t.step('scan.same', `${name} has both ends in tree ${i}, so skip it.`, { f: [v, w] }); continue; }
      const less = k => closest[k] === null || E[e].weight < E[closest[k]].weight, hits = [i, j].filter(less);
      for (const k of hits) closest[k] = e;
      t.step(hits.length && hits[0] === i && hits.length === 1 ? 'scan.ci' : 'scan.cj', hits.length ? `${name} is the lightest edge out of tree ${hits.join(' and tree ')} so far.` : `${name} joins trees ${i} and ${j}, but both already know a lighter edge, or an equal one.`, { f: [v, w], c: hits });
    }
    now = null;
    t.set({ v: undefined, w: undefined, i: undefined, j: undefined });
    phase = `Round ${r}: join`;
    const chosen = closest.flatMap((e, i) => e === null ? [] : [i]);
    t.step('add.for', chosen.length ? `Every tree has chosen an edge${chosen.length === trees() ? '' : ', if it has any'}. Now add them.` : 'No edge leaves any of the trees.', { c: chosen });
    for (const i of chosen) {
      const e = now = closest[i], { v, w } = E[e], [p, q] = [find(v), find(w)];
      t.set({ i, v, w });
      if (p === q) { t.step('add.twice', `Tree ${i} chose ${x.edge(e)}, but its ends are already in the same tree. ${x.tree.has(e) ? 'It was added a moment ago.' : 'Skip it.'}`, { c: [i], f: [v, w] }); continue; }
      x.tree.add(e);
      mst.push(e);
      weight += E[e].weight;
      if (rank[p] < rank[q]) root[p] = q; else { root[q] = p; if (rank[p] === rank[q]) rank[p]++; }
      t.set({ weight: fmt(weight) });
      t.step('add', `Tree ${i} chose ${x.edge(e)}. Add it, and join the two trees. ${mst.length} of ${V - 1} edges found.`, { c: [i], f: all(top(p)) });
    }
    now = null;
    t.set({ i: undefined, v: undefined, w: undefined });
  }
  closest = Array(V).fill(null);
  phase = 'Finished';
  t.set({ t: undefined });
  t.step('end', mst.length === V - 1 ? `The minimum spanning tree has weight ${fmt(weight)}.` : `The graph is not connected, so the result is a forest of ${V - mst.length} trees, with weight ${fmt(weight)}.`);
}

const view = graphView(), table = tableView();
export default {
  title: 'Borůvka\'s algorithm',
  source: 'https://algs4.cs.princeton.edu/43mst/BoruvkaMST.java.html',
  section: 'https://algs4.cs.princeton.edu/43mst/',
  file: '43mst/BoruvkaMST.java',
  java, pseudo, help, run, parse: mstParse, input: mstInput, demos: mstDemos,
  helpers: {},
  views: { Both: [view, table], Graph: [view], Arrays: [table] },
  legend: [['', 'vertex, with its tree below'], ['cmp', 'end of the current edge'], ['done', 'edge in the tree'], ['dash', 'chosen edge']],
  notes: {
    title: 'Borůvka\'s minimum spanning tree algorithm',
    about: 'Connects all the vertices of a graph with the smallest possible total weight. It works in rounds. In each round, every tree chooses the lightest edge that leads out of it, and all those edges are added.',
    facts: [
      ['Time', 'O(E log V). Each round looks at every edge, and there are at most lg V rounds.'],
      ['Extra memory', 'O(V).'],
    ],
    watch: [
      'Prim\'s algorithm grows one tree, and Kruskal\'s takes the edges in order of weight. Here all the trees grow at once, and nothing has to be sorted.',
      'Two trees often choose the same edge from both sides. It is added only once.',
      'Every round at least halves the number of trees, because each one joins another.',
      'Edges of equal weight could make the trees choose in a circle. Checking `find` again before adding prevents a cycle.',
    ],
  },
};
