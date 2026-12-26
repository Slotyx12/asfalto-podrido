// Rivales más listos: recogen objetos y cajas, cierran el paso, se pelean entre ellos y esquivan lo que hay en la calzada.
const LISTO = { facil: .35, normal: .7, dificil: 1, nightmare: 1.15 };
const delante = (c, s) => ((s - c.s) % W.len + W.len) % W.len; // metros de circuito hasta s, siempre hacia delante
const ladoDe = o => { const p = routeAt(o.s); return clamp((o.x - p.x) * cos(p.h) - (o.z - p.z) * sin(p.h), -9, 9) };
function sitio(b) { if (b.px !== b.x || b.pz !== b.z) { b.px = b.x; b.pz = b.z; let m = 1e9; for (let s = 0; s < W.len; s += 6) { const p = routeAt(s), d = hypot(p.x - b.x, p.z - b.z); if (d < m) { m = d; b.s = s } } const p = proy(b.x, b.z, b.s); b.s = p[0]; b.o = p[1]; b.w = p[2] } return b }
function busca(c, v) { // el objeto útil más cercano por delante
  let b = null, d = 8 + v * 2.2; const ve = q => { if (q.off > 0) return; const p = sitio(q); if (abs(p.o) > p.w) return; const g = delante(c, p.s); if (g > 5 && g < d && abs(p.o - ladoDe(c)) < 2 + g * .3) { d = g; b = p } };
  if (!c.arma) cajas.forEach(ve); for (const q of barrels) if (q.p === POW[1] ? c.hp < 60 : q.p === POW[2] ? !(c.imp > 0) : false) ve(q); return b;
}
function astuto(c, v, dt, lat) { // desvío lateral que quiere llevar
  const n = (LISTO[D.id] || .7) * (c.cop ? 0 : 1); if (!n || S.mode !== 'play' || c.offR > 12) return lat; const p = routeAt(c.s), ln = max(1, p.w - 1.7);
  c.planT = (c.planT ?? rnd(1, 3)) - dt; if (c.planT < 0) { c.planT = rnd(.7, 1.3); const r = Math.random(), dm = me.dead ? 99 : hypot(me.x - c.x, me.z - c.z), detras = me.prog - c.prog; c.plan = null;
    if (detras < -5 && detras > -30 && me.vf > v - 2 && dm < 34 && r < n * .6 && me.offR < 9) c.plan = { k: 'tapa', t: rnd(1.4, 2.6) * n };
    else { const b = r < .85 * n + .15 ? busca(c, v) : null; if (b) c.plan = { k: 'coge', b, t: 3 }; else if ((c.pelT || 0) < S.el && r < n * .5) { const o = cars.find(q => q !== c && !q.me && !q.dead && !q.red && abs(q.prog - c.prog) < 6 && hypot(q.x - c.x, q.z - c.z) < 9); if (o) { c.plan = { k: 'pega', o, t: 1.3 }; c.pelT = S.el + rnd(5, 11) } } } }
  const q = c.plan; if (!q) return lat; q.t -= dt; if (q.t < 0) { c.plan = null; return lat }
  if (q.k === 'coge') { if (q.b.off > 0 || delante(c, q.b.s) > 90) { c.plan = null; return lat } return clamp(q.b.o, -ln, ln) }
  if (q.k === 'tapa') { const g = me.prog - c.prog; if (g > -3 || g < -34) { c.plan = null; return lat } c.tapa = (c.tapa ?? ladoDe(c)); c.tapa += clamp(ladoDe(me) - c.tapa, -7 * n * dt, 7 * n * dt); return clamp(c.tapa, -ln, ln) }
  if (q.o.dead) { c.plan = null; return lat } return clamp(ladoDe(q.o), -ln, ln);
}
// obstáculos sueltos: aceite, clavos y minas soltadas, tráfico y lo que pongan los eventos
const estorbos = () => [...trampas, ...(typeof trafEst === 'function' ? trafEst() : []), ...(typeof evEst === 'function' ? evEst() : [])];
let estL = [], estT = -1; function aparta(c, v, lat) {
  if (estT !== S.el) { estT = S.el; estL = estorbos() } if (!estL.length) return lat; let u = lat; for (const m of estL) { if (m.by === c || m.o === 99 || m.c === c) continue; const ds = delante(c, m.s), an = m.an || (m.k === 'aceite' ? 3.4 : 2.7); if (ds > 12 + max(4, v - (m.v || 0)) * 1.35 || abs(u - m.o) > an) continue; if (m.k && sin(m.x * 3.1 + m.z * 1.7 + c.d.l * 91) < -.75 + (LISTO[D.id] || 1)*-.1) continue; const g = max(1, routeAt(m.s).w - 1.3), a = m.o + an, b = m.o - an; u = u >= m.o && a <= g || b < -g ? min(a, g) : b } return u }
function rivalesStep(dt) { for (const c of cars) if (c.ai && !c.dead && !c.cop) { if (c.imp > 0) { c.imp -= dt; c.rb = max(c.rb || 1, 1.3); if (Math.random() < dt * 30) glow.add({ x: c.x - sin(c.h) * 2.3, y: c.y + .45, z: c.z - cos(c.h) * 2.3, vx: c.vx * .8, vy: .3, vz: c.vz * .8, s: rnd(.35, .6), t: .14, g: 0, a: .8, c: COL.fire }) } for (const b of barrels) if (!(b.off > 0) && abs(b.x - c.x) < 2.3 && abs(b.z - c.z) < 2.3 && c.y < 2.5) { if (b.p === POW[1] && c.hp < 75) { c.hp = min(100, c.hp + 50); undent(c); arregla(c); b.off = 40; if (c.see) say(c.d.name, 'se lleva el botiquín', 1) } else if (b.p === POW[2]) { c.imp = 5; b.off = 40 } } } }
