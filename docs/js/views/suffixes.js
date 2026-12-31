import { shown } from '../substring.js';

// The suffixes of a text, one per row.
// state.suffixes = { sorted, rows: [{ index, lcp, s, cls }], mark: [how many characters to mark in each row] }
export const suffixesView = () => host => {
  host.classList.add('v-suffixes');
  return ({ suffixes: { sorted, rows, mark } }) => {
    const make = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text, className: cls ?? '' });
    const line = (tag, cells, cls) => { const r = make('tr', '', cls); r.append(...cells.map(c => c instanceof Node ? c : make(tag, c))); return r; };
    const table = document.createElement('table');
    table.append(line('th', ['i', 'index(i)', ...sorted ? ['lcp(i)'] : [], make('th', sorted ? 'suffix, in sorted order' : 'suffix', 'left')]), ...rows.map((r, i) => {
      const s = make('td', '', 'left'), text = [...r.s].map(shown).join('');
      s.append(make('mark', text.slice(0, mark[i] ?? 0)), text.slice(mark[i] ?? 0));
      return line('td', [i, r.index, ...sorted ? [r.lcp ?? (i ? '' : '–')] : [], s], r.cls);
    }));
    host.replaceChildren(table);
  };
};
