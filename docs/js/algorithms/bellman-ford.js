import { parseGraph, formatter, sources, drawn, randomGraph, negativeEdge, tinyEWD } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public BellmanFordSP(EdgeWeightedDigraph digraph, int s) { //@sp
    distTo  = new double[digraph.V()]; //@sp.dist
    edgeTo  = new DirectedEdge[digraph.V()]; //@sp.edge
    onQueue = new boolean[digraph.V()]; //@sp.on
    for (int v = 0; v < digraph.V(); v++) //@sp.each
        distTo[v] = Double.POSITIVE_INFINITY; //@sp.inf


    validateEdgeWeights(digraph); //@sp.weights
    validateVertex(s); //@sp.vertex

    distTo[s] = 0.0; //@sp.zero

    // Bellman-Ford algorithm
    queue = new Queue<Integer>(); //@sp.queue
    queue.enqueue(s); //@sp.start
    onQueue[s] = true; //@sp.startOn

    int edgesUntilCheck = digraph.V(); //@sp.until
    while (!queue.isEmpty() && !hasNegativeCycle()) { //@sp.while
        int v = queue.dequeue(); //@sp.take
        onQueue[v] = false; //@sp.off
        relax(digraph, v); //@sp.relax

        // check for a negative cycle after examining at least V edges
        edgesUntilCheck -= digraph.outdegree(v); //@sp.minus
        if (edgesUntilCheck <= 0) { //@sp.if
            findNegativeCycle(); //@sp.check
            edgesUntilCheck = digraph.V(); //@sp.reset
        }
    }

    // check for a negative cycle one last time
    if (!hasNegativeCycle()) findNegativeCycle(); //@sp.last

    assert check(digraph, s); //@sp.end
}

// relax vertex v and put other endpoints on queue if changed
private void relax(EdgeWeightedDigraph digraph, int v) { //@rx
    for (DirectedEdge e : digraph.adj(v)) { //@rx.for
        int w = e.to(); //@rx.w
        if (distTo[w] > distTo[v] + e.weight() + EPSILON) { //@rx.if
            distTo[w] = distTo[v] + e.weight(); //@rx.dist
            edgeTo[w] = e; //@rx.edge
            if (!onQueue[w]) { //@rx.on
                queue.enqueue(w); //@rx.add
                onQueue[w] = true; //@rx.set
            }
        }
    }
}

// find a cycle by following predecessor edges backward
private void findNegativeCycle() { //@neg
    int V = edgeTo.length; //@neg.V
    int[] root = new int[V]; //@neg.root
    for (int v = 0; v < V; v++) //@neg.each
        root[v] = -1; //@neg.none

    for (int s = 0; s < V; s++) { //@neg.for
        int v = s; //@neg.start
        while (edgeTo[v] != null && root[v] == -1) { //@neg.while
            root[v] = s; //@neg.mark
            v = edgeTo[v].from(); //@neg.back
        }

        // a vertex visited twice in this search is on a cycle
        if (root[v] == s) { //@neg.if
            Stack<DirectedEdge> edges = new Stack<DirectedEdge>(); //@cyc
            int w = v; //@cyc.w
            do { //@cyc.do
                edges.push(edgeTo[w]); //@cyc.push
                w = edgeTo[w].from(); //@cyc.back
            } while (w != v); //@cyc.while
            cycle = edges; //@cyc.set
            return; //@cyc.return
        }
    }
}
`;
const pseudo = `
BellmanFordSP(digraph, s): //@sp
    distTo ← new array of V, all ∞ //@sp.inf
    distTo[s] ← 0 //@sp.zero
    queue ← s //@sp.start
    edgesUntilCheck ← V //@sp.until
    while queue is not empty and there is no negative cycle: //@sp.while
        v ← take the first one from queue //@sp.take
        relax(v) //@sp.relax
        edgesUntilCheck ← edgesUntilCheck - number of edges leaving v //@sp.minus
        if edgesUntilCheck ≤ 0: //@sp.if
            findNegativeCycle() //@sp.check
            edgesUntilCheck ← V //@sp.reset
    findNegativeCycle(), if none has been found //@sp.last
    done //@sp.end

relax(v): //@rx
    for each edge e from v to some w: //@rx.for
        if distTo[w] > distTo[v] + weight of e: //@rx.if
            distTo[w] ← distTo[v] + weight of e //@rx.dist
            edgeTo[w] ← e //@rx.edge
            add w to queue, if it is not there yet //@rx.add

findNegativeCycle(): //@neg
    root ← new array of V, all -1 //@neg.root
    for each vertex s: //@neg.for
        v ← s //@neg.start
        while edgeTo[v] exists and root[v] = -1: //@neg.while
            root[v] ← s //@neg.mark
            v ← where edgeTo[v] comes from //@neg.back
        if root[v] = s: //@neg.if
            cycle ← the edges from v back to v, following edgeTo //@cyc.set
            stop //@cyc.return
