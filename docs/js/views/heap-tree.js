import { canvas, el, keyed, slotKeys } from './svg.js';

// Binary heap drawn as a tree. Slot i of state.a is heap position i+1, and
// links are drawn only among the first state.n positions. An item can have a small second
// label `sub`, and state.room leaves space for that many items.
export const heapTreeView = () => host => {
  const c = canvas(host, 'The heap as a binary tree');
  host.classList.add('v-tree');
  return s => {
    const [W, H] = c.size(), n = s.a.length;
    const depth = k => 31 - Math.clz32(k), deep = depth(s.room ?? n);
    const r = Math.max(9, Math.min(21, W / 2 ** deep / 2 - 3, H / (deep + 1) / 2 - 7));
    const top = r + 16, gap = deep ? (H - top - r - 18) / deep : 0;
    const at = k => { const d = depth(k), q = 2 ** d; return [(k - q + .5) * W / q, top + d * gap]; };
    const keys = slotKeys(s.a);
    c.back.replaceChildren();
    for (let k = 2; k <= s.n; k++) {
      const [x1, y1] = at(k >> 1), [x2, y2] = at(k);
      c.back.append(el('line', { x1, y1, x2, y2, class: s.cls[(k >> 1) - 1] === 'dim' ? 'dim' : '' }));
    }
    for (let k = 1; k <= n; k++) {
      const [x, y] = at(k), p = Object.keys(s.ptr).filter(q => s.ptr[q] === k - 1).join(',');
      const side = k === 1 || k % 2 ? 1 : -1;
      const t = 2 * k > n // leaves have room underneath, other nodes at the side
        ? el('text', { class: 'idx', x, y: y + r + 14 }, k)
        : el('text', { class: 'idx', x: x + side * (r + 3), y: y - r + 3, 'text-anchor': side > 0 ? 'start' : 'end' }, k);
      if (p) t.append(Object.assign(el('tspan', { class: 'ptr', dx: 5 }), { textContent: p }));
      c.back.append(t);
    }
    keyed(c.front, s.a.map((it, i) => ({ key: keys[i], k: it.k, sub: it.sub, i })), it => {
      const g = el('g');
      g.append(el('circle'), el('text'));
      if (it.sub != null) g.append(el('text', { class: 'dist' }));
      return g;
    }, (g, it) => {
      const [x, y] = at(it.i + 1);
      g.setAttribute('class', 'item ' + s.cls[it.i]);
      g.style.transform = `translate(${x}px,${y}px)`;
      g.children[0].setAttribute('r', r);
      g.children[1].textContent = it.k;
      g.children[1].setAttribute('font-size', Math.min(r * (it.sub == null ? .95 : .8), 2.7 * r / String(it.k).length));
      if (it.sub == null) return;
      g.children[1].setAttribute('y', -r * .22);
      for (const [q, v] of [['y', r * .5], ['font-size', r * .58]]) g.children[2].setAttribute(q, v);
      g.children[2].textContent = it.sub;
    });
  };
};
