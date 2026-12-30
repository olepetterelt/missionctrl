export const $ = id => document.getElementById(id);
export function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
export function button(label, action) {
  const node = el('button', label);
  node.type = 'button';
  node.onclick = action;
  return node;
}
export function stats(node, fields) {
  node.replaceChildren(...fields.map(([label, value]) => {
    const cell = el('div');
    cell.append(el('dt', label), el('dd', value ?? '—'));
    return cell;
  }));
}
export function setQuery(params) {
  const url = new URL(location.href);
  for (const [k,v] of Object.entries(params)) {
    if (v == null || v === '') url.searchParams.delete(k);
    else url.searchParams.set(k,v);
  }
  history.replaceState(null, '', url);
}
export const utc = ms => new Date(ms).toISOString().slice(0,16).replace('T',' ') + ' UTC';
export async function get(url, timeout = 12000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeout);
  try {
    const res = await fetch(url,{signal:ac.signal});
    if (!res.ok) throw Error(res.status);
    const data = await res.json();
    if (!Array.isArray(data.rows) || !Number.isFinite(data.updated)) throw Error('Unavailable');
    return data;
  } finally { clearTimeout(timer); }
}
export async function table(feed, message) {
  let data;
  try {
    data = await get('/science?feed='+feed);
    if (!data.rows.length) throw Error();
    message.textContent = 'Source retrieved ' + utc(data.updated);
  } catch {
    try {
      data = await get('/labs/'+feed+'.json');
      message.textContent = 'Source unavailable · saved archive from ' + utc(data.updated);
    } catch {
      message.textContent = 'Archive unavailable. Reload to retry or visit NASA below.';
      return [];
    }
  }
  return data.rows;
}