`;
const help = {
  'sp': 'Finds a shortest path from `s` to every other vertex it can reach. Weights can be negative.',
  'sp.dist': '`distTo[v]` is the length of the shortest path from `s` to `v` found so far.',
  'sp.edge': '`edgeTo[v]` is the last edge on that path.',
  'sp.on': '`onQueue[v]` keeps a vertex from being on the queue twice.',
  'sp.each': 'Set up every vertex.',
  'sp.inf': 'Infinity means that no path has been found yet.',
  'sp.weights': 'Throws an exception if a weight is infinite or not a number.',
  'sp.vertex': 'Throws an exception if `s` is not one of the vertices.',
  'sp.zero': 'The empty path from `s` to itself has length 0.',
  'sp.queue': 'Vertices whose distance has changed since their edges were last relaxed.',
  'sp.start': 'Only `s` has a distance so far.',
  'sp.startOn': 'It is on the queue.',
  'sp.until': 'How many more edges to look at before checking for a negative cycle.',
  'sp.while': 'When the queue is empty, no edge can improve anything.',
  'sp.take': 'The vertex that has been waiting the longest.',
  'sp.off': 'It can go back on the queue if its distance changes again.',
  'sp.relax': 'Its distance has changed, so its edges may lead to shorter paths now.',
  'sp.minus': 'Count the edges that were just relaxed.',
  'sp.if': 'Checking takes time proportional to `V`, so it is done only once for every `V` edges.',
  'sp.check': 'Look for a cycle in `edgeTo[]`.',
  'sp.reset': 'Start counting again.',
  'sp.last': 'The cycle may have been closed after the last check.',
  'sp.end': 'The distances are final, or there is a negative cycle.',
  'rx': 'Relaxes every edge that leaves `v`.',
  'rx.for': 'algs4 gives the most recently added edge first.',
  'rx.w': 'The edge goes from `v` to `w`.',
  'rx.if': 'Compare the best distance to `w` so far with the distance through `v`. `EPSILON` makes up for rounding errors.',
  'rx.dist': 'The path through `v` is shorter, so record its length.',
  'rx.edge': 'Record that the best path to `w` now arrives along `e`.',
  'rx.on': 'If `w` is already waiting, its new distance will be used when its turn comes.',
  'rx.add': 'The edges that leave `w` have to be relaxed again.',
  'rx.set': '`w` is on the queue now.',
  'neg': 'Without a negative cycle, the edges in `edgeTo[]` form a tree. Looks for a cycle among them.',
  'neg.V': 'The number of vertices.',
  'neg.root': '`root[v]` says which search came through `v`.',
  'neg.each': 'Set up every vertex.',
  'neg.none': '−1 means that no search has been there.',
  'neg.for': 'Try every vertex as a starting point.',
  'neg.start': 'Begin at `s`.',
  'neg.while': 'Go back until there is no edge, or until a place that a search has already been to.',
  'neg.mark': 'This search has been here.',
  'neg.back': 'Follow the last edge back to where it comes from.',
  'neg.if': 'The search came back to one of its own vertices, so it has gone around a cycle.',
  'cyc': 'Collect the edges of the cycle.',
  'cyc.w': 'Start anywhere on it.',
  'cyc.do': 'Go around once.',
  'cyc.push': 'Add an edge.',
  'cyc.back': 'Go on to the one before it.',
  'cyc.while': 'Stop when the cycle is closed.',
  'cyc.set': 'From now on, `hasNegativeCycle()` is true.',
  'cyc.return': 'One cycle is enough.',
};

const EPSILON = 1e-14;

function run(graph, t, { s }) {
  const { V, E } = graph, x = explorer(graph), fmt = formatter(E), dist = Array(V).fill(Infinity), edgeTo = Array(V).fill(null), queue = [], root = Array(V).fill(-1);
  let phase = '', now = null, cycle = null, checking = false, was = Array(V).fill(0);
  const D = v => '`' + fmt(dist[v]) + '`', settled = v => dist[v] < Infinity && !queue.includes(v) && v !== x.cur;
  t.snapshot = (m = {}) => {
    const cols = [...dist.keys()], tree = new Set(edgeTo), ring = new Set((cycle ?? []).map(i => E[i].v));
    return {
      graph, fmt, phase, dist: [...dist], cycle: cycle && [...cycle], under: dist.map(fmt),
      cls: cols.map(v => ring.has(v) || !ring.size && v === x.cur ? 'ex' : (settled(v) ? 'done' : dist[v] < Infinity ? '' : 'dim') + (m.cmp?.includes(v) ? ' cmp' : '')),
      ecls: E.map((_, i) => i === now || cycle?.includes(i) || m.hot?.includes(i) ? 'hot' : tree.has(i) ? 'tree' : x.seen.has(i) ? 'seen' : ''),
      strips: [{ name: 'queue', items: queue.map(v => ({ label: v })) }, { name: 'cycle', items: (cycle ?? []).map(i => ({ label: x.edge(i) })) }],
      table: { cols, rows: [
        row('distTo[]', dist.map(fmt), m.dc), row('edgeTo[]', edgeTo.map(i => i === null ? '' : x.edge(i)), m.ec),
        checking ? row('root[]', [...root], m.rc, v => root[v] < 0) : row('onQueue[]', cols.map(v => queue.includes(v)), m.qc),
      ] },
    };
  };
  const find = line => t.call(line, {
    helper: 'findNegativeCycle', fn: 'findNegativeCycle', enter: 'Check whether the edges in `edgeTo[]` contain a cycle.', always: true,
    after: () => [cycle ? `There is a negative cycle: ${[E[cycle[0]].v, ...cycle.map(i => E[i].w)].join('→')}. Each time around makes the path shorter, so there is no shortest one.` : 'The edges in `edgeTo[]` contain no cycle.', {}],
  }, () => {
    checking = true;
    root.fill(-1);
    t.step('neg.root', 'No search has been anywhere yet.');
    for (let s = 0; s < V; s++) {
      let v = s;
      const path = [s], hot = [];
      while (edgeTo[v] !== null && root[v] === -1) {
        root[v] = s;
        hot.push(edgeTo[v]);
        v = E[edgeTo[v]].v;
        path.push(v);
      }
      const trail = path.length > 1 ? `Following \`edgeTo\` back from ${s} goes ${path.join(', ')}.` : `${s} ${edgeTo[s] === null ? 'has no edge in `edgeTo[]`' : 'has already been visited'}.`;
      t.set({ s, v });
      if (root[v] !== s) { t.step('neg.while', `${trail} ${path.length === 1 ? 'There is no cycle here.' : edgeTo[v] === null ? 'It ends there, so there is no cycle here.' : 'An earlier search has already been there, so stop.'}`, { hot, cmp: [v], rc: path }); continue; }
      t.step('neg.if', `${trail} It has come back to ${v}, so there is a cycle.`, { hot, cmp: [v], rc: path });
      const edges = [];
      for (let w = v; ;) { edges.push(edgeTo[w]); w = E[edgeTo[w]].v; if (w === v) break; }
      cycle = edges.reverse();
      t.step('cyc.set', `The cycle has weight ${fmt(cycle.reduce((a, i) => a + E[i].weight, 0))}.`);
      break;
    }
    checking = false;
  });
  t.stack.push({ fn: 'BellmanFordSP', vars: { s } });
  t.step('sp.inf', 'Every distance starts at infinity, because no paths are known yet.');
  dist[s] = 0;
  t.step('sp.zero', `The source is ${s}, at distance 0 from itself.`, { cmp: [s], dc: [s] });
  queue.push(s);
  let left = V;
  t.set({ edgesUntilCheck: left });
  t.step('sp.start', `Put ${s} on the queue.`, { cmp: [s], qc: [s] });
  while (queue.length && !cycle) {
    const v = x.cur = queue.shift();
    phase = `Vertex ${v}`;
    t.set({ v });
    t.count('vertices relaxed');
    t.step('sp.take', `Take ${v} off the queue. Its distance is ${D(v)}.${was[v] ? ` It has been here before, and its distance has improved since.` : ''}`, { qc: [v] });
    was[v]++;
    t.call('sp.relax', {
      helper: 'relax', fn: 'relax', vars: { v },
      after: better => [!x.adj[v].length ? `${v} has no edges out.` : better.length ? `Relax the edges that leave ${v}. The distance to ${better.join(', ')} improves.` : `Relax the edges that leave ${v}. None of them helps.`, { dc: better, ec: better }],
    }, () => {
      const better = [];
      if (!x.adj[v].length) t.step('rx.for', `${v} has no edges out.`);
      for (const i of x.adj[v]) {
        const { w, weight: c } = E[i], old = dist[w], sum = dist[v] + c, calc = `\`${fmt(dist[v])} ${c < 0 ? '−' : '+'} ${fmt(Math.abs(c))} = ${fmt(sum)}\``;
        now = i;
        t.set({ w });
        t.count('edges relaxed');
        if (!(old > sum + EPSILON)) { t.step('rx.if', `Through ${v}, the distance to ${w} would be ${calc}. That is not shorter than ${D(w)}, so nothing changes.`, { cmp: [w] }); x.seen.add(i); continue; }
        better.push(w);
        dist[w] = sum;
        edgeTo[w] = i;
        t.step('rx.dist', `Through ${v}, the distance to ${w} is ${calc}, which is shorter than \`${fmt(old)}\`. Record it.`, { cmp: [w], dc: [w], ec: [w] });
        const waiting = queue.includes(w);
        if (!waiting) queue.push(w);
        t.step(waiting ? 'rx.if' : 'rx.add', waiting ? `${w} is already on the queue.` : `${w} has a new distance, so put it on the queue.`, { cmp: [w], qc: [w] });
        x.seen.add(i);
      }
      now = null;
      return better;
    });
    now = null;
    left -= x.adj[v].length;
    t.set({ w: undefined, edgesUntilCheck: left });
    x.cur = null;
    if (left <= 0) {
      phase = 'Check';
      t.step('sp.if', `At least ${V} edges have been relaxed since the last check, so it is time for another.`);
      find('sp.check');
      left = V;
      t.set({ edgesUntilCheck: left });
    }
  }
  x.cur = null;
  t.set({ v: undefined });
  if (!cycle) { phase = 'Last check'; find('sp.last'); }
  phase = cycle ? 'Negative cycle' : 'Finished';
  const lost = dist.filter(d => d === Infinity).length;
  t.step('sp.end', cycle ? 'Because of the negative cycle, the distances mean nothing.' : `The queue is empty, so no edge can improve anything. The thick edges are the shortest-paths tree from ${s}.${lost ? ` ${lost === 1 ? '1 vertex' : `${lost} vertices`} can't be reached.` : ''}`);
}

