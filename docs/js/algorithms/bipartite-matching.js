import { parseGraph, adjacency, randomBipartite } from '../graphs.js';
import { row } from '../explore.js';
import { graphView } from '../views/graph.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public BipartiteMatching(Graph G) { //@bm
    bipartition = new BipartiteX(G); //@bm.two
    if (!bipartition.isBipartite()) { //@bm.if
        throw new IllegalArgumentException("graph is not bipartite"); //@bm.throw
    }

    this.V = G.V(); //@bm.V

    // initialize empty matching
    mate = new int[V]; //@mate
    for (int v = 0; v < V; v++) //@mate.for
        mate[v] = UNMATCHED; //@mate.none

    // alternating path algorithm
    while (hasAugmentingPath(G)) { //@while

        // find one endpoint t in alternating path
        int t = -1; //@t
        for (int v = 0; v < G.V(); v++) { //@t.for
            if (!isMatched(v) && edgeTo[v] != -1) { //@t.if
                t = v; //@t.set
                break; //@t.break
            }
        }

        // update the matching according to alternating path in edgeTo[] array
        for (int v = t; v != -1; v = edgeTo[edgeTo[v]]) { //@flip.for
            int w = edgeTo[v]; //@flip.w
            mate[v] = w; //@flip.v
            mate[w] = v; //@flip.set
        }
        cardinality++; //@size
    }

    // find min vertex cover from marked[] array
    inMinVertexCover = new boolean[V]; //@cover
    for (int v = 0; v < V; v++) { //@cover.for
        if (bipartition.color(v) && !marked[v]) inMinVertexCover[v] = true; //@cover.top
        if (!bipartition.color(v) && marked[v]) inMinVertexCover[v] = true; //@cover.bot
    }

    assert certifySolution(G); //@end
}

private boolean hasAugmentingPath(Graph G) { //@bfs
    marked = new boolean[V]; //@bfs.marked

    edgeTo = new int[V]; //@bfs.edge
    for (int v = 0; v < V; v++) //@bfs.each
        edgeTo[v] = -1; //@bfs.none

    // breadth-first search (starting from all unmatched vertices on one side of bipartition)
    Queue<Integer> queue = new Queue<Integer>(); //@bfs.queue
    for (int v = 0; v < V; v++) { //@bfs.from
        if (bipartition.color(v) && !isMatched(v)) { //@bfs.if
            queue.enqueue(v); //@bfs.start
            marked[v] = true; //@bfs.mark0
        }
    }

    // run BFS, stopping as soon as an alternating path is found
    while (!queue.isEmpty()) { //@bfs.while
        int v = queue.dequeue(); //@bfs.take
        for (int w : G.adj(v)) { //@bfs.for

            // either (1) forward edge not in matching or (2) backward edge in matching
            if (isResidualGraphEdge(v, w) && !marked[w]) { //@bfs.ok
                edgeTo[w] = v; //@bfs.set
                marked[w] = true; //@bfs.mark
                if (!isMatched(w)) return true; //@bfs.found
                queue.enqueue(w); //@bfs.add
            }
        }
    }

    return false; //@bfs.false
}

// is the edge v-w a forward edge not in the matching or a reverse edge in the matching?
private boolean isResidualGraphEdge(int v, int w) { //@res
    if ((mate[v] != w) &&  bipartition.color(v)) return true; //@res.down
    if ((mate[v] == w) && !bipartition.color(v)) return true; //@res.up
    return false; //@res.no
}
`;
const pseudo = `
BipartiteMatching(G): //@bm
    give every vertex one of two colors, top or bottom //@bm.two
    if that is impossible: error //@bm.throw
    mate ← new array of V, all -1 //@mate.none
    while hasAugmentingPath(G): //@while
        t ← the vertex without a mate that the search has reached //@t.set
        for every second vertex v on the path from t back: //@flip.for
            w ← edgeTo[v] //@flip.w
            match v and w with each other //@flip.set
        cardinality ← cardinality + 1 //@size
    cover ← the vertices on top that are not marked, //@cover.top
        and the ones at the bottom that are //@cover.bot
    done //@end

hasAugmentingPath(G): //@bfs
    marked ← all false, edgeTo ← all -1 //@bfs.marked
    queue ← all vertices on top that have no mate //@bfs.start
    while queue is not empty: //@bfs.while
        v ← take the first one from queue //@bfs.take
        for each neighbor w of v: //@bfs.for
            if isResidualGraphEdge(v, w) and w is not marked: //@bfs.ok
                edgeTo[w] ← v, and mark w //@bfs.set
                if w has no mate: return true //@bfs.found
                add w to queue //@bfs.add
    return false //@bfs.false

