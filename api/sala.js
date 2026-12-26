// Salas para jugar en línea. Solo presenta a los jugadores: guarda unos minutos los datos de conexión de cada uno y, a partir de ahí, los navegadores hablan entre sí.
// Usa la misma base de datos que la clasificación. Sin ella responde «apagado» y el juego lo dice.
const { createHash, randomBytes, randomInt } = require('crypto');
const LETRAS = 'BCDFGHJKMNPQRSTVWXYZ23456789', LARGO = 5, VIDA = 2 * 3600, ESPERA = 120, MAX_SDP = 6000, EN_COLA = 6, POR_MINUTO = 120;
const NOMBRES = [['KV_REST_API_URL', 'KV_REST_API_TOKEN'], ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']];
function acceso() { const E = process.env; for (const [u, t] of NOMBRES) for (const k of Object.keys(E).sort((a, b) => a.length - b.length)) if (k === u || k.endsWith('_' + u)) { const q = k.slice(0, -u.length) + t; if (E[k] && E[q]) return { url: E[k], clave: E[q] } } return null }
async function redis(cmds) {
  const { url, clave } = acceso(), r = await fetch(url.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + clave, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) }); if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).map(x => { if (x.error) throw new Error(x.error); return x.result });
}
const resumen = s => createHash('sha256').update('asfalto-sala:' + s).digest('hex').slice(0, 32), base = s => 'asfalto:sala:' + s;
const esSala = s => typeof s === 'string' && s.length === LARGO && [...s].every(c => LETRAS.includes(c)), esClave = s => typeof s === 'string' && /^[0-9a-f]{32}$/.test(s), esSdp = s => typeof s === 'string' && s.length <= MAX_SDP && s.startsWith('v=0') && s.includes('webrtc-datachannel');
module.exports = async (req, res) => {
  const di = (s, o) => { res.statusCode = s; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)) };
  try {
    if (!acceso()) return di(503, { apagado: true }); if (req.method !== 'POST') return di(405, { error: 'Método no permitido.' });
    let q = req.body; if (q === undefined) { let s = ''; for await (const x of req) { s += x; if (s.length > MAX_SDP + 2000) return di(413, { error: 'Petición demasiado grande.' }) } q = s } if (typeof q === 'string') try { q = JSON.parse(q) } catch (e) { q = null } if (!q || typeof q !== 'object') return di(400, { error: 'Petición incorrecta.' });
    if (q.a === 'crea' || q.a === 'entra') { const min = 'asfalto:ritmo-sala:' + Math.floor(Date.now() / 60000), [n] = await redis([['INCR', min], ['EXPIRE', min, 120]]); if (n > POR_MINUTO) return di(429, { error: 'Hay mucha gente entrando. Prueba dentro de un minuto.' }) }
    if (q.a === 'crea') { for (let i = 0; i < 4; i++) { const sala = Array.from({ length: LARGO }, () => LETRAS[randomInt(LETRAS.length)]).join(''), clave = randomBytes(16).toString('hex'), [ok] = await redis([['SET', base(sala), resumen(clave), 'NX', 'EX', VIDA]]); if (ok) return di(200, { sala, clave }) } return di(503, { error: 'No se ha podido crear la sala.' }) }
    if (!esSala(q.sala)) return di(400, { error: 'Ese código no es válido.' }); const k = base(q.sala);
    if (q.a === 'entra') { if (!esSdp(q.sdp)) return di(400, { error: 'Petición incorrecta.' }); const [hay, cola] = await redis([['EXISTS', k], ['HLEN', k + ':o']]); if (!hay) return di(404, { error: 'No hay ninguna sala con ese código.' }); if (cola >= EN_COLA) return di(429, { error: 'Hay mucha gente entrando en esa sala. Prueba en un momento.' }); const id = randomBytes(16).toString('hex'); await redis([['HSET', k + ':o', id, q.sdp], ['EXPIRE', k + ':o', ESPERA]]); return di(200, { id }) }
    if (q.a === 'respuesta') { if (!esClave(q.id)) return di(400, { error: 'Petición incorrecta.' }); const [sdp] = await redis([['GET', k + ':r:' + q.id]]); return di(200, { sdp: sdp || null }) }
    // desde aquí, solo quien creó la sala
    if (!['mira', 'responde', 'cierra'].includes(q.a) || !esClave(q.clave)) return di(400, { error: 'Petición incorrecta.' }); const [h] = await redis([['GET', k]]); if (!h) return di(404, { error: 'La sala ha caducado.' }); if (h !== resumen(q.clave)) return di(403, { error: 'Esta sala no es tuya.' });
    if (q.a === 'mira') { const [L] = await redis([['HGETALL', k + ':o']]), o = []; for (let i = 0; L && i < L.length; i += 2) o.push({ id: L[i], sdp: L[i + 1] }); if (o.length) await redis([['HDEL', k + ':o', ...o.map(e => e.id)]]); return di(200, { o }) }
    if (q.a === 'responde') { if (!esClave(q.id) || !esSdp(q.sdp)) return di(400, { error: 'Petición incorrecta.' }); await redis([['SET', k + ':r:' + q.id, q.sdp, 'EX', ESPERA]]); return di(200, { ok: true }) }
    await redis([['DEL', k, k + ':o']]); return di(200, { ok: true });
  } catch (e) { console.error(e.message); return di(502, { error: 'El servidor no responde ahora mismo.' }) }
};
