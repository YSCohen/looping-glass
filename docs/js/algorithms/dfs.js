import { parseGraph, sources, randomGraph, drawn, tinyG, tinyCG, tinyDG } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { adjView } from '../views/adj.js';
import { tableView } from '../views/table.js';

const undirected = `
public DepthFirstPaths(Graph graph, int s) { //@init
    this.s = s; //@init.s
    edgeTo = new int[graph.V()]; //@init.edge
    marked = new boolean[graph.V()]; //@init.marked
    validateVertex(s); //@init.validate
    dfs(graph, s); //@init.dfs
} //@init.end

// depth first search from v
private void dfs(Graph graph, int v) { //@dfs
    marked[v] = true; //@dfs.mark
    for (int w : graph.adj(v)) { //@dfs.for
        if (!marked[w]) { //@dfs.if
            edgeTo[w] = v; //@dfs.edge
            dfs(graph, w); //@dfs.call
        }
    }
} //@dfs.end
`;
const directed = `
public DirectedDFS(Digraph digraph, int s) { //@init
    marked = new boolean[digraph.V()]; //@init.marked
    validateVertex(s); //@init.validate
    dfs(digraph, s); //@init.dfs
} //@init.end

private void dfs(Digraph digraph, int v) { //@dfs
    count++; //@dfs.count
    marked[v] = true; //@dfs.mark
    for (int w : digraph.adj(v)) { //@dfs.for
        if (!marked[w]) dfs(digraph, w); //@dfs.if
    }
} //@dfs.end
`;
const undirectedPseudo = `
DepthFirstPaths(graph, s): //@init
    edgeTo ← new array of V //@init.edge
    marked ← new array of V, all false //@init.marked
    dfs(graph, s) //@init.dfs
    done //@init.end

// depth first search from v
dfs(graph, v): //@dfs
    marked[v] ← true //@dfs.mark
    for each neighbor w of v: //@dfs.for
        if w is not marked: //@dfs.if
            edgeTo[w] ← v //@dfs.edge
            dfs(graph, w) //@dfs.call
    go back to the caller //@dfs.end
`;
const directedPseudo = `
DirectedDFS(digraph, s): //@init
    marked ← new array of V, all false //@init.marked
    dfs(digraph, s) //@init.dfs
    done //@init.end

dfs(digraph, v): //@dfs
    count ← count + 1 //@dfs.count
    marked[v] ← true //@dfs.mark
    for each vertex w that v points to: //@dfs.for
        if w is not marked: dfs(digraph, w) //@dfs.if
    go back to the caller //@dfs.end
`;
const help = d => ({
  'init': 'Finds every vertex that can be reached from s.',
  'init.marked': 'marked[v] says whether v has been reached.',
  'init.validate': 'Throws an exception if s is not one of the vertices.',
  'init.dfs': 'Start the search at s.',
  'init.end': 'Every vertex that can be reached from s is marked.',
  'dfs': 'Visits v, and then everything that can be reached from it through unmarked vertices.',
  'dfs.mark': 'Mark v first, so that no later call visits it again.',
  'dfs.for': 'Go through the adjacency list of v. algs4 gives the most recently added edge first.',
  'dfs.end': 'Everything reachable from v has been visited, so return to the call that came here.',
  ...(d ? {
    'dfs.count': 'The number of vertices reached so far.',
    'dfs.if': 'Follow the edge only if it leads to a new vertex. The recursive call finishes completely before the loop goes on.',
  } : {
    'init.s': 'Remember the source.',
    'init.edge': 'edgeTo[w] is the vertex from which w was first reached.',
    'dfs.if': 'Skip vertices that have already been reached.',
    'dfs.edge': 'Remember how the search got to w. Following edgeTo back from any vertex gives a path to s.',
    'dfs.call': 'Visit w now. This call finishes completely before the loop goes on to the next neighbor of v.',
  }),
});

