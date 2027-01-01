import { parseGraph, randomGraph, drawn, tinyDG, tinyDAG } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { adjView } from '../views/adj.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public KosarajuSharirSCC(Digraph digraph) { //@init

    // compute reverse postorder of reverse graph
    DepthFirstOrder dfs = new DepthFirstOrder(digraph.reverse()); //@init.order

    // run DFS on digraph, using reverse postorder to guide calculation
    marked = new boolean[digraph.V()]; //@init.marked
    id = new int[digraph.V()]; //@init.id
    for (int v : dfs.reversePost()) { //@init.for
        if (!marked[v]) { //@init.if
            dfs(digraph, v); //@init.dfs
            count++; //@init.count
        }
    }

    // check that id[] gives strong components
    assert check(digraph);
} //@init.end

// DFS on digraph
private void dfs(Digraph digraph, int v) { //@dfs
    marked[v] = true; //@dfs.mark
    id[v] = count; //@dfs.id
    for (int w : digraph.adj(v)) { //@dfs.for
        if (!marked[w]) dfs(digraph, w); //@dfs.if
    }
}
`;
const pseudo = `
KosarajuSharirSCC(digraph): //@init
    order ← reverse postorder of the reversed digraph //@init.order
    marked ← new array of V, all false //@init.marked
    id ← new array of V //@init.id
    for each vertex v in that order: //@init.for
        if v is not marked: //@init.if
            dfs(digraph, v) //@init.dfs
            count ← count + 1 //@init.count
    done //@init.end

dfs(digraph, v): //@dfs
    marked[v] ← true //@dfs.mark
    id[v] ← count //@dfs.id
    for each vertex w that v points to: //@dfs.for
        if w is not marked: dfs(digraph, w) //@dfs.if
