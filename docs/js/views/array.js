import { canvas, el, keyed, slotKeys } from './svg.js';

// Where the slots go. The trace view uses the same columns, so they line up.
export function columns(W, n) {
  const left = 52, cw = Math.min(52, (W - left - 8) / n);
  return { cw, x0: left + (W - left - 8 - cw * n) / 2 };
}

// state: a = [{id, k, label?} or null], cls = class per slot, ptr = {name: slot}, end = name of a pointer just past the end
// `from` picks that out of a bigger state. Empty slots are drawn as holes.
export const arrayView = ({ name, above, below, from = s => s }) => host => {
  const c = canvas(host, `The array ${name}`);
  host.classList.add('v-array');
  return state => {
    const s = from(state);
    host.hidden = !s; // an array that this variant does not have
    if (!s) return;
    const [W, H] = c.size(), n = s.a.length, { cw, x0 } = columns(W, n), h = Math.min(44, cw * 1.1), y = H / 2 - h / 2;
    const box = r => { for (const [k, v] of [['x', -cw / 2 + 1.5], ['y', -h / 2], ['width', cw - 3], ['height', h], ['rx', 3]]) r.setAttribute(k, v); };
    c.back.replaceChildren(el('text', { class: 'name', x: x0 - 8, y: H / 2 + 5 }, name));
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + .5) * cw;
      if (!s.a[i]) {
        const r = el('rect', { class: 'hole ' + (s.cls[i] || '') });
        box(r);
        r.style.transform = `translate(${x}px,${H / 2}px)`;
        c.back.append(r);
      }
      if (above) c.back.append(el('text', { class: 'idx', x, y: y - 8 }, above(i, state)));
      if (below) c.back.append(el('text', { class: 'idx faint', x, y: y + h + 16 }, below(i, state)));
      const p = Object.keys(s.ptr).filter(q => s.ptr[q] === i).join(',');
      if (p) c.back.append(el('text', { class: 'ptr', x, y: y - 24 }, p));
    }
    if (s.end) c.back.append(el('text', { class: 'ptr', x: x0 + n * cw + 6, y: y - 24 }, s.end));
    const full = s.a.flatMap((it, i) => it ? [{ ...it, i }] : []), keys = slotKeys(full);
    keyed(c.front, full.map((it, j) => ({ ...it, key: keys[j] })), () => {
      const g = el('g');
      g.append(el('rect'), el('text'));
      return g;
    }, (g, it) => {
      g.setAttribute('class', 'item ' + s.cls[it.i]);
      g.style.transform = `translate(${x0 + (it.i + .5) * cw}px,${H / 2}px)`;
      const [r, t] = g.children, text = String(it.label ?? it.k);
      box(r);
      t.textContent = text;
      t.setAttribute('font-size', Math.min(18, h * .55, 1.5 * (cw - 6) / text.length));
    });
  };
};
