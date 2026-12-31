import { canvas, el, keyed } from './svg.js';

// Tries and other trees. state.trie comes from drawTrie() in ../tries.js.
// state.ptr = { name: id } writes names above nodes (optional).
export const trieView = ({ name = 'The trie' } = {}) => host => {
  const c = canvas(host, name);
  host.classList.add('v-tree');
  return ({ trie: s, ptr }) => {
    host.hidden = !s; // a version without a trie
    if (!s) return;
    const [W, H] = c.size(), cw = Math.min(60, (W - 20) / Math.max(1, s.cols)), left = (W - cw * s.cols) / 2;
    const top = ptr ? 22 : 4, gap = Math.min(62, (H - top - 4) / Math.max(1, s.rows)), r = Math.max(6, Math.min(19, cw / 2 - 1.5, gap / 2 - 3));
    const at = n => [left + (n.col + .5) * cw, top + r + n.row * gap], node = new Map(s.items.map(n => [n.id, n]));
    const names = Object.groupBy(Object.keys(ptr ?? {}).filter(p => node.has(ptr[p])), p => ptr[p]);
    keyed(c.back, [...s.links.flatMap(l => [{ ...l, key: 'to' + l.b }, ...l.label ? [{ ...l, key: 'label' + l.b, text: true }] : []]), ...Object.entries(names).map(([id, p]) => ({ key: 'ptr' + id, id: +id, p }))], it => el(it.text || it.p ? 'text' : 'path'), (e, it) => {
      if (it.p) {
        const [x, y] = at(node.get(it.id)), text = it.p.join(','), half = 4.2 * text.length;
        for (const [k, v] of [['class', 'ptr'], ['x', Math.max(half, Math.min(W - half, x))], ['y', y - r - 5]]) e.setAttribute(k, v);
        e.textContent = text;
        return;
      }
      const [x1, y1] = at(node.get(it.a)), [x2, y2] = at(node.get(it.b));
      if (it.text) {
        for (const [k, v] of [['class', 'weight ' + it.cls], ['x', (x1 + x2) / 2 + (x2 < x1 ? -8 : 8)], ['y', (y1 + y2) / 2 + 3]]) e.setAttribute(k, v);
        e.textContent = it.label;
        return;
      }
      const d = `M${x1} ${y1}L${x2} ${y2}`;
      e.setAttribute('d', d);
      e.style.d = `path("${d}")`;
      e.setAttribute('class', it.cls);
    });
    keyed(c.front, s.items.map(n => ({ ...n, key: String(n.id) })), () => {
      const g = el('g');
      g.append(el('circle'), el('text'), el('text', { class: 'dist' }));
      return g;
    }, (g, it) => {
      const [x, y] = at(it), [circle, text, small] = g.children, two = it.sub !== '';
      g.setAttribute('class', 'item ' + it.cls);
      g.style.transform = `translate(${x}px,${y}px)`;
      circle.setAttribute('r', r);
      text.textContent = it.label;
      text.setAttribute('y', two && it.label !== '' ? -r * .25 : 0);
      text.setAttribute('font-size', Math.min(r * (two ? .85 : 1), 2.7 * r / Math.max(1, it.label.length)));
      small.textContent = it.sub;
      small.setAttribute('y', it.label === '' ? 0 : r * .47);
      small.setAttribute('font-size', Math.min(r * .62, 2.6 * r / Math.max(1, it.sub.length)));
    });
  };
};
