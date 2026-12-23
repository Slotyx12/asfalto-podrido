// Tiempo que hace ahora en cada ciudad, de Open-Meteo (gratis para uso no comercial, CC BY 4.0). Se guarda 15 minutos en la caché de Vercel.
const LUGAR = { castellbisbal: [41.477, 1.982], granollers: [41.608, 2.288], lleida: [41.615, .627], barcelona: [41.404, 2.174] };
module.exports = async (req, res) => {
  const di = (s, o, c) => { res.statusCode = s; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', c || 'no-store'); res.end(JSON.stringify(o)) };
  const id = new URL(req.url, 'http://x').searchParams.get('ciudad') || ''; if (!Object.hasOwn(LUGAR, id)) return di(400, { error: 'Ciudad desconocida.' });
  try {
    const [la, lo] = LUGAR[id], r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m&daily=sunrise,sunset&timezone=Europe%2FMadrid&forecast_days=1`, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw new Error('open-meteo ' + r.status); const j = await r.json(), c = j.current;
    const o = { hora: c.time, temp: c.temperature_2m, lluvia: c.precipitation, codigo: c.weather_code, nubes: c.cloud_cover, viento: c.wind_speed_10m, racha: c.wind_gusts_10m, sale: j.daily.sunrise[0], pone: j.daily.sunset[0] }; if (Object.values(o).some(v => v === undefined || v === null)) throw new Error('respuesta incompleta'); return di(200, o, 'public, max-age=300, s-maxage=900, stale-while-revalidate=1800');
  } catch (e) { console.error(e.message, e.cause && e.cause.code || ""); return di(502, { error: 'El servicio del tiempo no responde.' }) }
};
