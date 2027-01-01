import { parseGraph, randomGraph, drawn, tinyDG, tinyDAG } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { adjView } from '../views/adj.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public DirectedCycle(Digraph digraph) { //@init
    marked  = new boolean[digraph.V()]; //@init.marked
    onStack = new boolean[digraph.V()]; //@init.onStack
    edgeTo  = new int[digraph.V()]; //@init.edge
    for (int v = 0; v < digraph.V(); v++) //@init.for
        if (!marked[v] && cycle == null) dfs(digraph, v); //@init.dfs
} //@init.end

// run DFS and find a directed cycle (if one exists)
private void dfs(Digraph digraph, int v) { //@dfs
    onStack[v] = true; //@dfs.push
    marked[v] = true; //@dfs.mark
    for (int w : digraph.adj(v)) { //@dfs.for

        // short circuit if directed cycle found
        if (cycle != null) return; //@dfs.found

        // found new vertex, so recur
        else if (!marked[w]) { //@dfs.if
            edgeTo[w] = v; //@dfs.edge
            dfs(digraph, w); //@dfs.call
        }

        // trace back directed cycle
        else if (onStack[w]) { //@dfs.on
            cycle = new Stack<Integer>(); //@cyc.new
            for (int x = v; x != w; x = edgeTo[x]) { //@cyc.for
                cycle.push(x); //@cyc.x
            }
            cycle.push(w); //@cyc.w
            cycle.push(v); //@cyc.v
            assert check(digraph); //@cyc.check
        }
    }
    onStack[v] = false; //@dfs.pop
}
`;
const pseudo = `
DirectedCycle(digraph): //@init
    marked ← new array of V, all false //@init.marked
    onStack ← new array of V, all false //@init.onStack
    edgeTo ← new array of V //@init.edge
    for each vertex v: //@init.for
        if v is not marked and there is no cycle yet: dfs(digraph, v) //@init.dfs
    done //@init.end

// run DFS and find a directed cycle (if one exists)
dfs(digraph, v): //@dfs
    onStack[v] ← true //@dfs.push
    marked[v] ← true //@dfs.mark
    for each vertex w that v points to: //@dfs.for

        // stop as soon as a cycle is found
        if there is a cycle: return //@dfs.found

        // found a new vertex, so visit it
        else if w is not marked: //@dfs.if
            edgeTo[w] ← v //@dfs.edge
            dfs(digraph, w) //@dfs.call

        // trace back the cycle
        else if onStack[w]: //@dfs.on
            cycle ← new stack //@cyc.new
            for x from v, following edgeTo back until w: //@cyc.for
                push x onto cycle //@cyc.x
            push w onto cycle //@cyc.w
            push v onto cycle //@cyc.v
    onStack[v] ← false //@dfs.pop
