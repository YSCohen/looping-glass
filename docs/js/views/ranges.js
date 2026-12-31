import { canvas, el, keyed } from './svg.js';

// Boxes that each cover some neighboring positions of an array, above the array itself.
// state.ranges = { name, rows, first, values: [{ label, cls }], bars: [{ id, row, lo, hi, label, sub, corner, cls }] }
// lo and hi count from 0, and `first` is the index that the first position is shown with.
export const rangesView = () => host => {
  const c = canvas(host, 'The ranges that are stored');
  host.classList.add('v-tree');
  return ({ ranges: s }) => {
    const [W, H] = c.size(), left = 62, n = s.values.length, cw = Math.min(58, (W - left - 6) / n), vh = Math.min(30, cw * .9), foot = vh + 22;
    const gap = Math.min(62, (H - foot - 10) / s.rows), h = gap - 7, top = H - foot - 8 - gap * s.rows, X = i => left + i * cw;
    c.back.replaceChildren(el('text', { class: 'name', x: left - 8, y: H - 22 - vh / 2 + 5 }, s.name));
    s.values.forEach((v, i) => {
      const g = el('g', { class: 'item value ' + v.cls });
      g.style.transform = `translate(${X(i) + cw / 2}px,${H - 20 - vh / 2}px)`;
      g.append(el('rect', { x: 1 - cw / 2, y: -vh / 2, width: cw - 2, height: vh, rx: 2 }), el('text', { 'font-size': Math.min(15, 1.45 * (cw - 3) / String(v.label).length) }, v.label));
      c.back.append(g, el('text', { class: 'idx', x: X(i) + cw / 2, y: H - 5 }, i + s.first));
    });
    keyed(c.front, s.bars.map(b => ({ ...b, key: String(b.id) })), () => {
      const g = el('g');
      g.append(el('rect'), el('text'), el('text', { class: 'dist' }), el('text', { class: 'corner' }));
      return g;
    }, (g, b) => {
      const w = (b.hi - b.lo + 1) * cw - 3, [box, text, small, corner] = g.children, two = b.sub !== '';
      const room = Math.min(w, 200), fit = (most, l) => Math.min(most, 1.5 * (room - 4) / Math.max(1, String(l).length));
      g.setAttribute('class', 'item ' + b.cls);
      g.style.transform = `translate(${X(b.lo) + 1.5 + w / 2}px,${top + b.row * gap + h / 2}px)`;
      for (const [k, v] of [['x', -w / 2], ['y', -h / 2], ['width', w], ['height', h], ['rx', 3]]) box.setAttribute(k, v);
      const line = h > 40 && w < 70 ? h * .1 : 0; // leave room for the corner
      text.textContent = b.label;
      text.setAttribute('y', (two ? -h * .14 : 0) + line);
      text.setAttribute('font-size', fit(Math.min(17, h * .4), b.label));
      small.textContent = b.sub;
      small.setAttribute('y', h * .25 + line);
      small.setAttribute('font-size', fit(Math.min(12, h * .27), b.sub));
      corner.textContent = w > 34 ? b.corner : '';
      corner.setAttribute('x', -w / 2 + 3);
      corner.setAttribute('y', -h / 2 + 7);
    });
  };
};
