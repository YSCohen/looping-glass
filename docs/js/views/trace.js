import { canvas, el } from './svg.js';
import { columns } from './array.js';

// The history of a run: subarrays laid out in rows, in the same columns as the array.
// state: boxes = [{ row, lo, hi, label, versions: [{ step, keys, cls }] }], complete once recorded
//   n = array length, box = index of the current one, now = step
export const traceView = () => host => {
  const c = canvas(host, 'The history of the array');
  host.classList.add('v-trace');
  return s => {
    const [W, H] = c.size(), { cw, x0 } = columns(W, s.n);
    const rows = 1 + Math.max(...s.boxes.map(b => b.row)), h = Math.min(30, H / rows);
    c.back.replaceChildren();
    s.boxes.forEach((b, id) => {
      const v = b.versions.findLast(q => q.step <= s.now);
      if (!v) return;
      const y = b.row * h, g = el('g', { class: 'box' + (id === s.box ? ' now' : '') });
      if (b.label) g.append(el('text', { class: 'idx', x: x0 - 8, y: y + h / 2 + 4, 'text-anchor': 'end' }, b.label));
      v.keys.forEach((k, j) => {
        const x = x0 + (b.lo + j) * cw, text = String(k), cell = el('g', { class: 'cell ' + (v.cls?.[j] ?? '') });
        cell.append(el('rect', { x, y: y + 1.5, width: cw, height: h - 3 }),
          el('text', { x: x + cw / 2, y: y + h / 2, 'font-size': Math.min(15, h * .7, 1.5 * (cw - 4) / text.length) }, text));
        g.append(cell);
      });
      g.append(el('rect', { class: 'frame', x: x0 + b.lo * cw, y: y + 1.5, width: (b.hi - b.lo + 1) * cw, height: h - 3, rx: 3 }));
      c.back.append(g);
    });
  };
};
