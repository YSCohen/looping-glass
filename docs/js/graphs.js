// Graphs typed in the algs4 file format: V, E, then one edge per line.
export function parseGraph(text, { maxV = 13, maxE = 30, weighted = true, directed = true } = {}) {
  const size = weighted ? 3 : 2, arrow = directed ? '→' : '-', example = weighted ? '0 1 2.5' : '0 1';
  const E = [];
  let V = 0, singles = 0;
  for (const raw of text.split('\n')) {
    const q = raw.trim().split(/[\s,]+/).filter(Boolean);
    if (!q.length) continue;
    if (q.length === 1 && /^\d+$/.test(q[0]) && !E.length && singles < 2) { if (!singles++) V = +q[0]; continue; }
    if (q.length !== size || !/^\d+$/.test(q[0]) || !/^\d+$/.test(q[1]) || weighted && !/^-?\d*\.?\d+$/.test(q[2]))
      throw Error(`Can't read the line "${raw.trim()}". Write an edge like this: ${example}`);
    const [v, w, weight = null] = q.map(Number);
    if (v === w) throw Error(`${v}${arrow}${w} is a self-loop, which this page can't draw.`);
    if (E.some(e => e.v === v && e.w === w || !directed && e.v === w && e.w === v)) throw Error(`${v}${arrow}${w} is listed twice.`);
    E.push({ v, w, weight });
  }
  if (!E.length) throw Error(`Enter at least one edge, such as: ${example}`);
  const most = Math.max(...E.flatMap(e => [e.v, e.w]));
  if (singles && most >= V) throw Error(`Vertex ${most} is too big. With ${V} vertices, they are numbered 0 to ${V - 1}.`);
  V ||= most + 1;
  if (V > maxV) throw Error(`Use at most ${maxV} vertices, numbered from 0, so that the picture stays readable.`);
  if (E.length > maxE) throw Error(`Use at most ${maxE} edges, so that the picture stays readable.`);
  return { V, E, directed, weighted, pos: layouts.get(shape(V, E)) ?? circle(V) };
}

// Each vertex's edges, newest first, which is the order that algs4's Bag gives.
// In an undirected graph, an edge is in the lists of both of its ends.
export function adjacency({ V, E, directed }) {
  const adj = Array.from({ length: V }, () => []);
  E.forEach((e, i) => {
    adj[e.v].unshift(i);
    if (!directed) adj[e.w].unshift(i);
  });
  return adj;
}

export const sources = g => Array.from({ length: g.V }, (_, v) => [v, String(v)]);

// Weights as text, all with the same number of decimals.
export function formatter(E) {
  const places = Math.min(4, Math.max(...E.map(e => (String(e.weight).split('.')[1] ?? '').length)));
  return x => x === Infinity ? '∞' : x === -Infinity ? '−∞' : x.toFixed(places).replace('-', '−');
}

// A connected random graph, as text. `dag` makes every edge go from a smaller to a larger number.
export function randomGraph({ V = 9, extra = 5, weighted = false, dag = false } = {}) {
  const int = n => Math.floor(Math.random() * n), seen = new Set(), lines = [];
  const add = (v, w) => {
    if (dag && v > w) [v, w] = [w, v];
    if (v === w || seen.has(v + ' ' + w) || seen.has(w + ' ' + v)) return;
    seen.add(v + ' ' + w);
    lines.push(`${v} ${w}${weighted ? ' ' + (1 + int(30)) : ''}`);
  };
  for (let v = 1; v < V; v++) if (int(2)) add(int(v), v); else add(v, int(v));
  for (let i = 0; i < extra; i++) add(int(V), int(V));
  return `${V}\n${lines.length}\n${lines.sort(() => Math.random() - .5).join('\n')}`;
}

// A random graph whose edges all go between the first p vertices and the other q, as text.
export function randomBipartite(p, q, edges) {
  const int = n => Math.floor(Math.random() * n), lines = new Set();
  while (lines.size < Math.min(edges, p * q)) lines.add(`${int(p)} ${p + int(q)}`);
  return `${p + q}\n${lines.size}\n${[...lines].join('\n')}`;
}

// Hand-placed drawings, found by their edges so that changing a weight keeps the drawing.
const layouts = new Map();
const shape = (V, E) => V + ':' + E.map(e => e.v + '>' + e.w).sort().join();
export function drawn(text, pos) {
  const { V, E } = parseGraph(text, { weighted: text.trim().split('\n').at(-1).trim().split(/\s+/).length === 3 });
  layouts.set(shape(V, E), pos);
  return text;
}
const circle = V => Array.from({ length: V }, (_, v) => {
  const a = 2 * Math.PI * v / V - Math.PI;
  return [.5 + .5 * Math.cos(a), .5 + .5 * Math.sin(a)];
});

const tinyEW = [[.28, .82], [.55, .02], [.62, .66], [.95, .26], [.03, .5], [.2, .1], [.88, 1], [.48, .36]];
export const tinyEWD = drawn(`8
15
4 5 0.35
5 4 0.35
4 7 0.37
5 7 0.28
7 5 0.28
5 1 0.32
0 4 0.38
0 2 0.26
7 3 0.39
1 3 0.29
2 7 0.34
6 2 0.40
3 6 0.52
6 0 0.58
6 4 0.93`, tinyEW);

const tinyD = [[.24, .1], [.42, 0], [.24, .85], [.02, .6], [.42, .5], [0, .05], [.58, .12], [.78, .3], [.97, .02], [.66, .6], [.97, .55], [.58, 1], [.9, 1]];
export const tinyG = drawn(`13
13
0 5
4 3
0 1
9 12
6 4
5 4
0 2
11 12
9 10
0 6
7 8
9 11
5 3`, [[.08, .05], [.17, .42], [.33, .38], [.3, .72], [.5, .95], [.02, .95], [.5, .05], [.66, .05], [.97, .05], [.68, .4], [.97, .4], [.68, .95], [.97, .95]]);
export const tinyCG = drawn(`6
8
0 5
2 4
2 3
1 2
0 1
3 4
3 5
0 2`, [[.1, .05], [.45, .32], [.85, .05], [.6, .62], [.95, .95], [.1, .95]]);
export const tinyDG = drawn(`13
22
4 2
2 3
3 2
6 0
0 1
2 0
11 12
12 9
9 10
9 11
7 9
10 12
11 4
4 3
3 5
6 8
8 6
5 4
0 5
6 4
6 9
7 6`, tinyD);
export const tinyDAG = drawn(`13
15
2 3
0 6
0 1
2 0
11 12
9 12
9 10
9 11
3 5
8 7
5 4
0 5
6 4
6 9
7 6`, tinyD);
export const tinyEWG = drawn(`8
16
4 5 0.35
4 7 0.37
5 7 0.28
0 7 0.16
1 5 0.32
0 4 0.38
2 3 0.17
1 7 0.19
0 2 0.26
1 2 0.36
1 3 0.29
2 7 0.34
6 2 0.40
3 6 0.52
6 0 0.58
6 4 0.93`, tinyEW);
export const tinyEWDAG = drawn(`8
13
5 4 0.35
4 7 0.37
5 7 0.28
5 1 0.32
4 0 0.38
0 2 0.26
3 7 0.39
1 3 0.29
7 2 0.34
6 2 0.40
3 6 0.52
6 0 0.58
6 4 0.93`, tinyEW);

// A negative edge that Dijkstra's algorithm gets wrong and the topological order gets right.
export const negativeEdge = drawn(`4
4
0 1 2
0 2 4
2 1 -3
1 3 1`, [[.1, .5], [.5, 0], [.5, 1], [.9, .2]]);
