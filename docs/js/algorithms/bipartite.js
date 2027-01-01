import { parseGraph, randomGraph, randomBipartite, drawn, tinyG } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { adjView } from '../views/adj.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public Bipartite(Graph graph) { //@init
    isBipartite = true; //@init.yes
    color  = new boolean[graph.V()]; //@init.color
    marked = new boolean[graph.V()]; //@init.marked
    edgeTo = new int[graph.V()]; //@init.edge

    for (int v = 0; v < graph.V(); v++) { //@init.for
        if (!marked[v]) { //@init.if
            dfs(graph, v); //@init.dfs
        }
    }
    assert check(graph);
} //@init.end

private void dfs(Graph graph, int v) { //@dfs
    marked[v] = true; //@dfs.mark
    for (int w : graph.adj(v)) { //@dfs.for

        // short circuit if odd-length cycle found
        if (cycle != null) return; //@dfs.short

        // found uncolored vertex, so recur
        if (!marked[w]) { //@dfs.if
            edgeTo[w] = v; //@dfs.edge
            color[w] = !color[v]; //@dfs.color
            dfs(graph, w); //@dfs.call
        }

        // if v-w create an odd-length cycle, find it
        else if (color[w] == color[v]) { //@dfs.same
            isBipartite = false; //@dfs.no
            cycle = new Stack<Integer>(); //@cyc
            cycle.push(w);  // don't need this unless you want to include start vertex twice //@cyc.w
            for (int x = v; x != w; x = edgeTo[x]) { //@cyc.for
                cycle.push(x); //@cyc.x
            }
            cycle.push(w); //@cyc.end
        }
    }
}
`;
const pseudo = `
Bipartite(graph): //@init
    isBipartite ← true //@init.yes
    color, marked, edgeTo ← new arrays of V //@init.color
    for each vertex v: //@init.for
        if v is not marked: //@init.if
            dfs(graph, v) //@init.dfs
    done //@init.end

dfs(graph, v): //@dfs
    marked[v] ← true //@dfs.mark
    for each neighbor w of v: //@dfs.for
        if a cycle has been found: stop //@dfs.short
        if w is not marked: //@dfs.if
            edgeTo[w] ← v //@dfs.edge
            color[w] ← the opposite of color[v] //@dfs.color
            dfs(graph, w) //@dfs.call
        otherwise, if color[w] = color[v]: //@dfs.same
            isBipartite ← false //@dfs.no
            cycle ← w //@cyc.w
            for each x from v back to w, following edgeTo: //@cyc.for
                add x to cycle //@cyc.x
            add w to cycle //@cyc.end
