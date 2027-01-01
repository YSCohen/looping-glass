import { parseGraph, sources, randomGraph, drawn, tinyG, tinyCG, tinyDG } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { adjView } from '../views/adj.js';
import { stripView } from '../views/strip.js';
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
const undirectedLoop = `
public NonrecursiveDFS(Graph graph, int s) { //@init
    marked = new boolean[graph.V()]; //@init.marked

    validateVertex(s); //@init.validate

    // to be able to iterate over each adjacency list, keeping track of which
    // vertex in each adjacency list needs to be explored next
    Iterator<Integer>[] adj = (Iterator<Integer>[]) new Iterator[graph.V()]; //@it.new
    for (int v = 0; v < graph.V(); v++) //@it.for
        adj[v] = graph.adj(v).iterator(); //@it

    // depth-first search using an explicit stack
    Stack<Integer> stack = new Stack<Integer>(); //@st.new
    marked[s] = true; //@st.mark
    stack.push(s); //@st.push
    while (!stack.isEmpty()) { //@while
        int v = stack.peek(); //@peek
        if (adj[v].hasNext()) { //@if
            int w = adj[v].next(); //@next
            // StdOut.printf("check %d\\n", w);
            if (!marked[w]) { //@new
                // discovered vertex w for the first time
                marked[w] = true; //@mark
                // edgeTo[w] = v;
                stack.push(w); //@push
                // StdOut.printf("dfs(%d)\\n", w);
            }
        }
        else { //@else
            // StdOut.printf("%d done\\n", v);
            stack.pop(); //@pop
        }
    }
} //@init.end
`;
const directedLoop = `
public NonrecursiveDirectedDFS(Digraph digraph, int s) { //@init
    marked = new boolean[digraph.V()]; //@init.marked
    validateVertex(s); //@init.validate

    // to be able to iterate over each adjacency list, keeping track of which
    // vertex in each adjacency list needs to be explored next
    Iterator<Integer>[] adj = (Iterator<Integer>[]) new Iterator[digraph.V()]; //@it.new
    for (int v = 0; v < digraph.V(); v++) //@it.for
        adj[v] = digraph.adj(v).iterator(); //@it

    // depth-first search using an explicit stack
    Stack<Integer> stack = new Stack<Integer>(); //@st.new
    marked[s] = true; //@st.mark
    stack.push(s); //@st.push
    while (!stack.isEmpty()) { //@while
        int v = stack.peek(); //@peek
        if (adj[v].hasNext()) { //@if
            int w = adj[v].next(); //@next
            // StdOut.printf("check %d\\n", w);
            if (!marked[w]) { //@new
                // discovered vertex w for the first time
                marked[w] = true; //@mark
                // edgeTo[w] = v;
                stack.push(w); //@push
                // StdOut.printf("dfs(%d)\\n", w);
            }
        }
        else { //@else
            // StdOut.printf("%d done\\n", v);
            stack.pop(); //@pop
        }
    }
} //@init.end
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
const loopPseudo = d => `
${d ? 'NonrecursiveDirectedDFS(digraph, s)' : 'NonrecursiveDFS(graph, s)'}: //@init
    marked ← new array of V, all false //@init.marked
    adj[v] ← the first entry of the list of v, for each vertex v //@it
    stack ← empty stack //@st.new
    marked[s] ← true //@st.mark
    push s onto stack //@st.push
    while stack is not empty: //@while
        v ← the top of stack //@peek
        if v has entries left: //@if
            w ← the next entry of v //@next
            if w is not marked: //@new
                marked[w] ← true //@mark
                push w onto stack //@push
        otherwise: //@else
            pop v from stack //@pop
    done //@init.end
