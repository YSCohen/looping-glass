// Queues and other lists that grow and shrink.
// state: strips = [{ name, items: [{ label, cls }], lines }], where lines is the height to keep free
export const stripView = () => host => {
  host.classList.add('v-strip');
  return ({ strips }) => {
    host.hidden = !strips; // a version without a queue or a stack
    if (!strips) return;
    host.replaceChildren(...strips.map(({ name, items, lines = 1 }) => {
      const row = document.createElement('p'), head = document.createElement('b'), list = document.createElement('span');
      head.textContent = name;
      list.style.minHeight = lines * 26 + 'px';
      list.append(...items.map(x => Object.assign(document.createElement('i'), { textContent: x.label, className: x.cls ?? '' })));
      row.append(head, list);
      return row;
    }));
  };
};
