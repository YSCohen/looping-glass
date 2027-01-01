import { parseGraph, formatter, adjacency, drawn } from '../graphs.js';
import { row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public FordFulkerson(FlowNetwork G, int s, int t) { //@ff
    V = G.V(); //@ff.V
    validate(s); //@ff.s
    validate(t); //@ff.t
    if (s == t)               throw new IllegalArgumentException("Source equals sink"); //@ff.same
    value = excess(G, t); //@ff.value
    if (!isFeasible(G, s, t)) throw new IllegalArgumentException("Initial flow is infeasible"); //@ff.ok

    // while there exists an augmenting path, use it
    while (hasAugmentingPath(G, s, t)) { //@while

        // compute bottleneck capacity
        double bottle = Double.POSITIVE_INFINITY; //@bot
        for (int v = t; v != s; v = edgeTo[v].other(v)) { //@bot.for
            bottle = Math.min(bottle, edgeTo[v].residualCapacityTo(v)); //@bot.min
        }
        if (bottle == Double.POSITIVE_INFINITY) { //@bot.if
            throw new ArithmeticException("Maximum flow is unbounded"); //@bot.throw
        }

        // augment flow
        for (int v = t; v != s; v = edgeTo[v].other(v)) { //@aug.for
            edgeTo[v].addResidualFlowTo(v, bottle); //@aug
        }

        value += bottle; //@aug.value
    }

    // check optimality conditions
    assert check(G, s, t); //@end
}

// is there an augmenting path?
// if so, upon termination edgeTo[] will contain a parent-link representation of such a path
// this implementation finds a shortest augmenting path (fewest number of edges),
// which performs well both in theory and in practice
private boolean hasAugmentingPath(FlowNetwork G, int s, int t) { //@bfs
    edgeTo = new FlowEdge[G.V()]; //@bfs.edge
    marked = new boolean[G.V()]; //@bfs.marked

    // breadth-first search
    Queue<Integer> queue = new Queue<Integer>(); //@bfs.queue
    queue.enqueue(s); //@bfs.start
    marked[s] = true; //@bfs.s
    while (!queue.isEmpty() && !marked[t]) { //@bfs.while
        int v = queue.dequeue(); //@bfs.take

        for (FlowEdge e : G.adj(v)) { //@bfs.for
            int w = e.other(v); //@bfs.w

            // if residual capacity from v to w
            if (e.residualCapacityTo(w) > 0) { //@bfs.if
                if (!marked[w]) { //@bfs.new
                    edgeTo[w] = e; //@bfs.set
                    marked[w] = true; //@bfs.mark
                    queue.enqueue(w); //@bfs.add
                }
            }
        }
    }

    // is there an augmenting path?
    return marked[t]; //@bfs.return
}

// FlowEdge.java

public double residualCapacityTo(int vertex) { //@res
    if      (vertex == v) return flow;              // backward edge //@res.back
    else if (vertex == w) return capacity - flow;   // forward edge //@res.fwd
    else throw new IllegalArgumentException("invalid endpoint"); //@res.throw
}

public void addResidualFlowTo(int vertex, double delta) { //@add
    if (!(delta >= 0.0)) //@add.if
        throw new IllegalArgumentException("Delta must be non-negative"); //@add.throw

    double nextFlow; //@add.next
    if      (vertex == v) nextFlow = flow - delta;  // backward edge //@add.back
    else if (vertex == w) nextFlow = flow + delta;  // forward edge //@add.fwd
    else throw new IllegalArgumentException("invalid endpoint"); //@add.end

    // Round to 0 or capacity if within floating-point tolerance.
    if (nextFlow < 0.0 && nextFlow >= -FLOATING_POINT_EPSILON) //@add.low
        nextFlow = 0.0; //@add.zero
    if (nextFlow > capacity && nextFlow - capacity <= FLOATING_POINT_EPSILON) //@add.high
        nextFlow = capacity; //@add.cap

    if (!Double.isFinite(nextFlow)) //@add.finite
        throw new IllegalArgumentException("Flow must be finite"); //@add.t1
    if (!(nextFlow >= 0.0)) //@add.neg
        throw new IllegalArgumentException("Flow is negative"); //@add.t2
    if (!(nextFlow <= capacity)) //@add.over
        throw new IllegalArgumentException("Flow exceeds capacity"); //@add.t3

    flow = nextFlow; //@add.set
}
`;
const pseudo = `
FordFulkerson(G, s, t): //@ff
    value ← 0 //@ff.value
    while hasAugmentingPath(G, s, t): //@while
        bottle ← ∞ //@bot
        for each v on the path from t back to s: //@bot.for
            bottle ← the smaller of bottle and the room toward v //@bot.min
        for each v on the path from t back to s: //@aug.for
            send bottle toward v //@aug
        value ← value + bottle //@aug.value
    done //@end

hasAugmentingPath(G, s, t): //@bfs
    marked ← new array of V, all false //@bfs.marked
    queue ← s //@bfs.start
    while queue is not empty and t is not marked: //@bfs.while
        v ← take the first one from queue //@bfs.take
        for each edge e that leaves or enters v: //@bfs.for
            w ← the other end of e //@bfs.w
            if there is room from v to w: //@bfs.if
                if w is not marked: //@bfs.new
                    edgeTo[w] ← e //@bfs.set
                    marked[w] ← true //@bfs.mark
                    add w to queue //@bfs.add
    return marked[t] //@bfs.return

// FlowEdge

residualCapacityTo(vertex): //@res
    if vertex is where the edge starts: return flow //@res.back
    if vertex is where the edge ends: return capacity - flow //@res.fwd

addResidualFlowTo(vertex, delta): //@add
    if vertex is where the edge starts: flow ← flow - delta //@add.back
    if vertex is where the edge ends: flow ← flow + delta //@add.fwd
`;
const help = {
  'ff': 'Finds the largest flow from the source `s` to the sink `t`.',
  'ff.V': 'The number of vertices.',
  'ff.s': 'Throws an exception if `s` is not one of the vertices.',
  'ff.t': 'Throws an exception if `t` is not one of the vertices.',
  'ff.same': 'The flow has to go somewhere.',
  'ff.value': 'The value of a flow is what arrives at the sink. The network starts empty here, so it is 0.',
  'ff.ok': 'A network can also start with some flow in it, but that flow has to be a valid one.',
  'while': 'An augmenting path is a path from `s` to `t` along which more flow can be sent.',
  'bot': 'Look for the edge on the path with the least room.',
  'bot.for': 'Follow `edgeTo` back from `t` to `s`.',
  'bot.min': 'No more than this can be sent along the whole path.',
  'bot.if': 'This can happen only if every edge on the path has infinite capacity.',
  'bot.throw': 'There is no largest flow.',
  'aug.for': 'Follow `edgeTo` back once more.',
  'aug': 'Send the flow along this edge. For an edge that is used backward, this takes flow away.',
  'aug.value': 'More flow arrives at `t` now.',
  'end': 'No path is left, so the flow is the largest possible.',
  'bfs': 'Looks for a path from `s` to `t` along which more flow can be sent.',
  'bfs.edge': '`edgeTo[v]` is the edge along which `v` was reached.',
  'bfs.marked': '`marked[v]` says whether more flow can be sent from `s` to `v`.',
  'bfs.queue': 'Breadth-first search finds a path with the fewest edges.',
  'bfs.start': 'Start at the source.',
  'bfs.s': 'It counts as reached.',
  'bfs.while': 'Stop when the sink has been reached, or when there is nowhere left to go.',
  'bfs.take': 'The vertex that has been waiting the longest.',
  'bfs.for': 'An edge is in the lists of both its ends, so this includes the edges that arrive at `v`.',
  'bfs.w': 'The other end of the edge.',
  'bfs.if': 'Along the edge, there is room if it isn\'t full. Against it, there is room if it has flow that can be taken back.',
  'bfs.new': 'Skip vertices that have already been reached.',
  'bfs.set': 'Remember how the search got to `w`.',
  'bfs.mark': '`w` can be reached.',
  'bfs.add': 'Go on from `w` later.',
  'bfs.return': 'If `t` was reached, `edgeTo[]` holds the path.',
  'res': 'How much more flow can be sent toward this end of the edge.',
  'res.back': 'Sending flow backward means taking back what is already there.',
  'res.fwd': 'Forward, there is room up to the capacity.',
  'res.throw': 'The vertex has to be one of the two ends.',
  'add': 'Sends more flow toward this end of the edge.',
  'add.if': 'The amount can\'t be negative.',
  'add.throw': 'Throw an exception if it is.',
  'add.next': 'The flow after the change.',
  'add.back': 'Backward: take flow back.',
  'add.fwd': 'Forward: add flow.',
  'add.end': 'The vertex has to be one of the two ends.',
  'add.low': 'A rounding error can make it a tiny bit less than 0.',
  'add.zero': 'Make it exactly 0.',
  'add.high': 'Or a tiny bit more than the capacity.',
  'add.cap': 'Make it exactly the capacity.',
  'add.finite': 'Then check that the result is a valid flow.',
  'add.t1': 'It has to be a number.',
  'add.neg': 'Flow only goes forward.',
  'add.t2': 'It can\'t be less than 0.',
  'add.over': 'There is only so much room.',
  'add.t3': 'It can\'t be more than the capacity.',
  'add.set': 'Record the new flow.',
};

function run(graph, t) {
  const { V, E } = graph, s = 0, sink = V - 1, fmt = formatter(E), flow = E.map(() => 0), adj = adjacency({ ...graph, directed: false }), EPS = 1e-10;
  let edgeTo = Array(V).fill(null), marked = new Set(), queue = [], value = 0, phase = '', cur = null, now = null, path = [], cut = null;
  const other = (i, v) => E[i].v === v ? E[i].w : E[i].v, name = i => `${E[i].v}→${E[i].w}`;
  const room = (i, to) => E[i].v === to ? flow[i] : E[i].weight - flow[i];
  t.snapshot = (m = {}) => {
    const cols = [...edgeTo.keys()], tree = new Set(edgeTo);
    return {
      graph: { ...graph, E: E.map((e, i) => ({ ...e, weight: `${fmt(flow[i])}/${fmt(e.weight)}` })) }, fmt: l => l, phase, flow: [...flow], value, cut: cut && [...cut],
      cls: cols.map(v => cut ? cut.has(v) ? 'done' : '' : v === cur ? 'ex' : (marked.has(v) ? '' : 'dim') + (m.cmp?.includes(v) ? ' cmp' : '')),
      ecls: E.map((e, i) => i === now || path.includes(i) || cut?.has(e.v) && !cut.has(e.w) ? 'hot' : !cut && cur !== null && tree.has(i) ? 'best' : flow[i] ? 'tree' : ''),
      strips: [{ name: 'queue', items: queue.map(v => ({ label: v })) }],
      table: { cols, rows: [row('marked[]', cols.map(v => marked.has(v)), m.mc), row('edgeTo[]', edgeTo.map(i => i === null ? '' : name(i)), m.ec)] },
    };
  };
  const inside = (line, helper, i, to, vars, tag, msg) => t.call(line, { helper, fn: helper, vars: { vertex: to, ...vars }, enter: `Call \`${helper}(${[to, ...Object.values(vars)].join(', ')})\` on the edge ${name(i)}.` }, () => t.step(tag, msg));

  const search = () => {
    edgeTo = Array(V).fill(null);
    marked = new Set([s]);
    queue = [s];
    t.step('bfs.start', `Forget the last search, and start at the source, ${s}.`, { mc: [s] });
    while (queue.length && !marked.has(sink)) {
      const v = cur = queue.shift();
      t.set({ v });
      t.step('bfs.take', `Take ${v} off the queue.`);
      for (const i of adj[v]) {
        const w = other(i, v), r = room(i, w), back = E[i].v === w;
        now = i;
        t.set({ w });
        inside('bfs.if', 'residualCapacityTo', i, w, {}, back ? 'res.back' : 'res.fwd', back ? `${w} is where the edge starts, so this would go against it. It has a flow of ${fmt(flow[i])} that could be taken back.` : `${w} is where the edge ends. There is room for \`${fmt(E[i].weight)} − ${fmt(flow[i])} = ${fmt(r)}\` more.`);
        if (!(r > 0)) t.step('bfs.if', back ? `${name(i)} leads to ${v}, and it has no flow that could be taken back.` : `${name(i)} is full, so there is no room.`, { cmp: [w] });
        else if (marked.has(w)) t.step('bfs.new', `${name(i)} has room, but ${w} has already been reached.`, { cmp: [w] });
        else {
          edgeTo[w] = i;
          marked.add(w);
          queue.push(w);
          t.step('bfs.set', `${back ? `${name(i)} leads to ${v}, but its flow of ${fmt(r)} could be taken back. So ${w} can be reached against the arrow.` : `${name(i)} has room for ${fmt(r)} more, so ${w} can be reached.`}${w === sink ? ' That is the sink.' : ''}`, { cmp: [w], mc: [w], ec: [w] });
        }
      }
      now = null;
    }
    cur = null;
    queue = [];
    return marked.has(sink);
  };

  t.stack.push({ fn: 'FordFulkerson', vars: { s, t: sink, value: fmt(0) } });
  phase = 'Start';
  t.step('ff.value', `Send as much flow as possible from ${s} to ${sink}. Every edge shows its flow and its capacity. Nothing flows yet.`, { cmp: [s, sink] });
  for (let r = 1; ; r++) {
    phase = `Search ${r}`;
    const line = () => { const p = [sink]; for (let v = sink; v !== s; v = other(edgeTo[v], v)) p.unshift(other(edgeTo[v], v)); return p; };
    const found = t.call('while', {
      helper: 'hasAugmentingPath', fn: 'hasAugmentingPath', enter: 'Look for a path along which more flow can be sent.', always: true,
      after: yes => { if (yes) path = edgeTo.length ? line().slice(1).map(v => edgeTo[v]) : []; return [yes ? `There is a path from ${s} to ${sink}: ${line().join('-')}.` : `${sink} can't be reached, so no more flow can be sent.`, {}]; },
    }, search);
    if (!found) break;
    phase = `Path ${r}`;
    let bottle = Infinity;
    const steps = line().reverse().slice(0, -1); // from the sink back to the source
    for (const v of steps) {
      const i = edgeTo[v], k = room(i, v), less = k < bottle;
      if (less) bottle = k;
      t.set({ v, bottle: fmt(bottle) });
      t.step('bot.min', `${name(i)} has ${E[i].v === v ? `a flow of ${fmt(k)} that can be taken back` : `room for ${fmt(k)}`}. ${less ? `That is the least so far.` : `The least is still ${fmt(bottle)}.`}`, { cmp: [v] });
    }
    for (const v of steps) {
      const i = edgeTo[v], back = E[i].v === v, old = flow[i];
      t.set({ v });
      inside('aug', 'addResidualFlowTo', i, v, { delta: fmt(bottle) }, back ? 'add.back' : 'add.fwd', back ? `${v} is where the edge starts, so the flow becomes \`${fmt(old)} − ${fmt(bottle)} = ${fmt(old - bottle)}\`.` : `${v} is where the edge ends, so the flow becomes \`${fmt(old)} + ${fmt(bottle)} = ${fmt(old + bottle)}\`.`);
      let f = back ? old - bottle : old + bottle;
      if (f < 0 && f >= -EPS) f = 0;
      if (f > E[i].weight && f - E[i].weight <= EPS) f = E[i].weight;
      flow[i] = f;
      t.step('aug', back ? `Take ${fmt(bottle)} back from ${name(i)}. That flow will reach ${sink} another way.` : `Send ${fmt(bottle)} along ${name(i)}.${flow[i] === E[i].weight ? ' It is full now.' : ''}`, { cmp: [v] });
    }
    value += bottle;
    path = [];
    t.set({ v: undefined, bottle: undefined, value: fmt(value) });
    t.count('paths');
    t.step('aug.value', `The flow is larger by ${fmt(bottle)}. Its value is now ${fmt(value)}.`);
  }
  cut = new Set(marked);
  phase = 'Finished';
  const over = E.filter(e => cut.has(e.v) && !cut.has(e.w));
  t.step('end', `The largest flow is ${fmt(value)}. The black vertices are the ones that can still be reached. ${over.length ? `All the edges that lead out of them are full, and together they have a capacity of ${fmt(over.reduce((a, e) => a + e.weight, 0))}, the same as the flow.` : 'No edge leads out of them.'}`);
}

