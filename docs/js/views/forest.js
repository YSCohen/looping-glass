import { canvas, el, keyed } from './svg.js';

// Trees given by parent links.
// state: parent, size (optional), cls = class per element, hot = elements whose link is lit, ptr = {name: element}
export const forestView = () => host => {
  const c = canvas(host, 'The trees formed by the parent links');
  host.classList.add('v-tree');
  return s => {
    const [W, H] = c.size(), n = s.parent.length;
    const kids = s.parent.map(() => []), roots = [];
    s.parent.forEach((p, i) => (p === i ? roots : kids[p]).push(i));
    let col = 0, deep = 0;
    const x = [], level = [];
    const place = (i, d) => {
      level[i] = d;
      deep = Math.max(deep, d);
      if (!kids[i].length) { x[i] = col++; return; }
      kids[i].forEach(k => place(k, d + 1));
      x[i] = (x[kids[i][0]] + x[kids[i].at(-1)]) / 2;
    };
    roots.forEach(r => place(r, 0));

    const cw = Math.min(84, W / col), left = (W - cw * col) / 2, top = 60;
    const r = Math.max(9, Math.min(20, W / n / 2 - 3, (H - top) / (deep + 1) / 2 - 2));
    const gap = deep ? Math.min(74, (H - top - r - 18) / deep) : 0;
    const at = i => [left + (x[i] + .5) * cw, top + level[i] * gap];

    keyed(c.back, [
      ...s.parent.flatMap((p, i) => p === i ? [] : [{ key: 'link' + i, i, p }]),
      ...(s.size ? roots : []).map(i => ({ key: 'size' + i, i })),
      ...Object.entries(Object.groupBy(Object.keys(s.ptr), k => s.ptr[k])).map(([i, names]) => ({ key: 'ptr' + i, i: +i, names })),
    ], it => it.p != null ? el('path') : el('text'), (e, it) => {
      const [x1, y1] = at(it.i);
      if (it.p != null) {
        const [x2, y2] = at(it.p), d = `M${x1} ${y1}L${x2} ${y2}`;
        e.setAttribute('d', d);
        e.style.d = `path("${d}")`; // lets CSS animate it, where supported
        e.setAttribute('class', s.hot.includes(it.i) ? 'hot' : '');
        return;
      }
      e.setAttribute('class', it.names ? 'ptr' : 'idx');
      e.setAttribute('x', x1);
      e.setAttribute('y', !it.names ? y1 - r - 8 : s.parent[it.i] === it.i ? y1 - r - (s.size ? 23 : 8) : y1 + r + 15);
      e.textContent = it.names ? it.names.join(',') : `size ${s.size[it.i]}`;
    });
    keyed(c.front, s.parent.map((_, i) => ({ key: String(i), i })), () => {
      const g = el('g');
      g.append(el('circle'), el('text'));
      return g;
    }, (g, { i }) => {
      const [px, py] = at(i);
      g.setAttribute('class', 'item ' + s.cls[i]);
      g.style.transform = `translate(${px}px,${py}px)`;
      g.children[0].setAttribute('r', r);
      g.children[1].textContent = i;
      g.children[1].setAttribute('font-size', r * .95);
    });
  };
};