`;
const help = {
  'init': 'Looks for a directed cycle.',
  'init.marked': '`marked[v]` says whether `v` has ever been visited.',
  'init.onStack': '`onStack[v]` says whether the call for `v` is still running.',
  'init.edge': '`edgeTo[w]` is the vertex from which `w` was first reached.',
  'init.for': 'Try every vertex as a starting point, because one search may not reach the whole digraph.',
  'init.dfs': 'Search from `v` if it is new, and if no cycle has been found.',
  'init.end': 'If `cycle` is still null, the digraph has no cycle.',
  'dfs': 'Visits `v` and everything that can be reached from it.',
  'dfs.push': '`v` is now on the path that the search is following.',
  'dfs.mark': 'Mark `v`, so that it is never visited twice.',
  'dfs.for': 'Go through the vertices that `v` points to. algs4 gives the most recently added edge first.',
  'dfs.found': 'A deeper call found a cycle, so all the calls return one after another.',
  'dfs.if': '`w` has never been visited.',
  'dfs.edge': 'Remember how the search got to `w`.',
  'dfs.call': 'Visit `w` now.',
  'dfs.on': '`w` is on the current path, so there is a path from `w` to `v`. The edge from `v` to `w` closes the cycle. If `w` is marked but not on the path, there is no problem.',
  'cyc.new': 'The cycle is collected on a stack, so that it comes off in the direction of the edges.',
  'cyc.for': 'Walk back along the path from `v` until `w`.',
  'cyc.x': 'Add this vertex.',
  'cyc.w': 'Add `w` itself.',
  'cyc.v': 'Add `v` again, so that the list starts and ends with the same vertex.',
  'cyc.check': 'A sanity check, which only runs when Java assertions are turned on.',
  'dfs.pop': 'The call for `v` is about to end, so `v` is no longer on the path. It stays marked.',
};

function run(graph, t) {
  const { V } = graph, x = explorer(graph), edgeTo = Array(V).fill(0), via = Array(V).fill(null), on = new Set(), ring = new Set();
  let cycle = null, phase = '';
  t.snapshot = (m = {}) => {
    const s = x.state(m), cols = [...edgeTo.keys()];
    return {
      ...s, phase, cycle: cycle && [...cycle],
      cls: s.cls.map((c, v) => ring.has(v) ? 'ex' : c), ecls: s.ecls.map((c, i) => m.ring?.includes(i) ? 'hot' : c),
      strips: [{ name: 'cycle', items: (cycle ?? []).map(v => ({ label: v })) }],
      table: { cols, rows: [
        row('marked[]', cols.map(v => x.marked.has(v)), m.mc),
        row('onStack[]', cols.map(v => on.has(v)), m.oc),
        row('edgeTo[]', [...edgeTo], m.ec, v => via[v] === null),
      ] },
    };
  };
  t.stack.push({ fn: 'DirectedCycle', vars: {} });
  t.step('init.marked', 'Nothing is marked, and there is no cycle yet.');
  const edges = []; // the edges of the cycle
  const dfs = (v, from) => t.call(null, { fn: `dfs(${v})`, vars: { v } }, () => {
    x.cur = v;
    phase = `Visit ${v}`;
    on.add(v);
    x.marked.add(v);
    t.step('dfs.mark', `Mark ${v} and put it on the path. The path is ${[...on].join(' → ')}.`, { mc: [v], oc: [v] });
    let quit = false;
    x.scan(v, (w, i) => {
      if (quit) return;
      t.set({ w });
      if (cycle) { quit = true; t.step('dfs.found', `A cycle has been found, so the call for ${v} returns at once.`); return; }
      if (!x.marked.has(w)) {
        edgeTo[w] = v;
        via[w] = i;
        x.tree.add(i);
        t.step('dfs.edge', `${w} is not marked, so set \`edgeTo[${w}]\` to ${v} and visit ${w}.`, { e: i, cmp: [w], ec: [w] });
        dfs(w, v);
        x.cur = v;
        phase = `Visit ${v}`;
      } else if (on.has(w)) {
        phase = 'Cycle found';
        t.step('dfs.on', `${w} is marked, and it is on the current path. So ${x.edge(i)} closes a cycle.`, { e: i, cmp: [w], oc: [w] });
        cycle = [];
        edges.push(i);
        x.cur = null;
        for (let y = v; y !== w; y = edgeTo[y]) {
          cycle.unshift(y);
          ring.add(y);
          t.set({ x: y });
          t.step('cyc.x', `Add ${y}. Following \`edgeTo\` back from there leads to ${edgeTo[y]}.`, { ring: [...edges] });
          edges.push(via[y]);
        }
        cycle.unshift(w);
        ring.add(w);
        t.set({ x: undefined });
        t.step('cyc.w', `Add ${w}, where the cycle begins.`, { ring: [...edges] });
        cycle.unshift(v);
        t.step('cyc.v', `Add ${v} once more. The cycle is ${cycle.join(' → ')}.`, { ring: [...edges] });
      } else t.step('dfs.on', `${w} is marked, but it is not on the current path, so this is not a cycle.`, { e: i, cmp: [w], oc: [w] });
    });
    t.set({ w: undefined });
    if (quit) return;
    on.delete(v);
    x.done.add(v);
    t.step('dfs.pop', cycle ? `The call for ${v} ends.` : `${v} is done, so take it off the path. ${from === null ? 'The search is back where it started.' : `Go back to ${from}.`}`, { oc: [v], ring: [...edges] });
  });
  for (let v = 0; v < V && !cycle; v++) {
    x.cur = null;
    phase = '';
    t.set({ v });
    if (x.marked.has(v)) { t.step('init.dfs', `${v} is already marked, so skip it.`, { cmp: [v] }); continue; }
    t.step('init.dfs', `${v} is not marked, so search from it.`, { cmp: [v] });
    dfs(v, null);
  }
  x.cur = null;
  phase = 'Finished';
  t.set({ v: undefined });
  t.step('init.end', cycle ? `The digraph has a cycle: ${cycle.join(' → ')}. The rest was not searched.` : 'Every vertex has been searched without finding a cycle, so this digraph is a DAG.', { ring: [...edges] });
}

const cross = drawn('5\n6\n0 1\n1 2\n0 3\n3 2\n2 4\n3 4', [[0, .5], [.35, 0], [.65, .5], [.35, 1], [1, .75]]);
const graph = graphView(), adj = adjView(), strip = stripView(), table = tableView();
export default {
  title: 'Directed cycle detection',
  source: 'https://algs4.cs.princeton.edu/42digraph/DirectedCycle.java.html',
  section: 'https://algs4.cs.princeton.edu/42digraph/',
  file: '42digraph/DirectedCycle.java',
  java, pseudo, help, run,
  parse: text => parseGraph(text, { weighted: false }),
  helpers: {},
  sideBySide: true,
  views: { Both: [graph, adj, strip, table], Graph: [graph, strip], 'Lists and arrays': [adj, strip, table] },
  legend: [['dim', 'not visited'], ['', 'on the path'], ['ex', 'current, or in the cycle'], ['cmp', 'being looked at'], ['done', 'done']],
  input: { label: 'Edges: from, to', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Textbook (tinyDG)', text: tinyDG },
    { name: 'No cycle (tinyDAG)', text: tinyDAG },
    { name: 'Two ways to a vertex, but no cycle', text: cross },
    { name: 'A cycle that vertex 0 can\'t reach', text: '6\n6\n0 1\n1 2\n3 1\n3 4\n4 5\n5 3' },
    { name: 'Two cycles, only one reported', text: '6\n7\n0 1\n1 2\n2 0\n2 3\n3 4\n4 5\n5 3' },
    { name: 'Random digraph', text: () => randomGraph() },
  ],
  notes: {
    about: 'Finds out whether a digraph has a cycle, which is a path along the arrows that leads back to where it began. If there is one, it reports it.',
    facts: [
      ['Time', 'O(V + E).'],
      ['Extra memory', 'O(V).'],
    ],
    watch: [
      'Meeting a marked vertex does not prove that there is a cycle. The vertex also has to be on the current path.',
      '`marked[]` is never cleared, but `onStack[]` is cleared when a call ends. That difference is the whole algorithm.',
      'The search stops at the first cycle. It does not look for the shortest one, or for all of them.',
    ],
  },
};
