import { canvas, el, keyed } from './svg.js';

// A linked list. Each node is a box with the item on the left and its link on the right.
// state.list = { nodes: [{ id, k, next, cls }], ptr: { name: id or null } }
// `next` is the id of a node, or null. Nodes are drawn in the order given, whatever the links say.
export const linkedView = () => host => {
  const c = canvas(host, 'The linked list');
  host.classList.add('v-list');
  return ({ list }) => {
    host.hidden = !list; // a variant that has no linked list
    if (!list) return;
    const { nodes, ptr } = list, [W, H] = c.size(), n = nodes.length;
    const cw = Math.min(104, (W - 20) / Math.max(1, n)), w = cw * .66, h = Math.min(44, cw * .62), y = H / 2;
    const x0 = (W - cw * n) / 2 + cw * .17, col = new Map(nodes.map((x, i) => [x.id, i]));
    const x = i => x0 + i * cw, dot = i => x(i) + w * .82; // left edge, and where the link starts
    const names = {}, none = [];
    for (const [p, id] of Object.entries(ptr)) if (id === null) none.push(p); else (names[id] ??= []).push(p);
    c.back.replaceChildren();
    const tip = (px, py, dir, cls) => c.back.append(el('polygon', { class: cls, points: dir === 'right' ? `${px},${py} ${px - 9},${py - 5} ${px - 9},${py + 5}` : `${px},${py} ${px - 5},${py - 9} ${px + 5},${py - 9}` }));
    nodes.forEach((a, i) => {
      const cls = a.hot ? 'hot' : '';
      if (a.next == null) return;
      const j = col.get(a.next);
      if (j === i + 1) {
        c.back.append(el('path', { class: cls, d: `M${dot(i)} ${y}L${x(j) - 6} ${y}` }));
        tip(x(j) - 1, y, 'right', cls);
      } else { // anywhere else: over the top
        const x2 = x(j) + w * .35, up = y - h / 2 - 22 - 8 * Math.abs(j - i);
        c.back.append(el('path', { class: cls, d: `M${dot(i)} ${y}C${dot(i)} ${up} ${x2} ${up} ${x2} ${y - h / 2 - 7}` }));
        tip(x2, y - h / 2 - 1, 'down', cls);
      }
    });
    for (const [id, p] of Object.entries(names)) {
      const px = x(col.get(+id)) + w / 2;
      c.back.append(el('path', { d: `M${px} ${y + h / 2 + 22}L${px} ${y + h / 2 + 8}` }));
      c.back.append(el('polygon', { points: `${px},${y + h / 2 + 2} ${px - 5},${y + h / 2 + 11} ${px + 5},${y + h / 2 + 11}` }));
      p.forEach((name, q) => c.back.append(el('text', { class: 'ptr', x: px, y: y + h / 2 + 37 + 16 * q }, name)));
    }
    none.forEach((p, q) => c.back.append(el('text', { class: 'ptr', x: W / 2, y: y + (n ? h / 2 + 72 : 0) + 17 * q }, `${p} = null`)));
    keyed(c.front, nodes.map((it, i) => ({ ...it, key: String(it.id), i })), () => {
      const g = el('g');
      g.append(el('rect'), el('path', { class: 'part' }), el('text'), el('path', { class: 'part' }), el('circle', { class: 'dot', r: 3.5 }));
      return g;
    }, (g, it) => {
      const [r, bar, t, slash, d] = g.children, cut = w * .64;
      g.setAttribute('class', 'item ' + it.cls);
      g.style.transform = `translate(${x(it.i)}px,${y}px)`;
      for (const [k, v] of [['x', 0], ['y', -h / 2], ['width', w], ['height', h], ['rx', 3]]) r.setAttribute(k, v);
      bar.setAttribute('d', `M${cut} ${-h / 2}V${h / 2}`);
      slash.setAttribute('d', it.next == null ? `M${cut} ${h / 2}L${w} ${-h / 2}` : '');
      d.setAttribute('cx', w * .82);
      d.style.display = it.next == null ? 'none' : '';
      t.textContent = it.k;
      t.setAttribute('x', cut / 2);
      t.setAttribute('font-size', Math.min(17, h * .5, 1.5 * (cut - 4) / Math.max(1, String(it.k).length)));
    });
  };
};
