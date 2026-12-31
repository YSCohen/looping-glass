import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { record, visible, listing, choices, pick } from '../docs/js/trace.js';
import { extend } from '../docs/js/actions.js';
import heapsort from '../docs/js/algorithms/heapsort.js';
import selection from '../docs/js/algorithms/selection.js';
import insertion from '../docs/js/algorithms/insertion.js';
import shellsort from '../docs/js/algorithms/shellsort.js';
import mergesort from '../docs/js/algorithms/mergesort.js';
import quicksort from '../docs/js/algorithms/quicksort.js';
import quick3way from '../docs/js/algorithms/quick3way.js';
import quickselect from '../docs/js/algorithms/quickselect.js';
import quickFind from '../docs/js/algorithms/quick-find.js';
import quickUnion from '../docs/js/algorithms/quick-union.js';
import countingSort from '../docs/js/algorithms/counting-sort.js';
import bucketSort from '../docs/js/algorithms/bucket-sort.js';
import radixSort from '../docs/js/algorithms/radix-sort.js';
import lsd from '../docs/js/algorithms/lsd.js';
import msd from '../docs/js/algorithms/msd.js';
import indexMinPQ from '../docs/js/algorithms/index-min-pq.js';
import linearProbing from '../docs/js/algorithms/linear-probing.js';
import weightedQuickUnion from '../docs/js/algorithms/weighted-quick-union.js';
import quick3string from '../docs/js/algorithms/quick3string.js';
import dfs from '../docs/js/algorithms/dfs.js';
import bfs from '../docs/js/algorithms/bfs.js';
import connectedComponents from '../docs/js/algorithms/connected-components.js';
import directedCycle from '../docs/js/algorithms/directed-cycle.js';
import topological from '../docs/js/algorithms/topological.js';
import kruskal from '../docs/js/algorithms/kruskal.js';
import lazyPrim from '../docs/js/algorithms/lazy-prim.js';
import prim from '../docs/js/algorithms/prim.js';
import acyclicSP from '../docs/js/algorithms/acyclic-sp.js';
import dijkstra from '../docs/js/algorithms/dijkstra.js';
import heapPQ from '../docs/js/algorithms/heap-pq.js';
import bst from '../docs/js/algorithms/bst.js';
import bstOrdered from '../docs/js/algorithms/bst-ordered.js';
import redBlack from '../docs/js/algorithms/red-black.js';
import linkedList, { replay as replayList } from '../docs/js/algorithms/linked-list.js';
import reverseList from '../docs/js/algorithms/reverse-list.js';
import swapNodes from '../docs/js/algorithms/swap-nodes.js';
import twoPointers from '../docs/js/algorithms/two-pointers.js';
import sortStack from '../docs/js/algorithms/sort-stack.js';
import bipartite from '../docs/js/algorithms/bipartite.js';
import eulerianCycle from '../docs/js/algorithms/eulerian-cycle.js';
import kosaraju from '../docs/js/algorithms/kosaraju.js';
import tarjan from '../docs/js/algorithms/tarjan.js';
import boruvka from '../docs/js/algorithms/boruvka.js';
import bellmanFord from '../docs/js/algorithms/bellman-ford.js';
import floydWarshall from '../docs/js/algorithms/floyd-warshall.js';
import fordFulkerson from '../docs/js/algorithms/ford-fulkerson.js';
import bipartiteMatching from '../docs/js/algorithms/bipartite-matching.js';
import americanFlag from '../docs/js/algorithms/american-flag.js';
import trie from '../docs/js/algorithms/trie.js';
import tst from '../docs/js/algorithms/tst.js';
import kmp from '../docs/js/algorithms/kmp.js';
import boyerMoore from '../docs/js/algorithms/boyer-moore.js';
import rabinKarp from '../docs/js/algorithms/rabin-karp.js';
import nfa from '../docs/js/algorithms/nfa.js';
import huffman from '../docs/js/algorithms/huffman.js';
import lzw from '../docs/js/algorithms/lzw.js';
import suffixArray from '../docs/js/algorithms/suffix-array.js';
import btree from '../docs/js/algorithms/btree.js';
import avl from '../docs/js/algorithms/avl.js';
import fenwick from '../docs/js/algorithms/fenwick.js';
import segmentTree from '../docs/js/algorithms/segment-tree.js';
import binomialHeap from '../docs/js/algorithms/binomial-heap.js';
import fibonacciHeap from '../docs/js/algorithms/fibonacci-heap.js';
import grahamScan from '../docs/js/algorithms/graham-scan.js';
import closestPair from '../docs/js/algorithms/closest-pair.js';
import { randomBipartite } from '../docs/js/graphs.js';

const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const int = n => Math.floor(Math.random() * n);
const words = (n, len = 1) => Array.from({ length: n }, () => Array.from({ length: 1 + int(len) }, () => String.fromCharCode(65 + int(6))).join('')).join(' ');

const numbers = (n, below) => Array.from({ length: n }, () => int(below)).join(' ');
const sorted = (input, state) => assert.deepEqual(state.a.map(x => x.k), [...input].sort(compare));

const stable = ({ a }) => a.forEach((x, i) => assert.ok(!i || a[i - 1].k !== x.k || a[i - 1].id < x.id, 'equal keys changed order'));

// Elements end up with the same root exactly when a flood fill connects them.
function connected({ n, pairs }, { parent }) {
  const label = Array.from({ length: n }, (_, i) => i);
  for (const [p, q] of pairs) { const from = label[p], to = label[q]; label.forEach((x, i) => { if (x === from) label[i] = to; }); }
  const root = i => parent[i] === i ? i : root(parent[i]);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) assert.equal(root(i) === root(j), label[i] === label[j]);
}

