import { parseGraph, adjacency, randomGraph, drawn, tinyDAG } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { adjView } from '../views/adj.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public Topological(Digraph digraph) { //@top
    DirectedCycle finder = new DirectedCycle(digraph); //@top.finder
    if (!finder.hasCycle()) { //@top.if
        DepthFirstOrder dfs = new DepthFirstOrder(digraph); //@top.dfs
        order = dfs.reversePost(); //@top.order
    }
    initializeRanks(digraph.V()); //@top.ranks
}

// DepthFirstOrder.java

public DepthFirstOrder(Digraph digraph) { //@init
    pre    = new int[digraph.V()]; //@init.pre
    post   = new int[digraph.V()]; //@init.post
    postorder = new Queue<Integer>(); //@init.postorder
    preorder  = new Queue<Integer>(); //@init.preorder
    marked    = new boolean[digraph.V()]; //@init.marked
    for (int v = 0; v < digraph.V(); v++) //@init.for
        if (!marked[v]) dfs(digraph, v); //@init.dfs

    assert check(); //@init.end
}

// run DFS in the digraph from vertex v and compute preorder/postorder
private void dfs(Digraph digraph, int v) { //@dfs
    marked[v] = true; //@dfs.mark
    pre[v] = preCounter++; //@dfs.pre
    preorder.enqueue(v); //@dfs.preorder
    for (int w : digraph.adj(v)) { //@dfs.for
        if (!marked[w]) { //@dfs.if
            dfs(digraph, w); //@dfs.call
        }
    }
    postorder.enqueue(v); //@dfs.postorder
    post[v] = postCounter++; //@dfs.post
}

public Iterable<Integer> reversePost() { //@rev
    Stack<Integer> reverse = new Stack<Integer>(); //@rev.new
    for (int v : postorder) //@rev.for
        reverse.push(v); //@rev.push
    return reverse; //@rev.return
}
`;
const pseudo = `
Topological(digraph): //@top
    look for a directed cycle //@top.finder
    if there is none: //@top.if
        run a depth-first search of the whole digraph //@top.dfs
        order ← the postorder, reversed //@top.order
    rank of each vertex ← its position in order //@top.ranks

// DepthFirstOrder

DepthFirstOrder(digraph): //@init
    pre, post ← new arrays of V //@init.pre
    preorder, postorder ← new queues //@init.preorder
    marked ← new array of V, all false //@init.marked
    for each vertex v: //@init.for
        if v is not marked: dfs(digraph, v) //@init.dfs

dfs(digraph, v): //@dfs
    marked[v] ← true //@dfs.mark
    pre[v] ← next preorder number //@dfs.pre
    add v to preorder //@dfs.preorder
    for each vertex w that v points to: //@dfs.for
        if w is not marked: //@dfs.if
            dfs(digraph, w) //@dfs.call
    add v to postorder //@dfs.postorder
    post[v] ← next postorder number //@dfs.post

reversePost(): //@rev
    reverse ← new stack //@rev.new
    for each v in postorder: //@rev.for
        push v onto reverse //@rev.push
    return reverse //@rev.return