function run(g, t, { directed: d, s }) {
  const graph = { ...g, directed: d }, { V } = graph, x = explorer(graph), edgeTo = Array(V).fill(0);
  let phase = '';
  t.snapshot = (m = {}) => ({
    ...x.state(m), phase, marked: [...x.marked],
    table: { cols: [...edgeTo.keys()], rows: [
      row('marked[]', edgeTo.map((_, v) => x.marked.has(v)), m.mc),
      ...(d ? [] : [row('edgeTo[]', [...edgeTo], m.ec, v => v === s || !x.marked.has(v) && !m.ec?.includes(v))]),
    ] },
  });
  t.stack.push({ fn: d ? 'DirectedDFS' : 'DepthFirstPaths', vars: { s } });
  t.step('init.marked', `Nothing is marked yet. Search from ${s}.`, { cmp: [s] });
  function dfs(v, from) {
    t.call(null, { fn: `dfs(${v})`, vars: { v } }, () => {
      x.cur = v;
      x.marked.add(v);
      phase = `Visit ${v}`;
      t.count('vertices marked');
      t.step('dfs.mark', `Mark ${v}.${x.adj[v].length ? ` Its list is ${x.adj[v].map(i => x.other(i, v)).join(', ')}.` : d ? ' It has no outgoing edges.' : ' It has no edges.'}`, { mc: [v] });
      x.scan(v, (w, i) => {
        t.set({ w });
        if (x.marked.has(w)) { t.step('dfs.if', `${w} is already marked${w === from ? ', because the search came from there' : ''}, so skip it.`, { e: i, cmp: [w] }); return; }
        x.tree.add(i);
        if (d) t.step('dfs.if', `${w} is not marked, so visit it now. The rest of ${v}'s list has to wait.`, { e: i, cmp: [w] });
        else {
          edgeTo[w] = v;
          t.step('dfs.edge', `${w} is not marked, so set \`edgeTo[${w}]\` to ${v} and visit ${w} now. The rest of ${v}'s list has to wait.`, { e: i, cmp: [w], ec: [w] });
        }
        dfs(w, v);
        x.cur = v;
        phase = `Visit ${v}`;
      });
      t.set({ w: undefined });
      x.done.add(v);
      t.step('dfs.end', `${v} is done. ${from === null ? 'The search is back where it started.' : `Go back to ${from}.`}`);
    });
  }
  dfs(s, null);
  x.cur = null;
  phase = 'Finished';
  const n = x.marked.size;
  t.step('init.end', `${n === V ? `All ${V} vertices can` : `${n} of ${V} vertices can`} be reached from ${s}.${d || n === 1 ? '' : ' The thick edges are the ones in `edgeTo[]`, and they form a tree.'}`);
}

const path = drawn('8\n9\n0 1\n1 2\n2 3\n3 4\n4 5\n5 6\n6 7\n0 7\n2 5', [[0, .1], [.33, .1], [.67, .1], [1, .1], [1, .9], [.67, .9], [.33, .9], [0, .9]]);
const graph = graphView(), adj = adjView(), table = tableView();

export default {
  title: 'Depth-first search',
  source: o => `https://algs4.cs.princeton.edu/${o.directed ? '42digraph/DirectedDFS' : '41graph/DepthFirstPaths'}.java.html`,
  section: 'https://algs4.cs.princeton.edu/41graph/',
  file: o => o.directed ? '42digraph/DirectedDFS.java' : '41graph/DepthFirstPaths.java',
  java: o => o.directed ? directed : undirected, pseudo: o => o.directed ? directedPseudo : undirectedPseudo, help: o => help(o.directed), run,
  parse: text => parseGraph(text, { weighted: false }),
  options: [{ key: 'directed', label: 'Graph', choices: [[false, 'Undirected'], [true, 'Directed']] }, { key: 's', label: 'Source', choices: sources }],
  helpers: {},
  sideBySide: true,
  views: { Both: [graph, adj, table], Graph: [graph], 'Lists and arrays': [adj, table] },
  legend: [['dim', 'not reached'], ['ex', 'current'], ['', 'waiting for a call to finish'], ['cmp', 'being looked at'], ['done', 'done']],
  input: { label: 'Edges: two vertices per line', hint: 'Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Textbook (tinyG)', text: tinyG, opts: { directed: false, s: 0 } },
    { name: 'Digraph (tinyDG)', text: tinyDG, opts: { directed: true, s: 0 } },
    { name: 'Small graph (tinyCG)', text: tinyCG, opts: { directed: false, s: 0 } },
    { name: 'A long way around', text: path, opts: { directed: false, s: 0 } },
    { name: 'Random graph', text: () => randomGraph(), opts: { directed: false, s: 0 } },
  ],
  notes: {
    facts: [
      ['Time', 'O(V + E). Each vertex is visited once, and each edge is looked at once from each end (or once in all, in a digraph).'],
      ['Extra memory', 'O(V), including the call stack.'],
    ],
    watch: [
      'The search always goes on from the newest vertex. It turns back only when that vertex has no unmarked neighbors left.',
      'The order depends on the adjacency lists. algs4 adds each new edge at the front, so the last edge in the input is tried first.',
      'The path it finds to a vertex can be much longer than necessary. Compare the demo with a long way around to breadth-first search.',
      'In an undirected graph, every edge appears in two lists, so the search always meets the vertex it just came from.',
    ],
  },
};
