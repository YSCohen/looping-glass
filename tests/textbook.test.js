// Runs compared with worked examples, mostly from the textbook.
import test from 'node:test';
import assert from 'node:assert/strict';
import { record, pick } from '../docs/js/trace.js';
import shellsort from '../docs/js/algorithms/shellsort.js';
import quicksort from '../docs/js/algorithms/quicksort.js';
import countingSort from '../docs/js/algorithms/counting-sort.js';
import linearProbing from '../docs/js/algorithms/linear-probing.js';
import indexMinPQ from '../docs/js/algorithms/index-min-pq.js';
import weightedQuickUnion from '../docs/js/algorithms/weighted-quick-union.js';
import quick3string from '../docs/js/algorithms/quick3string.js';
import dfs from '../docs/js/algorithms/dfs.js';
import bfs from '../docs/js/algorithms/bfs.js';
import connectedComponents from '../docs/js/algorithms/connected-components.js';
import topological from '../docs/js/algorithms/topological.js';
import kruskal from '../docs/js/algorithms/kruskal.js';
import lazyPrim from '../docs/js/algorithms/lazy-prim.js';
import prim from '../docs/js/algorithms/prim.js';
import acyclicSP from '../docs/js/algorithms/acyclic-sp.js';
import dijkstra from '../docs/js/algorithms/dijkstra.js';
import heapPQ from '../docs/js/algorithms/heap-pq.js';
import bst from '../docs/js/algorithms/bst.js';
import redBlack from '../docs/js/algorithms/red-black.js';
import { buildTrie } from '../docs/js/views/tst.js';

const go = (alg, name, opts) => record(alg, alg.parse(pick(alg.demos.find(d => d.name === name).text)), opts);

test('weighted quick-union builds the expected tree for tinyUF', () => {
  assert.deepEqual(go(weightedQuickUnion, 'Textbook (tinyUF)', { compress: false }).at(-1).state.parent, [6, 2, 6, 4, 4, 6, 6, 2, 4, 4]);
});

test('path compression flattens the paths it follows', () => {
  const p = go(weightedQuickUnion, 'Path compression on a tall tree', { compress: true }).at(-1).state.parent;
  for (const x of [15, 13, 11, 7, 14]) assert.equal(p[x], 0);
});

test('3-way string quicksort partitions as expected', () => {
  const parts = go(quick3string, 'Textbook', { cutoff: 0 }).filter(s => s.line === 'sort.while').map(s => s.state);
  const text = s => s.a.map(x => x.k).join(' ');
  assert.equal(text(parts[0]), 'by are seashells she seashells sea shore surely shells she sells sells the the');
  assert.equal(text(parts.find(s => s.d === 1 && s.lo === 2)), 'are by seashells sells seashells sea sells shells she surely shore she the the');
});

test('the trie spells out exactly the sorted strings', () => {
  for (const cutoff of [0, 3, 15]) for (const d of quick3string.demos) {
    const input = quick3string.parse(pick(d.text)), steps = record(quick3string, input, { cutoff });
    const sorted = steps.at(-1).state.a.map(x => x.k), found = [];
    const T = buildTrie(steps[0].state.calls, sorted);
    const walk = (x, prefix) => {
      if (!x) return;
      walk(x.L, prefix);
      if (x.key != null) { assert.equal(x.key, prefix + x.ch); found.push(x.key); }
      walk(x.E, prefix + x.ch);
      walk(x.G, prefix);
    };
    walk(T.nodes.find(x => x.y === 0), '');
    assert.deepEqual(found, [...new Set(sorted)]);
  }
});

test("Dijkstra's algorithm matches tinyEWD", () => {
  assert.deepEqual(go(dijkstra, 'Textbook (tinyEWD)', { s: 0 }).at(-1).state.under, ['0.00', '1.05', '0.26', '0.99', '0.38', '0.73', '1.51', '0.60']);
  assert.deepEqual(go(dijkstra, 'A negative edge', { s: 0 }).filter(s => s.line === 'sp.delMin').map(s => s.stack[0].vars.v), [0, 1, 3, 2, 1, 3]);
});

const keys = s => s.state.a.map(x => x.k).join(' ');

test('shellsort uses steps 13, 4, 1 on the textbook example', () => {
  const steps = go(shellsort, 'Textbook', {});
  assert.equal(keys(steps.at(-1)), 'A E E E H L L L M O P R S S T X');
  assert.ok(steps.some(s => keys(s) === 'P H E L L S O R T E X A M S L E')); // 13-sorted
  assert.ok(steps.some(s => keys(s) === 'L E E A M H L E P S O L T S X R')); // 4-sorted
});

test('the first quicksort partition matches the textbook', () => {
  const s = go(quicksort, 'Textbook (already shuffled)', {}).find(s => s.line === 'part.return');
  assert.equal(keys(s), 'E C A I E K L P U T M Q R X O S');
});

