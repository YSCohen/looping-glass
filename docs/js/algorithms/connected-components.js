import { parseGraph, randomGraph, tinyG, tinyCG } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { adjView } from '../views/adj.js';
import { tableView } from '../views/table.js';

const java = `
public CC(Graph graph) { //@init
    marked = new boolean[graph.V()]; //@init.marked
    id = new int[graph.V()]; //@init.id
    size = new int[graph.V()]; //@init.size
    for (int v = 0; v < graph.V(); v++) { //@init.for
        if (!marked[v]) { //@init.if
            dfs(graph, v); //@init.dfs
            count++; //@init.count
        }
    }
} //@init.end

// depth-first search for a Graph
private void dfs(Graph graph, int v) { //@dfs
    marked[v] = true; //@dfs.mark
    id[v] = count; //@dfs.id
    size[count]++; //@dfs.size
    for (int w : graph.adj(v)) { //@dfs.for
        if (!marked[w]) { //@dfs.if
            dfs(graph, w); //@dfs.call
        }
    }
} //@dfs.end
`;
const pseudo = `
CC(graph): //@init
    marked ← new array of V, all false //@init.marked
    id ← new array of V //@init.id
    size ← new array of V zeros //@init.size
    for each vertex v: //@init.for
        if v is not marked: //@init.if
            dfs(graph, v) //@init.dfs
            count ← count + 1 //@init.count
    done //@init.end

// depth-first search
dfs(graph, v): //@dfs
    marked[v] ← true //@dfs.mark
    id[v] ← count //@dfs.id
    size[count] ← size[count] + 1 //@dfs.size
    for each neighbor w of v: //@dfs.for
        if w is not marked: //@dfs.if
            dfs(graph, w) //@dfs.call
    go back to the caller //@dfs.end
`;
const help = {
  'init': 'Gives every vertex the number of its connected component.',
  'init.marked': '`marked[v]` says whether `v` has been visited.',
  'init.id': '`id[v]` is the number of the component that `v` belongs to.',
  'init.size': '`size[c]` is the number of vertices in component `c`. It is indexed by component, not by vertex.',
  'init.for': 'Try every vertex as a starting point.',
  'init.if': 'A marked vertex already belongs to a component.',
  'init.dfs': 'One search visits exactly the vertices of one component.',
  'init.count': 'That component is complete. The next one gets the next number.',
  'init.end': '`count` is now the number of components. Whether two vertices are connected is a single comparison of their ids.',
  'dfs': 'Visits `v` and everything connected to it.',
  'dfs.mark': 'Mark `v` first, so that no later call visits it again.',
  'dfs.id': '`count` does not change during a search, so the whole component gets the same number.',
  'dfs.size': 'Count the vertex.',
  'dfs.for': 'Go through the adjacency list of `v`. algs4 gives the most recently added edge first.',
  'dfs.if': 'Skip vertices that have already been visited.',
  'dfs.call': 'Visit `w` now. This call finishes completely before the loop goes on.',
  'dfs.end': 'Everything reachable from `v` has been visited, so return to the call that came here.',
};

function run(graph, t) {
  const { V } = graph, x = explorer(graph), id = Array(V).fill(0), size = Array(V).fill(0);
  let count = 0, phase = '';
  t.snapshot = (m = {}) => ({
    ...x.state(m), phase, id: [...id], count, under: id.map((c, v) => x.marked.has(v) ? c : ''),
    table: { cols: [...id.keys()], rows: [
      row('marked[]', id.map((_, v) => x.marked.has(v)), m.c),
      row('id[]', [...id], m.c, v => !x.marked.has(v)),
      row('size[]', [...size], m.sc, c => !size[c]),
    ] },
  });
  t.stack.push({ fn: 'CC', vars: { count } });
  t.step('init.marked', 'No vertex is marked, and no component has been found.');
  const dfs = (v, from) => t.call(null, { fn: `dfs(${v})`, vars: { v } }, () => {
    x.cur = v;
    x.marked.add(v);
    id[v] = count;
    size[count]++;
    t.step('dfs.id', `Mark ${v} and give it id ${count}.${x.adj[v].length ? '' : ' It has no edges.'}`, { c: [v], sc: [count] });
    x.scan(v, (w, i) => {
      t.set({ w });
      if (x.marked.has(w)) { t.step('dfs.if', `${w} is already marked, so skip it.`, { e: i, cmp: [w] }); return; }
      x.tree.add(i);
      t.step('dfs.call', `${w} is not marked, so visit it. It belongs to the same component.`, { e: i, cmp: [w] });
      dfs(w, v);
      x.cur = v;
    });
    t.set({ w: undefined });
    x.done.add(v);
    t.step('dfs.end', `${v} is done. ${from === null ? 'The search is back where it started.' : `Go back to ${from}.`}`);
  });
  for (let v = 0; v < V; v++) {
    x.cur = null;
    phase = 'Look for a new component';
    t.set({ v });
    if (x.marked.has(v)) { t.step('init.if', `${v} is already marked. It belongs to component ${id[v]}.`, { cmp: [v] }); continue; }
    t.step('init.dfs', `${v} is not marked, so it is in a new component. Search from ${v}.`, { cmp: [v] });
    phase = `Component ${count}`;
    dfs(v, null);
    x.cur = null;
    count++;
    t.set({ count });
    t.step('init.count', `Component ${count - 1} is complete, with ${size[count - 1]} ${size[count - 1] === 1 ? 'vertex' : 'vertices'}.`);
  }
  phase = 'Finished';
  t.set({ v: undefined });
  t.step('init.end', count === 1 ? 'There is one component, so the graph is connected.' : `There are ${count} components. Two vertices are connected exactly when their ids match.`);
}

const graph = graphView(), adj = adjView(), table = tableView();
export default {
  title: 'Connected components',
  source: 'https://algs4.cs.princeton.edu/41graph/CC.java.html',
  section: 'https://algs4.cs.princeton.edu/41graph/',
  file: '41graph/CC.java',
  java, pseudo, help, run,
  parse: text => parseGraph(text, { weighted: false, directed: false }),
  helpers: {},
  sideBySide: true,
  views: { Both: [graph, adj, table], Graph: [graph], 'Lists and arrays': [adj, table] },
  legend: [['dim', 'not visited'], ['ex', 'current'], ['', 'waiting for a call to finish'], ['cmp', 'being looked at'], ['done', 'done']],
  input: { label: 'Edges: two vertices', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. Put the number of vertices at the top if some of them have no edges.', rows: 8 },
  demos: [
    { name: 'Textbook (tinyG)', text: tinyG },
    { name: 'One component (tinyCG)', text: tinyCG },
    { name: 'Vertices with no edges', text: '9\n4\n1 4\n4 7\n1 7\n2 5' },
    { name: 'Random graph', text: () => `12\n9\n${randomGraph({ V: 12, extra: 0 }).split('\n').slice(4).join('\n')}` },
  ],
  notes: {
    about: 'Splits an undirected graph into its separate pieces. Two vertices get the same number exactly when there is a path between them.',
    facts: [
      ['Time', 'O(V + E) to set up. After that, checking whether two vertices are connected takes O(1).'],
      ['Extra memory', 'O(V).'],
    ],
    watch: [
      'The outer loop is what makes sure that every vertex is visited, even when the graph is in several pieces.',
      'Component numbers are given out in the order in which the loop finds them, so vertex 0 is always in component 0.',
      'Union-find answers the same question while edges are still being added. This needs the whole graph first, but its answers are faster.',
    ],
  },
};
