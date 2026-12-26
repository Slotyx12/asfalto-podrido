// Destrozos: el mobiliario se rompe en trozos con cuerpo físico, las paredes sueltan cascotes, las explosiones empujan lo que tienen cerca y las balas dejan marca.

/* ---- trozos: cajas pequeñas con cuerpo de Rapier; se reciclan los más viejos ---- */
const NTROZ = BIG ? 130 : 50, trozM = inst((() => { // caja con las esquinas rotas
  const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position, h = (x, y, z, k) => Math.abs(sin(x * 91.7 + y * 47.3 + z * 23.1 + k * 7.7) * 437.5) % 1; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (1 - .5 * h(x, y, z, 1)), y * (1 - .35 * h(x, y, z, 2)), z * (1 - .5 * h(x, y, z, 3))) } g.computeVertexNormals(); return g })(), ruidoso(new T.MeshStandardMaterial({ roughness: .8 }), 'objeto', OC.objeto), NTROZ, true); for (let i = 0; i < NTROZ; i++) trozM.setColorAt(i, new T.Color(1, 1, 1));
let trozL = [], trozI = 0; const trozC = new T.Color(), G_TROZO = groups(G_BODY, 0xffff);
function trozo(x, y, z, sx, sy, sz, vx, vy, vz, col, t = 7) {
  if (!PW) return; const i = trozI; trozI = (trozI + 1) % NTROZ; const v = trozL[i]; if (v && v.b) PW.removeRigidBody(v.b); const a = rnd(6.3), b = PW.createRigidBody(RP.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(yawQ(a)).setLinvel(vx, vy, vz).setAngvel({ x: rnd(-9, 9), y: rnd(-9, 9), z: rnd(-9, 9) }).setLinearDamping(.25).setAngularDamping(.5));
  PW.createCollider(RP.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setDensity(260).setFriction(.7).setRestitution(.28).setCollisionGroups(groups(G_BODY, G_WORLD)), b); trozL[i] = { b, sx, sy, sz, t: t * rnd(.8, 1.3), e: 0, on: false }; trozM.setColorAt(i, trozC.copy(col).multiplyScalar(rnd(.75, 1.15))); trozM.instanceColor.needsUpdate = true;
}
function trozosStep(dt) {
  let mv = false; for (let i = 0; i < NTROZ; i++) { const o = trozL[i]; if (!o) continue; o.t -= dt; o.e += dt; if (o.t <= 0) { PW && PW.removeRigidBody(o.b); trozL[i] = null; trozM.setMatrixAt(i, HIDE); mv = true; continue } if (!o.on && o.e > .4) { o.on = true; o.b.collider(0).setCollisionGroups(G_TROZO) } // al nacer solo chocan con la ciudad, para no empujar a quien los ha roto
    if (o.b.isSleeping() && o.t > .5) continue; const p = o.b.translation(), q = o.b.rotation(), k = min(1, o.t * 2); O.position.set(p.x, p.y, p.z); O.quaternion.set(q.x, q.y, q.z, q.w); O.scale.set(o.sx * k, o.sy * k, o.sz * k); O.updateMatrix(); trozM.setMatrixAt(i, O.matrix); mv = true } if (mv) trozM.instanceMatrix.needsUpdate = true; trozM.visible = trozL.some(Boolean);
}
function limpiaTrozos() { for (const o of trozL) if (o && PW) PW.removeRigidBody(o.b); trozL = []; for (let i = 0; i < NTROZ; i++) trozM.setMatrixAt(i, HIDE); trozM.instanceMatrix.needsUpdate = true }
const CASC = [0xb8aa92, 0xa8927a, 0xcabfa8].map(lin); function cascotes(x, y, z, nx, nz, n, v = 3) { for (let i = 0; i < n; i++) { const s = rnd(.05, .2); trozo(x + nx * .25 + rnd(-.3, .3), max(.3, y + rnd(-.3, .4)), z + nz * .25 + rnd(-.3, .3), s, s * rnd(.5, 1), s * rnd(.6, 1.4), nx * rnd(1, v) + rnd(-1.5, 1.5), rnd(1, v), nz * rnd(1, v) + rnd(-1.5, 1.5), pick(CASC), 5) } }