// Replays the operations on a plain Map.
function queued({ ops }, { out, a, n }) {
  const on = new Map(), taken = [...out];
  for (const { op, i, key } of ops) {
    if (op !== 'delMin') { if (op === 'delete') on.delete(i); else on.set(i, key); continue; }
    const x = taken.shift();
    assert.equal(x.key, [...on.values()].sort(compare)[0]);
    assert.equal(x.key, on.get(x.i));
    on.delete(x.i);
  }
  assert.equal(n, on.size);
  a.forEach((x, k) => { assert.equal(x.k, on.get(x.id)); if (k) assert.ok(compare(a[(k + 1 >> 1) - 1].k, x.k) <= 0, 'heap order'); });
}
function randomQueue() {
  const on = new Set(), lines = [], letter = () => String.fromCharCode(65 + int(8));
  for (let q = 0; q < 1 + int(30); q++) {
    const i = int(15);
    if (!on.has(i)) { on.add(i); lines.push(`insert ${i} ${letter()}`); }
    else if (int(2)) lines.push(`changeKey ${i} ${letter()}`);
    else { on.delete(i); lines.push(`delete ${i}`); }
  }
  for (let q = int(on.size + 1); q > 0; q--) lines.push('delMin');
  return lines.join('\n');
}
function hashed(ops, { a, vals, m, n, result }, { fixed }) {
  const map = new Map(), got = [];
  for (const { op, key, val } of ops) if (op === 'put') map.set(key, val); else if (op === 'get') got.push(map.get(key) ?? null); else map.delete(key);
  assert.deepEqual(result, got);
  assert.equal(n, map.size);
  assert.deepEqual(a.flatMap(x => x ? [x.k] : []).sort(), [...map.keys()].sort());
  a.forEach((x, i) => { if (x) assert.equal(vals.a[i].k, map.get(x.k)); });
  assert.ok(fixed ? m === 16 : 2 * n <= m);
}
const randomTable = () => Array.from({ length: 1 + int(40) }, () => { const k = String.fromCharCode(65 + int(15)); return [`put ${k} ${int(100)}`, `get ${k}`, `delete ${k}`][Math.max(0, int(4) - 1)]; }).join('\n');

function shortest({ V, E }, { dist }, { s }) { // Bellman-Ford
  const d = Array(V).fill(Infinity);
  d[s] = 0;
  for (let i = 0; i < V; i++) for (const { v, w, weight } of E) d[w] = Math.min(d[w], d[v] + weight);
  d.forEach((x, v) => assert.ok(x === dist[v] || Math.abs(x - dist[v]) < 1e-9, `distTo[${v}] is ${dist[v]}, not ${x}`));
}

// Fewest edges from s to each vertex.
function hops({ V, E }, s, directed) {
  const d = Array(V).fill(Infinity);
  d[s] = 0;
  for (let i = 0; i < V; i++) for (const { v, w } of E) { d[w] = Math.min(d[w], d[v] + 1); if (!directed) d[v] = Math.min(d[v], d[w] + 1); }
  return d;
}
// The total has to match the best forest found by trying edges in order of weight.
function spanning({ V, E }, { mst, weight }) {
  const forest = edges => {
    const set = Array.from({ length: V }, (_, v) => v), used = [];
    for (const e of edges) if (set[e.v] !== set[e.w]) { const from = set[e.v], to = set[e.w]; set.forEach((x, i) => { if (x === from) set[i] = to; }); used.push(e); }
    return used;
  };
  const best = forest([...E].sort((a, b) => a.weight - b.weight));
  assert.equal(mst.length, best.length);
  assert.equal(forest(mst.map(i => E[i])).length, mst.length, 'has a cycle');
  assert.ok(Math.abs(weight - best.reduce((s, e) => s + e.weight, 0)) < 1e-9);
}
const cyclic = g => g.E.some(e => hops(g, e.w, true)[e.v] < Infinity);
function plainGraph(both = true, weighted = false) {
  const V = 2 + int(8), seen = new Set(), lines = [];
  for (let i = 0; i < 1 + int(12); i++) {
    const v = int(V), w = (v + 1 + int(V - 1)) % V;
    if (!seen.has(v + ' ' + w) && (both || !seen.has(w + ' ' + v))) lines.push(`${v} ${w}${weighted ? ' ' + (int(20) - 5) : ''}`);
    seen.add(v + ' ' + w);
  }
  return [V, lines.length, ...lines].join('\n');
}
const badGraphs = ['', '5', '0 1 2', '0 x', '0 0', '0 1\n0 1', '2\n1\n0 5', '0 40'];

function randomGraph() {
  const V = 2 + int(8), seen = new Set(), lines = [];
  for (let i = 0; i < 1 + int(20); i++) {
    const v = int(V), w = (v + 1 + int(V - 1)) % V;
    if (!seen.has(v + '>' + w)) lines.push(`${v} ${w} ${int(20)}`);
    seen.add(v + '>' + w);
  }
  return [V, lines.length, ...lines].join('\n');
}
const randomUnions = () => { const n = 2 + int(15); return [n, ...Array.from({ length: 1 + int(20) }, () => `${int(n)} ${int(n)}`)].join('\n'); };

// Replays pushes and pops on a plain list. `take` removes the next item.
const replay = (ops, take) => { const on = [], out = []; for (const { item } of ops) if (item === undefined) out.push(take(on)); else on.push(item); return { on, out }; };
const inOut = max => () => { const out = []; for (let n = 0, i = 0; i < 1 + int(40); i++) if (n && int(5) < 2) { out.push('-'); n--; } else if (n < max) { out.push(int(100)); n++; } return out.join(' ') || '1'; };
const badInOut = ['', '-', 'a - -', 'toolong', Array(20).fill('a').join(' '), 'a - '.repeat(60)];

// The keys of a drawn tree, checked for order, sizes and links.
function drawn({ items, links }) {
  const at = new Map(items.map(x => [x.id, x])), kid = (x, side) => at.get(links.find(l => l.a === x.id && l.side === side)?.b);
  const walk = x => x ? [...walk(kid(x, 'left')), x, ...walk(kid(x, 'right'))] : [];
  const order = walk(items.find(x => x.row === 0));
  assert.equal(order.length, items.length);
  order.forEach((x, i) => { assert.equal(x.col, i); assert.equal(x.size, walk(x).length); if (i) assert.ok(order[i - 1].k < x.k, 'keys out of order'); });
  return order;
}
// Checks the rules of a left-leaning red-black tree and returns its keys and values.
function redBlackRules(root) {
  const out = [];
  const walk = x => { // returns [black height, size]
    if (!x) return [0, 0];
    assert.ok(!x.right?.red, 'red link leans right');
    assert.ok(!(x.red && x.left?.red), 'two red links in a row');
    const [a, n] = walk(x.left);
    out.push([x.k, x.val]);
    const [b, m] = walk(x.right);
    assert.equal(a, b, 'black height');
    assert.equal(x.size, n + m + 1);
    return [a + !x.red, x.size];
  };
  assert.ok(!root?.red, 'red root');
  walk(root);
  out.forEach((x, i) => assert.ok(!i || out[i - 1][0] < x[0], 'keys out of order'));
  return out;
}
const letters = (n, of = 16) => Array.from({ length: n }, () => String.fromCharCode(65 + int(of)));
const started = start => new Map(start.map((k, i) => [k, i]));
function ordered({ start, ops }, { results }) {
  const keys = [...new Set(start)].sort(compare), last = xs => xs.at(-1) ?? 'error';
  assert.deepEqual(results, ops.map(({ op, args: [x, y] }) => ({
    floor: () => last(keys.filter(k => k <= x)), ceiling: () => keys.find(k => k >= x) ?? 'error', select: () => keys[x] ?? 'error',
    rank: () => keys.filter(k => k < x).length, keys: () => keys.filter(k => k >= x && k <= y).join(' '),
  })[op]()));
}

