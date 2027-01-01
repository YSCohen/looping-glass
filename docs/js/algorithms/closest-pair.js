import { parsePoints, pointsText, randomPoints, pointsInput } from '../points.js';
import { planeView } from '../views/plane.js';
import { stripView } from '../views/strip.js';

const java = `
public ClosestPair(Point2D[] points) { //@cp
    if (points == null) throw new IllegalArgumentException("constructor argument is null"); //@cp.null
    for (int i = 0; i < points.length; i++) { //@cp.checkFor
        if (points[i] == null) throw new IllegalArgumentException("array element " + i + " is null"); //@cp.missing
    }

    int n = points.length; //@cp.n
    if (n <= 1) return; //@cp.one

    // sort by x-coordinate (breaking ties by y-coordinate via stability)
    Point2D[] pointsByX = new Point2D[n]; //@cp.byX
    for (int i = 0; i < n; i++) //@cp.copyFor
        pointsByX[i] = points[i]; //@cp.copy
    Arrays.sort(pointsByX, Point2D.Y_ORDER); //@cp.sortY
    Arrays.sort(pointsByX, Point2D.X_ORDER); //@cp.sortX

    // check for coincident points
    for (int i = 0; i < n-1; i++) { //@cp.sameFor
        if (pointsByX[i].equals(pointsByX[i+1])) { //@cp.sameIf
            bestDistance = 0.0; //@cp.zero
            best1 = pointsByX[i]; //@cp.zero1
            best2 = pointsByX[i+1]; //@cp.zero2
            return; //@cp.stop
        }
    }

    // sort by y-coordinate (but not yet sorted)
    Point2D[] pointsByY = new Point2D[n]; //@cp.byY
    for (int i = 0; i < n; i++) //@cp.copyFor2
        pointsByY[i] = pointsByX[i]; //@cp.copy2

    // auxiliary array
    Point2D[] aux = new Point2D[n]; //@cp.aux

    closest(pointsByX, pointsByY, aux, 0, n-1); //@cp.go
}

// find closest pair of points in pointsByX[lo..hi]
// precondition:  pointsByX[lo..hi] and pointsByY[lo..hi] are the same sequence of points
// precondition:  pointsByX[lo..hi] sorted by x-coordinate
// postcondition: pointsByY[lo..hi] sorted by y-coordinate
private double closest(Point2D[] pointsByX, Point2D[] pointsByY, Point2D[] aux, int lo, int hi) { //@cl
    if (hi <= lo) return Double.POSITIVE_INFINITY; //@cl.base

    int mid = lo + (hi - lo) / 2; //@cl.mid
    Point2D median = pointsByX[mid]; //@cl.median

    // compute closest pair with both endpoints in left subarray or both in right subarray
    double delta1 = closest(pointsByX, pointsByY, aux, lo, mid); //@cl.left
    double delta2 = closest(pointsByX, pointsByY, aux, mid+1, hi); //@cl.right
    double delta = Math.min(delta1, delta2); //@cl.delta

    // merge back so that pointsByY[lo..hi] are sorted by y-coordinate
    merge(pointsByY, aux, lo, mid, hi); //@cl.merge

    // aux[0..m-1] = sequence of points closer than delta, sorted by y-coordinate
    int m = 0; //@cl.m
    for (int i = lo; i <= hi; i++) { //@cl.near
        if (Math.abs(pointsByY[i].x() - median.x()) < delta) //@cl.nearIf
            aux[m++] = pointsByY[i]; //@cl.add
    }

    // compare each point to its neighbors with y-coordinate closer than delta
    for (int i = 0; i < m; i++) { //@cl.for
        // a geometric packing argument shows that this loop iterates at most 7 times
        for (int j = i+1; (j < m) && (aux[j].y() - aux[i].y() < delta); j++) { //@cl.next
            double distance = aux[i].distanceTo(aux[j]); //@cl.distance
            if (distance < delta) { //@cl.if
                delta = distance; //@cl.better
                if (distance < bestDistance) { //@cl.bestIf
                    bestDistance = delta; //@cl.best
                    best1 = aux[i]; //@cl.best1
                    best2 = aux[j]; //@cl.best2
                    // StdOut.println("better distance = " + delta + " from " + best1 + " to " + best2);
                }
            }
        }
    }
    return delta; //@cl.return
}

// stably merge a[lo .. mid] with a[mid+1 ..hi] using aux[lo .. hi]
// precondition: a[lo .. mid] and a[mid+1 .. hi] are sorted subarrays
private static void merge(Comparable[] a, Comparable[] aux, int lo, int mid, int hi) { //@mg
    // copy to aux[]
    for (int k = lo; k <= hi; k++) { //@mg.copyFor
        aux[k] = a[k]; //@mg.copy
    }

    // merge back to a[]
    int i = lo, j = mid+1; //@mg.ij
    for (int k = lo; k <= hi; k++) { //@mg.for
        if      (i > mid)              a[k] = aux[j++]; //@mg.right
        else if (j > hi)               a[k] = aux[i++]; //@mg.left
        else if (less(aux[j], aux[i])) a[k] = aux[j++]; //@mg.less
        else                           a[k] = aux[i++]; //@mg.else
    }
}
`;
const pseudo = `
ClosestPair(points): //@cp
    pointsByX ← points, sorted by x //@cp.sortX
    if two of them are in the same place: //@cp.sameIf
        the distance is 0, so stop //@cp.zero
    pointsByY ← copy of pointsByX //@cp.byY
    closest(0, n - 1) //@cp.go

// find the closest pair among pointsByX[lo..hi], and sort pointsByY[lo..hi]
closest(lo, hi): //@cl
    if there is only one point: return infinity //@cl.base
    median ← the point in the middle //@cl.mid
    delta1 ← closest(lo, mid) //@cl.left
    delta2 ← closest(mid + 1, hi) //@cl.right
    delta ← the smaller of delta1 and delta2 //@cl.delta
    merge the two halves of pointsByY //@cl.merge
    aux ← points of pointsByY closer than delta to the middle line //@cl.add
    for each point in aux: //@cl.for
        for each later one, while it is less than delta higher: //@cl.next
            distance ← distance between the two //@cl.distance
            if distance < delta: //@cl.if
                delta ← distance, and remember the pair if it is the best //@cl.better
    return delta //@cl.return

merge(a, aux, lo, mid, hi): //@mg
    copy a[lo..hi] to aux //@mg.copy
    for each position k from lo to hi: //@mg.for
        if the left half is used up: take the next one on the right //@mg.right
        otherwise, if the right half is used up: take the next one on the left //@mg.left
        otherwise, if the next one on the right is lower: take it //@mg.less
        otherwise: take the next one on the left //@mg.else
`;
const help = {
  'cp': 'Finds the two points that are closest together.',
  'cp.null': 'A sanity check.',
  'cp.checkFor': 'Go through the points.',
  'cp.missing': 'Every point has to be there.',
  'cp.n': 'The number of points.',
  'cp.one': 'One point has no other to be close to.',
  'cp.byX': 'A copy that will be sorted by x.',
  'cp.copyFor': 'Go through the points.',
  'cp.copy': 'Copy each one.',
  'cp.sortY': 'Sort by y first. The next sort is stable, so points with the same x stay in order of y.',
  'cp.sortX': 'Then sort by x.',
  'cp.sameFor': 'After sorting, equal points are next to each other.',
  'cp.sameIf': 'Are these two in the same place?',
  'cp.zero': 'No two points can be closer than that.',
  'cp.zero1': 'Remember the first one.',
  'cp.zero2': 'Remember the second one.',
  'cp.stop': 'There is no need to go on.',
  'cp.byY': 'This copy will be sorted by y, bit by bit.',
  'cp.copyFor2': 'Go through the points.',
  'cp.copy2': 'For now, it is sorted by x too.',
  'cp.aux': 'An extra array, for merging and for the points near the middle.',
  'cp.go': 'Solve the problem for all the points.',
  'cl': 'Returns the smallest distance between two of the points `lo` to `hi`, and sorts them by y in `pointsByY`.',
  'cl.base': 'A single point has no pair.',
  'cl.mid': 'Divide the points into a left and a right half.',
  'cl.median': 'The line between the halves goes through this point.',
  'cl.left': 'The smallest distance in the left half.',
  'cl.right': 'The smallest distance in the right half.',
  'cl.delta': 'Only a pair that is closer than this is still interesting. It would need one point from each half.',
  'cl.merge': 'Both halves are already sorted by y, so merge them, as mergesort does.',
  'cl.m': 'The number of points near the line.',
  'cl.near': 'Go through all the points of this part, in order of y.',
  'cl.nearIf': 'A point farther from the line than `delta` is too far from everything on the other side.',
  'cl.add': 'Keep this one.',
  'cl.for': 'Take every point near the line,',
  'cl.next': 'and compare it with the ones above it, but only until they are too far up.',
  'cl.distance': 'The distance between the two points.',
  'cl.if': 'Is it smaller than the smallest one in this part?',
  'cl.better': 'From now on, only closer pairs are interesting.',
  'cl.bestIf': 'Is it the smallest one of all so far?',
  'cl.best': 'Remember the distance,',
  'cl.best1': 'one point,',
  'cl.best2': 'and the other one.',
  'cl.return': 'The smallest distance in this part.',
  'mg': 'Merges `a[lo..mid]` and `a[mid+1..hi]`, which are both sorted, into one sorted part.',
  'mg.copyFor': 'Go through both halves.',
  'mg.copy': 'Copy everything to `aux[]`.',
  'mg.ij': '`i` is the next one from the left half, and `j` the next one from the right half.',
  'mg.for': 'Fill `a[lo..hi]` from left to right.',
  'mg.right': 'The left half has been used up.',
  'mg.left': 'The right half has been used up.',
  'mg.less': 'The next one on the right is smaller. Points are compared by y, and then by x.',
  'mg.else': 'Otherwise, take the next one on the left.',
};

