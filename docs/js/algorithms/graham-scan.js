import { parsePoints, pointsText, randomPoints, pointsInput } from '../points.js';
import { planeView } from '../views/plane.js';
import { stripView } from '../views/strip.js';

const java = `
public GrahamScan(Point2D[] points) { //@gs
    if (points == null) throw new IllegalArgumentException("argument is null"); //@gs.null
    if (points.length == 0) throw new IllegalArgumentException("array is of length 0"); //@gs.empty

    // defensive copy
    int n = points.length; //@gs.n
    Point2D[] a = new Point2D[n]; //@gs.copy
    for (int i = 0; i < n; i++) { //@gs.copyFor
        if (points[i] == null) //@gs.missing
            throw new IllegalArgumentException("points[" + i + "] is null"); //@gs.throw
        a[i] = points[i]; //@gs.copyOne
    }

    // preprocess so that a[0] has lowest y-coordinate; break ties by x-coordinate
    // a[0] is an extreme point of the convex hull
    // (alternatively, could do easily in linear time)
    Arrays.sort(a); //@gs.sort

    // sort by polar angle with respect to base point a[0],
    // breaking ties by distance to a[0]
    Arrays.sort(a, 1, n, a[0].polarOrder()); //@gs.polar

    hull.push(a[0]);       // a[0] is first extreme point //@gs.first

    // find index k1 of first point not equal to a[0]
    int k1; //@gs.k1
    for (k1 = 1; k1 < n; k1++) //@gs.k1For
        if (!a[0].equals(a[k1])) break; //@gs.k1If
    if (k1 == n) return;        // all points equal //@gs.same

    // find index k2 of first point not collinear with a[0] and a[k1]
    int k2; //@gs.k2
    for (k2 = k1+1; k2 < n; k2++) //@gs.k2For
        if (Point2D.ccw(a[0], a[k1], a[k2]) != 0) break; //@gs.k2If
    hull.push(a[k2-1]);    // a[k2-1] is second extreme point //@gs.second

    // Graham scan; note that a[n-1] is extreme point different from a[0]
    for (int i = k2; i < n; i++) { //@gs.for
        Point2D top = hull.pop(); //@gs.top
        while (Point2D.ccw(hull.peek(), top, a[i]) <= 0) { //@gs.while
            top = hull.pop(); //@gs.drop
        }
        hull.push(top); //@gs.keep
        hull.push(a[i]); //@gs.push
    }

    assert isConvex(); //@gs.assert
}
`;
const pseudo = `
GrahamScan(points): //@gs
    a ← copy of points //@gs.copy
    sort a, lowest point first //@gs.sort
    sort the rest of a by angle around a[0], closer points first //@gs.polar
    hull ← stack with a[0] //@gs.first
    k1 ← first point different from a[0] //@gs.k1
    if there is none: stop //@gs.same
    k2 ← first point not on the line through a[0] and a[k1] //@gs.k2
    push a[k2-1] onto hull //@gs.second
    for i from k2 to n - 1: //@gs.for
        top ← pop from hull //@gs.top
        while hull.peek → top → a[i] is not a left turn: //@gs.while
            top ← pop from hull //@gs.drop
        push top onto hull //@gs.keep
        push a[i] onto hull //@gs.push
    done //@gs.assert
`;
const help = {
  'gs': 'Finds the convex hull of the points.',
  'gs.null': 'A sanity check.',
  'gs.empty': 'There has to be at least one point.',
  'gs.n': 'The number of points.',
  'gs.copy': 'Work on a copy, so that the caller\'s array stays as it is.',
  'gs.copyFor': 'Go through the points.',
  'gs.missing': 'A sanity check.',
  'gs.throw': 'Every point has to be there.',
  'gs.copyOne': 'Copy each one.',
  'gs.sort': 'Points are compared by y, and then by x. So the lowest one comes first, and if several are lowest, the leftmost of them.',
  'gs.polar': 'Sort the other points by the angle of the line from `a[0]` to them, counterclockwise. For equal angles, the closer point comes first.',
  'gs.first': 'Nothing is lower than `a[0]`, so it is a corner of the hull.',
  'gs.k1': 'The first point that is different from `a[0]`.',
  'gs.k1For': 'Skip copies of `a[0]`.',
  'gs.k1If': 'This one is different.',
  'gs.same': 'All the points are in the same place, so the hull is just that place.',
  'gs.k2': 'The first point that is not on the line through `a[0]` and `a[k1]`.',
  'gs.k2For': 'Skip the points on that line.',
  'gs.k2If': '`ccw` is 0 if the three points are on one line.',
  'gs.second': 'The last point on that line is the farthest one, so it is a corner.',
  'gs.for': 'Go around, one point at a time.',
  'gs.top': 'Take the newest corner off the stack, because it may have to go.',
  'gs.while': '`ccw` tells which way the path through three points turns. It is positive for a left turn, negative for a right turn, and 0 for none.',
  'gs.drop': 'No left turn, so `top` is not a corner. Look at the one before it.',
  'gs.keep': 'A left turn, so `top` stays for now.',
  'gs.push': 'The new point is a corner, at least until a later one proves otherwise.',
  'gs.assert': 'A sanity check, which only runs when Java assertions are turned on.',
};

