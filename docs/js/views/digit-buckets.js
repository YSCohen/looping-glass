import { canvas, el, keyed } from './svg.js';

// One queue per digit, drawn as rows. The front of each queue is on the left.
// state.boxes = { rows: [[{id, k}]], d = position of the current digit, len = length of the keys, most = longest queue, row, cur }
export const digitBucketsView = () => host => {
  const c = canvas(host, 'The buckets, one per digit');
  host.classList.add('v-strings');
  return ({ boxes: s }) => {
    host.hidden = !s; // a version without buckets
    if (!s) return;
    const [W, H] = c.size(), top = 20, h = Math.min(30, (H - top) / s.rows.length), left = 30;
    const w = Math.min(14 * s.len + 10, (W - left) / s.most), cw = (w - 10) / s.len, y = r => top + (r + .5) * h;
    c.back.replaceChildren(el('text', { class: 'name', x: 6, y: 13, style: 'text-anchor:start' }, 'buckets'));
    s.rows.forEach((_, r) => c.back.append(
      el('text', { class: r === s.row ? 'ptr' : 'idx', x: 14, y: y(r) + 4 }, r),
      el('path', { class: r === s.row ? 'hot' : '', d: `M${W - 1} ${y(r) - h / 2 + 2}H${left - 4}V${y(r) + h / 2 - 2}H${W - 1}` })));
    keyed(c.front, s.rows.flatMap((items, r) => items.map((it, i) => ({ ...it, r, i, key: String(it.id) }))), it => {
      const g = el('g');
      g.append(el('rect'), ...[...it.k].map(ch => el('text', {}, ch)));
      return g;
    }, (g, it) => {
      g.setAttribute('class', 'item row E' + (it.id === s.cur ? ' cur' : ''));
      g.style.transform = `translate(${left + it.i * w}px,${y(it.r)}px)`;
      const [rect, ...digits] = g.children;
      for (const [k, v] of [['x', 0], ['y', -h / 2 + 4], ['width', w - 3], ['height', h - 8], ['rx', 3]]) rect.setAttribute(k, v);
      digits.forEach((t, j) => {
        t.setAttribute('x', 3.5 + (j + .5) * cw);
        t.setAttribute('font-size', Math.min(16, cw * 1.45, (h - 8) * .85));
        t.setAttribute('class', j < s.d ? 'pre' : j === s.d ? 'd' : '');
      });
    });
  };
};