/* ---- muebles que se rompen: aguante, colores y cuántos trozos ---- */
const FRAGIL = { silla: [5, [0x8a8d92, 0xb8b0a0], 5], mesa: [6, [0xb8b0a0, 0x8a8d92], 6], cajon: [6, [0x9a7a4c, 0x7a5c34], 7], pap: [6, [0x2f5a3c, 0x23262a], 6], valla: [7, [0xd8c23a, 0xc8c8c4], 8], somb: [7, [0xe8e0d0, 0xb03a2a, 0x8a8d92], 7], senal: [8, [0x9ea2a8, 0xc8201c], 4], buzon: [12, [0xe0b820, 0x26282c], 7], banco: [11, [0x8a5a30, 0x2c2e30], 8], bola: [12, [0x1c1c20, 0x3a3a3e], 4], moto: [13, [0x1c1c20, 0x9ea2a8, 0x8c1a18], 8], cont: [12, [0x2f6a44, 0x26282c], 10] }; // el primer número son m/s de golpe
for (const k in FRAGIL) FRAGIL[k][1] = FRAGIL[k][1].map(lin);
function parte(p, vx, vz, up = 3) { // sustituye el mueble por sus trozos
  const F = FRAGIL[p.k], u = MUE[p.k]; if (!F || p.roto || !p.body) return false; p.roto = true; p.st = 1; const [X, Y, Z] = u.b, a = p.body.rotation(), q = qT.set(a.x, a.y, a.z, a.w), n = BIG ? F[2] : F[2] >> 1, vol = Math.cbrt(8 * X * Y * Z / F[2]);
  for (let i = 0; i < n; i++) { vT.set(rnd(-X, X) * .8, u.y + rnd(-Y, Y) * .8, rnd(-Z, Z) * .8).applyQuaternion(q); const f = m => clamp(vol * rnd(.45, 1.5), .05, m * 1.7); trozo(p.x + vT.x, max(.2, p.y + vT.y), p.z + vT.z, f(X), f(Y), f(Z), vx * rnd(.35, .95) + rnd(-2.5, 2.5), rnd(.4, 1) * up + 1, vz * rnd(.35, .95) + rnd(-2.5, 2.5), pick(F[1]), 9) }
  p.body.setEnabled(false); for (const g of p.g) g.M[p.i].copy(HIDE); smoke(p.x, .6, p.z, 3, COL.dust, { v: 1.6, up: 1.4, s: .8, life: .8, a: .35 }); return true;
}
function golpeMueble(p, v, vx, vz) { const F = FRAGIL[p.k]; if (F && v > F[0]) parte(p, vx, vz, min(7, 2 + v * .2)) }
function ondaExpansiva(x, y, z, k) { // empuja muebles, trozos, piezas y coches cercanos
  if (!PW || !W) return; const R = 6 + 3.5 * k; for (const p of W.props) { if (!p.body || p.roto || p.tr && !p.tr.on || abs(p.x - x) > R || abs(p.z - z) > R || p.k === 'cis') continue; const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz) || 1; if (d > R || !clear(x, z, p.x, p.z, 1)) continue; const f = 1 - d / R, v = 15 * k * f; if (FRAGIL[p.k] && v > FRAGIL[p.k][0]) { parte(p, dx / d * v, dz / d * v, 4 + v * .3); continue } p.st = 1; p.body.wakeUp(); const m = min(p.m, 1300) * v * .55; p.body.applyImpulse({ x: dx / d * m, y: m * .55, z: dz / d * m }, true); p.body.applyTorqueImpulse({ x: rnd(-1, 1) * m * .3, y: rnd(-1, 1) * m * .3, z: rnd(-1, 1) * m * .3 }, true) }
  for (const o of [...trozL, ...debris]) if (o && o.b) { const p = o.b.translation(), dx = p.x - x, dz = p.z - z, d = hypot(dx, dz) || 1; if (d < R) { const v = 12 * (1 - d / R), w = o.b.linvel(); o.b.setLinvel({ x: w.x + dx / d * v, y: w.y + v * .7, z: w.z + dz / d * v }, true) } }
  for (const c of cars) { if (!c.body || c.red || c.dead) continue; const dx = c.x - x, dz = c.z - z, d = hypot(dx, dz); if (d < 3.4 || d > R) continue; const v = 6 * k * (1 - d / R) / Math.sqrt(c.d.mass); c.vx += dx / d * v; c.vz += dz / d * v; c.vy += v * .35; c.w += rnd(-.8, .8) * (1 - d / R) }
  for (let i = 0; i < 10 * k; i++) glow.add({ x: x + rnd(-1, 1), y: y + rnd(1), z: z + rnd(-1, 1), vx: rnd(-3, 3), vy: rnd(3, 8), vz: rnd(-3, 3), s: rnd(.06, .16), t: rnd(1.2, 2.8), g: 1.4, drag: .9, a: 1, c: COL.fire, hard: true }); // pavesas
  if (CFG.q) for (let i = 0; i < 6 * k; i++) { const s = rnd(.06, .2), a = rnd(6.3); trozo(x + cos(a), y + .4, z + sin(a), s, s * .7, s, cos(a) * rnd(3, 9), rnd(4, 9), sin(a) * rnd(3, 9), trozN, 5) }
}
const trozN = lin(0x2a282a);

