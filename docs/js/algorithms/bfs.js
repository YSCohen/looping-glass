import { parseGraph, sources, randomGraph, drawn, tinyG, tinyCG } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { adjView } from '../views/adj.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public BreadthFirstPaths(Graph graph, int s) { //@init
    marked = new boolean[graph.V()]; //@init.marked
    distTo = new int[graph.V()]; //@init.dist
    edgeTo = new int[graph.V()]; //@init.edge
    validateVertex(s); //@init.validate
    bfs(graph, s); //@init.bfs

    assert check(graph, s); //@init.end
}

// breadth-first search from a single source
private void bfs(Graph graph, int s) { //@bfs
    Queue<Integer> queue = new Queue<Integer>(); //@bfs.queue
    for (int v = 0; v < graph.V(); v++) //@bfs.each
        distTo[v] = INFINITY; //@bfs.inf
    distTo[s] = 0; //@bfs.zero
    marked[s] = true; //@bfs.markS
    queue.enqueue(s); //@bfs.enqueueS

    while (!queue.isEmpty()) { //@bfs.while
        int v = queue.dequeue(); //@bfs.dequeue
        for (int w : graph.adj(v)) { //@bfs.for
            if (!marked[w]) { //@bfs.if
                edgeTo[w] = v; //@bfs.edge
                distTo[w] = distTo[v] + 1; //@bfs.dist
                marked[w] = true; //@bfs.mark
                queue.enqueue(w); //@bfs.enqueue
            }
        }
    }
}
`;
const pseudo = `
BreadthFirstPaths(graph, s): //@init
    marked ← new array of V, all false //@init.marked
    distTo ← new array of V //@init.dist
    edgeTo ← new array of V //@init.edge
    bfs(graph, s) //@init.bfs
    every distance is now the shortest //@init.end

// breadth-first search from a single source
bfs(graph, s): //@bfs
    queue ← new queue //@bfs.queue
    for each vertex v: //@bfs.each
        distTo[v] ← ∞ //@bfs.inf
    distTo[s] ← 0 //@bfs.zero
    marked[s] ← true //@bfs.markS
    put s on the queue //@bfs.enqueueS

    while queue is not empty: //@bfs.while
        v ← remove the oldest vertex from the queue //@bfs.dequeue
        for each neighbor w of v: //@bfs.for
            if w is not marked: //@bfs.if
                edgeTo[w] ← v //@bfs.edge
                distTo[w] ← distTo[v] + 1 //@bfs.dist
                marked[w] ← true //@bfs.mark
                put w on the queue //@bfs.enqueue
