import { canvas, el, keyed, slotKeys } from './svg.js';

// An array of strings, one per row. `from` picks the state below out of a bigger one.
// state: a = [{id, k} or null], cls = class per slot, d = current character, lo, hi, ptr = {name: slot}
// A pointer can also lead to slot n, just past the end.
export const stringsView = ({ name = '', from = s => s } = {}) => host => {
  const c = canvas(host, `The array ${name || 'a[]'}, one string per row`);
  host.classList.add('v-strings');
  return state => {
    const s = from(state);
    host.hidden = !s; // an array that this version does not have
    if (!s) return;
    const top = name ? 20 : 0, n = s.a.length, L = (s.len ?? Math.max(4, ...s.a.map(x => x.k.length))) + 2;
    const [W, H] = c.size(), h = Math.min(30, (H - top) / (n + 1)), cw = Math.min(14, (W - 104) / L);
    const left = 96 + Math.max(0, (W - 104 - cw * L) / 2), y = i => top + (i + .5) * h;
    c.back.replaceChildren();
    if (name) c.back.append(el('text', { class: 'name', x: left - 4, y: 13, style: 'text-anchor:start' }, name));
    for (let i = 0; i <= n; i++) {
      if (i < n) c.back.append(el('text', { class: 'idx', x: left - 14, y: y(i) + 4 }, i));
      const p = Object.keys(s.ptr).filter(q => s.ptr[q] === i).join(',');
      if (p) c.back.append(el('text', { class: 'ptr', x: left - 26, y: y(i) + 4, style: 'text-anchor:end' }, p));
    }
    const full = s.a.flatMap((it, i) => it ? [{ ...it, i }] : []), keys = slotKeys(full);
    keyed(c.front, full.map((it, j) => ({ ...it, key: keys[j] })), it => {
      const g = el('g');
      g.append(el('rect'), ...[...it.k].map(ch => el('text', {}, ch)), el('text', {}, '−1'));
      return g;
    }, (g, { i, k }) => {
      g.setAttribute('class', 'item row ' + s.cls[i]);
      g.style.transform = `translate(${left}px,${y(i)}px)`;
      const [r, ...chars] = g.children, on = i >= s.lo && i <= s.hi;
      for (const [q, v] of [['x', -4], ['y', -h / 2 + 1.5], ['width', L * cw], ['height', h - 3], ['rx', 3]]) r.setAttribute(q, v);
      chars.forEach((t, j) => {
        t.setAttribute('x', (j + .5) * cw + (j === k.length ? 4 : 0));
        t.setAttribute('font-size', Math.min(16, cw * 1.45, h * .72) * (j === k.length ? .8 : 1));
        t.setAttribute('class', on && j < s.d ? 'pre' : on && j === s.d ? 'd' : '');
        if (j === k.length) t.style.display = on && j === s.d ? '' : 'none';
      });
    });
  };
};
