// Minas en la calzada: solo en Difícil y Nightmare, y nunca en la contrarreloj, para que todos corran con lo mismo.
const NMIN = 28, MINA = { pega: 24, rival: 230, radio: 5.5, vuelve: 25 }; // daño a tu coche y a los rivales, alcance entre la gente y segundos hasta que sale otra
const MINC = lin(0xff2010).multiplyScalar(3);
let minas = [], minaN = 0, minaAviso = false, minaPip = 0;
const minaM = (() => { // cuerpo con pinchos, piloto que parpadea y cerco rojo en el suelo para verla venir
  const picos = Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4; return [cyl(.03, .07, .24, 6), M4(cos(a) * .4, .2, sin(a) * .4), 0x8d8a80] });
  const body = inst(merge([[cyl(.52, .66, .16, 20), M4(0, .08, 0), 0x2c2f27], [cyl(.4, .5, .1, 20), M4(0, .2, 0), 0xe0a51c], [cyl(.34, .4, .08, 20), M4(0, .28, 0), 0x2c2f27], ...picos]), new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .4 }), NMIN, true);
  const luz = inst(new T.SphereGeometry(.17, 12, 8).translate(0, .36, 0), new T.MeshStandardMaterial({ color: 0x300000, emissive: lin(0xff1408), emissiveIntensity: 1, roughness: .3 }), NMIN);
  const cerco = inst(new T.RingGeometry(.95, 1.4, 36).rotateX(-PI / 2).translate(0, .03, 0), new T.MeshBasicMaterial({ color: lin(0xff2410).multiplyScalar(2.2), transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), NMIN); cerco.renderOrder = 3;
  return [body, luz, cerco];
})();
function minaAt(m, i) { O.position.set(m.x, .02, m.z); O.rotation.set(0, i, 0); O.scale.setScalar(1.3); O.updateMatrix(); for (const g of minaM) { g.setMatrixAt(i, m.off > 0 ? HIDE : O.matrix); g.instanceMatrix.needsUpdate = true } }
// sitio nuevo en el circuito: a un lado, para que siempre quede paso por el otro
function putMina(m, i) {
  for (let n = 0; n < 60; n++) {
    const s = rnd(W.len), p = routeAt(s), o = (Math.random() < .5 ? -1 : 1) * rnd(.9, max(1, p.w - 1.8)), x = p.x + cos(p.h) * o, z = p.z - sin(p.h) * o, a = ((s - W.start) % W.len + W.len) % W.len;
    if (occ(x, z) !== 1 || ground(x, z) > .02 || a < 70 || a > W.len - 25 || cars.some(c => hypot(c.x - x, c.z - z) < 75) || minas.some(q => q !== m && q.off <= 0 && hypot(q.x - x, q.z - z) < 38) || barrels.some(b => hypot(b.x - x, b.z - z) < 9)) continue;
    Object.assign(m, { x, z, s, o, w: p.w, off: 0, n: ++minaN }); minaAt(m, i); return }
  m.off = 5; minaAt(m, i);
}
function layMinas(on) { // al empezar cada carrera
  const n = on ? min(NMIN, D.minas || 0) : 0; minas = []; minaAviso = false; for (let i = 0; i < NMIN; i++) for (const g of minaM) { g.setMatrixAt(i, HIDE); g.instanceMatrix.needsUpdate = true }
  for (let i = 0; i < n; i++) { const m = { x: 1e6, z: 1e6, off: 1 }; minas.push(m); putMina(m, i) } for (const g of minaM) g.visible = n > 0; document.querySelectorAll('#right .mina').forEach(l => l.hidden = !n);
}
function minasStep(dt) {
  if (!minas.length) return; const b = calm ? .6 : (sin(S.el * 9) + 1) / 2; minaM[1].material.emissiveIntensity = .4 + b * (CFG.q ? 7 : 1); minaM[2].material.opacity = .35 + b * .5; let near = 1e9; const sm = sin(me.h), km = cos(me.h);
  minas.forEach((m, i) => {
    if (m.off > 0) { m.off -= dt; if (m.off <= 0) putMina(m, i); return }
    if (hypot(m.x - cam.position.x, m.z - cam.position.z) < 90 && b > .55) glow.add({ x: m.x, y: .6, z: m.z, vx: 0, vy: 0, vz: 0, s: 1.1 * b, t: .08, g: 0, a: CFG.q ? .7 : .25, c: MINC });
    const mx = m.x - me.x, mz = m.z - me.z, d = hypot(mx, mz); if (mx * sm + mz * km > 0) near = min(near, d);
    for (const c of cars) { const dx = m.x - c.x, dz = m.z - c.z; if (abs(dx) > 4 || abs(dz) > 4 || c.y > .55 || c.air) continue; const s = sin(c.h), k = cos(c.h); if (abs(dx * k - dz * s) < c.d.w / 2 + .5 && abs(dx * s + dz * k) < c.d.l / 2 + .5) { estalla(m, i, c); break } }
  });
  if (near < 60 && !minaAviso) { minaAviso = true; say('¡Minas!', 'Esquiva las luces rojas', 1.8) }
  minaPip -= dt; if (near < 32 && minaPip <= 0 && !me.dead) { minaPip = .1 + near * .014; if (ac && !muted) tone(ac.currentTime, 1500, 1500, .05, .05, 'square') } // pita más deprisa cuanto más cerca
}
function estalla(m, i, c) {
  m.off = MINA.vuelve; minaAt(m, i); const { x, z } = m, d = hypot(x - me.x, z - me.z), r = rnd(-1, 1);
  fire(x, .6, z, 26, { v: 7, up: 10, s: 3.2 }); sparks(x, .5, z, 30, 0, 0, 12); smoke(x, .8, z, 14, COL.dark, { v: 3.5, up: 6, s: 2.6, life: 2, a: .7 }); smoke(x, .3, z, 8, COL.dust, { v: 6, up: 1.5, s: 1.6, a: .4 });
  hit(1, 800, clamp(1.15 - d / 90, .1, 1)); hit(.35, 2800, clamp(.5 - d / 120, .05, .5)); shake = max(shake, clamp(1 - d / 40, 0, 1)); if (c.me) { flash = max(flash, .3); buzz(260, 1) }
  if (!c.dead) { c.vx *= .72; c.vz *= .72; c.vy += 5.5 / Math.sqrt(c.d.mass); c.w += r * 2.2; c.dr = 0 } // el salto pesa menos en los coches pesados
  zs.forEach((q, k) => { if (S.mode === 'play' && q.st === 0 && hypot(q.x - x, q.z - z) < MINA.radio) killZ(q, k, c) });
  if (c.me) { c.hitT = -9; say('¡Mina!', S.ram > 0 ? 'El ariete aguanta' : '', 1.1) } hurt(c, c.me ? MINA.pega : MINA.rival, x, z);
}
// un rival ve casi todas las minas y se aparta; devuelve a qué distancia del centro debe pasar
function esquiva(c, v, lat) {
  for (const m of minas) { if (m.off > 0) continue; const ds = ((m.s - c.s) % W.len + W.len) % W.len; if (ds > 12 + v * 1.1 || abs(lat - m.o) > 2.6 || sin(m.n * 7.3 + c.d.l * 91 + c.d.w * 37) < -.55) continue; const g = max(1, m.w - 1.5), a = m.o + 3, b = m.o - 3; return lat >= m.o && a <= g || b < -g ? min(a, g) : b } return lat }