`;
const help = {
  'init': 'Finds a path with the fewest edges from `s` to every vertex that can be reached.',
  'init.marked': '`marked[v]` says whether `v` has been reached.',
  'init.dist': '`distTo[v]` is the number of edges on the path from `s` to `v`.',
  'init.edge': '`edgeTo[v]` is the vertex before `v` on that path.',
  'init.validate': 'Throws an exception if `s` is not one of the vertices.',
  'init.bfs': 'Run the search.',
  'init.end': 'A sanity check, which only runs when Java assertions are turned on.',
  'bfs': 'Visits vertices in order of their distance from `s`.',
  'bfs.queue': 'The queue holds vertices that have been reached, but whose neighbors have not been looked at.',
  'bfs.each': 'Set up every vertex.',
  'bfs.inf': 'Infinity means that the vertex has not been reached.',
  'bfs.zero': 'The source is 0 edges away from itself.',
  'bfs.markS': 'The source has been reached.',
  'bfs.enqueueS': 'The source is the first vertex to process.',
  'bfs.while': 'When the queue is empty, everything that can be reached has been processed.',
  'bfs.dequeue': 'First in, first out. The vertex that has waited longest is also one of the closest.',
  'bfs.for': 'Go through the adjacency list of `v`. algs4 gives the most recently added edge first.',
  'bfs.if': 'A marked vertex already has a path that is at least as short.',
  'bfs.edge': 'Remember how the search got to `w`.',
  'bfs.dist': '`w` is one edge further away than `v`.',
  'bfs.mark': 'Mark `w` now, not when it leaves the queue. Otherwise it could be put on the queue twice.',
  'bfs.enqueue': 'The neighbors of `w` will be looked at later, after everything that is already waiting.',
};

function run(graph, t, { s }) {
  const { V } = graph, x = explorer(graph), edgeTo = Array(V).fill(0), dist = Array(V).fill(Infinity), queue = [];
  const D = v => dist[v] === Infinity ? '∞' : dist[v];
  let phase = '';
  t.snapshot = (m = {}) => ({
    ...x.state(m), phase, dist: [...dist], under: dist.map((_, v) => D(v)),
    strips: [{ name: 'queue', items: queue.map(v => ({ label: v, cls: m.q === v ? 'ex' : '' })) }],
    table: { cols: [...dist.keys()], rows: [
      row('marked[]', dist.map((_, v) => x.marked.has(v)), m.c),
      row('edgeTo[]', [...edgeTo], m.e == null ? [] : m.c, v => v === s || !x.marked.has(v)),
      row('distTo[]', dist.map((_, v) => D(v)), m.c),
    ] },
  });
  t.stack.push({ fn: 'BreadthFirstPaths', vars: { s } });
  t.stack.push({ fn: 'bfs', vars: { s } });
  t.step('bfs.inf', 'Every distance starts at infinity, because nothing has been reached.');
  dist[s] = 0;
  x.marked.add(s);
  queue.push(s);
  t.step('bfs.enqueueS', `Start at ${s}, which is 0 edges away from itself. Mark it and put it on the queue.`, { cmp: [s], c: [s], q: s });
  while (queue.length) {
    const v = queue.shift();
    x.cur = v;
    phase = `Distance ${dist[v]}`;
    t.set({ v });
    t.count('vertices processed');
    t.step('bfs.dequeue', `Take ${v} off the queue. It is ${dist[v]} edge${dist[v] === 1 ? '' : 's'} from ${s}.${x.adj[v].length ? '' : ' It has no edges.'}`);
    x.scan(v, (w, i) => {
      t.set({ w });
      if (x.marked.has(w)) { t.step('bfs.if', `${w} is already marked, at distance ${dist[w]}, so skip it.`, { e: i, cmp: [w] }); return; }
      x.tree.add(i);
      edgeTo[w] = v;
      dist[w] = dist[v] + 1;
      x.marked.add(w);
      queue.push(w);
      t.step('bfs.enqueue', `${w} is not marked. It is one edge further than ${v}, at distance ${dist[w]}. Mark it and put it on the queue.`, { e: i, cmp: [w], c: [w], q: w });
    });
    x.done.add(v);
    x.cur = null;
    t.set({ v: undefined, w: undefined });
  }
  t.step('bfs.while', 'The queue is empty, so the search is over.');
  t.stack.pop();
  phase = 'Finished';
  const n = x.marked.size, far = Math.max(...dist.filter(d => d < Infinity));
  t.step('init.end', `${n === V ? `All ${V} vertices can` : `${n} of ${V} vertices can`} be reached from ${s}. The farthest is ${far} edge${far === 1 ? '' : 's'} away.`);
}

const loop = drawn('8\n9\n0 1\n1 2\n2 3\n3 4\n4 5\n5 6\n6 7\n0 7\n2 5', [[0, .1], [.33, .1], [.67, .1], [1, .1], [1, .9], [.67, .9], [.33, .9], [0, .9]]);
const grid = drawn('12\n17\n0 1\n1 2\n2 3\n4 5\n5 6\n6 7\n8 9\n9 10\n10 11\n0 4\n4 8\n1 5\n5 9\n2 6\n6 10\n3 7\n7 11', Array.from({ length: 12 }, (_, i) => [i % 4 / 3, .05 + .45 * Math.floor(i / 4)]));
const graph = graphView(), adj = adjView(), strip = stripView(), table = tableView();

export default {
  title: 'Breadth-first search',
  source: 'https://algs4.cs.princeton.edu/41graph/BreadthFirstPaths.java.html',
  section: 'https://algs4.cs.princeton.edu/41graph/',
  file: '41graph/BreadthFirstPaths.java',
  java, pseudo, help, run,
  parse: text => parseGraph(text, { weighted: false, directed: false }),
  options: [{ key: 's', label: 'Source', choices: sources }],
  helpers: {},
  sideBySide: true,
  views: { Both: [graph, adj, strip, table], Graph: [graph, strip], 'Lists and arrays': [adj, strip, table] },
  legend: [['dim', 'not reached'], ['', 'on the queue'], ['ex', 'current'], ['cmp', 'being looked at'], ['done', 'done']],
  input: { label: 'Edges: two vertices', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Textbook (tinyCG)', text: tinyCG, opts: { s: 0 } },
    { name: 'Some vertices out of reach (tinyG)', text: tinyG, opts: { s: 0 } },
    { name: 'A grid', text: grid, opts: { s: 0 } },
    { name: 'A loop', text: loop, opts: { s: 0 } },
    { name: 'Random graph', text: () => randomGraph(), opts: { s: 0 } },
  ],
  notes: {
    about: 'Finds everything that can be reached from a source vertex, along with a path to each vertex that uses as few edges as possible.',
    facts: [
      ['Time', 'O(V + E). Each vertex is processed once, and each edge is looked at once from each end.'],
      ['Extra memory', 'O(V).'],
    ],
    watch: [
      'All vertices at distance 1 are processed before any at distance 2, and so on. That is why the first path to a vertex is also a shortest one.',
      'The distances on the queue never differ by more than 1.',
      'It has the same structure as depth-first search, but goes on from the oldest vertex instead of the newest.',
      'It counts edges and ignores weights. Dijkstra\'s algorithm handles weights.',
    ],
  },
};
