// Clasificación mensual de contrarreloj. Guarda apodo, tiempo, un código al azar resumido y, de los diez primeros, el recorrido (fantasma). Todo caduca a los dos meses.
// Necesita una base de datos Upstash Redis conectada al proyecto de Vercel. Sin ella responde «apagado» y el juego la oculta.
const { createHash } = require('crypto');
const CIUDADES = { castellbisbal: 1477, granollers: 1824, lleida: 1335, barcelona: 1362 }; // metros por vuelta
const MIN_MS = c => Math.round((CIUDADES[c] * 3) / 62 * 1000), MAX_MS = 20 * 60e3, TOPE = 500, CADUCA = 62 * 86400, POR_MINUTO = 60, FANTASMAS = 10, COCHES = 8, MAX_F = 17000;
const FEOS = /(put[ao]|mierd|cabr[oó]n|gilipoll|maric[oó]n|subnormal|nazi|hitler|zorra|follar|polla|coño|nigg|fuck|bitch|cunt|faggot)/i;
// Vercel puede anteponer un prefijo a los nombres (STORAGE_KV_REST_API_URL); la dirección y la clave han de llevar el mismo
const NOMBRES = [['KV_REST_API_URL', 'KV_REST_API_TOKEN'], ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']];
function acceso() { const E = process.env; for (const [u, t] of NOMBRES) for (const k of Object.keys(E).sort((a, b) => a.length - b.length)) if (k === u || k.endsWith('_' + u)) { const q = k.slice(0, -u.length) + t; if (E[k] && E[q]) return { url: E[k], clave: E[q] } } return null }
async function redis(cmds) {
  const { url, clave } = acceso(), r = await fetch(url.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + clave, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) }); if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).map(x => { if (x.error) throw new Error(x.error); return x.result });
}
const mes = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit' }).format(d).slice(0, 7);
const base = (c, m) => `asfalto:crono:${m}:${c}`, resumen = u => createHash('sha256').update('asfalto-podrido:' + u).digest('hex').slice(0, 24);
// recorrido comprimido: versión, coche y 7 bytes por muestra cada 0,2 s; ha de durar lo mismo que el tiempo publicado
function recorrido(f, t) {
  if (typeof f !== 'string' || f.length > MAX_F || !/^[A-Za-z0-9+/]+={0,2}$/.test(f)) return null; const b = Buffer.from(f, 'base64'), n = (b.length - 2) / 7; return b[0] === 1 && b[1] < COCHES && Number.isInteger(n) && Math.abs(n - 1 - t / 200) <= 2 ? f : null }
async function lider(c) { // el mejor de la tabla, si guardó su recorrido
  const k = base(c, mes()), [[id, t]] = await redis([['ZRANGE', k, 0, 0, 'WITHSCORES']]); if (!id) return null; const [f, apodo] = await redis([['HGET', k + ':fantasmas', id], ['HGET', k + ':apodos', id]]); return f ? { apodo: apodo || '¿?', t: +t, f } : null }
async function guardaRecorrido(k, yo, t, f) { // solo si es su mejor tiempo y está entre los primeros; el resto se limpia
  const [mio, puesto] = await redis([['ZSCORE', k, yo], ['ZRANK', k, yo]]), h = k + ':fantasmas'; if (+mio !== t) return; if (!f || puesto === null || puesto >= FANTASMAS) { await redis([['HDEL', h, yo]]); return }
  const [, , ids, top] = await redis([['HSET', h, yo, f], ['EXPIRE', h, CADUCA], ['HKEYS', h], ['ZRANGE', k, 0, FANTASMAS - 1]]), sobran = ids.filter(i => !top.includes(i)); if (sobran.length) await redis([['HDEL', h, ...sobran]]) }
async function tabla(c, yo) {
  const k = base(c, mes()), [top, total, puesto, t] = await redis([['ZRANGE', k, 0, 9, 'WITHSCORES'], ['ZCARD', k], ['ZRANK', k, yo || '-'], ['ZSCORE', k, yo || '-']]), ids = top.filter((_, i) => i % 2 === 0); const [n] = ids.length ? await redis([['HMGET', k + ':apodos', ...ids]]) : [[]];
  return { top: ids.map((id, i) => ({ apodo: n[i] || '¿?', t: +top[i * 2 + 1], yo: id === yo })), total, yo: puesto === null || puesto === undefined ? null : { puesto: puesto + 1, t: +t } };
}
module.exports = async (req, res) => {
  const di = (s, o) => { res.statusCode = s; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)) };
  try {
    if (!acceso()) return di(503, { apagado: true }); const P = new URL(req.url, 'http://x').searchParams, c = P.get('ciudad'); if (!Object.hasOwn(CIUDADES, c || '')) return di(400, { error: 'Ciudad desconocida.' });
    const u = req.headers['x-piloto'], ok = typeof u === 'string' && /^[0-9a-f]{32}$/.test(u), yo = ok ? resumen(u) : null; if (req.method === 'GET') return di(200, P.has('fantasma') ? { fantasma: await lider(c) } : await tabla(c, yo)); if (!['POST', 'DELETE'].includes(req.method)) return di(405, { error: 'Método no permitido.' }); if (!yo) return di(400, { error: 'Falta el código del navegador.' });
    const min = 'asfalto:ritmo:' + Math.floor(Date.now() / 60000), [n] = await redis([['INCR', min], ['EXPIRE', min, 120]]); if (n > POR_MINUTO) return di(429, { error: 'Hay mucha gente publicando. Prueba dentro de un minuto.' });
    if (req.method === 'DELETE') { const d = new Date(), a = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 15)), b = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 2, 15)), M = new Set([mes(d), mes(a), mes(b)]), L = []; for (const m of M) for (const q in CIUDADES) L.push(['ZREM', base(q, m), yo], ['HDEL', base(q, m) + ':apodos', yo], ['HDEL', base(q, m) + ':fantasmas', yo]); await redis(L); return di(200, await tabla(c, yo)) }
    let q = req.body; if (q === undefined) { let s = ''; for await (const x of req) { s += x; if (s.length > MAX_F + 1000) return di(413, { error: 'Petición demasiado grande.' }) } q = s } if (typeof q === 'string') try { q = JSON.parse(q) } catch (e) { q = null } if (!q || typeof q !== 'object') return di(400, { error: 'Petición incorrecta.' });
    const apodo = typeof q.apodo === 'string' ? q.apodo.normalize('NFC').replace(/\s+/g, ' ').trim() : ''; if (!/^[\p{L}\p{N} ._-]{2,12}$/u.test(apodo)) return di(400, { error: 'El apodo debe tener entre 2 y 12 letras o números.' }); if (FEOS.test(apodo.replace(/[ ._-]/g, ''))) return di(400, { error: 'Elige otro apodo.' });
    if (!Number.isInteger(q.t) || q.t < MIN_MS(c) || q.t > MAX_MS) return di(400, { error: 'Ese tiempo no es posible en este circuito.' });
    const k = base(c, mes()); await redis([['ZADD', k, 'LT', q.t, yo], ['HSET', k + ':apodos', yo, apodo], ['ZREMRANGEBYRANK', k, TOPE, -1], ['EXPIRE', k, CADUCA], ['EXPIRE', k + ':apodos', CADUCA]]); await guardaRecorrido(k, yo, q.t, recorrido(q.f, q.t)); return di(200, await tabla(c, yo));
  } catch (e) { console.error(e.message); return di(502, { error: 'La clasificación no responde ahora mismo.' }) }
};
