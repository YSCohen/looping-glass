import test from 'node:test';
import assert from 'node:assert/strict';
import { record, visible } from '../docs/js/trace.js';
import heapsort from '../docs/js/algorithms/heapsort.js';

test('heapsort goes through the same arrays as the textbook trace', () => {
  const steps = record(heapsort, heapsort.parse('S O R T E X A M P L E'));
  const after = tag => visible(steps, new Set()).map(i => steps[i]).filter(s => s.line === tag).map(s => s.state.a.map(x => x.k).join(''));
  assert.deepEqual(after('build.sink'), ['SORTLXAMPEE', 'SORTLXAMPEE', 'SOXTLRAMPEE', 'STXPLRAMOEE', 'XTSPLRAMOEE']);
  assert.deepEqual(after('down.sink').slice(0, 3), ['TPSOLRAMEEX', 'SPROLEAMETX', 'RPEOLEAMSTX']);
});