export const ccw = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));

function run(points, t) {
  const n = points.length;
  let a = points.map((p, i) => ({ ...p, i })), hull = [], gone = [], rays = false, phase = 'Sort', sorted = false, closed = false;
  t.snapshot = ({ ex = [], cmp = [], turn = null } = {}) => {
    const at = p => a.indexOf(p), lines = [];
    if (rays) for (const p of a.slice(1)) lines.push({ a: 0, b: at(p), cls: 'seen' });
    hull.forEach((p, k) => { if (k) lines.push({ a: at(hull[k - 1]), b: at(p), cls: 'tree' }); });
    if (closed && hull.length > 2) lines.push({ a: at(hull.at(-1)), b: 0, cls: 'tree' });
    if (turn) lines.push({ a: at(turn[0]), b: at(turn[1]), cls: 'hot' }, { a: at(turn[1]), b: at(turn[2]), cls: 'hot' });
    return {
      phase, hull: hull.map(({ x, y }) => ({ x, y })),
      plane: { lines, pts: a.map((p, k) => ({ x: p.x, y: p.y, label: sorted ? k : '', cls: ex.includes(p) ? 'ex' : (hull.includes(p) ? 'done' : gone.includes(p) ? 'dim' : '') + (cmp.includes(p) ? ' cmp' : '') })) },
      strips: [{ name: 'hull', items: hull.map(p => ({ label: at(p), cls: 'done' })) }],
    };
  };
  const N = p => `point ${a.indexOf(p)}`;
  t.stack.push({ fn: 'GrahamScan', vars: { n } });
  t.step('gs.copy', `There are ${n} points.`);
  a.sort((p, q) => p.y - q.y || p.x - q.x);
  t.step('gs.sort', `The lowest point comes first${a[1].y === a[0].y ? '. Several are lowest, so take the leftmost of them' : ''}. Call it \`a[0]\`.`, { ex: [a[0]] });
  const base = a[0], polar = (p, q) => {
    const [dx1, dy1, dx2, dy2] = [p.x - base.x, p.y - base.y, q.x - base.x, q.y - base.y];
    if (dy1 === 0 && dy2 === 0) return dx1 >= 0 && dx2 < 0 ? -1 : dx2 >= 0 && dx1 < 0 ? 1 : 0;
    return -ccw(base, p, q);
  };
  a = [base, ...a.slice(1).sort(polar)];
  sorted = rays = true;
  t.step('gs.polar', 'Sort the other points by their angle around \`a[0]\`, counterclockwise. From now on, each point is called by its position in \`a[]\`.', { ex: [base] });
  hull = [base];
  phase = 'First corners';
  t.step('gs.first', 'Point 0 is the lowest, so it has to be a corner of the hull.', { ex: [base] });
  const same = p => p.x === base.x && p.y === base.y;
  let k1 = 1;
  while (k1 < n && same(a[k1])) k1++;
  t.set({ k1 });
  if (k1 === n) { closed = true; phase = 'Finished'; t.step('gs.same', 'All the points are in the same place, so the hull is just point 0.'); return; }
  if (k1 > 1) t.step('gs.k1', `Skip ${k1 === 2 ? 'point 1, which is' : `points 1 to ${k1 - 1}, which are`} in the same place as point 0.`, { cmp: a.slice(1, k1) });
  let k2 = k1 + 1;
  while (k2 < n && !ccw(base, a[k1], a[k2])) k2++;
  t.set({ k2 });
  t.step('gs.k2', k2 === k1 + 1 ? `${k2 < n ? `Points 0, ${k1} and ${k2} are not on one line, so \`k2\` is ${k2}.` : 'There are no other points.'}` : `Points ${Array.from({ length: k2 - k1 }, (_, i) => k1 + i).join(', ').replace(/, (\d+)$/, ' and $1')} are on one line with point 0. ${k2 < n ? `The first one off that line is ${k2}.` : 'That is all of them.'}`, { cmp: a.slice(k1, Math.min(n, k2 + 1)) });
  hull.push(a[k2 - 1]);
  gone = a.slice(1, k2 - 1);
  t.step('gs.second', `Point ${k2 - 1} is ${k2 - 1 > k1 ? 'the farthest one on its line' : 'the first one around'}, so it is a corner too.`, { ex: [a[k2 - 1]] });
  for (let i = k2; i < n; i++) {
    const p = a[i];
    phase = `Point ${i}`;
    let top = hull.at(-1);
    t.set({ i, top: a.indexOf(top) });
    for (;;) {
      const under = hull.at(-2), way = ccw(under, top, p);
      t.count('turns checked');
      const from = `From ${a.indexOf(under)} to ${a.indexOf(top)} to ${i}`;
      if (way > 0) { t.step('gs.while', `${from}, the path turns left. So ${N(top)} stays for now.`, { cmp: [under, top, p], turn: [under, top, p] }); break; }
      t.step('gs.while', `${from}, the path ${way ? 'turns right' : 'goes straight on'}. So ${N(top)} can't be a corner.`, { cmp: [under, top, p], turn: [under, top, p] });
      hull.pop();
      gone.push(top);
      top = hull.at(-1);
      t.set({ top: a.indexOf(top) });
      t.step('gs.drop', `Take ${N(gone.at(-1))} off the stack, and look at ${N(top)} next.`, { cmp: [top, p] });
    }
    hull.push(p);
    t.step('gs.push', `Put ${N(p)} on the stack.`, { ex: [p] });
  }
  closed = true;
  rays = false;
  phase = 'Finished';
  t.set({ i: undefined, top: undefined });
  t.step('gs.assert', hull.length > 2 ? `The hull has ${hull.length} corners: ${hull.map(p => a.indexOf(p)).join(', ')}. The other points are inside it, or on its edges.` : 'All the points are on one line, so the hull is just its two ends.');
}