test('key-indexed counting has the right running totals', () => {
  const s = go(countingSort, 'Letters', { records: true }).filter(s => s.line === 'sum').at(-1);
  assert.deepEqual(s.state.table.rows[0].cells, [0, 3, 7, 9, 10, 12]);
});

test('linear probing fills the table shown in the textbook', () => {
  const s = go(linearProbing, 'Textbook', { fixed: true }).at(-1).state;
  assert.equal(s.a.map(x => x?.k ?? '-').join(''), 'PM--ACSHL-E---RX');
  assert.equal(go(linearProbing, 'Textbook', { fixed: true }).at(-1).line, 'put.return'); // the last E only replaces a value
});

test('the algs4 IndexMinPQ example removes the smallest words first', () => {
  assert.deepEqual(go(indexMinPQ, 'algs4 example').at(-1).state.out.map(x => x.key), ['best', 'it', 'it']);
});

const cells = (s, name) => s.state.table.rows.find(r => r.name === name).cells;

test('graph searches match the textbook traces', () => {
  assert.deepEqual(cells(go(dfs, 'Textbook (tinyG)', { directed: false, s: 0 }).at(-1), 'edgeTo[]').slice(0, 7), [0, 0, 0, 5, 6, 4, 0]);
  const b = go(bfs, 'Textbook (tinyCG)', { s: 0 }).at(-1);
  assert.deepEqual(cells(b, 'edgeTo[]'), [0, 0, 0, 2, 2, 0]);
  assert.deepEqual(cells(b, 'distTo[]'), [0, 1, 1, 2, 2, 1]);
  assert.deepEqual(go(connectedComponents, 'Textbook (tinyG)').at(-1).state.id, [0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 2, 2]);
});

test('topological sort matches the textbook\'s tinyDAG', () => {
  assert.deepEqual(go(topological, 'Small DAG').at(-1).state.order, [5, 6, 2, 3, 0, 4, 1]);
  assert.deepEqual(go(topological, 'Textbook (tinyDAG)').at(-1).state.order, [8, 7, 2, 3, 0, 6, 9, 10, 11, 12, 1, 5, 4]);
});

test('the spanning tree algorithms take the edges of tinyEWG in the textbook order', () => {
  const name = 'Textbook (tinyEWG)', chips = (alg, k) => go(alg, name).at(-1).state.strips[k].items;
  assert.deepEqual(chips(kruskal, 0).filter(x => x.cls === 'done').map(x => x.label), ['0-7 0.16', '2-3 0.17', '1-7 0.19', '0-2 0.26', '5-7 0.28', '4-5 0.35', '6-2 0.40']);
  assert.deepEqual(chips(lazyPrim, 1).map(x => x.label.slice(0, 3)), ['0-7', '1-7', '0-2', '2-3', '5-7', '4-5', '6-2']);
  assert.deepEqual(go(prim, name).filter(s => s.line === 'prim.delMin').map(s => s.stack[1].vars.v), [0, 7, 1, 2, 3, 5, 4, 6]);
  for (const alg of [kruskal, lazyPrim, prim]) assert.equal(go(alg, name).at(-1).state.weight.toFixed(2), '1.81');
});

test('acyclic shortest paths match tinyEWDAG and known answers', () => {
  assert.deepEqual(go(acyclicSP, 'Distances that keep improving', { s: 0 }).at(-1).state.dist, [0, 3, 7, 9, 12, 14]);
  assert.deepEqual(go(acyclicSP, 'Longest paths', { long: true, s: 0 }).at(-1).state.dist, [0, 3, 9, 15, 18, 24]);
  assert.deepEqual(go(acyclicSP, 'Longest paths, by negating the weights', { s: 0 }).at(-1).state.dist, [0, -3, -9, -15, -18, -24]);
  assert.deepEqual(go(acyclicSP, 'Textbook (tinyEWDAG)', { s: 5 }).at(-1).state.under, ['0.73', '0.32', '0.62', '0.61', '0.35', '0.00', '1.13', '0.28']);
});

test('the priority queue gives the output in the textbook', () => {
  assert.equal(go(heapPQ, 'Textbook', { min: false }).at(-1).state.out.join(' '), 'Q X P');
  assert.equal(go(heapPQ, 'Textbook', { min: true }).at(-1).state.out.join(' '), 'E A E');
});

const levels = ({ tree }) => tree.items.toSorted((a, b) => a.row - b.row || a.col - b.col).map(x => x.k).join('');

test('search trees for S E A R C H E X A M P L E have the shapes in the textbook', () => {
  assert.equal(levels(go(bst, 'Textbook').at(-1).state), 'SEXARCHMLP');
  const s = go(redBlack, 'Insert: equal keys').at(-1).state;
  assert.equal(levels(s), 'MERCLPXAHS');
  assert.deepEqual(s.tree.items.filter(x => x.red).map(x => x.k), ['A', 'H', 'S']);
});