`;
const help = {
  'top': 'Puts the vertices in an order where every edge points forward.',
  'top.finder': 'Only a digraph without cycles has such an order, so look for a cycle first. That search has its own page.',
  'top.if': 'With a cycle, `order` stays null.',
  'top.dfs': 'Search the whole digraph, and record when each vertex starts and ends.',
  'top.order': 'The last vertex to finish comes first.',
  'top.ranks': '`rank[v]` is the position of `v` in the order.',
  'init': 'Runs depth-first search and records the order in which the calls start and end.',
  'init.pre': '`pre[v]` says when the call for `v` started, compared with the others.',
  'init.post': '`post[v]` says when the call for `v` ended, compared with the others.',
  'init.postorder': 'The vertices in the order in which their calls end.',
  'init.preorder': 'The vertices in the order in which their calls start.',
  'init.marked': '`marked[v]` says whether `v` has been visited.',
  'init.for': 'Try every vertex as a starting point, because one search may not reach the whole digraph.',
  'init.dfs': 'Search from `v` if it is new.',
  'init.end': 'A sanity check, which only runs when Java assertions are turned on.',
  'dfs': 'Visits `v` and everything that can be reached from it.',
  'dfs.mark': 'Mark `v`, so that it is never visited twice.',
  'dfs.pre': 'The call for `v` starts now.',
  'dfs.preorder': 'Added before the loop, so this is preorder.',
  'dfs.for': 'Go through the vertices that `v` points to. algs4 gives the most recently added edge first.',
  'dfs.if': 'Skip vertices that have already been visited.',
  'dfs.call': 'Visit `w` now. This call finishes completely before the loop goes on.',
  'dfs.postorder': 'Added after the loop, so this is postorder. Everything that `v` points to is already in it.',
  'dfs.post': 'The call for `v` ends now.',
  'rev': 'Turns the postorder around.',
  'rev.new': 'Going through a Stack in algs4 gives the last item first.',
  'rev.for': 'Go through the postorder from the beginning.',
  'rev.push': 'Put it on top of the ones before it.',
  'rev.return': 'The vertex that finished last is on top.',
};

// The order from repeatedly removing a vertex that nothing points to, or null if there is a cycle.
export function queueOrder(graph) {
  const adj = adjacency(graph), into = Array(graph.V).fill(0);
  for (const e of graph.E) into[e.w]++;
  const order = [...into.keys()].filter(v => !into[v]);
  for (const v of order) for (const i of adj[v]) if (!--into[graph.E[i].w]) order.push(graph.E[i].w);
  return order.length === graph.V ? order : null;
}

function run(graph, t) {
  const { V } = graph, x = explorer(graph), pre = Array(V).fill(null), post = Array(V).fill(null), preorder = [], postorder = [];
  let order = null, phase = '', line = null;
  t.snapshot = (m = {}) => {
    const cols = [...pre.keys()], zero = a => a.map(y => y ?? 0);
    return {
      ...x.state(m), phase, line, order: order && [...order],
      under: cols.map(v => pre[v] === null ? '' : `${pre[v]}/${post[v] ?? ''}`),
      strips: [
        { name: 'preorder', items: preorder.map(v => ({ label: v, cls: m.pre === v ? 'ex' : '' })) },
        { name: 'postorder', items: postorder.map(v => ({ label: v, cls: m.post === v ? 'ex' : '' })) },
        { name: 'order', items: (order ?? []).map(v => ({ label: v })) },
      ],
      table: { cols, rows: [
        row('pre[]', zero(pre), [m.pre], v => pre[v] === null),
        row('post[]', zero(post), [m.post], v => post[v] === null),
      ] },
    };
  };
  t.stack.push({ fn: 'Topological', vars: {} });
  if (!queueOrder(graph)) {
    t.step('top.finder', 'This digraph has a cycle.');
    t.step('top.if', 'The vertices of a cycle can\'t be put in order, because each one would have to come before the next, all the way around. The digraph has no topological order.');
    return;
  }
  t.step('top.finder', 'This digraph has no cycle, so an order exists.');
  t.call('top.dfs', { fn: 'DepthFirstOrder', enter: 'Run a depth-first search of the whole digraph.' }, () => {
    const dfs = (v, from) => t.call(null, { fn: `dfs(${v})`, vars: { v } }, () => {
      x.cur = v;
      phase = `Visit ${v}`;
      x.marked.add(v);
      pre[v] = preorder.push(v) - 1;
      t.step('dfs.pre', `Mark ${v}. Its call starts as number ${pre[v]}.`, { pre: v });
      x.scan(v, (w, i) => {
        t.set({ w });
        if (x.marked.has(w)) { t.step('dfs.if', `${w} is already marked. Its call has ended, so it is already in the postorder.`, { e: i, cmp: [w] }); return; }
        x.tree.add(i);
        t.step('dfs.call', `${w} is not marked, so visit it. ${v} has to wait.`, { e: i, cmp: [w] });
        dfs(w, v);
        x.cur = v;
        phase = `Visit ${v}`;
      });
      t.set({ w: undefined });
      x.done.add(v);
      post[v] = postorder.push(v) - 1;
      t.step('dfs.postorder', `${x.adj[v].length ? `Everything that ${v} points to is done` : `${v} points to nothing`}, so ${v} is done too. Its call ends as number ${post[v]}.${from === null ? '' : ` Go back to ${from}.`}`, { post: v });
    });
    for (let v = 0; v < V; v++) {
      x.cur = null;
      phase = '';
      t.set({ v });
      if (x.marked.has(v)) { t.step('init.dfs', `${v} is already marked, so skip it.`, { cmp: [v] }); continue; }
      t.step('init.dfs', `${v} is not marked, so search from it.`, { cmp: [v] });
      dfs(v, null);
    }
    x.cur = null;
  });
  phase = 'Reverse the postorder';
  order = [...postorder].reverse();
  t.step('top.order', `The postorder is ${postorder.join(' ')}. Reversed, it is ${order.join(' ')}.`);
  line = order;
  phase = 'Finished';
  t.step('top.ranks', 'The rank of a vertex is its position in this order. Lined up this way, every edge points to the right.');
}

const small = drawn(`7
9
2 0
2 3
0 4
3 4
5 3
5 6
4 1
6 1
0 1`, [[.42, 0], [1, .62], [.05, .15], [.36, .5], [.7, .4], [.05, .85], [.5, 1]]);
const graph = graphView(), adj = adjView(), strip = stripView(), table = tableView();
export default {
  title: 'Topological sort',
  source: 'https://algs4.cs.princeton.edu/42digraph/Topological.java.html',
  section: 'https://algs4.cs.princeton.edu/42digraph/',
  file: ['42digraph/Topological.java', '42digraph/DepthFirstOrder.java'],
  java, pseudo, help, run,
  parse: text => parseGraph(text, { weighted: false }),
  helpers: {},
  sideBySide: true,
  views: { Both: [graph, adj, strip, table], Graph: [graph, strip], 'Lists and arrays': [adj, strip, table] },
  legend: [['dim', 'not visited'], ['ex', 'current'], ['', 'waiting for a call to finish'], ['cmp', 'being looked at'], ['done', 'done']],
  input: { label: 'Edges: from, to', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Small DAG', text: small },
    { name: 'Textbook (tinyDAG)', text: tinyDAG },
    { name: 'Has a cycle', text: '4\n4\n0 1\n1 2\n2 3\n3 1' },
    { name: 'Only one possible order', text: '6\n7\n4 2\n2 5\n5 0\n0 3\n3 1\n4 5\n2 0' },
    { name: 'Separate parts', text: '8\n4\n0 3\n3 6\n1 4\n5 2' },
    { name: 'Random DAG', text: () => randomGraph({ V: 8, dag: true }) },
  ],
  notes: {
    about: 'Puts the vertices of a digraph in an order where every edge points forward, as when some tasks have to be done before others. That is possible only without cycles.',
    facts: [
      ['Time', 'O(V + E).'],
      ['Extra memory', 'O(V).'],
      ['Requires', 'A digraph with no cycles (a DAG).'],
    ],
    watch: [
      'Under each vertex are its preorder and postorder numbers, as pre/post.',
      'When the call for `v` ends, everything that `v` points to has already ended. So in the reversed postorder, `v` comes before all of it.',
      'Preorder does not work, reversed or not. A vertex can be reached before another one that points to it.',
      'Most DAGs have several valid orders. Which one comes out depends on the vertex numbers and on the order of the edges.',
      'The code comes from two files, `Topological.java` and `DepthFirstOrder.java`. It checks for a cycle in a search of its own, which this page shows as one step.',
    ],
  },
};
