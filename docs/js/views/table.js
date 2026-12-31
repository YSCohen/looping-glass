// Arrays indexed by vertex, drawn as one table.
// `from` picks the table out of the state. `beside` is for square ones, next to a graph.
// state.table: { caption (optional), cols: [...], rows: [{ name, cells: [...], cls: [...] }] }
export const tableView = ({ from = s => s.table, beside = false } = {}) => host => {
  host.classList.add('v-table');
  if (beside) host.classList.add('beside');
  const table = document.createElement('table');
  host.append(table);
  const cell = (tag, text, cls) => {
    const c = document.createElement(tag);
    c.textContent = text;
    if (cls) c.className = cls;
    return c;
  };
  const row = (...cells) => {
    const r = document.createElement('tr');
    r.append(...cells);
    return r;
  };
  return state => {
    const t = from(state);
    host.hidden = !t; // a version without a table
    if (!t) return;
    const { cols, rows } = t;
    const head = document.createElement('thead'), body = document.createElement('tbody');
    head.append(row(cell('th', ''), ...cols.map(c => cell('th', c))));
    body.append(...rows.map(r => row(cell('th', r.name), ...r.cells.map((c, i) => cell('td', c, r.cls[i])))));
    table.replaceChildren(head, body);
    if (t.caption) table.prepend(cell('caption', t.caption));
  };
};
