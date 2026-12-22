// Nachgebildete Firestore-Datenbank für die Browsertests. Es werden keine echten Daten gelesen oder geschrieben.
export function ablage(start = {}) {
  const D = new Map(Object.entries(start)); // Pfad -> Firestore-"fields"
  const wurzel = 'projects/x/databases/(default)/documents/';
  const teile = m => m.match(/`(?:[^`\\]|\\.)*`|[^.]+/g).map(s => s.startsWith('`') ? s.slice(1, -1).replace(/\\(.)/g, '$1') : s);
  const setzen = (ziel, quelle, S) => { let z = ziel, q = quelle; S.slice(0, -1).forEach(k => { z[k] = z[k]?.mapValue ? z[k] : { mapValue: { fields: {} } }; z[k].mapValue.fields ??= {}; z = z[k].mapValue.fields; q = q?.[k]?.mapValue?.fields; }); const k = S.at(-1); if (q && k in q) z[k] = q[k]; else delete z[k]; };
  let netz = true, uhr = 0; const zeit = new Map(); const verlauf = [];
  const antwort = async route => {
    if (!netz) return route.abort('internetdisconnected');
    const r = route.request(), u = new URL(r.url()), p = decodeURIComponent(u.pathname.split('/documents/')[1]), m = r.method();
    const json = (b, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': '*', 'access-control-allow-headers': '*' } });
    if (m !== 'GET') verlauf.push(m + ' ' + p);
    if (m === 'GET' && p.split('/').length % 2) { const n = p.split('/').length + 1; return json({ documents: [...D].filter(([k]) => k.startsWith(p + '/') && k.split('/').length === n).map(([k, f]) => ({ name: wurzel + k, fields: f })) }); }
    if (m === 'GET') return D.has(p) ? json({ name: wurzel + p, fields: D.get(p), updateTime: zeit.get(p) || 't0' }) : json({ error: {} }, 404);
    if (m === 'DELETE') { D.delete(p); return json({}); }
    const vor = u.searchParams.get('currentDocument.updateTime'); if (vor && vor !== (zeit.get(p) || 't0')) { verlauf.push('KONFLIKT ' + p); return json({ error: { status: 'FAILED_PRECONDITION' } }, 400); }
    zeit.set(p, 't' + (++uhr)); const f = r.postDataJSON().fields || {}, M = u.searchParams.getAll('updateMask.fieldPaths');
    if (M.length) { const z = structuredClone(D.get(p) || {}); M.forEach(x => setzen(z, f, teile(x))); D.set(p, z); } else D.set(p, f);
    return json({ name: wurzel + p, fields: D.get(p) });
  };
  return { D, verlauf, antwort, netz: v => { netz = v; } };
}
export const enc = v => v == null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: felder(v) } };
export const felder = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
export const dec = x => 'stringValue' in x ? x.stringValue : 'booleanValue' in x ? x.booleanValue : 'integerValue' in x ? +x.integerValue : 'doubleValue' in x ? x.doubleValue : 'arrayValue' in x ? (x.arrayValue.values || []).map(dec) : 'mapValue' in x ? lesen(x.mapValue.fields) : null;
export const lesen = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