// Items of a drawn list, following the links from the variable `from`.
function follow({ nodes, ptr }, from = 'first') {
  const at = new Map(nodes.map(x => [x.id, x])), out = [];
  for (let id = ptr[from]; id !== null; id = at.get(id).next) { assert.ok(at.has(id) && out.length < nodes.length, 'broken list'); out.push(at.get(id).k); }
  assert.equal(out.length, nodes.length);
  return out;
}
const items = max => () => numbers(1 + int(max), 100);

const joined = ({ E }, a, b) => E.some(e => e.v === a && e.w === b || e.v === b && e.w === a);
const reach = (g, s) => hops(g, s, true).map(d => d < Infinity);
function strong(g, { id, count }) {
  const from = id.map((_, v) => reach(g, v));
  id.forEach((c, v) => id.forEach((d, w) => assert.equal(c === d, from[v][w] && from[w][v], `${v} and ${w}`)));
  assert.equal(new Set(id).size, count);
}
// Shortest paths from s by trying every edge V times, or null if there is a negative cycle.
function brute({ V, E }, s) {
  const d = Array(V).fill(Infinity);
  d[s] = 0;
  for (let i = 0; i < V; i++) for (const { v, w, weight } of E) d[w] = Math.min(d[w], d[v] + weight);
  return E.some(e => d[e.w] > d[e.v] + e.weight + 1e-9) ? null : d;
}
const close = (a, b) => assert.ok(a === b || Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const euler = ({ V, E }) => { // is there an Eulerian cycle?
  const ends = E.flatMap(e => [e.v, e.w]), d = hops({ V, E }, E[0].v, false);
  return ends.every(v => ends.filter(w => w === v).length % 2 === 0 && d[v] < Infinity);
};
// The most pairs, trying every choice.
const pairs = (E, used = new Set()) => E.reduce((best, e, i) => used.has(e.v) || used.has(e.w) ? best : Math.max(best, 1 + pairs(E.slice(i + 1), new Set([...used, e.v, e.w]))), 0);
const badWeighted = ['', '5', '0 1', '0 1 x', '0 0 1', '0 1 1\n0 1 2', '2\n1\n0 5 1', '0 40 1'];

// Replays the operations on a plain Map, and spells out the keys of the drawn trie.
function spelled({ start, ops }, { results, trie: { items, links } }) {
  const map = new Map(start.map((k, i) => [k, String(i)])), got = [], ternary = items.length && items[0].label !== '';
  const keys = p => [...map.keys()].filter(k => p(k)).sort(compare);
  for (const { op, args: [k, v] } of ops) {
    if (op === 'put') map.set(k, v);
    else if (op === 'delete') map.delete(k);
    else got.push(op === 'get' ? map.get(k) ?? 'null' : op === 'keysWithPrefix' ? keys(x => x.startsWith(k)).join(' ') || 'none' : keys(x => k.startsWith(x)).at(-1) ?? 'null');
  }
  assert.deepEqual(results, got);
  const at = new Map(items.map(x => [x.id, x])), found = [];
  const walk = (x, before) => {
    const below = links.filter(l => l.a === x.id), word = before + x.label;
    if (x.sub) found.push([word, x.sub]);
    assert.ok(x.sub || below.length || items.length === 1, 'a node that nothing needs');
    for (const l of below) walk(at.get(l.b), !ternary || at.get(l.b).col === x.col && !/red|blue/.test(l.cls) ? word : before);
  };
  if (items.length) walk(items.find(x => x.row === 0), '');
  assert.deepEqual(found.sort(), [...map].sort());
}
const some = (n, of) => Array.from({ length: n }, () => of[int(of.length)]).join('');
const randomTrie = remove => () => {
  const w = () => some(1 + int(4), 'abc'), words = Array.from({ length: 8 }, w), one = () => words[int(8)];
  return [`trie ${words.slice(0, int(6)).join(' ')}`, ...Array.from({ length: 1 + int(8) }, () => [`put ${one()} ${int(99)}`, `get ${one()}`, `keysWithPrefix ${some(1 + int(2), 'abc')}`, `longestPrefixOf ${one()}${w()}`, `${remove ? 'delete' : 'get'} ${one()}`, `put ${one()} ${int(99)}`][int(6)])].join('\n');
};
const badTries = ['', 'trie a b', 'add a 1', 'put a', 'get', 'get a b', 'put a 1\ntrie b', 'put waytoolong 1', 'put a 12345', 'put ñ 1', 'trie a b c d e f g h i j k\nget a', 'get a\n'.repeat(41)];
const located = ({ txt, pat }, s) => assert.equal(s.answer, txt.includes(pat) ? txt.indexOf(pat) : txt.length);
const badSearch = ['', 'abc', '\nabc', 'a\nb\nc', `${'a'.repeat(41)}\na`, `a\n${'a'.repeat(11)}`, 'a\nabcdefgh', 'añb\na'];
const badText = ['', 'añb', 'a'.repeat(31), 'abcdefghijk'];
// The fewest bits that any code of this kind needs: the sum of all the joined frequencies.
const fewest = text => { const f = [...new Set(text)].map(c => text.split(c).length - 1); let sum = 0; while (f.length > 1) { f.sort((a, b) => a - b); const x = f.shift() + f.shift(); sum += x; f.push(x); } return sum; };
const randomRegexp = () => {
  const make = d => { const r = int(d ? 6 : 2), x = () => make(d - 1); return r < 2 ? 'ABC.'[int(4)] : r === 2 ? x() + x() : r === 3 ? `(${x()}|${x()})` : r === 4 ? `(${x()})*` : `${'AB'[int(2)]}*${x()}`; };
  let re;
  do re = make(3); while (re.length > 16);
  return re;
};

// A small range makes equal points, and several on one line, likely.
const somePoints = () => { const w = [2, 4, 8, 60][int(4)]; return Array.from({ length: 2 + int(15) }, () => `${int(w)} ${int(w)}`).join('\n'); };
const badPoints = ['', '1 2', '1 2\n3', '1 2\n3 x', '1 2\n3 4 5', '1 2\n5000 1', Array(17).fill('1 1').join('\n')];

const all = [
  { alg: americanFlag, check: sorted, random: () => words(2 + int(15), 4), bad: ['', 'A', 'waytoolongforthis B', words(17)] },
  { alg: trie, check: spelled, random: randomTrie(true), bad: badTries },
  { alg: tst, check: spelled, random: randomTrie(false), bad: [...badTries, 'trie a\ndelete a'] },
  ...[kmp, boyerMoore, rabinKarp].map(alg => ({ alg, check: located, random: () => `${some(1 + int(20), 'AB ')}\n${some(1 + int(5), 'AB ')}`, bad: badSearch })),
  { alg: nfa, check: ({ re, txt }, s) => assert.equal(s.answer, new RegExp(`^(?:${re})$`).test(txt)), random: () => `${randomRegexp()}\n${some(int(7), 'ABC')}`,
    bad: ['', '\nA', 'A+\nA', '(A\nA', 'A)\nA', 'A)(B\nA', '*A\nA', 'A**\nA', '(*A)\nA', 'A|*B\nA', 'A|B|C\nA', 'A\nA*', 'A\nB\nC', 'A'.repeat(17), `A\n${'A'.repeat(21)}`] },
  { alg: huffman, check: (text, s, { mode }) => {
    if (mode === 'expand') { assert.equal(s.output, text); return; }
    const codes = Object.entries(s.st);
    assert.equal(codes.length, new Set(text).size);
    for (const [a, x] of codes) for (const [b, y] of codes) assert.ok(a === b || !y.startsWith(x), `${x} is the start of ${y}`);
    assert.equal([...text].reduce((n, c) => n + s.st[c].length, 0), fewest(text));
  }, random: () => some(1 + int(20), 'AAABBCDE !'.slice(int(8))), bad: badText },
  { alg: lzw, check: (text, s, { mode }) => {
    if (mode === 'expand') { assert.equal(s.output, text); return; }
    const table = new Map(s.table.map(([k, c]) => [c, k])); // every codeword has to be in the table by now
    assert.equal(s.out.at(-1), 256);
    assert.equal(s.out.slice(0, -1).map(c => table.get(c) ?? String.fromCharCode(c)).join(''), text);
    s.table.forEach(([, c], i) => assert.equal(c, 257 + i));
  }, random: () => some(1 + int(30), 'AABC'.slice(int(4))), bad: badText },
  { alg: suffixArray, check: (text, s) => {
    assert.deepEqual(s.order.map(i => text.slice(i)), [...text].map((_, i) => text.slice(i)).sort(compare));
    let best = 0;
    for (let i = 0; i < text.length; i++) for (let j = i + 1; j <= text.length; j++) if (text.indexOf(text.slice(i, j), i + 1) > i) best = Math.max(best, j - i);
    assert.equal(s.best.length, best);
    assert.ok(!best || text.indexOf(s.best, text.indexOf(s.best) + 1) > 0);
  }, random: () => some(1 + int(16), 'ABC'.slice(int(3))), bad: ['', 'añb', 'a'.repeat(17)] },
  { alg: bipartite, check: (g, { color, cycle }) => {
    if (!cycle) { for (const e of g.E) assert.notEqual(color[e.v], color[e.w]); return; }
    assert.equal(cycle[0], cycle.at(-1));
    assert.equal(cycle.length % 2, 0);
    assert.equal(new Set(cycle).size, cycle.length - 1);
    for (let i = 1; i < cycle.length; i++) assert.ok(joined(g, cycle[i - 1], cycle[i]));
  }, random: () => int(2) ? randomBipartite(5, 5, 9) : plainGraph(false), bad: badGraphs },
  { alg: eulerianCycle, check: (g, { cycle }) => {
    assert.equal(!!cycle, euler(g));
    if (!cycle) return;
    assert.equal(cycle[0], cycle.at(-1));
    assert.equal(cycle.length, g.E.length + 1);
    assert.equal(new Set(cycle.slice(1).map((v, i) => { assert.ok(joined(g, v, cycle[i])); return [v, cycle[i]].sort().join('-'); })).size, g.E.length);
  }, random: () => int(2) ? pick(eulerianCycle.demos.at(-1).text) : plainGraph(false), bad: badGraphs },
  ...[kosaraju, tarjan].map(alg => ({ alg, check: strong, random: () => plainGraph(), bad: badGraphs })),
  { alg: boruvka, check: spanning, random: () => plainGraph(false, true), bad: [...badWeighted, '0 1 1\n1 0 2'] },
  { alg: bellmanFord, check: (g, s, o) => {
    const d = brute(g, o.s);
    assert.equal(!!s.cycle, !d);
    if (d) { d.forEach((x, v) => close(s.dist[v], x)); return; }
    assert.ok(s.cycle.reduce((a, i) => a + g.E[i].weight, 0) < 0);
    s.cycle.forEach((i, k) => assert.equal(g.E[i].w, g.E[s.cycle[(k + 1) % s.cycle.length]].v));
  }, random: () => plainGraph(true, true), bad: badWeighted },
  { alg: floydWarshall, check: (g, s) => {
    const d = Array.from({ length: g.V }, (_, v) => brute(g, v));
    assert.equal(s.negative, d.some(x => !x));
    if (!s.negative) d.forEach((r, v) => r.forEach((x, w) => close(s.dist[v][w], x)));
  }, random: () => { let g; do g = plainGraph(true, true); while (+g.split('\n')[0] > 8); return g; }, bad: [...badWeighted, '0 8 1'] },
  { alg: fordFulkerson, check: (g, s) => {
    const net = Array(g.V).fill(0);
    g.E.forEach((e, i) => { assert.ok(s.flow[i] >= 0 && s.flow[i] <= e.weight); net[e.v] -= s.flow[i]; net[e.w] += s.flow[i]; });
    net.forEach((x, v) => close(x, v === 0 ? -s.value : v === g.V - 1 ? s.value : 0));
    let least = Infinity; // over every cut
    for (let c = 0; c < 2 ** (g.V - 2); c++) { const inside = v => v === 0 || v < g.V - 1 && c >> (v - 1) & 1; least = Math.min(least, g.E.reduce((a, e) => a + (inside(e.v) && !inside(e.w) ? e.weight : 0), 0)); }
    close(s.value, least);
  }, random: () => plainGraph(true, true).replace(/-(\d+)$/gm, '$1'), bad: [...badWeighted, '0 1 -2', '0 10 1'] },
  { alg: bipartiteMatching, check: (g, s) => {
    if (s.phase === 'Error') { const c = record(bipartite, g).at(-1).state.cycle; assert.ok(c); return; }
    s.mate.forEach((w, v) => { if (w >= 0) { assert.equal(s.mate[w], v); assert.ok(joined(g, v, w)); } });
    assert.equal(s.mate.filter(w => w >= 0).length, 2 * s.size);
    assert.equal(s.size, pairs(g.E));
    assert.equal(s.cover.length, s.size);
    for (const e of g.E) assert.ok(s.cover.includes(e.v) || s.cover.includes(e.w));
  }, random: () => int(6) ? randomBipartite(2 + int(4), 2 + int(4), 1 + int(9)) : plainGraph(false), bad: badGraphs },
  { alg: linkedList, check: (input, s) => { const { l, out } = replayList(input); assert.deepEqual(follow(s.list), l); assert.deepEqual(s.results, out); }, random: () => {
    const lines = [`list ${letters(int(9), 6).join(' ')}`], [a, b] = [() => letters(1, 6), () => letters(1, 6)];
    let n = lines[0].split(' ').filter(Boolean).length - 1;
    for (let i = 0; i < 1 + int(8); i++) {
      const op = int(7);
      if (op < 3 && n < 10) { n++; lines.push([`addFirst ${a()}`, `addLast ${a()}`, `addAfter ${a()} ${b()}`][op]); }
      else if ((op === 3 || op === 4) && n > 0 && !lines.some(l => /^(addAfter|remove) /.test(l))) { n--; lines.push(['removeFirst', 'removeLast'][op - 3]); }
      else lines.push(`${int(2) ? 'remove' : 'contains'} ${a()}`);
    }
    return lines.join('\n');
  }, bad: ['', 'list A', 'add A', 'addFirst', 'addAfter A', 'removeFirst', 'list A\nremoveLast\nremoveLast', 'addFirst toolong', 'addFirst A\nlist B', 'list 1 2 3 4 5 6 7 8 9 10\naddLast 11'] },
  { alg: reverseList, check: (input, s) => { assert.deepEqual(follow(s.list), [...input].reverse()); assert.deepEqual(s.list.nodes.map(x => x.k), [...input].reverse()); }, random: items(10), bad: ['', 'toolong', numbers(11, 9)] },
  { alg: swapNodes, check: ({ items, x, y }, s) => assert.deepEqual(follow(s.list), items.map(k => k === x ? y : k === y ? x : k)), random: () => {
    const n = 2 + int(8), l = Array.from({ length: n }, (_, i) => i), i = int(n);
    return `${l.join(' ')}\n${i} ${(i + 1 + int(n - 1)) % n}`;
  }, bad: ['', 'A', 'A B', 'A B\nA', 'A B\nA A', 'A B\nA C', 'A A B\nA B', 'A B\nA B\nC'] },
  { alg: twoPointers, check: (input, s, { find }) => assert.equal(s.answer, input[find === 'middle' ? Math.floor((input.length - 1) / 2) : input.length - 1 - find] ?? null), random: items(10), bad: ['', 'toolong', numbers(11, 9)] },
  { alg: sortStack, check: sorted, random: () => numbers(2 + int(7), 30), bad: ['', '1', '1 a', '1 -2', numbers(9, 5)] },
  { alg: heapPQ, check: (ops, s, { min }) => {
    const { on, out } = replay(ops, l => { const x = l.sort(compare).at(min ? 0 : -1); l.splice(l.indexOf(x), 1); return x; });
    assert.deepEqual(s.out, out);
    assert.deepEqual(s.a.map(x => x.k).sort(compare), on.sort(compare));
    s.a.forEach((x, i) => { if (i) assert.ok(compare(s.a[(i + 1 >> 1) - 1].k, x.k) * (min ? 1 : -1) <= 0, 'heap order'); });
    assert.ok(s.n < s.length && (s.n === 0 || s.length <= 4 * s.n + 4));
  }, random: inOut(15), bad: badInOut },
  { alg: bst, check: ({ start, ops }, s) => {
    const map = started(start), got = [];
    for (const { op, args: [k, v] } of ops) if (op === 'put') map.set(k, v); else if (op === 'get') got.push(String(map.get(k) ?? null)); else map.delete(k);
    assert.deepEqual(s.results, got);
    assert.deepEqual(drawn(s.tree).map(x => [x.k, x.sub]), [...map].sort((a, b) => compare(a[0], b[0])));
  }, random: () => [`tree ${letters(int(14)).join(' ')}`, ...letters(1 + int(12)).map(k => [`put ${k} ${int(50)}`, `get ${k}`, `delete ${k}`, `delete ${k}`][int(4)])].join('\n'), bad: ['', 'tree A B', 'add A 1', 'put A', 'get', 'put A 1\ntree B', 'put toolong 1', 'put A toolong'] },
  { alg: bstOrdered, check: ordered, random: () => [`tree ${letters(1 + int(12)).join(' ')}`, ...letters(1 + int(6)).map(k => [`floor ${k}`, `ceiling ${k}`, `rank ${k}`, `select ${int(12)}`, `keys ${k} ${letters(1)}`][int(5)])].join('\n'), bad: ['', 'tree A B', 'floor A', 'tree A\nselect x', 'tree A\nkeys A', 'tree A\nput A 1'] },
  { alg: redBlack, check: ({ start, ops }, s) => {
    const map = started(start);
    let val = start.length;
    for (const { op, args: [k] } of ops) if (op === 'put') map.set(k, val++); else map.delete(op === 'delete' ? k : [...map.keys()].sort(compare)[0]);
    assert.deepEqual(redBlackRules(s.root), [...map].sort((a, b) => compare(a[0], b[0])));
  }, random: () => {
    const c = letters(int(17)), on = new Set(c), lines = c.length ? [`tree ${c.join(' ')}`] : [];
    for (let q = 0; q < 1 + int(12); q++) {
      const [k] = letters(1), op = on.size ? int(3) : 0;
      if (op === 0) { on.add(k); lines.push(`put ${k}`); } else if (op === 1) { on.delete(k); lines.push(`delete ${k}`); } else { on.delete([...on].sort()[0]); lines.push('deleteMin'); }
    }
    return lines.join('\n');
  }, bad: ['', 'tree A B', 'deleteMin', 'put', 'tree A\ndelete', 'tree A\ndeleteMin\ndeleteMin', 'put toolong', 'put A\ntree B', 'add A'] },
  { alg: heapsort, check: sorted, random: () => words(2 + int(19)), bad: ['', 'A', 'toolong B', words(21)] },
  ...[selection, insertion, shellsort, mergesort, quicksort, quick3way].map(alg => ({ alg, check: sorted, random: () => words(2 + int(15)), bad: ['', 'A', words(21)] })),
  { alg: quickselect, check: (input, state, { k }) => assert.equal(state.answer, [...input].sort(compare)[k]), random: () => words(2 + int(15)), bad: ['', 'A', words(17)] },
  ...[quickFind, quickUnion, weightedQuickUnion].map(alg => ({ alg, check: connected, random: randomUnions, bad: ['', '10', '10 1', '10 1 x', '4 1 4', '99 1 2', '1 0 0'] })),
  { alg: countingSort, check: ({ keys }, state, { records }) => { sorted(keys, state); if (records) stable(state); }, random: () => numbers(2 + int(19), 12), bad: ['', '1', '1 a', '12 1', 'a z', numbers(21, 5)] },
  { alg: bucketSort, check: ({ keys }, state) => { sorted(keys, state); stable(state); }, random: () => { const k = 1 + int(200); return k + ' ' + numbers(2 + int(15), k); }, bad: ['', '10', '10 1', '10 1 10', '10 1 x', '20000 1 2'] },
  { alg: radixSort, check: (keys, state) => { sorted(keys, state); stable(state); }, random: () => numbers(2 + int(13), 10 ** (1 + int(5))), bad: ['', '1', '1 x', '1 1000000', '1 -2'] },
  { alg: lsd, check: (words, state) => { sorted(words, state); stable(state); }, random: () => { const w = 1 + int(4); return Array.from({ length: 2 + int(15) }, () => Array.from({ length: w }, () => 'abc'[int(3)]).join('')).join(' '); }, bad: ['', 'a', 'ab abc', 'toolonggg toolonggg', 'é è'] },
  { alg: msd, check: (words, state) => { sorted(words, state); stable(state); }, random: () => words(2 + int(15), 4), bad: ['', 'A', 'waytoolongforthis B', words(17)] },
  { alg: indexMinPQ, check: queued, random: randomQueue, bad: ['', 'push 1 2', 'insert 1', 'insert 15 A', 'delMin', 'insert 1 A\ninsert 1 B', 'delete 2', 'insert 0 toolong'] },
  { alg: linearProbing, check: hashed, random: randomTable, bad: ['', 'add A 1', 'put A', 'get', 'put toolong 1'] },
  { alg: quick3string, check: sorted, random: () => words(2 + int(19), 4), bad: ['', 'A', 'waytoolongforthis B', words(21)] },
  { alg: dfs, check: (g, s, o) => assert.deepEqual(new Set(s.marked), new Set(hops(g, o.s, o.directed).flatMap((d, v) => d < Infinity ? [v] : []))), random: () => plainGraph(), bad: badGraphs },
  { alg: bfs, check: (g, s, o) => assert.deepEqual(s.dist, hops(g, o.s, false)), random: () => plainGraph(false), bad: [...badGraphs, '0 1\n1 0'] },
  { alg: connectedComponents, check: (g, { id }) => id.forEach((c, v) => hops(g, v, false).forEach((d, w) => assert.equal(d < Infinity, id[w] === c))), random: () => plainGraph(false), bad: badGraphs },
  { alg: directedCycle, check: (g, { cycle }) => {
    assert.equal(!!cycle, cyclic(g));
    if (!cycle) return;
    assert.equal(cycle[0], cycle.at(-1));
    for (let i = 1; i < cycle.length; i++) assert.ok(g.E.some(e => e.v === cycle[i - 1] && e.w === cycle[i]));
  }, random: () => plainGraph(), bad: badGraphs },
  { alg: topological, check: (g, { order }) => {
    assert.equal(!order, cyclic(g));
    if (order) { assert.equal(new Set(order).size, g.V); for (const e of g.E) assert.ok(order.indexOf(e.v) < order.indexOf(e.w)); }
  }, random: () => plainGraph(), bad: badGraphs },
  ...[kruskal, lazyPrim, prim].map(alg => ({ alg, check: spanning, random: () => plainGraph(false, true), bad: ['', '5', '0 1', '0 1 x', '0 0 1', '0 1 1\n1 0 2', '2\n1\n0 5 1', '0 40 1'] })),
  { alg: acyclicSP, check: (g, s, o) => { if (cyclic(g)) assert.equal(s.phase, 'Error'); else if (o.long) shortest({ ...g, E: g.E.map(e => ({ ...e, weight: -e.weight })) }, { dist: s.dist.map(d => -d) }, o); else shortest(g, s, o); }, random: () => plainGraph(true, true), bad: ['', '5', '0 1', '0 1 x', '0 0 1', '0 1 1\n0 1 2', '2\n1\n0 5 1', '0 40 1'] },
  { alg: dijkstra, check: shortest, random: randomGraph, bad: ['', '5', '0 1', '0 1 x', '0 0 1', '0 1 1\n0 1 2', '2\n1\n0 5 1', '0 40 1', '0 1 1\n1 0 -2'] },
  { alg: btree, check: ({ start, ops }, s, { M }) => {
    const map = started(start), got = [], { nodes, links } = s.btree, at = id => nodes.find(x => x.id === id);
    for (const { op, args: [k, v] } of ops) if (op === 'put') map.set(k, v); else got.push(String(map.get(k) ?? null));
    assert.deepEqual(s.results, got);
    const roots = nodes.filter(x => !links.some(l => l.b === x.id)), found = [];
    assert.equal(roots.length, 1);
    (function walk(x, lo, hi) {
      assert.ok(x.cells.length < M && (x === roots[0] || x.cells.length >= M / 2), 'node size');
      const kids = links.filter(l => l.a === x.id);
      if (!kids.length) {
        assert.equal(x.row, s.height);
        x.cells.forEach(c => { assert.ok((lo === null || compare(c.k, lo) >= 0) && (hi === null || compare(c.k, hi) < 0), 'wrong range'); found.push([c.k, c.sub]); });
        return;
      }
      assert.equal(kids.length, x.cells.length);
      x.cells.forEach((c, i) => walk(at(kids.find(l => l.i === i).b), i ? c.k : lo, x.cells[i + 1]?.k ?? hi));
    })(roots[0], null, null);
    assert.deepEqual(found, [...map].map(([k, v]) => [k, String(v)]).sort((a, b) => compare(a[0], b[0])));
    assert.equal(s.n, map.size);
  }, random: () => {
    const c = [...new Set(letters(int(24)))], k = int(c.length + 1), lines = k ? [`tree ${c.slice(0, k).join(' ')}`] : [];
    return [...lines, ...c.slice(k).map(x => `put ${x} ${int(50)}`), ...letters(1 + int(3)).map(x => `get ${x}`)].join('\n');
  }, bad: ['', 'tree A B', 'put A', 'get', 'put A 1\nput A 2', 'tree A B\nput A 1', 'put A 1\ntree B', 'delete A'] },
  { alg: avl, check: ({ start, ops }, s) => {
    const map = started(start), got = [];
    let val = start.length;
    for (const { op, args: [k] } of ops) if (op === 'put') map.set(k, val++); else map.delete(k);
    (function walk(x) {
      if (!x) return [0, -1];
      const [ls, lh] = walk(x.left);
      got.push([x.k, x.val]);
      const [rs, rh] = walk(x.right);
      assert.ok(Math.abs(lh - rh) <= 1, 'not balanced');
      assert.equal(x.height, 1 + Math.max(lh, rh));
      assert.equal(x.size, 1 + ls + rs);
      return [x.size, x.height];
    })(s.root);
    assert.deepEqual(got.map(x => [x[0], String(x[1])]), [...map].map(x => [x[0], String(x[1])]).sort((a, b) => compare(a[0], b[0])));
  }, random: () => [`tree ${letters(1 + int(16)).join(' ')}`, ...letters(1 + int(12)).map(k => `${int(5) < 2 ? 'put' : 'delete'} ${k}`)].join('\n'), bad: ['', 'tree A B', 'put', 'put toolong', 'put A\ntree B', 'get A'] },
  { alg: fenwick, check: ({ start, ops }, s) => {
    const a = [...start], got = [];
    for (const { op, args: [x, y] } of ops) if (op === 'rsq') got.push(a.slice(x - 1, y).reduce((p, q) => p + q, 0)); else a[x - 1] += y;
    assert.deepEqual(s.results, got);
    for (let i = 1; i <= a.length; i++) assert.equal(s.array[i], a.slice(i - (i & -i), i).reduce((p, q) => p + q, 0));
  }, random: () => {
    const n = 2 + int(15);
    return [`array ${numbers(n, 100)}`, ...Array.from({ length: 1 + int(5) }, () => { const a = 1 + int(n); return int(2) ? `rsq ${a} ${a + int(n - a + 1)}` : `update ${a} ${int(60) - 30}`; })].join('\n');
  }, bad: ['', 'array 1 2 3', 'array 1\nrsq 1 1', 'rsq 1 2', 'array 1 2\nrsq 0 1', 'array 1 2\nrsq 1 3', 'array 1 2\nrsq 2 1', 'array 1 2\nupdate 3 1', 'array 1 2\nupdate 1 x', 'array 1 x\nrsq 1 1', `array ${numbers(17, 9)}\nrsq 1 1`] },
  { alg: segmentTree, check: ({ start, ops }, s) => {
    const a = [...start], got = [];
    for (const { op, args: [x, y, v] } of ops) if (op === 'update') a.fill(v, x, y + 1); else got.push(op === 'rsq' ? a.slice(x, y + 1).reduce((p, q) => p + q, 0) : Math.min(...a.slice(x, y + 1)));
    assert.deepEqual(s.results, got);
    (function walk(v) {
      const x = s.heap[v], part = a.slice(x.from, x.to + 1);
      assert.equal(x.sum, part.reduce((p, q) => p + q, 0));
      assert.equal(x.min, Math.min(...part));
      if (x.from < x.to && x.pending === null) { walk(2 * v); walk(2 * v + 1); }
    })(1);
  }, random: () => {
    const n = 2 + int(15), range = () => { const a = int(n); return `${a} ${a + int(n - a)}`; };
    return [`array ${numbers(n, 100)}`, ...Array.from({ length: 1 + int(6) }, () => [`rsq ${range()}`, `rMinQ ${range()}`, `update ${range()} ${int(60) - 30}`][int(3)])].join('\n');
  }, bad: ['', 'array 1 2 3', 'array 1\nrsq 0 0', 'array 1 2\nrsq 0 2', 'array 1 2\nrsq 1 0', 'array 1 2\nupdate 0 1', 'array 1 2\nupdate 0 1 x', 'array 1 2\nmax 0 1'] },
  ...[binomialHeap, fibonacciHeap].map(alg => ({ alg, check: (ops, s) => {
    const { on, out } = replay(ops, l => l.splice(l.indexOf([...l].sort(compare)[0]), 1)[0]), keys = [];
    assert.deepEqual(s.out, out);
    (function walk(list, parent) {
      for (const x of list) {
        keys.push(x.k);
        if (parent) assert.ok(compare(parent.k, x.k) <= 0, 'heap order');
        assert.equal(x.kids.length, x.order);
        assert.deepEqual(x.kids.map(y => y.order).sort(), x.kids.map((_, i) => i), 'orders of the children');
        walk(x.kids, x);
      }
    })(s.forest);
    assert.deepEqual(keys.sort(compare), on.sort(compare));
    const orders = s.forest.map(x => x.order);
    if (alg === binomialHeap) orders.forEach((x, i) => assert.ok(!i || orders[i - 1] < x, 'orders of the trees'));
    else if (on.length) assert.equal(s.min, on.sort(compare)[0]);
  }, random: inOut(15), bad: badInOut })),
  { alg: grahamScan, check: (pts, s) => {
    const h = s.hull, m = h.length, side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    for (const p of h) assert.ok(pts.some(q => q.x === p.x && q.y === p.y));
    if (m > 2) h.forEach((a, i) => { const b = h[(i + 1) % m]; assert.ok(side(a, b, h[(i + 2) % m]) > 0, 'not a left turn'); for (const p of pts) assert.ok(side(a, b, p) >= 0, 'outside'); });
    else if (m === 2) for (const p of pts) { assert.ok(side(h[0], h[1], p) === 0); assert.ok((p.x - h[0].x) * (p.x - h[1].x) + (p.y - h[0].y) * (p.y - h[1].y) <= 0, 'outside'); }
    else assert.ok(m === 1 && pts.every(p => p.x === h[0].x && p.y === h[0].y));
  }, random: somePoints, bad: badPoints },
  { alg: closestPair, check: (pts, s) => {
    close(s.distance, Math.min(...pts.flatMap((p, i) => pts.slice(0, i).map(q => Math.hypot(p.x - q.x, p.y - q.y)))));
    const [p, q] = s.best.map(i => s.plane.pts[i]);
    close(s.distance, Math.hypot(p.x - q.x, p.y - q.y));
  }, random: somePoints, bad: badPoints },
];

// Without spacing, comments and blank lines, for the originals that use tabs or have long comments in the middle.
const bare = src => '\n' + src.replace(/^[ \t]*\/\*[^]*?\*\//gm, '').split('\n').map(l => l.trim().replace(/\s+/g, ' ')).filter(l => l && !l.startsWith('//')).join('\n') + '\n';
const subsets = xs => xs.reduce((r, x) => r.concat(r.map(s => [...s, x])), [[]]);
const blocks = src => src.split(/\n\s*\n/).map(b => b.split('\n').map(l => l.trimEnd()).filter(Boolean)).filter(b => b.length);
const settings = (alg, input) => (alg.options ?? []).reduce((r, o) => r.flatMap(x => choices(o, input).map(([v]) => ({ ...x, [o.key]: v }))), [{}]);
const tags = src => new Set(listing(src).map(l => l.tag).filter(Boolean));

for (const { alg, check, random, bad } of all) {
  const texts = alg.demos.map(d => [d.name, pick(d.text)]);
  const every = settings(alg, alg.parse(texts[0][1]));

  test(`${alg.title}: Java matches the original`, { skip: !alg.file && 'not from algs4' }, () => {
    for (const opts of every) {
      const files = [pick(alg.file, opts)].flat(), file = files[0];
      assert.ok(pick(alg.source, opts).endsWith(file + '.html'));
      const original = '\n' + files.map(f => readFileSync(new URL(`../reference/algs4/${f}`, import.meta.url), 'utf8')).join('\n').replace(/\r/g, '').replace(/[ \t]+$/gm, '');
      let java = listing(pick(alg.java, opts)).map(l => l.text).join('\n');
      for (const [ours, theirs] of alg.fixes ?? []) { // lines where the original has a bug
        assert.ok(java.includes(ours), `no line to fix: ${ours}`);
        java = java.replace(ours, theirs);
      }
      for (const b of blocks(java).filter(b => !/^\/\/ \w+\.java$/.test(b)))
        assert.ok(original.includes('\n' + b.map(l => '    ' + l).join('\n') + '\n') || bare(original).includes(bare(b.join('\n'))), `not in ${file}:\n${b.join('\n')}`);
    }
  });

  test(`${alg.title}: the notes say what it does`, () => assert.ok(alg.notes.about.length > 40));

  // Pseudocode may leave out sanity checks, so it can have fewer tags.
  test(`${alg.title}: Java, pseudocode and help share the same tags`, () => {
    for (const opts of every) {
      const java = tags(pick(alg.java, opts));
      for (const x of tags(pick(alg.pseudo, opts))) assert.ok(java.has(x), `${x} is only in the pseudocode`);
      assert.deepEqual(new Set(Object.keys(pick(alg.help, opts))), java);
    }
  });

  for (let i = 0; i < 100; i++) texts.push(['random', random()]);

  test(`${alg.title}: runs are correct at every depth`, () => {
    for (const [name, text] of texts) {
      const input = alg.parse(text);
      for (const opts of settings(alg, input)) {
        const java = tags(pick(alg.java, opts)), pseudo = tags(pick(alg.pseudo, opts));
        const steps = record(alg, input, opts);
        for (const s of steps) {
          assert.ok(java.has(s.line) && pseudo.has(s.line), `unknown tag ${s.line}`);
          assert.ok(!/undefined|NaN|null|Infinity/.test(s.msg), s.msg);
          assert.ok(s.stack.length, 'no running method');
        }
        for (const on of subsets(Object.keys(alg.helpers))) {
          const v = visible(steps, new Set(on));
          assert.equal(v.at(-1), steps.length - 1);
          check(input, steps[v.at(-1)].state, opts, name);
        }
      }
    }
  });

  test(`${alg.title}: bad input gives a readable error`, () => {
    for (const b of bad) assert.throws(() => alg.parse(b), e => e.constructor === Error && e.message.length > 10, `accepted: ${b}`);
  });
}

for (const { alg, check, random } of all.filter(x => x.alg.actions)) {
  test(`${alg.title}: an operation can be added after any other`, () => {
    const texts = [...alg.demos.map(d => pick(d.text)), ...Array.from({ length: 60 }, random)];
    let done = 0;
    for (const text of texts) for (const opts of settings(alg, alg.parse(text))) {
      const count = alg.actions.split(text).ops.length, old = record(alg, alg.parse(text), opts), started = new Set(old.map(s => s.op));
      assert.equal(old.at(-1).op, count);
      for (let i = 1; i <= count; i++) assert.ok(started.has(i), `operation ${i} has no steps`);
      for (const [op, names] of Object.entries(pick(alg.actions.ops, opts))) {
        const keep = 1 + int(count), number = /^\d/.test(text.replace(/^(tree|\w+ \d+|\w+) /, ''));
        const args = names.map(x => /key|item/.test(x) && !number ? String.fromCharCode(65 + int(16)) : String(int(8)));
        let longer;
        try { longer = extend(alg, text, keep, names, op, args); } catch (e) { assert.equal(e.constructor, Error); assert.ok(e.message.length > 10); continue; }
        done++;
        const input = alg.parse(longer), steps = record(alg, input, opts), before = s => s.filter(x => x.op <= keep && x.line !== 'union.end').map(x => x.line);
        assert.equal(steps.at(-1).op, keep + 1);
        assert.deepEqual(before(steps), before(old));
        for (const on of [[], Object.keys(alg.helpers)]) assert.ok(visible(steps, new Set(on)).some(i => steps[i].op === keep + 1));
        check(input, steps.at(-1).state, opts, 'extended');
      }
    }
    assert.ok(done > 30, `only ${done} were possible`);
  });
}

test('added operations that make no sense are refused', () => {
  const no = (alg, text, keep, op, args, why) => assert.throws(() => extend(alg, text, keep, args.map(() => 'key'), op, args), why);
  no(heapPQ, 'P Q -', 1, 'insert', [''], /Fill in the box for key/);
  no(heapPQ, 'P Q -', 1, 'insert', ['-'], /can't be used/);
  no(heapPQ, 'P - Q', 2, 'delMax', [], /already empty/);
  no(bst, 'tree 10 9 2\nput 3 0', 1, 'put', ['Z', '1'], /all numbers or all words/);
  no(bst, 'put A 1', 1, 'put', ['B C', '1'], /can't be used/);
});