export default {
  title: 'Graham scan',
  source: 'https://algs4.cs.princeton.edu/99hull/GrahamScan.java.html',
  section: 'https://algs4.cs.princeton.edu/99hull/',
  file: '99hull/GrahamScan.java',
  java, pseudo, help, run, parse: parsePoints,
  helpers: {},
  views: { Points: [planeView(), stripView()] },
  legend: [['', 'not reached yet'], ['done', 'on the stack'], ['cmp', 'turn being checked'], ['dim', 'not a corner']],
  input: pointsInput,
  demos: [
    { name: 'A cloud of points', text: pointsText('20 2, 38 8, 30 14, 46 20, 33 24, 40 34, 27 28, 22 36, 18 21, 9 30, 12 17, 3 18, 14 9, 25 18') },
    { name: 'One point removes several', text: pointsText('0 0, 40 4, 34 8, 30 13, 27 19, 25 26, 36 40, 4 32') },
    { name: 'Every point is a corner', text: pointsText('20 0, 32 4, 40 14, 40 26, 32 36, 20 40, 8 36, 0 26, 0 14, 8 4') },
    { name: 'A grid', text: pointsText('0 0, 10 0, 20 0, 30 0, 0 10, 10 10, 20 10, 30 10, 0 20, 10 20, 20 20, 30 20') },
    { name: 'All on one line', text: pointsText('15 15, 0 0, 30 30, 5 5, 20 20') },
    { name: 'Random points', text: () => randomPoints(14) },
  ],
  notes: {
    title: 'Convex hull with a Graham scan',
    about: 'Finds the convex hull of some points, which is the shape that a rubber band would take if it were stretched around all of them. It goes around the points in order of their angle, and drops every point where the path doesn\'t turn left.',
    facts: [
      ['Time', 'O(n log n), for sorting. The scan itself takes O(n).'],
      ['Extra memory', 'O(n), for the copy and the stack.'],
    ],
    watch: [
      'A point can come off the stack only once. So all the backward steps together are at most n, even though there is a loop inside a loop.',
      'Walking counterclockwise around a convex shape, every turn is a left turn. A right turn means that the last corner was a dent.',
      'Points on an edge of the hull, but not at a corner, are dropped too.',
      'It never works out an angle. To compare two of them, it checks which way three points turn, which takes only a few multiplications.',
      'Wrapping the points one corner at a time also works, but takes O(n) for every corner of the hull. That is better only if the hull has very few.',
    ],
  },
};
