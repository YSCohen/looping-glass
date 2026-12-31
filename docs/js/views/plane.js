import { canvas, el } from './svg.js';

// Points in the plane, with x to the right and y up, at the same scale.
// state.plane = { pts: [{ x, y, label, cls }], lines: [{ a, b, cls }], zones: [{ from, to, cls }], cut }
// Lines join two points by their place in pts. Zones cover all y between two values of x, and `cut` is one x.
export const planeView = () => host => {
  const c = canvas(host, 'The points');
  host.classList.add('v-tree');
  return ({ plane: { pts, lines, zones = [], cut } }) => {
    const [W, H] = c.size(), pad = 20, xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const k = Math.min((W - 2 * pad) / (x1 - x0 || 1), (H - 2 * pad) / (y1 - y0 || 1)), r = Math.min(12, W / 34);
    const X = x => W / 2 + (x - (x0 + x1) / 2) * k, Y = y => H / 2 - (y - (y0 + y1) / 2) * k, clip = v => Math.max(1, Math.min(W - 1, v));
    c.back.replaceChildren(
      ...zones.map(z => el('rect', { class: 'zone ' + z.cls, x: clip(X(z.from)), y: 1, width: Math.max(2, clip(X(z.to)) - clip(X(z.from))), height: H - 2 })),
      ...cut == null ? [] : [el('path', { class: 'best', d: `M${X(cut)} 1V${H - 1}` })],
      ...lines.map(({ a, b, cls }) => el('path', { class: cls, d: `M${X(pts[a].x)} ${Y(pts[a].y)}L${X(pts[b].x)} ${Y(pts[b].y)}` })));
    c.front.replaceChildren(...pts.map(p => {
      const g = el('g', { class: 'item ' + p.cls });
      g.style.transform = `translate(${X(p.x)}px,${Y(p.y)}px)`;
      g.append(el('circle', { r }), el('text', { 'font-size': r * 1.05 }, p.label));
      return g;
    }));
  };
};