`;
const help = {
  'init': 'Finds the strong components. Two vertices are in the same one if each can be reached from the other.',
  'init.order': 'Search the digraph with all its edges reversed, and note the order in which the calls end.',
  'init.marked': 'Start over with nothing marked.',
  'init.id': '`id[v]` is the number of the component that `v` is in.',
  'init.for': 'Take the vertices in reverse postorder: the one whose call ended last comes first.',
  'init.if': 'Skip vertices that already have a component.',
  'init.dfs': 'This search reaches exactly one component. Edges that lead out of it go only to components that are already finished.',
  'init.count': 'The next search finds a new component.',
  'init.end': 'Every vertex has a component.',
  'dfs': 'Gives `v` and everything that can be reached from it the current id.',
  'dfs.mark': 'Mark `v`, so that no later call visits it again.',
  'dfs.id': 'Everything found by the same search belongs together.',
  'dfs.for': 'Go through the vertices that `v` points to.',
  'dfs.if': 'A marked vertex is either in this component, or in a finished one.',
};

function run(graph, t) {
  const { V, E } = graph, id = Array(V).fill(0), post = [];
  // reverse() adds the edges in the order of the adjacency lists, so its own lists come out in a different order.
  const back = explorer({ ...graph, E: E.map(e => ({ ...e, v: e.w, w: e.v })) }), lists = Array.from({ length: V }, () => []), fwd = explorer(graph);
  fwd.adj.forEach(l => l.forEach(i => lists[E[i].w].unshift(i)));
  back.adj.forEach((l, v) => l.splice(0, l.length, ...lists[v]));
  let x = back, phase = '', count = 0, order = null;
  t.snapshot = (m = {}) => {
    const cols = [...id.keys()], known = x === fwd;
    return {
      ...x.state(m), phase, id: [...id], count, under: cols.map(v => known && x.marked.has(v) ? id[v] : ''),
      strips: [order ? { name: 'order', items: order.map(v => ({ label: v, cls: v === m.now ? 'ex' : x.marked.has(v) ? 'done' : '' })) } : { name: 'postorder', items: post.map(v => ({ label: v })) }],
      table: { cols, rows: [row('marked[]', cols.map(v => x.marked.has(v)), m.c), row('id[]', [...id], known ? m.c : [], v => !known || !x.marked.has(v))] },
    };
  };
  const search = (tags, v, from, enter, leave) => t.call(null, { fn: `dfs(${v})`, vars: { v } }, () => {
    x.cur = v;
    x.marked.add(v);
    enter(v);
    x.scan(v, (w, i) => {
      t.set({ w });
      if (x.marked.has(w)) { t.step(tags, x === fwd && id[w] !== id[v] ? `${w} is already marked, and it is in component ${id[w]}, which is finished.` : `${w} is already marked, so skip it.`, { e: i, cmp: [w] }); return; }
      x.tree.add(i);
      t.step(tags, `${w} is not marked, so visit it.`, { e: i, cmp: [w] });
      search(tags, w, v, enter, leave);
      x.cur = v;
    });
    t.set({ w: undefined });
    x.done.add(v);
    leave(v, from);
  });

  t.stack.push({ fn: 'KosarajuSharirSCC', vars: {} });
  phase = 'Pass 1: arrows reversed';
  t.call('init.order', {
    helper: 'DepthFirstOrder', fn: 'DepthFirstOrder', enter: 'Turn every arrow around, and run a depth-first search on the result.', always: true,
    after: () => { order = [...post].reverse(); return [`The calls ended in the order ${post.join(' ')}. Reversed, that gives ${order.join(' ')}.`, {}]; },
  }, () => {
    for (let v = 0; v < V; v++) {
      if (x.marked.has(v)) continue;
      x.cur = null;
      t.step('init.order', `${v} is not marked, so search from it.`, { cmp: [v] });
      search('init.order', v, null, () => {}, (u, from) => {
        post.push(u);
        t.step('init.order', `The call for ${u} ends, so ${u} is next in the postorder.${from === null ? '' : ` Go back to ${from}.`}`);
      });
    }
    x.cur = null;
  });

  x = fwd;
  phase = 'Pass 2: the original arrows';
  t.step('init.id', 'Now search the original digraph, with nothing marked, taking the vertices in this order.');
  for (const v of order) {
    x.cur = null;
    phase = 'Pass 2: the original arrows';
    t.set({ v, count });
    if (x.marked.has(v)) { t.step('init.if', `${v} is already in component ${id[v]}.`, { cmp: [v], now: v }); continue; }
    t.step('init.dfs', `${v} has no component yet, so it starts a new one. Search from it.`, { cmp: [v], now: v });
    phase = `Component ${count}`;
    search('dfs.if', v, null, u => {
      id[u] = count;
      t.step('dfs.id', `Mark ${u} and give it id ${count}.`, { c: [u], now: v });
    }, (u, from) => t.step('dfs.for', `${u} is done. ${from === null ? 'The search is back where it started.' : `Go back to ${from}.`}`));
    x.cur = null;
    const found = id.flatMap((c, u) => x.marked.has(u) && c === count ? [u] : []);
    t.step('init.count', `Component ${count} is complete: ${found.join(', ')}.`, { c: found, now: v });
    count++;
  }
  phase = 'Finished';
  t.set({ v: undefined, count });
  t.step('init.end', count === 1 ? 'There is only one strong component. Every vertex can be reached from every other.' : `There are ${count} strong components. The thick edges are the ones that the searches followed, so each group of them is one component.`);
}

export const sccLoops = drawn('8\n11\n0 1\n1 2\n2 0\n2 3\n3 4\n4 3\n4 5\n5 6\n6 7\n7 5\n1 3', [[0, 0], [.18, .55], [0, 1], [.42, .75], [.58, .15], [.75, .75], [1, 1], [1, 0]]);
export const sccDemos = [
  { name: 'Textbook (tinyDG)', text: tinyDG },
  { name: 'Three loops in a row', text: sccLoops },
  { name: 'One big loop', text: '7\n8\n0 1\n1 2\n2 3\n3 4\n4 5\n5 6\n6 0\n2 5' },
  { name: 'No cycles (tinyDAG)', text: tinyDAG },
  { name: 'A figure eight', text: drawn('5\n6\n0 1\n1 2\n2 0\n2 3\n3 4\n4 2', [[0, 0], [0, 1], [.5, .5], [1, 0], [1, 1]]) },
  { name: 'Random digraph', text: () => randomGraph({ V: 9, extra: 9 }) },
];
export const sccInput = { label: 'Edges: from, to', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 };

const view = graphView(), adj = adjView(), strip = stripView(), table = tableView();
export default {
  title: 'Kosaraju–Sharir algorithm',
  source: 'https://algs4.cs.princeton.edu/42digraph/KosarajuSharirSCC.java.html',
  section: 'https://algs4.cs.princeton.edu/42digraph/',
  file: '42digraph/KosarajuSharirSCC.java',
  java, pseudo, help, run,
  parse: text => parseGraph(text, { weighted: false }),
  helpers: { DepthFirstOrder: true },
  sideBySide: true,
  views: { Both: [view, adj, strip, table], Graph: [view, strip], 'Lists and arrays': [adj, strip, table] },
  legend: [['dim', 'not visited'], ['ex', 'current'], ['', 'waiting for a call to finish'], ['cmp', 'being looked at'], ['done', 'done, with its component below']],
  input: sccInput, demos: sccDemos,
  notes: {
    title: 'Kosaraju–Sharir strong components algorithm',
    about: 'Splits a digraph into strong components. Two vertices are in the same one if each can be reached from the other. It does this with two depth-first searches, the first of them on the reversed digraph.',
    facts: [
      ['Time', 'O(V + E). It runs two depth-first searches, and reverses the digraph once.'],
      ['Extra memory', 'O(V + E), for the reversed digraph.'],
    ],
    watch: [
      'Reversing all the edges doesn\'t change the strong components, because a cycle is still a cycle. It only changes the direction between them.',
      'The first pass decides where the second one starts. That order makes sure that a search never leaks into a component that has not been found yet.',
      'The second pass is almost the same code as for connected components. Only the order of the outer loop is different.',
      'Without any cycles, every vertex is a component of its own.',
      'The code of `DepthFirstOrder` is on the topological sort page.',
      'Tarjan\'s algorithm finds the same components with one search, and without reversing anything. This one takes more work, but its code is simpler.',
    ],
  },
};
