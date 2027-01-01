import { parseGraph, drawn } from '../graphs.js';
import { explorer } from '../explore.js';
import { graphView } from '../views/graph.js';
import { adjView } from '../views/adj.js';
import { stripView } from '../views/strip.js';
import { shuffled } from './bst.js';

const java = `
public EulerianCycle(Graph graph) { //@init

    // must have at least one edge
    if (graph.E() == 0) return; //@init.none

    // necessary condition: all vertices have even degree
    // (this test is needed, or it might find an Eulerian path instead of cycle)
    for (int v = 0; v < graph.V(); v++) //@odd.for
        if (graph.degree(v) % 2 != 0) //@odd.if
            return; //@odd.return

    // create local view of adjacency lists, to iterate one vertex at a time
    // the helper Edge data type is used to avoid exploring both copies of an edge v-w
    Queue<Edge>[] adj = (Queue<Edge>[]) new Queue[graph.V()]; //@adj
    for (int v = 0; v < graph.V(); v++) //@adj.for
        adj[v] = new Queue<Edge>(); //@adj.new

    for (int v = 0; v < graph.V(); v++) { //@copy.for
        int selfLoops = 0; //@copy.loops
        for (int w : graph.adj(v)) { //@copy.adj
            // careful with self loops
            if (v == w) { //@copy.self
                if (selfLoops % 2 == 0) { //@copy.first
                    Edge e = new Edge(v, w); //@copy.edge
                    adj[v].enqueue(e); //@copy.v
                    adj[w].enqueue(e); //@copy.w
                }
                selfLoops++; //@copy.count
            }
            else if (v < w) { //@copy.less
                Edge e = new Edge(v, w); //@copy.new
                adj[v].enqueue(e); //@copy.enqV
                adj[w].enqueue(e); //@copy.enqW
            }
        }
    }

    // initialize stack with any non-isolated vertex
    int s = nonIsolatedVertex(graph); //@start
    Stack<Integer> stack = new Stack<Integer>(); //@start.stack
    stack.push(s); //@start.push

    // greedily search through edges in iterative DFS style
    cycle = new Stack<Integer>(); //@cycle
    while (!stack.isEmpty()) { //@while
        int v = stack.pop(); //@pop
        while (!adj[v].isEmpty()) { //@inner
            Edge edge = adj[v].dequeue(); //@take
            if (edge.isUsed) continue; //@used
            edge.isUsed = true; //@mark
            stack.push(v); //@wait
            v = edge.other(v); //@go
        }
        // push vertex with no more leaving edges to cycle
        cycle.push(v); //@push
    }

    // check if all edges are used
    if (cycle.size() != graph.E() + 1) //@check
        cycle = null; //@null

    assert certifySolution(graph);
} //@end
`;
const pseudo = `
EulerianCycle(graph): //@init
    if there are no edges: stop //@init.none
    for each vertex v: //@odd.for
        if v has an odd number of edges: //@odd.if
            stop, there is no such cycle //@odd.return
    adj ← for each vertex, a queue of its edges //@adj
    s ← any vertex that has edges //@start
    stack ← s //@start.push
    cycle ← empty stack //@cycle
    while stack is not empty: //@while
        v ← pop from stack //@pop
        while adj[v] is not empty: //@inner
            edge ← take the first one from adj[v] //@take
            if edge has been used: go on to the next one //@used
            mark edge as used //@mark
            push v onto stack //@wait
            v ← the other end of edge //@go
        push v onto cycle //@push
    if some edges are not in cycle: //@check
        there is no such cycle //@null
    done //@end
`;
const help = {
  'init': 'Looks for a cycle that uses every edge exactly once.',
  'init.none': 'Without edges, there is no such cycle.',
  'odd.for': 'Check every vertex.',
  'odd.if': 'A cycle that enters a vertex also leaves it, so it uses up its edges two at a time.',
  'odd.return': 'With an edge left over, there is no such cycle.',
  'adj': 'A queue of edges for every vertex, so that edges can be taken out one by one.',
  'adj.for': 'Set up every queue.',
  'adj.new': 'Each one starts empty.',
  'copy.for': 'Copy the edges of the graph into the queues.',
  'copy.loops': 'This page has no self-loops, so this part does nothing here.',
  'copy.adj': 'Every edge appears in the lists of both its ends.',
  'copy.self': 'A self-loop is in the same list twice.',
  'copy.first': 'Take only one of the two.',
  'copy.edge': 'One object for both entries.',
  'copy.v': 'Once for one end,',
  'copy.w': 'and once for the other.',
  'copy.count': 'Count both appearances.',
  'copy.less': 'This is true for only one of the two appearances, so each edge is handled once.',
  'copy.new': 'Both queues get the same object. When the edge is used from one end, the other end knows.',
  'copy.enqV': 'Once for one end,',
  'copy.enqW': 'and once for the other.',
  'start': 'Any vertex that has edges will do. The code takes the first one.',
  'start.stack': 'Vertices that may still have unused edges.',
  'start.push': 'The cycle begins and ends here.',
  'cycle': 'The finished part of the cycle.',
  'while': 'Go on until no vertex is waiting.',
  'pop': 'Go back to the newest vertex on the trail.',
  'inner': 'Walk along unused edges until there is no way on. This can only happen where the walk began, because every other vertex that is entered can be left again.',
  'take': 'Take the next edge out of the queue.',
  'used': 'It was already used from the other end.',
  'mark': 'Never use it again, from either end.',
  'wait': 'This vertex may have more edges, so come back to it later.',
  'go': 'Walk to the other end.',
  'push': 'No edges are left here, so its place in the cycle is certain.',
  'check': 'A cycle with `E` edges visits `E + 1` vertices, counting the start twice.',
  'null': 'Some edges could not be reached, so the graph is in several pieces.',
  'end': 'The cycle uses every edge once.',
};

