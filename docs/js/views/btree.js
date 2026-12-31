import { canvas, el, keyed } from './svg.js';

// A B-tree. state.btree = { nodes: [{ id, row, x, cls, cells: [{ id, k, sub, cls }] }], links: [{ a, i, b, cls }], cols, rows }
// x is the left end of a node, counted in cells. A link leads from cell i of node a to node b.
export const btreeView = () => host => {
  const c = canvas(host, 'The B-tree');
  host.classList.add('v-tree');
  return ({ btree: s }) => {
    const [W, H] = c.size(), cw = Math.min(46, (W - 16) / Math.max(1, s.cols)), left = (W - cw * s.cols) / 2;
    const h = Math.min(40, Math.max(24, cw * .95)), gap = Math.min(105, (H - h - 16) / Math.max(1, s.rows - 1)), node = new Map(s.nodes.map(n => [n.id, n]));
    const X = n => left + n.x * cw, Y = n => 8 + n.row * gap, width = n => Math.max(1, n.cells.length) * cw;
    keyed(c.back, [...s.links.map(l => ({ ...l, key: 'to' + l.b })), ...s.nodes.map(n => ({ ...n, key: 'node' + n.id }))], it => el(it.cells ? 'rect' : 'path'), (e, it) => {
      if (it.cells) {
        for (const [k, v] of [['class', 'bnode ' + it.cls], ['x', X(it) - 3], ['y', Y(it) - 3], ['width', width(it) + 6], ['height', h + 6], ['rx', 5]]) e.setAttribute(k, v);
        return;
      }
      const a = node.get(it.a), b = node.get(it.b), d = `M${X(a) + (it.i + .5) * cw} ${Y(a) + h}L${X(b) + width(b) / 2} ${Y(b)}`;
      e.setAttribute('d', d);
      e.style.d = `path("${d}")`;
      e.setAttribute('class', it.cls);
    });
    keyed(c.front, s.nodes.flatMap(n => n.cells.map((x, i) => ({ ...x, key: String(x.id), x: X(n) + (i + .5) * cw, y: Y(n) + h / 2 }))), () => {
      const g = el('g');
      g.append(el('rect'), el('text'), el('text', { class: 'dist' }));
      return g;
    }, (g, it) => {
      const [box, text, small] = g.children, two = it.sub !== '';
      g.setAttribute('class', 'item ' + it.cls);
      g.style.transform = `translate(${it.x}px,${it.y}px)`;
      for (const [k, v] of [['x', -cw / 2 + 1], ['y', -h / 2], ['width', cw - 2], ['height', h], ['rx', 3]]) box.setAttribute(k, v);
      text.textContent = it.k;
      text.setAttribute('y', two ? -h * .15 : 0);
      text.setAttribute('font-size', Math.min(h * .45, 1.5 * (cw - 4) / String(it.k).length));
      small.textContent = it.sub;
      small.setAttribute('y', h * .28);
      small.setAttribute('font-size', Math.min(h * .3, 1.5 * (cw - 4) / Math.max(1, String(it.sub).length)));
    });
  };
};