function parse(text) {
  const g = parseGraph(text, { maxV: 10, maxE: 20 }), bad = g.E.find(e => e.weight < 0);
  if (bad) throw Error(`${bad.v}→${bad.w} has a negative capacity. Capacities have to be 0 or more.`);
  return g;
}

const tinyFN = drawn('6\n8\n0 1 2.0\n0 2 3.0\n1 3 3.0\n1 4 1.0\n2 3 1.0\n2 4 1.0\n3 5 2.0\n4 5 3.0', [[0, .5], [.33, 0], [.33, 1], [.67, 0], [.67, 1], [1, .5]]);
const undo = drawn('6\n7\n0 2 1\n0 1 1\n1 4 1\n1 3 1\n2 3 1\n3 5 1\n4 5 1', [[0, .5], [.33, 0], [.33, 1], [.67, 1], [.67, 0], [1, .5]]);
const diamond = drawn('4\n5\n0 1 100\n0 2 100\n1 2 1\n1 3 100\n2 3 100', [[0, .5], [.5, 0], [.5, 1], [1, .5]]);
const wide = [[0, .5], [.3, 0], [.3, .5], [.3, 1], [.7, 0], [.7, .5], [.7, 1], [1, .5]];
const network = drawn('8\n12\n0 1 9\n0 2 6\n0 3 8\n1 4 5\n1 5 4\n2 5 7\n3 5 3\n3 6 6\n2 1 3\n4 7 8\n5 7 7\n6 7 5', wide);
function randomNetwork() { // three layers
  const int = n => Math.floor(Math.random() * n), lines = [1, 2, 3].map(v => `0 ${v} ${3 + int(9)}`);
  for (const v of [1, 2, 3]) for (const w of [4, 5, 6]) if (int(3)) lines.push(`${v} ${w} ${1 + int(8)}`);
  for (const w of [4, 5, 6]) lines.push(`${w} 7 ${3 + int(9)}`);
  return drawn(`8\n${lines.length}\n${lines.join('\n')}`, wide);
}