function run(graph, t) {
  const { V, E } = graph, x = explorer(graph), queues = Array.from({ length: V }, () => []), at = Array(V).fill(0), used = new Set(), stack = [], cycle = [];
  const degree = x.adj.map(l => l.length);
  let phase = '', cur = null, built = false, numbers = null, result = null;
  t.snapshot = ({ e = null, cmp = [], here = null } = {}) => ({
    graph: numbers ?? graph, fmt: numbers ? String : undefined, phase, under: degree, cycle: result, 
    cls: degree.map((d, v) => v === cur ? 'ex' : cmp.includes(v) ? 'cmp' : built && at[v] === queues[v].length && d ? 'done' : d ? '' : 'dim'),
    ecls: E.map((_, i) => i === e ? 'hot' : used.has(i) ? 'tree' : ''),
    lists: (built ? queues : x.adj).map((l, v) => l.map((i, k) => ({ label: x.other(i, v), cls: built && k < at[v] ? 'past' : v === here && k === at[v] ? 'here' : '' }))),
    strips: [{ name: 'stack', lines: 1, items: stack.map(v => ({ label: v })) }, { name: 'cycle', lines: 1, items: cycle.map(v => ({ label: v, cls: 'done' })) }],
  });
  t.stack.push({ fn: 'EulerianCycle', vars: {} });
  const odd = degree.findIndex(d => d % 2);
  if (odd >= 0) {
    phase = 'No Eulerian cycle';
    t.set({ v: odd });
    t.step('odd.if', `${odd} has ${degree[odd]} ${degree[odd] === 1 ? 'edge' : 'edges'}, an odd number.`, { cmp: [odd] });
    t.step('odd.return', `Every visit to ${odd} uses two edges, one to come and one to go. The last one can't be used, so there is no such cycle.`, { cmp: [odd] });
    return;
  }
  t.step('odd.for', 'Every vertex has an even number of edges, so there may be a cycle that uses each edge once.');
  for (let v = 0; v < V; v++) for (const i of x.adj[v]) { const w = x.other(i, v); if (v < w) { queues[v].push(i); queues[w].push(i); } }
  built = true;
  t.step('adj', 'Copy the lists into queues, so that edges can be taken out one by one.');
  const s = degree.findIndex(d => d);
  stack.push(s);
  t.set({ s });
  t.step('start.push', `Start at ${s}, the first vertex that has edges.`, { cmp: [s] });
  while (stack.length) {
    let v = cur = stack.pop();
    phase = 'Walk';
    t.set({ v });
    t.step('pop', cycle.length ? `Go back to ${v}, the newest vertex on the stack.` : `Take ${v} from the stack.`);
    while (at[v] < queues[v].length) {
      const i = queues[v][at[v]], w = x.other(i, v);
      if (used.has(i)) {
        t.step('used', `${x.edge(i, v)} has already been used from the other end, so skip it.`, { e: i, here: v });
        at[v]++;
        continue;
      }
      used.add(i);
      stack.push(v);
      t.count('edges used');
      t.step('mark', `${x.edge(i, v)} is unused, so take it. ${v} waits on the stack.`, { e: i, here: v, cmp: [w] });
      at[v]++;
      v = cur = w;
      t.set({ v });
    }
    cycle.push(v);
    phase = 'Add to the cycle';
    t.step('push', `${v} has no unused edges left, so add it to the cycle.`);
  }
  cur = null;
  t.set({ v: undefined });
  if (cycle.length !== E.length + 1) {
    phase = 'No Eulerian cycle';
    t.step('null', `The cycle has only ${cycle.length - 1} of the ${E.length} edges. The others are in another piece of the graph, so there is no such cycle.`);
    return;
  }
  phase = 'Finished';
  result = [...cycle].reverse();
  numbers = { ...graph, E: E.map((e, i) => ({ ...e, weight: 1 + result.findIndex((v, k) => k < E.length && x.edge(i, v) === `${v}-${result[k + 1]}`) })) };
  t.step('end', `The cycle uses all ${E.length} edges: ${result.join('-')}. The numbers show the order.`);
}

