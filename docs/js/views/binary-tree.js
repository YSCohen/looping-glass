import { canvas, el, keyed } from './svg.js';

// A binary search tree. state.tree comes from drawer() in ../tree.js.
export const binaryTreeView = () => host => {
  const c = canvas(host, 'The binary search tree');
  host.classList.add('v-tree');
  let drawn = [], made = 0;
  return ({ tree: s }) => {
    const [W, H] = c.size(), top = 26;
    const cw = Math.min(56, (W - 24) / Math.max(1, s.cols)), left = (W - cw * s.cols) / 2;
    const gap = Math.min(72, (H - top - 8) / Math.max(1, s.rows)), r = Math.max(8, Math.min(20, cw - 3, gap / 2 - 3));
    const at = n => [left + (n.col + .5) * cw, top + r / 2 + n.row * gap];
    const node = new Map(s.items.map(n => [n.id, n])), root = s.items.find(n => n.row === 0);
    // Each link takes over a line from the last drawing: the one between the same two nodes, or else
    // the one from the same side of the upper node, or else the one to the same lower node.
    const links = s.links.map(l => ({ ...l })), free = new Set(drawn);
    for (const same of [(l, o) => l.a === o.a && l.b === o.b, (l, o) => l.a === o.a && l.side === o.side, (l, o) => l.b === o.b]) {
      for (const l of links) {
        const o = l.key ? null : [...free].find(o => same(l, o));
        if (o) { l.key = o.key; free.delete(o); }
      }
    }
    for (const l of links) l.key ??= 'link' + made++;
    drawn = [...links];
    if (root?.red) links.push({ key: 'stub', stub: true, cls: 'red' });
    const names = Object.groupBy(Object.keys(s.ptr), p => s.ptr[p]);
    keyed(c.back, [...links, ...Object.entries(names).map(([id, p]) => ({ key: 'ptr' + id, id: +id, p }))], it => el(it.p ? 'text' : 'path'), (e, it) => {
      if (it.p) {
        const [x, y] = at(node.get(it.id));
        for (const [k, v] of [['class', 'ptr'], ['x', x + r + 9], ['y', y - r + 3]]) e.setAttribute(k, v);
        e.textContent = it.p.join(',');
        return;
      }
      const [x2, y2] = at(it.stub ? root : node.get(it.b)), [x1, y1] = it.stub ? [x2, y2 - r - 14] : at(node.get(it.a));
      // Halfway through a rotation a link can lead up the page, so it gets an arrowhead.
      // Other links have one of size 0, so that every path has the same parts and can be animated.
      const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, up = y2 < y1;
      const n = up ? Math.min(12, r * .6) : 0, tx = x2 - ux * (up ? r + 2 : 0), ty = y2 - uy * (up ? r + 2 : 0), bx = tx - ux * n, by = ty - uy * n, w = n * .6;
      const d = `M${x1} ${y1}L${tx} ${ty}M${bx - uy * w} ${by + ux * w}L${tx} ${ty}L${bx + uy * w} ${by - ux * w}`;
      e.setAttribute('d', d);
      e.style.d = `path("${d}")`;
      e.setAttribute('class', it.cls);
    });
    keyed(c.front, s.items.map(n => ({ ...n, key: String(n.id) })), it => {
      const g = el('g');
      g.append(el('circle'), el('text'));
      if (it.sub != null) g.append(el('text', { class: 'dist' }));
      return g;
    }, (g, it) => {
      const [x, y] = at(it), [circle, text, small] = g.children;
      g.setAttribute('class', 'item ' + it.cls);
      g.style.transform = `translate(${x}px,${y}px)`;
      circle.setAttribute('r', r);
      text.textContent = it.k;
      text.setAttribute('font-size', Math.min(r * (small ? .85 : .95), 2.7 * r / String(it.k).length));
      if (!small) return;
      text.setAttribute('y', -r * .22);
      small.setAttribute('y', r * .5);
      small.setAttribute('font-size', r * .6);
      small.textContent = it.sub;
    });
  };
};