`;
const help = {
  'init': 'Tries to give every vertex one of two colors, so that every edge joins different colors.',
  'init.yes': 'True until an edge proves otherwise.',
  'init.color': '`color[v]` is the side that `v` is on: false or true.',
  'init.marked': '`marked[v]` says whether `v` has been colored.',
  'init.edge': '`edgeTo[v]` is the vertex from which `v` was first reached. It is needed only to report a cycle.',
  'init.for': 'The graph can have several pieces, so start a search in each one.',
  'init.if': 'Skip vertices that an earlier search has reached.',
  'init.dfs': 'The first vertex of a piece gets the color false. Either color would do.',
  'init.end': 'Either every vertex has a color that works, or there is a cycle of odd length.',
  'dfs': 'Colors everything that can be reached from `v`.',
  'dfs.mark': 'The color of `v` was set by the caller.',
  'dfs.for': 'Go through the adjacency list of `v`.',
  'dfs.short': 'One odd cycle is enough, so all the calls return.',
  'dfs.if': 'A vertex without a color can take the one that fits.',
  'dfs.edge': 'Remember how the search got to `w`.',
  'dfs.color': 'The two ends of an edge need different colors.',
  'dfs.call': 'Go on from `w`.',
  'dfs.same': 'Both ends already have their colors, and they are the same.',
  'dfs.no': 'No other choice of colors would have worked, because each color followed from the one before it.',
  'cyc': 'Collect the cycle in a stack.',
  'cyc.w': 'The cycle ends where it begins.',
  'cyc.for': 'Follow the search back from `v` until it gets to `w`.',
  'cyc.x': 'Everything on the way is in the cycle.',
  'cyc.end': 'Now the cycle is closed.',
};

const side = c => c ? 'blue' : 'red';

function run(graph, t) {
  const { V } = graph, x = explorer(graph), color = Array(V).fill(false), edgeTo = Array(V).fill(0), via = Array(V).fill(null);
  const ring = new Set(), edges = [];
  let cycle = null, phase = '';
  t.snapshot = (m = {}) => {
    const s = x.state(m), cols = [...color.keys()], look = v => v === x.cur || m.cmp?.includes(v) || ring.has(v);
    return {
      ...s, phase, color: [...color], cycle: cycle && [...cycle],
      cls: cols.map(v => (x.marked.has(v) ? color[v] ? 'G' : 'L' : 'dim') + (look(v) ? ' cmp' : '')),
      ecls: s.ecls.map((c, i) => edges.includes(i) ? 'hot' : c),
      strips: [{ name: 'cycle', items: (cycle ?? []).map(v => ({ label: v })) }],
      table: { cols, rows: [
        row('marked[]', cols.map(v => x.marked.has(v)), m.mc),
        row('color[]', [...color], m.cc),
        row('edgeTo[]', [...edgeTo], m.ec, v => via[v] === null),
      ] },
    };
  };
  t.stack.push({ fn: 'Bipartite', vars: {} });
  t.step('init.color', 'No vertex has been colored yet.');
  const dfs = (v, from) => t.call(null, { fn: `dfs(${v})`, vars: { v } }, () => {
    x.cur = v;
    phase = `Visit ${v}`;
    x.marked.add(v);
    t.step('dfs.mark', `Mark ${v}. It is ${side(color[v])}, so all its neighbors have to be ${side(!color[v])}.`, { mc: [v] });
    let quit = false;
    x.scan(v, (w, i) => {
      if (quit) return;
      t.set({ w });
      if (cycle) { quit = true; t.step('dfs.short', `An odd cycle has been found, so the call for ${v} returns at once.`); return; }
      if (!x.marked.has(w)) {
        edgeTo[w] = v;
        via[w] = i;
        color[w] = !color[v];
        x.tree.add(i);
        t.step('dfs.color', `${w} has no color yet. ${v} is ${side(color[v])}, so make ${w} ${side(color[w])}, and visit it.`, { e: i, cmp: [w], cc: [w], ec: [w] });
        dfs(w, v);
        x.cur = v;
        phase = `Visit ${v}`;
        return;
      }
      if (color[w] !== color[v]) { t.step('dfs.same', `${w} is already ${side(color[w])}, which fits.`, { e: i, cmp: [w], cc: [v, w] }); return; }
      phase = 'Not bipartite';
      t.step('dfs.same', `${w} is ${side(color[w])} too, so ${x.edge(i, v)} joins two vertices of the same color. No coloring can work.`, { e: i, cmp: [w], cc: [v, w] });
      cycle = [w];
      edges.push(i);
      ring.add(w);
      x.cur = null;
      t.step('cyc.w', `The cycle ends at ${w}.`);
      for (let y = v; y !== w; y = edgeTo[y]) {
        cycle.unshift(y);
        ring.add(y);
        edges.push(via[y]);
        t.set({ x: y });
        t.step('cyc.x', `Add ${y}. Following \`edgeTo\` back from there leads to ${edgeTo[y]}.`);
      }
      cycle.unshift(w);
      t.set({ x: undefined });
      t.step('cyc.end', `Add ${w} again to close the cycle: ${cycle.join('-')}. It has ${cycle.length - 1} edges, an odd number, so two colors can't alternate around it.`);
    });
    t.set({ w: undefined });
    if (quit) return;
    x.done.add(v);
    if (!cycle) t.step('dfs.for', `${v} is done. ${from === null ? 'The search is back where it started.' : `Go back to ${from}.`}`);
  });
  for (let v = 0; v < V; v++) {
    x.cur = null;
    if (!cycle) phase = '';
    t.set({ v });
    if (x.marked.has(v)) { if (!cycle) t.step('init.if', `${v} already has a color.`, { cmp: [v] }); continue; }
    if (cycle) { x.marked.add(v); continue; } // the call would return at once
    t.step('init.dfs', `${v} is not marked, so start a search from it. It gets the first color, red.`, { cmp: [v] });
    dfs(v, null);
  }
  x.cur = null;
  phase = cycle ? 'Not bipartite' : 'Bipartite';
  t.set({ v: undefined });
  t.step('init.end', cycle ? `The graph is not bipartite, because it has the odd cycle ${cycle.join('-')}.` : 'Every edge joins a red vertex and a blue one, so the graph is bipartite.');
}

