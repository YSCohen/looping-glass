import { canvas, el } from './svg.js';

// state: graph = { V, E: [{v, w, weight}], directed, pos: [[x, y]] in 0..1 }, cls = class per vertex,
//   ecls = class per edge, fmt = weight to text (left out if there are no weights),
//   under = text under each vertex number (optional),
//   line = the vertices in topological order, to line them up instead of using pos (optional)
export const graphView = ({ mayLineUp = true } = {}) => host => {
  const c = canvas(host, 'The graph');
  host.classList.add('v-tree');
  let t = null, frame = 0, bends = null; // t goes from 0, as drawn, to 1, lined up

  function draw(s, line) {
    const [W, H] = c.size(), { E, V, pos, directed } = s.graph;
    const R = Math.max(15, Math.min(21, W / (line ? 2.6 * V : 24), H / 12)), padX = R + 14, padY = R + 6;
    const at = pos.map(([x, y], v) => {
      const p = [padX + x * (W - 2 * padX), padY + y * (H - 2 * padY)];
      if (!line) return p;
      const lx = padX + line.indexOf(v) * (W - 2 * padX) / Math.max(1, V - 1);
      return [p[0] + (lx - p[0]) * t, p[1] + (H / 2 - p[1]) * t];
    });
    const order = ['idle', 'seen', '', 'best', 'tree', 'hot'], labels = [];
    c.back.replaceChildren();
    for (const i of [...E.keys()].sort((a, b) => order.indexOf(s.ecls[a]) - order.indexOf(s.ecls[b]))) {
      const { v, w, weight } = E[i], a = at[v], b = at[w], cls = s.ecls[i];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const bend = E.some(e => e.v === w && e.w === v) ? 26 : 0; // keep v→w and w→v apart
      const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) / len * bend;
      const my = (a[1] + b[1]) / 2 + (b[0] - a[0]) / len * bend + (line ? bends[i] * (H - 2 * padY) * t : 0);
      const toward = (p, k) => {
        const dx = mx - p[0], dy = my - p[1], l = Math.hypot(dx, dy) || 1;
        return [p[0] + dx / l * k, p[1] + dy / l * k, dx / l, dy / l];
      };
      const A = toward(a, R), T = toward(b, R + 1), B = directed ? toward(b, R + 11) : T, n = cls === 'tree' || cls === 'hot' ? 7 : 5;
      c.back.append(el('path', { class: cls, d: `M${A[0]} ${A[1]}Q${mx} ${my} ${B[0]} ${B[1]}` }));
      if (directed) c.back.append(el('polygon', { class: cls, points: `${T[0]},${T[1]} ${B[0] - B[3] * n},${B[1] + B[2] * n} ${B[0] + B[3] * n},${B[1] - B[2] * n}` }));
      if (!s.fmt) continue;
      const u = .4 + .1 * (line ? t : 0), q = [0, 1].map(z => (1 - u) ** 2 * A[z] + 2 * u * (1 - u) * [mx, my][z] + u * u * B[z]);
      const label = s.fmt(weight), lw = label.length * 7.9 + 4;
      labels.push(el('rect', { class: 'plate', x: q[0] - lw / 2, y: q[1] - 8, width: lw, height: 16 }),
        el('text', { class: 'weight ' + cls, x: q[0], y: q[1] + 5 }, label));
    }
    c.back.append(...labels);
    c.front.replaceChildren(...at.map(([x, y], v) => {
      const g = el('g', { class: 'item ' + s.cls[v] });
      g.style.transform = `translate(${x}px,${y}px)`;
      g.append(el('circle', { r: R }), el('text', { y: s.under ? -R * .25 : 0, 'font-size': R * (s.under ? .75 : .9) }, v));
      if (s.under) g.append(el('text', { class: 'dist', y: R * .45, 'font-size': Math.min(R * .55, 2.9 * R / Math.max(1, String(s.under[v]).length)) }, s.under[v]));
      return g;
    }));
  }

  let last = null;
  return s => {
    cancelAnimationFrame(frame);
    const to = mayLineUp && s.line ? 1 : 0;
    const line = mayLineUp && (s.line ?? (last?.graph === s.graph && t ? last.line : null)) || null;
    if (line && line !== last?.line) bends = arcs(s.graph.E, line);
    last = { graph: s.graph, line };
    if (t === null || matchMedia('(prefers-reduced-motion: reduce)').matches) t = to;
    if (!line) t = 0;
    const from = t, start = performance.now();
    const go = now => {
      const k = Math.min(1, Math.max(0, (now - start) / 600));
      t = from + (to - from) * k * k * (3 - 2 * k);
      draw(s, line);
      if (k < 1) frame = requestAnimationFrame(go);
    };
    if (from === to) draw(s, line); else go(start);
  };
};

// How far each edge curves away from the line of vertices: longest edges first, each on the
// side where it crosses fewer of the others.
function arcs(E, line) {
  const bend = [], sides = [[], []];
  E.map((e, i) => ({ i, a: line.indexOf(e.v), b: line.indexOf(e.w) })).sort((p, q) => (q.b - q.a) - (p.b - p.a)).forEach(k => {
    const n = k.b - k.a;
    if (n === 1) { bend[k.i] = 0; return; }
    const cost = sides.map(l => l.filter(o => (o.a < k.a && k.a < o.b && o.b < k.b) || (k.a < o.a && o.a < k.b && k.b < o.b)).length * 10 + l.length);
    const side = cost[0] <= cost[1] ? 0 : 1;
    sides[side].push(k);
    bend[k.i] = (side ? 1 : -1) * (.3 + .7 * (n - 1) / Math.max(1, line.length - 2));
  });
  return bend;
}
