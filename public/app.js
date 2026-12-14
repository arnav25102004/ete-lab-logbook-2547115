'use strict';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let entries = [];

async function api(url, opts) {
  const r = await fetch(url, opts);
  if (r.status === 204) return null;
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'request failed');
  return j;
}

function render() {
  $('#list').innerHTML = entries.map((e) => `
    <li class="entry ${e.done ? 'done' : ''}">
      <div><h3 class="t">${esc(e.title)}</h3>
        <div class="meta"><span class="tag">${esc(e.topic)}</span>${new Date(e.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</div></div>
      <div class="acts">
        <button data-act="toggle" data-id="${esc(e._id)}" data-done="${e.done}">${e.done ? 'Reopen' : 'Mark done'}</button>
        <button data-act="del" data-id="${esc(e._id)}">Delete</button>
      </div>
      ${e.notes ? `<p class="notes">${esc(e.notes)}</p>` : ''}
    </li>`).join('');
  $('#empty').hidden = entries.length > 0;
  $('#count').textContent = `${entries.filter((e) => e.done).length} of ${entries.length} done`;
}

async function load() { entries = await api('/api/entries'); render(); }

$('#entry-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  try {
    await api('/api/entries', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: f.title.value, topic: f.topic.value, notes: f.notes.value }) });
    f.reset(); $('#msg').textContent = ''; await load();
  } catch (e) { $('#msg').textContent = e.message; }
});

$('#list').addEventListener('click', async (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  try {
    if (b.dataset.act === 'del') await api('/api/entries/' + b.dataset.id, { method: 'DELETE' });
    else await api('/api/entries/' + b.dataset.id, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ done: b.dataset.done !== 'true' }) });
    await load();
  } catch (e) { $('#msg').textContent = e.message; }
});

(async () => {
  try {
    const i = await api('/api/info'); $('#ver').textContent = `${i.name} v${i.version} - Node ${i.node}`;
    const h = await fetch('/health').then((r) => r.json()); $('#db').textContent = `database: ${h.database}`;
    await load();
  } catch (e) { $('#msg').textContent = e.message; }
})();
