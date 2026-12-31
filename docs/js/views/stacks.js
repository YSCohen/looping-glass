import { canvas, el, keyed } from './svg.js';

// Stacks side by side. Items fly between them.
// state: stacks = [{ name, items: [{ id, k }], loose }], cls = class per item id, n = number of items
// A loose one is a variable, drawn without walls and level with the top of the stacks.
export const stacksView = () => host => {
  const c = canvas(host, 'The stacks');
  return ({ stacks, cls, n }) => {
    const [W, H] = c.size(), m = stacks.length, bw = Math.min(200, (W - 16) / m), bx = (W - bw * m) / 2;
    const ih = Math.min(44, (H - 50) / (n + .5)), iw = Math.min(96, bw - 26), bh = ih * (n + .3), by = Math.max(10, (H - bh - 26) / 2), floor = by + bh;
    c.back.replaceChildren(...stacks.flatMap(({ name, loose }, j) => {
      const x = bx + (j + .5) * bw, half = iw / 2 + 7;
      return [
        loose ? el('rect', { class: 'hole', x: x - iw / 2, y: by + 2, width: iw, height: ih - 4, rx: 3 }) : el('path', { d: `M${x - half} ${by}V${floor}H${x + half}V${by}` }),
        el('text', { class: 'ptr', x, y: loose ? by + ih + 18 : floor + 20 }, name),
      ];
    }));
    keyed(c.front, stacks.flatMap(({ items, loose }, j) => items.map((it, q) => ({ ...it, key: String(it.id), x: bx + (j + .5) * bw, y: loose ? by + ih / 2 : floor - 4 - (q + .5) * ih }))), () => {
      const g = el('g');
      g.append(el('rect', { rx: 3 }), el('text'));
      return g;
    }, (g, it) => {
      const [r, t] = g.children, h = ih - 4;
      g.setAttribute('class', 'item ' + (cls[it.id] ?? ''));
      g.style.transform = `translate(${it.x}px,${it.y}px)`;
      for (const [k, v] of [['x', -iw / 2], ['y', -h / 2], ['width', iw], ['height', h]]) r.setAttribute(k, v);
      t.textContent = it.k;
      t.setAttribute('font-size', Math.min(18, h * .6));
    });
  };
};