const reweigh = change => tinyEWD.split('\n').map(l => { const [v, w] = l.split(' '); return w && change[`${v} ${w}`] ? `${v} ${w} ${change[`${v} ${w}`]}` : l; }).join('\n');
const late = drawn('6\n8\n0 1 2\n1 2 2\n2 3 2\n3 4 2\n0 5 9\n5 1 -8\n4 5 6\n1 4 7', [[0, .5], [.3, 0], [.55, 0], [.8, .1], [1, .6], [.4, 1]]);
const view = graphView(), strip = stripView(), table = tableView();
export default {
  title: 'Bellman–Ford algorithm',
  source: 'https://algs4.cs.princeton.edu/44sp/BellmanFordSP.java.html',
  section: 'https://algs4.cs.princeton.edu/44sp/',
  file: '44sp/BellmanFordSP.java',
  java, pseudo, help, run,
  parse: text => parseGraph(text),
  options: [{ key: 's', label: 'Source', choices: sources }],
  helpers: { relax: true, findNegativeCycle: false },
  views: { Both: [view, strip, table], Graph: [view], Arrays: [strip, table] },
  legend: [['dim', 'not reached'], ['', 'on the queue'], ['ex', 'current, or in the cycle'], ['cmp', 'being looked at'], ['done', 'not on the queue']],
  input: { label: 'Edges: from, to, weight', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Negative weights (tinyEWDn)', text: reweigh({ '6 2': '-1.20', '6 0': '-1.40', '6 4': '-1.25' }), opts: { s: 0 } },
    { name: 'A negative cycle (tinyEWDnc)', text: reweigh({ '5 4': '-0.66' }), opts: { s: 0 } },
    { name: 'No negative weights (tinyEWD)', text: tinyEWD, opts: { s: 0 } },
    { name: "A negative edge (breaks Dijkstra's algorithm)", text: negativeEdge, opts: { s: 0 } },
    { name: 'An improvement that comes late', text: late, opts: { s: 0 } },
    { name: 'A negative cycle out of reach', text: '6\n6\n0 1 3\n1 2 -2\n3 4 1\n4 5 -4\n5 3 2\n3 2 1', opts: { s: 0 } },
    { name: 'Random digraph', text: () => randomGraph({ V: 8, extra: 7, weighted: true }), opts: { s: 0 } },
  ],
  notes: {
    title: 'Bellman–Ford shortest paths algorithm',
    about: 'Finds the shortest path from a source vertex to every other vertex, even when some edges have negative weights. If there is a negative cycle that makes this impossible, it finds the cycle.',
    facts: [
      ['Time', 'O(E + V) in typical cases, and O(EV) in the worst case.'],
      ['Extra memory', 'O(V).'],
      ['Requires', 'No negative cycles that can be reached from the source. If there is one, the algorithm finds it.'],
    ],
    watch: [
      'Dijkstra\'s algorithm relaxes each vertex once. Here a vertex goes back on the queue every time its distance improves.',
      'A vertex whose distance hasn\'t changed doesn\'t have to be relaxed again. The queue keeps track of that.',
      'With a negative cycle, the distances around it would keep improving forever. That is why the algorithm has to check for one.',
      'The check only looks at `edgeTo[]`, which has at most one edge per vertex. That makes it cheap.',
      'A negative cycle that the source can\'t reach does no harm, and the algorithm doesn\'t notice it.',
      'Without cycles, going through the vertices in topological order also handles negative weights, and looks at each edge only once.',
    ],
  },
};