`;
const loopHelp = {
  'init': 'Finds every vertex that can be reached from `s`, without recursion.',
  'init.marked': '`marked[v]` says whether `v` has been reached.',
  'init.validate': 'Throws an exception if `s` is not one of the vertices.',
  'it.new': 'An iterator remembers how far the search has got in a list. In the recursive version, each waiting call remembers that for its own vertex.',
  'it.for': 'Set up every vertex.',
  'it': 'It starts at the beginning of the list.',
  'st.new': 'This stack takes the place of the call stack.',
  'st.mark': 'Mark a vertex when it goes on the stack, so that it never gets there twice.',
  'st.push': 'Start the search at `s`.',
  'while': 'When the stack is empty, everything that can be reached has been visited.',
  'peek': 'Look at the newest vertex, but leave it on the stack.',
  'if': 'Is anything left in its list?',
  'next': 'Take the next entry. The iterator moves on.',
  'new': 'Skip vertices that have already been reached.',
  'mark': '`w` has been reached.',
  'push': '`w` is on top now, so the search goes on from there. This is what the recursive call does.',
  'else': 'The list of `v` is finished.',
  'pop': 'The vertex below is on top again. This is what returning from a call does.',
  'init.end': 'Every vertex that can be reached from `s` is marked.',
};
const help = d => ({
  'init': 'Finds every vertex that can be reached from `s`.',
  'init.marked': '`marked[v]` says whether `v` has been reached.',
  'init.validate': 'Throws an exception if `s` is not one of the vertices.',
  'init.dfs': 'Start the search at `s`.',
  'init.end': 'Every vertex that can be reached from `s` is marked.',
  'dfs': 'Visits `v`, and then everything that can be reached from it through unmarked vertices.',
  'dfs.mark': 'Mark `v` first, so that no later call visits it again.',
  'dfs.for': 'Go through the adjacency list of `v`. algs4 gives the most recently added edge first.',
  'dfs.end': 'Everything reachable from `v` has been visited, so return to the call that came here.',
  ...(d ? {
    'dfs.count': 'The number of vertices reached so far.',
    'dfs.if': 'Follow the edge only if it leads to a new vertex. The recursive call finishes completely before the loop goes on.',
  } : {
    'init.s': 'Remember the source.',
    'init.edge': '`edgeTo[w]` is the vertex from which `w` was first reached.',
    'dfs.if': 'Skip vertices that have already been reached.',
    'dfs.edge': 'Remember how the search got to `w`. Following `edgeTo` back from any vertex gives a path to `s`.',
    'dfs.call': 'Visit `w` now. This call finishes completely before the loop goes on to the next neighbor of `v`.',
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

// The same search with a stack in place of the calls.
function loop(g, t, { directed: d, s }) {
  const graph = { ...g, directed: d }, { V } = graph, x = explorer(graph), stack = [];
  let phase = '';
  t.snapshot = (m = {}) => ({
    ...x.state(m), phase, marked: [...x.marked], strips: [{ name: 'stack', items: stack.map(v => ({ label: v, cls: v === x.cur ? 'ex' : '' })) }],
    table: { cols: x.adj.map((_, v) => v), rows: [row('marked[]', x.adj.map((_, v) => x.marked.has(v)), m.mc)] },
  });
  t.stack.push({ fn: d ? 'NonrecursiveDirectedDFS' : 'NonrecursiveDFS', vars: { s } });
  t.step('it', 'Nothing is marked yet, and the search is at the beginning of every list.');
  x.marked.add(s);
  stack.push(s);
  t.step('st.push', `Mark ${s} and push it onto the stack.`, { cmp: [s], mc: [s] });
  while (stack.length) {
    const v = x.cur = stack.at(-1), i = x.next(v);
    phase = `Top is ${v}`;
    t.set({ v, w: undefined });
    if (i === undefined) {
      stack.pop();
      x.done.add(v);
      t.step('pop', `Nothing is left in the list of ${v}, so take it off the stack.${stack.length ? ` ${stack.at(-1)} is on top again.` : ''}`);
      continue;
    }
    const w = x.other(i, v);
    t.set({ w });
    if (x.marked.has(w)) { t.step('new', `The next entry in the list of ${v} is ${w}, which is already marked. Skip it.`, { e: i, cmp: [w] }); continue; }
    x.marked.add(w);
    x.tree.add(i);
    stack.push(w);
    t.count('vertices pushed');
    t.step('push', `The next entry in the list of ${v} is ${w}, which is not marked. Mark it and push it onto the stack.`, { e: i, cmp: [w], mc: [w] });
  }
  x.cur = null;
  phase = 'Finished';
  t.set({ v: undefined, w: undefined });
  const n = x.marked.size;
  t.step('init.end', `The stack is empty. ${n === V ? `All ${V} vertices can` : `${n} of ${V} vertices can`} be reached from ${s}.`);
}

const path = drawn('8\n9\n0 1\n1 2\n2 3\n3 4\n4 5\n5 6\n6 7\n0 7\n2 5', [[0, .1], [.33, .1], [.67, .1], [1, .1], [1, .9], [.67, .9], [.33, .9], [0, .9]]);
const graph = graphView(), adj = adjView(), strip = stripView(), table = tableView();
const file = o => o.loop ? o.directed ? '42digraph/NonrecursiveDirectedDFS.java' : '41graph/NonrecursiveDFS.java' : o.directed ? '42digraph/DirectedDFS.java' : '41graph/DepthFirstPaths.java';

export default {
  title: 'Depth-first search',
  source: o => `https://algs4.cs.princeton.edu/${file(o)}.html`,
  section: 'https://algs4.cs.princeton.edu/41graph/',
  file,
  java: o => o.loop ? o.directed ? directedLoop : undirectedLoop : o.directed ? directed : undirected,
  pseudo: o => o.loop ? loopPseudo(o.directed) : o.directed ? directedPseudo : undirectedPseudo,
  help: o => o.loop ? loopHelp : help(o.directed),
  run: (g, t, o) => (o.loop ? loop : run)(g, t, o),
  parse: text => parseGraph(text, { weighted: false }),
  options: [{ key: 'directed', label: 'Graph', choices: [[false, 'Undirected'], [true, 'Directed']] }, { key: 'loop', label: 'With', choices: [[false, 'Recursion'], [true, 'A stack']] }, { key: 's', label: 'Source', choices: sources }],
  helpers: {},
  sideBySide: true,
  views: { Both: [graph, adj, strip, table], Graph: [graph], 'Lists and arrays': [adj, strip, table] },
  legend: [['dim', 'not reached'], ['ex', 'current'], ['', 'reached, not done yet'], ['cmp', 'being looked at'], ['done', 'done']],
  input: { label: 'Edges: two vertices', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Textbook (tinyG)', text: tinyG, opts: { directed: false, loop: false, s: 0 } },
    { name: 'Digraph (tinyDG)', text: tinyDG, opts: { directed: true, s: 0 } },
    { name: 'With a stack instead of recursion', text: tinyG, opts: { directed: false, loop: true, s: 0 } },
    { name: 'Small graph (tinyCG)', text: tinyCG, opts: { directed: false, s: 0 } },
    { name: 'A long way around', text: path, opts: { directed: false, s: 0 } },
    { name: 'Random graph', text: () => randomGraph(), opts: { directed: false, s: 0 } },
  ],
  notes: {
    about: 'Finds everything that can be reached from a source vertex. It follows one path as far as it goes, and then backs up to try the next one.',
    facts: [
      ['Time', 'O(V + E). Each vertex is visited once, and each edge is looked at once from each end (or once in all, in a digraph).'],
      ['Extra memory', 'O(V), including the call stack.'],
    ],
    watch: [
      'The search always goes on from the newest vertex. It turns back only when that vertex has no unmarked neighbors left.',
      'The order depends on the adjacency lists. algs4 adds each new edge at the front, so the last edge in the input is tried first.',
      'The version with a stack visits the vertices in the same order. A list position for each vertex on the stack does the work of the waiting calls.',
      'The path it finds to a vertex can be much longer than necessary. Compare the demo with a long way around to breadth-first search.',
      'In an undirected graph, every edge appears in two lists, so the search always meets the vertex it just came from.',
    ],
  },
};
