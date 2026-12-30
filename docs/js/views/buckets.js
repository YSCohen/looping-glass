import { canvas, el, keyed } from './svg.js';
import { columns } from './array.js';

// An array above a row of buckets. Items fly between the two.
// state: a = [{id, k} or null], out = [{id, k}] in no slot of a (drawn in their bucket),
//   buckets = [{ label, items: [{id, k}] }], cls = class per item id, width = digits to pad to, digit = lit digit (0 = last)
export const bucketsView = () => host => {
  const c = canvas(host, 'The array a[] and the buckets');
  host.classList.add('v-buckets');
  return s => {
    const [W, H] = c.size(), n = s.a.length, { cw, x0 } = columns(W, n), h = Math.min(36, cw), ay = 24 + h / 2;
    const m = s.buckets.length, bw = Math.min(96, (W - 16) / m), bx = (W - bw * m) / 2, by = ay + h / 2 + 26, bh = H - by - 22;
    const ih = Math.min(30, bh / Math.max(5, s.most)), iw = Math.min(bw - 10, 64);
    c.back.replaceChildren(el('text', { class: 'name', x: x0 - 8, y: ay + 5 }, 'a[]'));
    for (let i = 0; i < n; i++) {
      const x = x0 + i * cw;
      c.back.append(el('text', { class: 'idx', x: x + cw / 2, y: 14 }, i), el('rect', { class: 'hole', x: x + 1.5, y: ay - h / 2, width: cw - 3, height: h, rx: 3 }));
    }
    s.buckets.forEach((b, j) => {
      const x = bx + j * bw;
      c.back.append(el('path', { class: j === s.bucket ? 'hot' : '', d: `M${x + 3} ${by}V${by + bh}H${x + bw - 3}V${by}` }),
        el('text', { class: 'idx', x: x + bw / 2, y: by + bh + 16, 'font-size': 12 }, b.label));
    });
    const items = [
      ...s.a.flatMap((it, i) => it ? [{ ...it, x: x0 + (i + .5) * cw, y: ay, w: cw - 3, h }] : []),
      ...s.buckets.flatMap((b, j) => b.items.map((it, q) => ({ ...it, x: bx + (j + .5) * bw, y: by + bh - 4 - (q + .5) * ih, w: iw, h: ih - 3 }))),
    ];
    keyed(c.front, items.map(it => ({ ...it, key: String(it.id) })), () => {
      const g = el('g');
      g.append(el('rect', { rx: 3 }), el('text'));
      return g;
    }, (g, it) => {
      g.setAttribute('class', 'item ' + (s.cls[it.id] ?? ''));
      g.style.transform = `translate(${it.x}px,${it.y}px)`;
      const [r, t] = g.children, text = String(it.k).padStart(s.width ?? 0, '0');
      for (const [k, v] of [['x', -it.w / 2], ['y', -it.h / 2], ['width', it.w], ['height', it.h]]) r.setAttribute(k, v);
      const at = text.length - 1 - s.digit; // NaN if no digit is lit
      t.replaceChildren(...[...text].map((ch, i) => Object.assign(el('tspan', i === at ? { class: 'lit' } : {}), { textContent: ch })));
      t.setAttribute('font-size', Math.min(17, it.h * .6, 1.5 * (it.w - 4) / text.length));
    });
  };
};