/* ---- marcas de bala: se pegan a la pared, al suelo o al coche que las recibe ---- */
const NIMP = BIG ? 220 : 90, impM = inst(new T.PlaneGeometry(1, 1), (() => {
  const S = 128, [c, x] = canvas(S), [n, y] = canvas(S), g = x.createRadialGradient(64, 64, 2, 64, 64, 56); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#fff'); g.addColorStop(.42, '#9a9a9a'); g.addColorStop(1, '#000'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.strokeStyle = '#c8c8c8'; for (let i = 0; i < 13; i++) { let a = i * .483 + Math.random() * .3, r = 14, X = 64 + cos(a) * r, Y = 64 + sin(a) * r; x.lineWidth = 1 + Math.random() * 1.6; x.beginPath(); x.moveTo(X, Y); for (let k = 0; k < 3; k++) { a += rnd(-.35, .35); r += 7 + Math.random() * 7; x.lineTo(64 + cos(a) * r, 64 + sin(a) * r) } x.stroke() }
  const h = y.createRadialGradient(64, 64, 0, 64, 64, 60); h.addColorStop(0, '#040404'); h.addColorStop(.2, '#0a0909'); h.addColorStop(.3, '#5a544c'); h.addColorStop(.42, '#b8b0a2'); h.addColorStop(.6, '#8a8276'); h.addColorStop(1, '#6a6258'); y.fillStyle = h; y.fillRect(0, 0, S, S);
  return new T.MeshStandardMaterial({ map: tex(n), alphaMap: tex(c, false, false), transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) })(), NIMP); impM.renderOrder = 2; impM.receiveShadow = true;
let impL = [], impI = 0; const impN = new T.Vector3(), impZ = new T.Vector3(0, 0, 1), impB = new T.Matrix4();
function marcaBala(x, y, z, nx, ny, nz, s, due) { // due: { m: matriz viva del coche } o nada si no se mueve
  O.position.set(x, y, z); O.quaternion.setFromUnitVectors(impZ, impN.set(nx, ny, nz).normalize()); O.rotateZ(rnd(6.3)); O.scale.set(s, s, 1); O.updateMatrix(); const i = impI; impI = (impI + 1) % NIMP; impM.setMatrixAt(i, O.matrix); impM.instanceMatrix.needsUpdate = true; impL[i] = due ? { due, l: new T.Matrix4().copy(due.matrixWorld).invert().multiply(O.matrix) } : null }
function marcasDraw() { let mv = false; for (let i = 0; i < NIMP; i++) { const o = impL[i]; if (!o) continue; if (!o.due.parent || !o.due.visible) { impM.setMatrixAt(i, HIDE); if (!o.due.parent) impL[i] = null } else { o.due.updateMatrixWorld(); impM.setMatrixAt(i, impB.multiplyMatrices(o.due.matrixWorld, o.l)) } mv = true } if (mv) impM.instanceMatrix.needsUpdate = true }
function limpiaMarcas(de) { for (let i = 0; i < NIMP; i++) if (!de || impL[i] && impL[i].due === de) { impL[i] = null; impM.setMatrixAt(i, HIDE) } impM.instanceMatrix.needsUpdate = true }
