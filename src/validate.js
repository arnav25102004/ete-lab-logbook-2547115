'use strict';

const LIMITS = { title: 120, topic: 60, notes: 2000 };

// Returns { ok: true, value } or { ok: false, error }.
function validateEntry(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Body must be a JSON object' };
  const out = {};
  for (const key of ['title', 'topic', 'notes']) {
    const raw = body[key];
    if (raw !== undefined && typeof raw !== 'string') return { ok: false, error: `${key} must be a string` };
    out[key] = (raw || '').trim();
  }
  if (!out.title) return { ok: false, error: 'title is required' };
  if (!out.topic) return { ok: false, error: 'topic is required' };
  for (const key of Object.keys(LIMITS)) {
    if (out[key].length > LIMITS[key]) return { ok: false, error: `${key} must be at most ${LIMITS[key]} characters` };
  }
  return { ok: true, value: out };
}

module.exports = { validateEntry, LIMITS };
