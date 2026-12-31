import { canvas, el } from './svg.js';

// A machine with its states in one line. Links to the next state are straight unless they have
// `arc`. Longer ones go over the top, and the ones that lead back go underneath.
// state.auto = { states: [{ label, sub, cls }], links: [{ a, b, label, cls, arc }], ptr: { name: state } }
export const automatonView = () => host => {
  const c = canvas(host, 'The automaton');
  host.classList.add('v-tree');
  return ({ auto: s }) => {
    const [W, H] = c.size(), n = s.states.length, cw = Math.min(74, (W - 16) / n), left = (W - cw * n) / 2;
    const r = Math.max(6, Math.min(17, cw * .33)), y = H / 2, X = i => left + (i + .5) * cw;
    const most = f => Math.max(1, ...s.links.filter(f).map(l => Math.abs(l.b - l.a)));
    const up = most(l => l.b > l.a), down = most(l => l.b < l.a), labels = [];
    c.back.replaceChildren();
    const order = l => /hot/.test(l.cls) ? 1 : 0;
    for (const { a, b, label, cls = '', arc } of [...s.links].sort((p, q) => order(p) - order(q))) {
      const dir = b >= a ? -1 : 1, span = Math.abs(b - a), n = /hot/.test(cls) ? 5.5 : 4.5;
      const tip = (x, y, dx, dy) => { const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; c.back.append(el('polygon', { class: cls, points: `${x},${y} ${x - 9 * dx - n * dy},${y - 9 * dy + n * dx} ${x - 9 * dx + n * dy},${y - 9 * dy - n * dx}` })); };
      let at;
      if (a === b) {
        const h = Math.min(30, H / 2 - r - 14);
        c.back.append(el('path', { class: cls, d: `M${X(a) - r * .6} ${y - r * .8}C${X(a) - r * 1.5} ${y - r - h} ${X(a) + r * 1.5} ${y - r - h} ${X(a) + r * .7} ${y - r - 5}` }));
        tip(X(a) + r * .55, y - r * .85, -.4, 1);
        at = [X(a), y - r - h * .75 - 3];
      } else if (span === 1 && !arc && b > a) {
        c.back.append(el('path', { class: cls, d: `M${X(a) + r} ${y}L${X(b) - r - 7} ${y}` }));
        tip(X(b) - r - 1, y, 1, 0);
        at = [(X(a) + X(b)) / 2 - 3, y - 6];
      } else { // the control point of the curve is twice as far out as its middle
        const room = H / 2 - r - 16, k = dir < 0 ? up : down, high = Math.min(room, 14 + (k > 1 ? (span - 1) / (k - 1) : 0) * (room - 14), 12 + 20 * span);
        const x1 = X(a) - dir * r * .45, x2 = X(b) + dir * r * .45, y1 = y + dir * r * .9, y2 = y + dir * (r + 1), cx = (x1 + x2) / 2, cy = y1 + dir * 2 * high;
        const dx = x2 - cx, dy = y2 - cy, l = Math.hypot(dx, dy);
        c.back.append(el('path', { class: cls, d: `M${x1} ${y1}Q${cx} ${cy} ${x2 - dx / l * 7} ${y2 - dy / l * 7}` }));
        tip(x2, y2, dx, dy);
        at = [cx, y1 + dir * high + (dir > 0 ? 13 : -4)];
      }
      if (label) labels.push(el('text', { class: 'weight ' + cls, x: at[0], y: at[1] }, label));
    }
    c.back.append(...labels);
    const names = Object.groupBy(Object.entries(s.ptr ?? {}).filter(([, i]) => i != null), ([, i]) => i);
    for (const [i, p] of Object.entries(names)) c.back.append(el('text', { class: 'ptr', x: X(+i), y: y + r + 16 }, p.map(([k]) => k).join(',')));
    c.front.replaceChildren(...s.states.map((it, i) => {
      const g = el('g', { class: 'item ' + (it.cls ?? '') }), two = it.sub != null;
      g.style.transform = `translate(${X(i)}px,${y}px)`;
      g.append(el('circle', { r }), el('text', { y: two ? -r * .25 : 0, 'font-size': r * (two ? .85 : .95) }, it.label));
      if (two) g.append(el('text', { class: 'dist', y: r * .47, 'font-size': r * .6 }, it.sub));
      return g;
    }));
  };
};
