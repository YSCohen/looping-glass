import { canvas, el, keyed } from './svg.js';
import { shown } from '../substring.js';

// A text with other strings lined up underneath, one character per cell.
// state.text = { cols, ptr: { name: column }, rows: [{ id, name, s, at, cls: [...] }] }
// The first row always stays. If the others don't all fit, the oldest ones are left out.
export const textView = ({ tall = false } = {}) => host => {
  const c = canvas(host, 'The text');
  host.classList.add('v-text');
  if (tall) host.classList.add('tall');
  return ({ text: s }) => {
    host.hidden = !s;
    if (!s) return;
    const [W, H] = c.size(), left = 62, cw = Math.min(26, (W - left - 6) / Math.max(1, s.cols)), top = 34;
    const h = Math.min(25, cw * 1.25), fit = Math.max(1, Math.floor((H - top - h) / (h + 5))), rows = [s.rows[0], ...s.rows.slice(1).slice(-fit)];
    const every = cw < 15 ? 5 : 1;
    c.back.replaceChildren();
    for (let i = 0; i < s.cols; i++) if (i % every === 0) c.back.append(el('text', { class: 'idx', x: left + (i + .5) * cw, y: 29, style: `font-size:${Math.min(12, cw * .62 * every)}px` }, i));
    const names = Object.groupBy(Object.entries(s.ptr).filter(([, i]) => i != null), ([, i]) => i);
    for (const [i, p] of Object.entries(names)) c.back.append(el('text', { class: 'ptr', x: left + (+i + .5) * cw, y: 14 }, p.map(([n]) => n).join(',')));
    keyed(c.front, rows.map((r, y) => ({ ...r, y, key: `${r.id ?? r.name}:${r.s.length}` })), it => {
      const g = el('g', { class: 'item text' });
      g.append(el('text', { class: 'name' }), ...[...it.s].map(() => { const x = el('g', { class: 'cell' }); x.append(el('rect'), el('text')); return x; }));
      return g;
    }, (g, it) => {
      const [name, ...cells] = g.children, y = top + it.y * (h + 5);
      g.style.transform = `translate(${left + it.at * cw}px,${y}px)`;
      name.textContent = it.name;
      name.setAttribute('x', -it.at * cw - 7);
      name.setAttribute('y', h / 2 + 1);
      cells.forEach((x, i) => {
        const [r, t] = x.children;
        x.setAttribute('class', 'cell ' + (it.cls[i] ?? ''));
        for (const [k, v] of [['x', i * cw + .75], ['y', 0], ['width', cw - 1.5], ['height', h], ['rx', 2]]) r.setAttribute(k, v);
        t.textContent = shown(it.s[i]);
        t.setAttribute('x', (i + .5) * cw);
        t.setAttribute('y', h / 2 + 1);
        t.setAttribute('font-size', Math.min(15, cw * .8));
      });
    });
  };
};
