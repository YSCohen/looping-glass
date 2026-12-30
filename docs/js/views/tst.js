import { canvas, el } from './svg.js';

// Turn the recorded calls of 3-way string quicksort into a ternary search trie.
// Each partition is one node. A pivot of -1 marks its parent as the end of a string.
// calls: [{ kind: 'R'|'L'|'E'|'G', par, d, v, words, step }], v = null if it never partitioned
export function buildTrie(calls, sorted) {
  const nodes = [], at = [], kids = calls.map(() => ({}));
  calls.forEach(c => { if (c.par >= 0) kids[c.par][c.kind] = c; });
  const make = (ch, step, rest) => { const x = { ch, step, rest }; nodes.push(x); return x; };
  // Characters of strings that were finished without partitioning.
  const put = (x, w, j, step, mid) => {
    if (j === w.length) { if (mid) mid.key = w; return x; }
    x ??= make(w[j], step, true);
    if (w[j] < x.ch) x.L = put(x.L, w, j, step, mid);
    else if (w[j] > x.ch) x.G = put(x.G, w, j, step, mid);
    else x.E = put(x.E, w, j + 1, step, x);
    return x;
  };
  const convert = (c, mid) => {
    if (!c) return;
    const k = kids[c.id];
    if (c.v === null) {
      let x;
      for (const w of c.words) x = put(x, w, c.d, c.step, mid);
      at[c.id] = x || mid;
      return x;
    }
    if (c.v < 0) {
      mid.key = c.words[0];
      at[c.id] = mid;
      return convert(k.G, mid);
    }
    const x = at[c.id] = make(String.fromCharCode(c.v), c.step, false);
    x.L = convert(k.L, mid);
    x.E = convert(k.E, x);
    x.G = convert(k.G, mid);
    return x;
  };
  const root = convert(calls[0], null);
  let deep = 0;
  const place = (x, left, y, kind) => {
    x.kind = kind;
    x.y = y;
    deep = Math.max(deep, y);
    let e = left;
    if (x.L) e = place(x.L, e, y + 1, 'L');
    if (x.E) { e = place(x.E, e, y + 1, 'E'); x.x = x.E.x; } else x.x = e++;
    return x.G ? place(x.G, e, y + 1, 'G') : e;
  };
  const cols = place(root, 0, 0, 'E');
  for (const x of nodes) if (x.key != null) { x.lo = sorted.indexOf(x.key); x.hi = sorted.lastIndexOf(x.key); }
  return { nodes, at, cols, deep };
}

// state: calls (complete once the run has been recorded), call = current one, now = step, fin = finished slots
export const tstView = () => host => {
  const c = canvas(host, 'The ternary search trie traced out by the calls');
  host.classList.add('v-tst');
  c.back.setAttribute('class', 'tst');
  let calls, T;
  return s => {
    if (calls !== s.calls) {
      calls = s.calls;
      T = buildTrie(calls, s.a.map(x => x.k).sort((a, b) => a < b ? -1 : a > b ? 1 : 0));
    }
    const [W, H] = c.size(), cw = Math.min(70, (W - 24) / T.cols), gap = Math.min(48, (H - 10) / (T.deep + 1));
    const r = Math.max(6, Math.min(14, cw / 2 - 1, gap / 2 - 2)), left = (W - 24 - cw * T.cols) / 2;
    const X = x => left + (x.x + .5) * cw, Y = x => (x.y + .5) * gap;
    const path = new Set();
    for (let k = s.call; k >= 0; k = calls[k].par) path.add(T.at[k]);
    const now = T.at[s.call], lines = [], dots = [];
    for (const x of T.nodes.filter(q => q.step <= s.now)) {
      for (const k of ['L', 'E', 'G']) if (x[k] && x[k].step <= s.now)
        lines.push(el('line', { class: k, x1: X(x), y1: Y(x), x2: X(x[k]), y2: Y(x[k]) }));
      const g = el('g', { class: [x.rest && 'rest', x.key != null && 'key', path.has(x) && 'path', x === now && 'now'].filter(Boolean).join(' ') });
      g.append(el('circle', { cx: X(x), cy: Y(x), r }), el('text', { x: X(x), y: Y(x), 'font-size': r * 1.1 }, x.ch));
      if (x.key != null && s.fin.includes(x.lo))
        g.append(el('text', { class: 'idx', ...(x.E ? { x: X(x) + r + 4, y: Y(x) } : { x: X(x), y: Y(x) + r + 9, 'text-anchor': 'middle' }) }, x.hi > x.lo ? `${x.lo}–${x.hi}` : x.lo));
      dots.push(g);
    }
    c.back.replaceChildren(...lines, ...dots);
  };
};
