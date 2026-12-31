import { canvas, el } from './svg.js';

// The keys after each pass, one column per pass. The digits that are in order so far are not faded.
// state: passes = [{ label, d, keys }], len = length of the keys, total = number of columns to leave room for
export const passesView = () => host => {
  const c = canvas(host, 'The keys after each pass');
  host.classList.add('v-strings');
  return ({ passes, len, total }) => {
    const [W, H] = c.size(), top = 22, n = passes[0].keys.length, h = Math.min(30, (H - top) / n);
    const gap = Math.min(170, W / total), cw = Math.min(14, (gap - 14) / len), left = (W - gap * total) / 2;
    c.back.replaceChildren(...passes.flatMap(({ label, d, keys }, p) => {
      const x = left + (p + .5) * gap - len * cw / 2, now = p === passes.length - 1;
      return [el('text', { class: 'idx', x: left + (p + .5) * gap, y: 13 }, label), ...keys.map((k, i) => {
        const g = el('g', { class: 'item row ' + (now ? 'E' : 'U'), style: `transform:translate(${x}px,${top + (i + .5) * h}px)` });
        g.append(el('rect', { x: -4, y: -h / 2 + 1.5, width: len * cw + 8, height: h - 3, rx: 3 }), ...[...k].map((ch, j) =>
          el('text', { x: (j + .5) * cw, 'font-size': Math.min(16, cw * 1.45, h * .72), class: j < d ? 'pre' : j === d ? 'd' : '' }, ch)));
        return g;
      })];
    }));
  };
};