const view = graphView(), strip = stripView(), table = tableView();
export default {
  title: 'Ford–Fulkerson algorithm',
  source: 'https://algs4.cs.princeton.edu/64maxflow/FordFulkerson.java.html',
  section: 'https://algs4.cs.princeton.edu/64maxflow/',
  file: ['64maxflow/FordFulkerson.java', '64maxflow/FlowEdge.java'],
  java, pseudo, help, run, parse,
  helpers: { hasAugmentingPath: true, residualCapacityTo: false, addResidualFlowTo: false },
  views: { Both: [view, strip, table], Graph: [view], Arrays: [strip, table] },
  legend: [['dim', 'not reached'], ['', 'reached'], ['ex', 'current'], ['cmp', 'being looked at'], ['done', 'has flow'], ['hot', 'on the path, or in the cut']],
  input: { label: 'Edges: from, to, capacity', hint: 'One edge per line. The flow goes from vertex 0 to the last vertex. Up to 10 vertices, numbered from 0, and 20 edges. The two counts at the top, as in the algs4 data files, are optional.', rows: 8 },
  demos: [
    { name: 'Textbook (tinyFN)', text: tinyFN },
    { name: 'Flow that has to be taken back', text: undo },
    { name: 'A larger network', text: network },
    { name: 'A narrow edge in the middle', text: diamond },
    { name: 'No way to the last vertex', text: '5\n4\n0 1 4\n1 2 3\n0 2 2\n3 4 5' },
    { name: 'Random network', text: randomNetwork },
  ],
  notes: {
    title: 'Ford–Fulkerson maximum flow algorithm',
    about: 'Finds how much can flow through a network from one vertex to another, when every edge has a limit. As long as there is a path with room to spare, it sends more flow along it.',
    facts: [
      ['Time', 'O(VE²), because the paths with the fewest edges are used first. At most EV/2 paths are needed.'],
      ['Extra memory', 'O(V).'],
    ],
    watch: [
      'A path can go against an arrow. That takes back flow that was sent earlier, so a bad first choice does no harm.',
      'Every path fills at least one edge, or takes back all the flow of one.',
      'When the search fails, the vertices it has reached form one side of a cut. The edges that lead out of it are all full, and that proves that the flow can\'t be any larger.',
      'With a depth-first search, the network with the narrow edge could take 200 paths, sending 1 along the middle and back each time. The shortest paths avoid that.',
    ],
  },
};
