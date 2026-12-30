const NS = 'http://www.w3.org/2000/svg';

export function el(name, attrs = {}, text) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  return e;
}

export function canvas(host, label) {
  const svg = el('svg', { role: 'img', 'aria-label': label });
  const back = el('g'), front = el('g');
  svg.append(back, front);
  host.append(svg);
  return {
    back, front,
    // Match the drawing to its size on screen, so 1 unit = 1 pixel.
    size() {
      const W = host.clientWidth, H = host.clientHeight;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      return [W, H];
    },
  };
}

// Keep one <g> per key across draws, so that CSS can animate its movement.
export function keyed(parent, items, make, update) {
  const old = new Map([...parent.children].map(e => [e.dataset.key, e]));
  for (const it of items) {
    let e = old.get(it.key);
    if (e) old.delete(it.key);
    else { e = make(it); e.dataset.key = it.key; parent.append(e); }
    update(e, it);
  }
  for (const e of old.values()) e.remove();
}

// Unique key per slot. Halfway through an exchange one item sits in two slots.
export function slotKeys(a) {
  const seen = new Set();
  return a.map(x => {
    const key = seen.has(x.id) ? x.id + '-copy' : String(x.id);
    seen.add(x.id);
    return key;
  });
}
