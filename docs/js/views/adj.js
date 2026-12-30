// Adjacency lists, with how far the run has got in each one.
// state: lists = [[{ label, cls }]], cls = class per vertex
export const adjView = () => host => {
  host.classList.add('v-adj');
  return ({ lists, cls }) => {
    host.replaceChildren(...lists.map((list, v) => {
      const row = document.createElement('p'), head = document.createElement('b');
      head.textContent = v;
      head.className = cls[v];
      row.append(head, ...list.map(x => Object.assign(document.createElement('span'), { textContent: x.label, className: x.cls })));
      return row;
    }));
    const now = host.querySelector('b.ex'); // keep the current list in sight if they don't all fit
    if (now) host.scrollTop = now.offsetTop - host.clientHeight / 2;
  };
};
