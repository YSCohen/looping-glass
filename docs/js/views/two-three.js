import { canvas, el, keyed } from './svg.js';

// The 2-3 tree that a red-black tree stands for. state.tree comes from drawer() in ../tree.js.
export const twoThreeView = () => host => {
  const c = canvas(host, 'The same tree as a 2-3 tree');
  host.classList.add('v-tree');
  return ({ tree: s }) => {
    const { groups, links, rows } = s.folded, [W, H] = c.size(), top = 14;
    const cw = Math.min(56, (W - 24) / Math.max(1, s.cols)), left = (W - cw * s.cols) / 2;
    const gap = Math.min(80, (H - top - 6) / Math.max(1, rows)), w = Math.min(34, cw - 3), h = Math.max(16, Math.min(32, gap - 14));
    const at = g => [left + (g.col + .5) * cw, top + h / 2 + g.row * gap];
    const item = new Map(s.items.map(n => [n.id, n]));
    keyed(c.back, links.map(l => ({ ...l, key: 'to' + groups[l.to].keys[0] })), () => el('path'), (e, l) => {
      const g = groups[l.from], [x1, y1] = at(g), [x2, y2] = at(groups[l.to]);
      const d = `M${x1 + (l.gap - g.keys.length / 2) * w} ${y1 + h / 2}L${x2} ${y2 - h / 2}`;
      e.setAttribute('d', d);
      e.style.d = `path("${d}")`;
    });
    keyed(c.front, groups.flatMap(g => g.keys.map((id, i) => ({ ...item.get(id), key: String(id), g, i }))), () => {
      const g = el('g');
      g.append(el('rect'), el('text'));
      return g;
    }, (e, it) => {
      const [x, y] = at(it.g), [r, t] = e.children;
      e.setAttribute('class', 'item ' + it.cls);
      e.style.transform = `translate(${x + (it.i + .5 - it.g.keys.length / 2) * w}px,${y}px)`;
      for (const [k, v] of [['x', -w / 2], ['y', -h / 2], ['width', w], ['height', h], ['rx', 3]]) r.setAttribute(k, v);
      t.textContent = it.k;
      t.setAttribute('font-size', Math.min(17, h * .6, 1.5 * (w - 4) / String(it.k).length));
    });
  };
};
