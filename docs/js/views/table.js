// Arrays indexed by vertex, drawn as one table.
// state.table: { cols: [...], rows: [{ name, cells: [...], cls: [...] }] }
export const tableView = () => host => {
  host.classList.add('v-table');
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
  return ({ table: t }) => {
    host.hidden = !t; // a version without a table
    if (!t) return;
    const { cols, rows } = t;
    const head = document.createElement('thead'), body = document.createElement('tbody');
    head.append(row(cell('th', ''), ...cols.map(c => cell('th', c))));
    body.append(...rows.map(r => row(cell('th', r.name), ...r.cells.map((c, i) => cell('td', c, r.cls[i])))));
    table.replaceChildren(head, body);
  };
};