const bow = drawn('7\n9\n0 1\n1 2\n2 0\n2 3\n3 4\n4 2\n4 5\n5 6\n6 4', [[0, 0], [0, 1], [.3, .5], [.5, 0], [.7, .5], [1, 0], [1, 1]]);
const mesh = drawn('6\n12\n0 1\n1 2\n2 0\n0 3\n3 1\n1 4\n4 2\n2 5\n5 0\n3 4\n4 5\n5 3', [[.5, 0], [.28, .55], [.72, .55], [.05, .2], [.5, 1], [.95, .2]]);
function randomEulerian() { // a few cycles that share vertices but no edges
  const seen = new Set();
  for (let r = 0; r < 4 || !seen.size; r++) {
    const v = shuffled([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 3 + Math.floor(Math.random() * 3)), es = v.map((a, i) => { const b = v[(i + 1) % v.length]; return `${Math.min(a, b)} ${Math.max(a, b)}`; });
    if (!es.some(e => seen.has(e))) es.forEach(e => seen.add(e));
  }
  return ['8', seen.size, ...seen].join('\n');
}

const view = graphView(), adj = adjView(), strip = stripView();
export default {
  title: 'Eulerian cycle',
  source: 'https://algs4.cs.princeton.edu/41graph/EulerianCycle.java.html',
  section: 'https://algs4.cs.princeton.edu/41graph/',
  file: '41graph/EulerianCycle.java',
  java, pseudo, help, run,
  parse: text => parseGraph(text, { weighted: false, directed: false }),
  helpers: {},
  sideBySide: true,
  views: { Both: [view, adj, strip], Graph: [view, strip], Lists: [adj, strip] },
  legend: [['', 'vertex, with its number of edges'], ['ex', 'current'], ['cmp', 'being looked at'], ['done', 'no edges left']],
  input: { label: 'Edges: two vertices', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Three triangles', text: bow },
    { name: 'Every vertex has four edges', text: mesh },
    { name: 'An odd number of edges', text: '5\n6\n0 1\n1 2\n2 3\n3 0\n0 2\n3 4' },
    { name: 'Two pieces', text: '6\n6\n0 1\n1 2\n2 0\n3 4\n4 5\n5 3' },
    { name: 'A single loop', text: '6\n6\n0 1\n1 2\n2 3\n3 4\n4 5\n5 0' },
    { name: 'Random cycles', text: randomEulerian },
  ],
  notes: {
    about: 'Finds a route through a graph that uses every edge exactly once and ends where it began, if there is one.',
    facts: [
      ['Time', 'O(V + E). Each edge is taken from two queues.'],
      ['Extra memory', 'O(V + E).'],
      ['Exists', 'When every vertex has an even number of edges, and all the edges are in one piece.'],
    ],
    watch: [
      'The first walk always gets stuck where it began. It may have missed some edges by then.',
      'Going back along the stack, the first vertex with unused edges starts a detour. The detour ends at that same vertex, so it fits right into the cycle.',
      'Vertices go into the cycle only when they have no edges left. That is why nothing ever has to be inserted in the middle.',
      'An Eulerian cycle uses every edge once. Visiting every vertex once is a different problem, called a Hamiltonian cycle, and no fast algorithm is known for it.',
    ],
  },
};