isResidualGraphEdge(v, w): //@res
    if v is on top: return whether v-w is not in the matching //@res.down
    otherwise: return whether v-w is in the matching //@res.up
`;
const help = {
  'bm': 'Pairs up as many vertices as possible, using only edges of the graph.',
  'bm.two': '`BipartiteX` gives every vertex one of two colors. This page draws one color on top and the other at the bottom.',
  'bm.if': 'Some edge joins two vertices of the same color.',
  'bm.throw': 'The algorithm works only for bipartite graphs.',
  'bm.V': 'The number of vertices.',
  'mate': '`mate[v]` is the vertex that `v` is matched with.',
  'mate.for': 'Set up every vertex.',
  'mate.none': '−1 means that `v` has no partner.',
  'while': 'An augmenting path begins and ends at vertices without a partner, and every second edge on it is in the matching.',
  't': 'Look for the end of the path.',
  't.for': 'Go through the vertices,',
  't.if': 'and find the one without a partner that the search has reached.',
  't.set': 'The path ends here.',
  't.break': 'There is only one such vertex, because the search stops as soon as it finds one.',
  'flip.for': 'Go back along the path, two edges at a time.',
  'flip.w': 'The edge from `w` to `v` was not in the matching.',
  'flip.v': 'Now `v` is matched with `w`,',
  'flip.set': 'and `w` with `v`. This replaces the partner that `w` had before.',
  'size': 'The path has one more edge outside the matching than in it, so the matching grows by one.',
  'cover': 'A set of vertices that touches every edge.',
  'cover.for': 'It can be read off from the last search.',
  'cover.top': 'On top, take the vertices that the search did not reach.',
  'cover.bot': 'At the bottom, take the ones that it did reach.',
  'end': 'No path is left, so the matching is as large as possible.',
  'bfs': 'Looks for an augmenting path. If there is one, `edgeTo[]` holds it.',
  'bfs.marked': '`marked[v]` says whether the search has reached `v`.',
  'bfs.edge': '`edgeTo[v]` is the vertex from which `v` was reached.',
  'bfs.each': 'Set up every vertex.',
  'bfs.none': '−1 means that `v` has not been reached, or that the search started there.',
  'bfs.queue': 'Vertices that have been reached but not looked at yet.',
  'bfs.from': 'Start at several vertices at once:',
  'bfs.if': 'all the ones on top that have no partner.',
  'bfs.start': 'Any of them could be the start of the path.',
  'bfs.mark0': 'It counts as reached.',
  'bfs.while': 'Go on until nothing is waiting.',
  'bfs.take': 'The vertex that has been waiting the longest.',
  'bfs.for': 'Go through the adjacency list of `v`.',
  'bfs.ok': 'Going down, the edge must not be in the matching. Going up, it has to be. That way, the edges take turns.',
  'bfs.set': 'Remember how the search got to `w`.',
  'bfs.mark': '`w` has been reached.',
  'bfs.found': '`w` has no partner, so the path is complete.',
  'bfs.add': '`w` has a partner, so the search goes on from there.',
  'bfs.false': 'No vertex without a partner can be reached.',
  'res': 'Tells whether the search can go from `v` to `w`.',
  'res.down': 'From the top, only edges outside the matching.',
  'res.up': 'From the bottom, only the edge in the matching.',
  'res.no': 'Any other edge would break the pattern.',
};

// The coloring that BipartiteX gives, or null. true is on top.
function sides({ V, E }) {
  const adj = adjacency({ V, E, directed: false }), color = Array(V).fill(null);
  for (let s = 0; s < V; s++) {
    if (color[s] !== null) continue;
    color[s] = false;
    const queue = [s];
    for (const v of queue) for (const i of adj[v]) {
      const w = E[i].v === v ? E[i].w : E[i].v;
      if (color[w] === null) { color[w] = !color[v]; queue.push(w); } else if (color[w] === color[v]) return null;
    }
  }
  return color;
}

function run(graph, t) {
  const { V, E } = graph, color = sides(graph), adj = adjacency(graph), all = [...Array(V).keys()], other = (i, v) => E[i].v === v ? E[i].w : E[i].v;
  const mate = Array(V).fill(-1), top = v => color[v];
  let edgeTo = Array(V).fill(-1), marked = new Set(), queue = [], size = 0, phase = '', cur = null, now = null, path = [], cover = null;
  const joins = (i, a, b) => E[i].v === a && E[i].w === b || E[i].v === b && E[i].w === a;
  t.snapshot = (m = {}) => ({
    graph, phase, mate: [...mate], size, cover: cover && [...cover],
    cls: all.map(v => cover ? cover.has(v) ? 'ex' : mate[v] >= 0 ? 'done' : '' : v === cur ? 'ex' : (mate[v] >= 0 ? 'done' : '') + (m.cmp?.includes(v) || marked.has(v) ? ' cmp' : '')),
    ecls: E.map((e, i) => i === now || path.some((v, k) => k && joins(i, v, path[k - 1])) ? 'hot' : mate[e.v] === e.w ? 'tree' : edgeTo[e.v] === e.w || edgeTo[e.w] === e.v ? 'best' : ''),
    strips: [{ name: 'queue', items: queue.map(v => ({ label: v })) }, { name: 'path', items: path.map(v => ({ label: v, cls: 'ex' })) }],
    table: { cols: all, rows: [row('mate[]', [...mate], m.mc, v => mate[v] < 0), row('edgeTo[]', [...edgeTo], m.ec, v => edgeTo[v] < 0), row('marked[]', all.map(v => marked.has(v)))] },
  });
  t.stack.push({ fn: 'BipartiteMatching', vars: {} });
  if (!color) {
    phase = 'Error';
    t.step('bm.throw', 'This graph is not bipartite: its vertices can\'t be split into two sides with all the edges between them. The real code throws an exception here.');
    return;
  }
  t.step('bm.two', 'Split the vertices into two sides, so that every edge goes from one side to the other.');
  t.step('mate.none', 'Nobody has a partner yet.');

  const search = () => {
    marked = new Set();
    edgeTo = Array(V).fill(-1);
    queue = all.filter(v => top(v) && mate[v] < 0);
    queue.forEach(v => marked.add(v));
    t.step('bfs.start', queue.length ? `Start at every vertex on top that has no partner: ${queue.join(', ')}.` : 'Every vertex on top has a partner, so there is nowhere to start.');
    while (queue.length) {
      const v = cur = queue.shift();
      t.set({ v });
      t.step('bfs.take', `Take ${v} off the queue.${adj[v].length ? top(v) ? ' It is on top, so look for edges that are not in the matching.' : ` It is at the bottom, so only the edge to its partner, ${mate[v]}, counts.` : ' It has no edges.'}`);
      for (const i of adj[v]) {
        const w = other(i, v), ok = top(v) ? mate[v] !== w : mate[v] === w;
        now = i;
        t.set({ w });
        t.call('bfs.ok', { helper: 'isResidualGraphEdge', fn: 'isResidualGraphEdge', vars: { v, w }, enter: `Can the search go from ${v} to ${w}?`, marks: { cmp: [w] } }, () =>
          t.step(ok ? top(v) ? 'res.down' : 'res.up' : top(v) ? 'res.down' : 'res.up', `${v} is ${top(v) ? 'on top' : 'at the bottom'}, and ${v}-${w} is ${mate[v] === w ? '' : 'not '}in the matching, so ${ok ? 'yes' : 'no'}.`, { cmp: [w] }));
        if (!ok) { t.step('bfs.ok', top(v) ? `${v}-${w} is in the matching, so it can't be used from the top.` : `${v}-${w} is not in the matching, so it can't be used from the bottom.`, { cmp: [w] }); continue; }
        if (marked.has(w)) { t.step('bfs.ok', `${w} has already been reached.`, { cmp: [w] }); continue; }
        edgeTo[w] = v;
        marked.add(w);
        if (mate[w] < 0) {
          t.step('bfs.found', `${w} has no partner, so this is the end of an augmenting path.`, { cmp: [w], ec: [w] });
          now = cur = null;
          queue = [];
          return true;
        }
        queue.push(w);
        t.step('bfs.add', top(v) ? `${w} can be reached, but it already has a partner, ${mate[w]}. Go on from ${w} later.` : `${w} is the partner of ${v}. Maybe ${w} can find another one, so go on from there later.`, { cmp: [w], ec: [w] });
      }
      now = null;
    }
    cur = null;
    t.step('bfs.false', 'The queue is empty, and no vertex without a partner was reached.');
    return false;
  };

  for (let r = 1; ; r++) {
    phase = `Search ${r}`;
    const found = t.call('while', {
      helper: 'hasAugmentingPath', fn: 'hasAugmentingPath', enter: 'Look for a way to match one more pair.', always: true,
      after: yes => {
        if (yes) for (let v = all.find(v => mate[v] < 0 && edgeTo[v] >= 0); v >= 0; v = edgeTo[v]) path.unshift(v);
        return [yes ? path.length === 2 ? `There is a path: ${path.join('-')}. It is a single edge between two vertices without a partner.` : `There is an augmenting path: ${path.join('-')}. Every second edge on it is in the matching.` : 'There is no augmenting path, so the matching can\'t get any larger.', {}];
      },
    }, search);
    if (!found) break;
    phase = `Path ${r}`;
    const end = path.at(-1);
    t.set({ t: end });
    t.step('t.set', `The path ends at ${end}, the vertex without a partner that was reached.`, { cmp: [end] });
    for (let v = end; v !== -1; v = edgeTo[edgeTo[v]]) {
      const w = edgeTo[v], before = mate[w];
      mate[v] = w;
      mate[w] = v;
      t.set({ v, w });
      t.step('flip.set', `Match ${v} with ${w}.${before >= 0 ? ` ${w} leaves its old partner, ${before}, who is next.` : ''}`, { mc: [v, w] });
    }
    size++;
    path = [];
    marked = new Set();
    edgeTo = Array(V).fill(-1);
    t.set({ t: undefined, v: undefined, w: undefined, cardinality: size });
    t.step('size', `The matching has ${size} ${size === 1 ? 'edge' : 'edges'} now.`);
  }
  const reached = marked;
  cover = new Set(all.filter(v => top(v) !== reached.has(v)));
  phase = 'Vertex cover';
  t.step('cover.bot', `Take the vertices on top that were not reached, and the ones at the bottom that were: ${[...cover].join(', ')}. Every edge touches one of them.`);
  phase = 'Finished';
  t.step('end', size === 1 ? 'The largest matching has 1 edge. The orange vertex touches every edge, and it can be in only one pair. So no matching can be larger.' : `The largest matching has ${size} edges. The ${size} orange vertices touch every edge, and each can be in only one pair. So no matching can be larger.`);
}

function parse(text) {
  const g = parseGraph(text, { weighted: false, directed: false }), color = sides(g);
  if (!color) return g;
  const rows = [true, false].map(c => color.flatMap((x, v) => x === c ? [v] : []));
  return { ...g, pos: color.map((c, v) => { const r = rows[c ? 0 : 1]; return [(r.indexOf(v) + .5) / r.length, c ? 0 : 1]; }) };
}

const view = graphView(), strip = stripView(), table = tableView();
export default {
  title: 'Bipartite matching',
  source: 'https://algs4.cs.princeton.edu/65reductions/BipartiteMatching.java.html',
  section: 'https://algs4.cs.princeton.edu/65reductions/',
  file: '65reductions/BipartiteMatching.java',
  java, pseudo, help, run, parse,
  helpers: { hasAugmentingPath: true, isResidualGraphEdge: false },
  views: { Both: [view, strip, table], Graph: [view, strip], Arrays: [strip, table] },
  legend: [['', 'no partner'], ['done', 'has a partner'], ['cmp', 'reached'], ['ex', 'current, or in the cover'], ['dash', 'reached along this edge']],
  input: { label: 'Edges: two vertices', hint: 'One edge per line. Up to 13 vertices, numbered from 0, and 30 edges. Put the number of vertices at the top if some of them have no edges.', rows: 8 },
  demos: [
    { name: 'Partners that have to change', text: '10\n12\n0 5\n0 6\n1 5\n1 7\n2 6\n2 8\n3 7\n3 8\n3 9\n4 5\n4 6\n1 6' },
    { name: 'One long path', text: '8\n7\n0 4\n0 5\n1 5\n1 6\n2 6\n2 7\n3 7' },
    { name: 'Not everyone gets a partner', text: '9\n8\n0 5\n1 5\n2 5\n2 6\n3 6\n4 6\n4 7\n4 8' },
    { name: 'A star', text: '6\n5\n0 1\n0 2\n0 3\n0 4\n0 5' },
    { name: 'Not bipartite', text: '5\n5\n0 1\n1 2\n2 3\n3 4\n4 0' },
    { name: 'Random graph', text: () => randomBipartite(6, 6, 13) },
  ],
  notes: {
    title: 'Maximum bipartite matching',
    about: 'Pairs up as many vertices as possible from two groups, such as people and jobs, using only the edges of the graph. Each vertex can be in only one pair.',
    facts: [
      ['Time', 'O((E + V) V). Each search takes O(E + V), and each one but the last adds a pair.'],
      ['Extra memory', 'O(V).'],
    ],
    watch: [
      'Pairing up whoever is free is not enough. Sometimes a vertex has to give up its partner for another one, so that one more pair fits.',
      'Along an augmenting path, every second edge is in the matching. Swapping the two kinds adds one pair, and nobody on the path loses out.',
      'The last search also gives a set of vertices that touches every edge. It has as many vertices as the matching has edges, which proves that both are the best possible.',
      'This is a maximum flow problem in disguise, with a capacity of 1 on every edge. Going up along a matched edge is like taking flow back.',
    ],
  },
};