const ladder = drawn('8\n10\n0 1\n1 2\n2 3\n4 5\n5 6\n6 7\n0 4\n1 5\n2 6\n3 7', [[0, 0], [.33, 0], [.67, 0], [1, 0], [0, 1], [.33, 1], [.67, 1], [1, 1]]);
const five = drawn('7\n7\n0 1\n1 2\n2 3\n3 4\n4 5\n5 6\n6 2', [[0, .5], [.2, .5], [.4, .5], [.62, 0], [1, .15], [1, .85], [.62, 1]]);
const graph = graphView(), adj = adjView(), strip = stripView(), table = tableView();
export default {
  title: 'Bipartite check',
  source: 'https://algs4.cs.princeton.edu/41graph/Bipartite.java.html',
  section: 'https://algs4.cs.princeton.edu/41graph/',
  file: '41graph/Bipartite.java',
  java, pseudo, help, run,
  parse: text => parseGraph(text, { weighted: false, directed: false }),
  helpers: {},
  sideBySide: true,
  views: { Both: [graph, adj, strip, table], Graph: [graph, strip], 'Lists and arrays': [adj, strip, table] },
  legend: [['dim', 'no color yet'], ['L', 'red (false)'], ['G', 'blue (true)'], ['cmp', 'current, or in the cycle']],
  input: { label: 'Edges: two vertices', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. Put the number of vertices at the top if some of them have no edges.', rows: 8 },
  demos: [
    { name: 'A ladder (bipartite)', text: ladder },
    { name: 'A cycle of 5 (not bipartite)', text: five },
    { name: 'Textbook graph (tinyG)', text: tinyG },
    { name: 'A tree (always bipartite)', text: '8\n7\n0 1\n0 2\n1 3\n1 4\n2 5\n5 6\n5 7' },
    { name: 'Two pieces, one of them not bipartite', text: '8\n8\n0 1\n1 2\n2 3\n3 0\n4 5\n5 6\n6 4\n6 7' },
    { name: 'Random graph', text: () => Math.random() < .5 ? randomBipartite(5, 5, 10) : randomGraph({ V: 9, extra: 2 }) },
  ],
  notes: {
    about: 'Finds out whether the vertices of a graph can be split into two groups, so that every edge goes from one group to the other. If not, it finds a cycle that makes it impossible.',
    facts: [
      ['Time', 'O(V + E).'],
      ['Extra memory', 'O(V).'],
    ],
    watch: [
      'The search never has a choice. Once the first vertex of a piece has a color, all the others follow from it.',
      'A graph is bipartite exactly when it has no cycle of odd length. The code always gives a proof: either the colors or such a cycle.',
      'Going around a cycle, the colors have to alternate. That works only if the number of edges is even.',
      'Trees have no cycles at all, so they are always bipartite.',
    ],
  },
};