const num = d => d === Infinity ? '∞' : String(+d.toFixed(2)), dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

function run(points, t) {
  const n = points.length, a = points.map(p => ({ ...p })).sort((p, q) => p.x - q.x || p.y - q.y), byY = [...a], N = p => a.indexOf(p);
  let best = null, bestDistance = Infinity, range = null, phase = 'Sort', near = null, strip = null, sorted = null;
  t.snapshot = ({ ex = [], cmp = [], pair = null, cut = null } = {}) => ({
    phase, best: best?.map(N), distance: bestDistance,
    plane: {
      cut, zones: [...range ? [{ from: a[range[0]].x, to: a[range[1]].x, cls: '' }] : [], ...strip ? [{ ...strip, cls: 'strip' }] : []],
      lines: [...best ? [{ a: N(best[0]), b: N(best[1]), cls: 'tree' }] : [], ...pair ? [{ a: N(pair[0]), b: N(pair[1]), cls: 'hot' }] : []],
      pts: a.map((p, i) => ({ x: p.x, y: p.y, label: i, cls: ex.includes(p) ? 'ex' : (best?.includes(p) ? 'done' : range && (i < range[0] || i > range[1]) ? 'dim' : '') + (cmp.includes(p) ? ' cmp' : '') })),
    },
    strips: [
      { name: 'pointsByY', items: byY.map((p, i) => ({ label: N(p), cls: sorted && i >= sorted[0] && i <= sorted[1] ? 'ex' : '' })) },
      { name: 'aux', items: (near ?? []).map(p => ({ label: N(p), cls: cmp.includes(p) ? 'ex' : '' })) },
    ],
  });
  t.stack.push({ fn: 'ClosestPair', vars: { n } });
  t.step('cp.sortX', 'Sort the points by x. From now on, each point is called by its place in that order.');
  const twin = a.findIndex((p, i) => i && p.x === a[i - 1].x && p.y === a[i - 1].y);
  if (twin > 0) {
    [best, bestDistance, phase] = [[a[twin - 1], a[twin]], 0, 'Finished'];
    t.step('cp.zero', `Points ${twin - 1} and ${twin} are in the same place. Their distance is 0, and nothing can be closer than that.`, { ex: best });
    return;
  }

  function merge(lo, mid, hi) {
    const aux = byY.slice(lo, hi + 1), L = aux.slice(0, mid - lo + 1), Q = aux.slice(mid - lo + 1);
    t.step('mg.copy', `Copy both halves to \`aux[]\`.`);
    for (let k = lo; k <= hi; k++) {
      t.set({ k });
      const [l, q] = [L[0], Q[0]], lower = l && q && (q.y - l.y || q.x - l.x) < 0;
      const [line, why, p] = !l ? ['mg.right', 'The left half has been used up.', Q.shift()] : !q ? ['mg.left', 'The right half has been used up.', L.shift()] : lower ? ['mg.less', `Point ${N(q)} is lower than point ${N(l)}.`, Q.shift()] : ['mg.else', `Point ${N(l)} is not higher than point ${N(q)}.`, L.shift()];
      byY[k] = p;
      sorted = [lo, k];
      t.step(line, `${why} So point ${N(p)} is next.`, { cmp: [p] });
    }
    sorted = null;
  }

  function closest(lo, hi) {
    const here = () => { range = [lo, hi]; phase = lo === hi ? `Point ${lo}` : `Points ${lo} to ${hi}`; };
    here();
    if (hi <= lo) { t.step('cl.base', `Point ${lo} is alone, so there is no pair here.`, { cmp: [a[lo]] }); return Infinity; }
    const mid = lo + (hi - lo >> 1), median = a[mid], cut = median.x;
    t.set({ mid });
    t.step('cl.mid', `Divide points ${lo} to ${hi} into ${lo === mid ? `point ${lo}` : `points ${lo} to ${mid}`} on the left and ${mid + 1 === hi ? `point ${hi}` : `points ${mid + 1} to ${hi}`} on the right.`, { cut });
    const delta1 = t.call('cl.left', { fn: 'closest', vars: { lo, hi: mid } }, () => closest(lo, mid));
    t.set({ delta1: num(delta1) });
    const delta2 = t.call('cl.right', { fn: 'closest', vars: { lo: mid + 1, hi } }, () => closest(mid + 1, hi));
    let delta = Math.min(delta1, delta2);
    here();
    t.set({ delta2: num(delta2), delta: num(delta) });
    t.step('cl.delta', delta === Infinity ? 'Neither half has a pair, so there is no limit yet.' : delta1 === Infinity || delta2 === Infinity ? `Only one half has a pair, with distance ${num(delta)}. A closer one would need a point from each half.` : `The smallest distances are ${num(delta1)} on the left and ${num(delta2)} on the right. A pair closer than ${num(delta)} would need a point from each half.`, { cut });
    t.call('cl.merge', { helper: 'merge', fn: 'merge', vars: { lo, mid, hi }, enter: 'Merge the two halves of `pointsByY[]`, so that this part is sorted by y.', after: () => { sorted = [lo, hi]; return ['Merge the two halves of `pointsByY[]`, so that this part is sorted by y.', { cut }]; } }, () => merge(lo, mid, hi));
    sorted = null;
    near = byY.slice(lo, hi + 1).filter(p => Math.abs(p.x - cut) < delta);
    const m = near.length, wide = delta === Infinity ? [a[lo].x, a[hi].x] : [cut - delta, cut + delta];
    strip = { from: wide[0], to: wide[1] };
    t.set({ m });
    t.step('cl.add', delta === Infinity ? 'There is no limit yet, so all of these points are near enough to the line.' : m === 1 ? `Only point ${N(near[0])} is closer than ${num(delta)} to the line, so there is nothing to compare.` : `These ${m} points are closer than ${num(delta)} to the line. Go through them from the bottom up.`, { cmp: near, cut });
    for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
      const p = near[i], q = near[j], up = q.y - p.y;
      t.set({ i, j });
      if (up >= delta) { t.step('cl.next', `Point ${N(q)} is ${num(up)} higher than point ${N(p)}. That is not less than ${num(delta)}, so stop here. The rest are even higher.`, { cmp: [p, q], cut }); break; }
      const d = dist(p, q), old = delta;
      t.count('distances');
      if (d >= delta) { t.step('cl.if', `The distance between points ${N(p)} and ${N(q)} is ${num(d)}, which is not less than ${num(delta)}.`, { cmp: [p, q], pair: [p, q], cut }); continue; }
      delta = d;
      const record = d < bestDistance;
      if (record) [best, bestDistance] = [[p, q], d];
      t.set({ delta: num(delta) });
      t.step('cl.better', `The distance between points ${N(p)} and ${N(q)} is ${num(d)}. That is ${old === Infinity ? 'the first one in this part' : `less than ${num(old)}`}${record ? ', and the smallest of all so far.' : `, but ${num(bestDistance)} is still the smallest of all.`}`, { cmp: [p, q], pair: [p, q], cut });
    }
    near = strip = null;
    t.set({ i: undefined, j: undefined });
    t.step('cl.return', `The smallest distance among points ${lo} to ${hi} is ${num(delta)}.`);
    return delta;
  }
  t.call('cp.go', { fn: 'closest', vars: { lo: 0, hi: n - 1 } }, () => closest(0, n - 1));
  range = null;
  phase = 'Finished';
  t.step('cp.go', `Points ${best.map(N).sort((x, y) => x - y).join(' and ')} are the closest pair. Their distance is ${num(bestDistance)}.`, { ex: best });
}

export default {
  title: 'Closest pair',
  source: 'https://algs4.cs.princeton.edu/99hull/ClosestPair.java.html',
  section: 'https://algs4.cs.princeton.edu/99hull/',
  file: '99hull/ClosestPair.java',
  java, pseudo, help, run, parse: parsePoints,
  helpers: { merge: false },
  views: { Points: [planeView(), stripView()] },
  legend: [['', 'in this part'], ['cmp', 'being compared'], ['done', 'closest pair so far'], ['dim', 'outside this part'], ['dash', 'the middle line']],
  input: pointsInput,
  demos: [
    { name: 'A cloud of points', text: pointsText('3 12, 9 30, 14 5, 17 21, 22 33, 26 14, 31 27, 35 6, 41 19, 44 31, 50 11, 55 25') },
    { name: 'The closest pair is on both sides', text: pointsText('2 5, 8 30, 15 16, 28 20, 32 22, 44 4, 52 32, 58 14') },
    { name: 'Many points near the line', text: pointsText('0 20, 27 0, 28 11, 29 22, 30 33, 31 5, 32 17, 33 28, 34 39, 60 20') },
    { name: 'Only two points', text: pointsText('0 0, 30 20') },
    { name: 'Two points in the same place', text: pointsText('5 5, 20 12, 33 7, 20 12, 41 25') },
    { name: 'Random points', text: () => randomPoints(12) },
  ],
  notes: {
    title: 'Closest pair of points',
    about: 'Finds the two points that are closest together. It divides the points into a left and a right half, solves the problem for each, and then looks for a closer pair with one point on each side.',
    facts: [
      ['Time', 'O(n log n).'],
      ['Extra memory', 'O(n).'],
    ],
    watch: [
      'Points near the line can only be crowded up to a point, because those on the same side are at least `delta` apart. So each one is compared with at most 7 others.',
      'The points are sorted by y along the way, by merging. Sorting them again in every part would make it O(n log² n).',
      'The strip around the line gets narrower as closer pairs are found, so there is less and less to compare.',
      'Comparing every point with every other one is much simpler, but takes n²/2 distances. For a million points, that is 500 billion.',
      'It divides the work in the same way as mergesort. The merging is even the same code.',
    ],
  },
};
