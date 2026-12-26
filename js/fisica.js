// Física con Rapier: ciudad sólida, coches con suspensión y neumáticos por rueda, coches aparcados y golpes.
// El resto del juego sigue leyendo y escribiendo x, y, z, h, vx, vy, vz y w en cada coche; aquí se sincroniza con su cuerpo.
let RP = null, PW = null, rpLoad = null, PEV = null, pCol = new Map(), pHit = new Map(), pClock = 0;
const loadPhysics = () => rpLoad || (rpLoad = import('../vendor/rapier/rapier-0.21.0.js').then(async m => { await m.init(); RP = m }).catch(e => { rpLoad = null; throw e }));
const GR = 22, G_WORLD = 0x0001, G_BODY = 0x0002, groups = (own, hits) => (own << 16) | hits, yawQ = h => ({ x: 0, y: sin(h / 2), z: 0, w: cos(h / 2) });
function freePhysics() { if (PW) { if (typeof quitaEventos === 'function') quitaEventos(); PEV.free(); PW.free(); PW = null } pCol.clear(); pHit.clear() }
function buildPhysics() {
  freePhysics(); PW = new RP.World({ x: 0, y: -GR, z: 0 }); PW.timestep = 1 / 60; PEV = new RP.EventQueue(true); const fix = PW.createRigidBody(RP.RigidBodyDesc.fixed()), n = W.N, H = W.H, hs = new Float32Array((n + 1) * (n + 1));
  // suelo: la calzada a 0 y el resto a la altura de la acera
  for (let c = 0; c <= n; c++) for (let r = 0; r <= n; r++) hs[c * (n + 1) + r] = occ(c - H, r - H) === 1 ? 0 : .15;
  PW.createCollider(RP.ColliderDesc.heightfield(n, n, hs, { x: H * 2, y: 1, z: H * 2 }).setFriction(.7).setCollisionGroups(groups(G_WORLD, 0xffff)), fix);
  for (const r of W.ramps) { const P = []; for (const [b, a, y] of [[-1, -1, 0], [1, -1, 0], [-1, 1, 0], [1, 1, 0], [-1, 1, r.h], [1, 1, r.h]]) { const u = b * r.w / 2, v = a * r.l / 2; P.push(r.x + u * r.c + v * r.s, y, r.z - u * r.s + v * r.c) } PW.createCollider(RP.ColliderDesc.convexHull(new Float32Array(P)).setFriction(.7).setCollisionGroups(groups(G_WORLD, 0xffff)), fix) }
  const segs = new Set(); for (const l of W.hash.values()) for (const s of l) segs.add(s);
  for (const [a, b, c, d] of segs) { const L = hypot(c - a, d - b), k = PW.createCollider(RP.ColliderDesc.cuboid(.18, 7, L / 2 + .15).setTranslation((a + c) / 2, 7, (b + d) / 2).setRotation(yawQ(atan2(c - a, d - b))).setFriction(.12).setRestitution(.18).setCollisionGroups(groups(G_WORLD, G_BODY)), fix); pCol.set(k.handle, { wall: true }) }
  for (const p of W.props) if (p.k !== 'lamp') propBody(p);
}
const propY = p => p.k === 'car' ? .02 : .17;
function propBody(p) { // coche aparcado o mueble: cuerpo dormido hasta que alguien lo golpea
  const car = p.k === 'car', u = car ? APAR[APK[p.v]] : MUE[p.k], M = p.m = car ? u.m : u.m, b = p.body = PW.createRigidBody(RP.RigidBodyDesc.dynamic().setTranslation(p.X, propY(p), p.Z).setRotation(yawQ(p.A)).setLinearDamping(car ? .5 : .25).setAngularDamping(car ? .6 : .5)), L = [], own = groups(G_BODY, 0xffff);
  if (car) { const w = u.w - .1, l = u.l - .1, y = u.van ? .82 : .36 * u.h; b.setAdditionalMassProperties(M, { x: 0, y: .42 * u.h, z: 0 }, { x: M * 1.47, y: M * 1.7, z: M * .5 }, { x: 0, y: 0, z: 0, w: 1 }, true); L.push(RP.ColliderDesc.roundCuboid(w, y, u.van ? l * .78 : l, .1).setTranslation(0, .22 + y, u.van ? -l * .2 : 0)); L.push(u.van ? RP.ColliderDesc.roundCuboid(w - .05, .3, l * .2, .08).setTranslation(0, .62, l * .76) : RP.ColliderDesc.roundCuboid(w * .72, .2, l * .4, .08).setTranslation(0, 1.16 * u.h, -l * .3)) }
  else { const [x, y, z] = u.b, I = (a, c) => M * (a * a + c * c) / 3 + M * .01; b.setAdditionalMassProperties(M, { x: 0, y: u.y * .85, z: 0 }, { x: I(y, z), y: I(x, z), z: I(x, y) }, { x: 0, y: 0, z: 0, w: 1 }, true); L.push(RP.ColliderDesc.cuboid(x, y, z).setTranslation(0, u.y, 0)) }
  p.col = L.map(D => { const k = PW.createCollider(D.setDensity(0).setFriction(.55).setRestitution(car ? .12 : .25).setCollisionGroups(own), b); pCol.set(k.handle, { prop: p }); return k }); b.sleep();
}
function resetPropBodies() { if (PW) for (const p of W.props) if (p.body) { if (p.off) { p.off = false; for (const k of p.col) k.setCollisionGroups(groups(G_BODY, 0xffff)) } p.ht = 0; p.body.setTranslation({ x: p.X, y: propY(p), z: p.Z }, false); p.body.setRotation(yawQ(p.A), false); p.body.setLinvel({ x: 0, y: 0, z: 0 }, false); p.body.setAngvel({ x: 0, y: 0, z: 0 }, false); p.body.sleep() } }

/* ---- coches ---- */
function carBody(c) {
  const d = c.d, U = c.mesh.userData, X = U.M, k3 = U.k3, wr = U.wr || d.wr || 1, lift = X ? max(0, X.lo * k3 - .3) : d.lift || 0, M = 1000 * d.mass, R = .5 * wr, b = PW.createRigidBody(RP.RigidBodyDesc.dynamic().setTranslation(c.x, c.y, c.z).setRotation(yawQ(c.h)).setCcdEnabled(true).setCanSleep(false).setLinearDamping(0).setAngularDamping(.25));
  b.setAdditionalMassProperties(M, { x: 0, y: .3 + lift * .4, z: d.l * .015 }, { x: M * 1.7, y: M * 1.9, z: M * .62 }, { x: 0, y: 0, z: 0, w: 1 }, true);
  const sp = isModel(d), lo = X ? X.lo * k3 + .03 : (sp ? .24 : .34) + lift, hi = X ? X.cin * k3 : (sp ? .9 : .42 + d.h) + lift, tall = d.shape === 'van', top = X ? (X.techo - X.cin) * k3 : tall ? 1.02 : sp ? .4 : .78;
  for (const D of [RP.ColliderDesc.roundCuboid(d.w * .5 - .1, (hi - lo) / 2 - .1, d.l * .5 + .02, .1).setTranslation(0, (hi + lo) / 2, .1), RP.ColliderDesc.roundCuboid(d.w * .34, top / 2 - .06, X ? max(.3, (X.cab[1] - X.cab[0]) * k3 * .36) : d.l * (tall ? .3 : .17), .06).setTranslation(0, hi + top / 2 - .06, X ? (X.cab[0] + X.cab[1]) / 2 * k3 : tall ? -.12 * d.l : sp ? -.08 * d.l : .06 * d.l)]) {
    const k = PW.createCollider(D.setDensity(0).setFriction(.22).setRestitution(.16).setCollisionGroups(groups(G_BODY, 0xffff)).setActiveEvents(RP.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(M * 25), b); pCol.set(k.handle, { car: c }) }
  const v = PW.createVehicleController(b), K = 46 + (d.up ? d.up.cond * 5 : 0), rl = .34, cy = R + rl - GR / 4 / K; c.wY = cy; c.wR = R;
  U.wh.forEach((w, i) => { const p = w.o.position, r = w.R || R; w.dY = r - R; v.addWheel({ x: p.x, y: cy + r - R, z: p.z }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, rl, r); v.setWheelSuspensionStiffness(i, K); v.setWheelSuspensionCompression(i, .42 * 2 * Math.sqrt(K)); v.setWheelSuspensionRelaxation(i, .6 * 2 * Math.sqrt(K)); v.setWheelMaxSuspensionTravel(i, .3); v.setWheelMaxSuspensionForce(i, M * 90); v.setWheelSideFrictionStiffness(i, 1) });
  c.body = b; c.veh = v; c.q = new T.Quaternion(0, sin(c.h / 2), 0, cos(c.h / 2)); snap(c);
}
const qT = new T.Quaternion(), vT = new T.Vector3(), snap = c => { c.p0 = [c.x, c.y, c.z, c.h, c.vx, c.vy, c.vz, c.w] };
function freeBody(c) { if (!c.body || !PW) return; for (let i = 0; i < c.body.numColliders(); i++) pCol.delete(c.body.collider(i).handle); PW.removeVehicleController(c.veh); PW.removeRigidBody(c.body); c.body = c.veh = null }
// lleva al cuerpo lo que otras reglas hayan cambiado (rescates, muelles, explosiones)
function push(c) {
  const [x, y, z, h, vx, vy, vz, w] = c.p0, b = c.body; if (c.x !== x || c.y !== y || c.z !== z) b.setTranslation({ x: c.x, y: c.y, z: c.z }, true); if (c.h !== h) { b.setRotation(yawQ(c.h), true); b.setAngvel({ x: 0, y: 0, z: 0 }, true) }
  if (c.vx !== vx || c.vy !== vy || c.vz !== vz) b.setLinvel({ x: c.vx, y: c.vy, z: c.vz }, true); if (c.w !== w) { const a = b.angvel(); b.setAngvel({ x: a.x + (c.dead ? rnd(-3, 3) : 0), y: c.w, z: a.z + (c.dead ? rnd(-3, 3) : 0) }, true) }
}
const MANEJO = 1.1; // tu coche gira, responde y agarra un 10 % más que la base
function drive(c, inp, dt) { // antes del paso: motor, frenos, dirección y agarre
  push(c); const d = c.d, v = c.veh, b = c.body, M = 1000 * d.mass, s = sin(c.h), k = cos(c.h), vf = c.vf, on = c.wheels > 0, boost = c.me ? (S.turbo > 0 ? 1.45 : S.mini > 0 ? 1.28 : 1) * (1 + .1 * S.slip) : c.rb || 1, ail = (c.hp < 30 ? .8 : 1) * fuerza(c), grass = occ(c.x, c.z) === 2 ? .8 + .06 * (d.up ? d.up.ruedas : 0) : 1, sens = c.me ? CFG.steer / 100 : 1, ma = c.me ? MANEJO : 1, resp = (d.resp || 1) * ma;
  let F = 0, B = 0; const th = c.dead ? 0 : inp.th; if (th > 0) F = vf < -.5 ? 34 : d.eng * boost * max(0, 1 - vf / (d.top * boost * ail * grass)); else if (th < 0) { if (vf > .5) B = 38 * (d.brk || 1); else F = -14 * max(0, 1 + vf / 15) } else F = -clamp(vf, -1, 1) * abs(vf) * .5; if (inp.hb && !c.dead && !c.dr) F -= vf * .55; if (c.dead) B = 8; F *= abs(th) || 1;
  const ag = agarre(c) * agarreAv(c) * (c.oil > 0 ? .34 : 1), ag1 = min(1.12, ag); B *= ag1; if (th) F *= min(1, .3 + .7 * ag); // con poco agarre también se frena y se acelera peor
  // derrape: se inicia con freno de mano y volante, y se mantiene girando aunque sueltes el freno de mano
  const sp = hypot(c.vx, c.vz), va = atan2(c.vx, c.vz), beta = c.beta = sp > 4 && vf > 0 ? wrapA(c.h - va) : 0;
  if (c.me && !c.dead) { if (!c.dr && on && vf > 9 && inp.hb && abs(inp.st) > .3) { c.dr = Math.sign(inp.st); c.drT = 0; c.drV = sp } if (c.dr) { c.drT += dt; if (sp < 6 || vf < 2 || c.wheels === 0 && c.y > .8 || !inp.hb && c.drT > .3 && (c.dr * inp.st <= 0 && abs(beta) < .26 || inp.th < 0)) c.dr = 0 } } else c.dr = 0;
  c.st += ((c.dead ? 0 : clamp(inp.st + tiron(c), -1.1, 1.1)) - c.st) * min(1, dt * 9 * resp); const want = c.st * sens * (inp.hb ? 2.9 : 2.25) * (1 + ((d.resp || 1) - 1) * .3) * ma * clamp(vf / 9, -1, 1) / (1 + abs(vf) / 75) * (.62 + .38 * ag1) + (c.gy || 0), wb = d.l * .63, delta = clamp(Math.atan(wb * want / max(3, abs(vf))) * (vf < 0 ? -1 : 1) + c.st * .12, -.62, .62), dr = c.dr || 0, side = dr * c.st; c.steer = dr ? c.steer + (clamp(-beta * .75 + c.st * .22, -.6, .6) - c.steer) * min(1, dt * 12) : delta;
  const mu = (d.grip * .36 + .25) * grass * ag * ma, air = !on;
  for (let i = 0; i < 4; i++) { const front = c.mesh.userData.wh[i].front; v.setWheelSteering(i, front ? c.steer : 0); v.setWheelEngineForce(i, F * M / 4); v.setWheelBrake(i, B * M / 4 * dt * (front ? 1.15 : .85)); v.setWheelFrictionSlip(i, mu * (dr ? (front ? .42 : .34) : inp.hb && !front ? .45 : front ? 1 : c.me ? 1.16 : 1.06)) }
  // ayuda de estabilidad: acerca el giro real al pedido; con freno de mano o en el aire deja libre el coche
  if (dr && on) { // el morro busca un ángulo según el volante y la trayectoria se curva sin perder casi velocidad
    const goal = dr * (inp.hb ? clamp(.32 + .16 * side, .12, .48) : .24 * max(0, side)), wp = dr * (inp.hb ? clamp(.72 + .53 * side, .18, 1.25) : .95 * max(0, side)) * min(1.25, 23 / max(sp, 8)), a = b.angvel(), y = c.w + (clamp(wp + (goal - beta) * 4.5, -3, 3) - c.w) * min(1, dt * 11); b.setAngvel({ x: a.x, y, z: a.z }, true);
    const lat = wp * sp * .72, fwd = inp.th > 0 ? clamp((c.drV * .97 - sp) * 5, 0, d.eng) : 0; b.applyImpulse({ x: (cos(va) * lat + sin(va) * fwd) * M * dt, y: 0, z: (-sin(va) * lat + cos(va) * fwd) * M * dt }, true) }
  else if (!c.dead) { const a = b.angvel(), y = c.w + (want - c.w) * min(1, dt * (air ? 1.2 : inp.hb ? 3.5 : 9 * resp * ag1)); let ax = a.x, az = a.z; if (air) { const up = new T.Vector3(0, 1, 0).applyQuaternion(c.q); ax -= up.z * 4.5 * dt; az += up.x * 4.5 * dt; ax *= 1 - dt * .8; az *= 1 - dt * .8 } b.setAngvel({ x: ax, y, z: az }, true) }
  if (on && abs(vf) > 12) b.applyImpulse({ x: 0, y: -M * min(9, vf * vf * .004) * dt, z: 0 }, true); // carga aerodinámica
  if (on && !c.dead) { const al = clamp(c.w * vf, -45, 45) * .24, ac = clamp((B ? -B * Math.sign(vf) : F) * .42, -16, 14), t = vT.set(-ac, 0, al).applyQuaternion(c.q).multiplyScalar(M * dt); b.applyTorqueImpulse({ x: t.x, y: t.y, z: t.z }, true) } // la carrocería se inclina en curvas, al acelerar y al frenar
  gust(c, dt); v.updateVehicle(dt, undefined, groups(0xffff, G_WORLD)); c.v0 = [c.vx, c.vy, c.vz]; c.inp = inp;
}
function afterCar(c, dt) { // después del paso: lee el cuerpo y pone efectos
  const b = c.body, p = b.translation(), q = b.rotation(), l = b.linvel(), a = b.angvel(), d = c.d; c.q.set(q.x, q.y, q.z, q.w); vT.set(0, 0, 1).applyQuaternion(c.q); const fy = vT.y; if (abs(fy) < .97) c.h = atan2(vT.x, vT.z); const up = vT.set(0, 1, 0).applyQuaternion(c.q).y; vT.set(1, 0, 0).applyQuaternion(c.q); c.roll = -asinC(vT.y); c.pitch = -asinC(fy); c.up = up;
  c.x = p.x; c.y = p.y; c.z = p.z; c.vis = max(p.y, 0); const wasAir = c.air, vy0 = c.vy; c.vx = l.x; c.vy = l.y; c.vz = l.z; c.w = a.y; const s = sin(c.h), k = cos(c.h), sp = hypot(l.x, l.z); c.vf = l.x * s + l.z * k; const vl = l.x * k - l.z * s; let n = 0; for (let i = 0; i < 4; i++) if (c.veh.wheelIsInContact(i)) n++; c.wheels = n; c.air = n === 0 && p.y > ground(p.x, p.z) + .25; const inp = c.inp;
  if (wasAir && n > 1 && c.vMin < -7) { if (c.me) { shake = max(shake, .35); hit(.2, 500, .4) } smoke(c.x, .3, c.z, 8, COL.dust, { v: 4, up: 1, s: 1, a: .35 }); sparks(c.x, .2, c.z, 8, c.vx, c.vz, 4) } c.vMin = c.air ? min(c.vMin || 0, vy0) : 0; if (c.me && c.air && !wasAir) c.jx = [c.x, c.z]; if (c.me && wasAir && n > 1 && c.jx) { const j = hypot(c.x - c.jx[0], c.z - c.jx[1]); c.jx = null; if (j > 11 && S.mode === 'play') { const m = Math.round(j), q = m * 20; S.pts += q; count('jump', m, true); say('Salto de ' + m + ' metros', '+' + q + ' puntos', 1.2); buzz(80, .6) } }
  c.wet = max(0, c.wet - dt); const sk = !c.air && abs(vl) > 5 || inp.hb && sp > 7 || !!c.dr; c.sl = n > 1 && !c.dead && sp > 5 ? clamp(max((abs(vl) - 2.5) / 7, c.dr ? .8 : inp.hb && sp > 7 ? .55 : 0), 0, 1) : 0; if ((sk || c.wet > 0) && sp > 3 && n > 1 && !c.dead) for (const q of [-1, 1]) { const x = c.x - s * d.l * .32 + k * q * d.w * .44, z = c.z - k * d.l * .32 - s * q * d.w * .44, h = atan2(c.vx, c.vz); tread(c.wet > 0 ? trackM : skidM, x, z, h, sp * dt * 1.04); if (sk && Math.random() < dt * (c.dr ? 38 : 14)) smoke(x, .3, z, 1, CW.snow > .4 ? SNOWC : WET ? COL.water : c.dr ? COL.tyre : COL.dust, { v: .8, up: c.dr ? 1.3 : .8, s: c.dr ? 1.5 : .9, life: c.dr ? 1.1 : .7, a: c.dr ? .34 : .28 }) }
  if (c.red) { snap(c); if (c.fuera) return } else {
  if (occ(c.x, c.z) === 3 && c.y < .5) { drops(c.x, .5, c.z, 30, [COL.water], { v: 5, up: 9, s: .3 }); if (c.me) { say('¡Al agua!', '', 1.2); hit(.6, 1600, .5) } snap(c); recover(c); return }
  if (c.y < -3 || abs(c.x) > W.H || abs(c.z) > W.H) { snap(c); recover(c); return } // salió de la ciudad
  c.flip = up < .35 && sp < 5 ? (c.flip || 0) + dt : 0; if (c.flip > 1.3 && !c.dead) { snap(c); c.y += .8; c.vx = c.vy = c.vz = c.w = 0; const h = c.h; c.h = h + 1e-4; c.flip = 0; if (c.me) say('De vuelta sobre las ruedas', '', 1); return } snap(c) }
  const s3 = s, k3 = k; if (c.hp < 45 && Math.random() < dt * 16) smoke(c.x + s3 * d.l * .25, c.y + 1.1, c.z + k3 * d.l * .25, 1, c.hp < 20 ? COL.dark : COL.smoke, { v: .5, up: 2.6, s: 1.1, life: 1.5, a: .55 }); if (c.dead && Math.random() < dt * 20) fire(c.x, c.y + .9, c.z, 1, { v: .6, up: 3, s: 1.7 });
}
const asinC = v => Math.asin(clamp(v, -1, 1));
function place(c, dist = 0) {
  const m = c.mesh; m.position.set(c.x, c.y - .02, c.z); if (c.q && S.mode !== 'menu') m.quaternion.copy(c.q); else m.rotation.set(0, c.h, 0, 'YXZ'); c.spin += dist / (c.wR || .5);
  const bk = !c.dead && !!c.inp && S.mode !== 'menu' && (c.inp.th < 0 && c.vf > .5 || c.inp.hb); m.userData.brk.visible = bk; if (!c.dead) m.userData.tail.material.emissiveIntensity = bk ? 5 : SKY.night ? .7 : .12;
  m.userData.wh.forEach((w, i) => { const lock = c.inp && c.inp.hb && !w.front; if (!lock) w.spin = c.spin; w.m.rotation.x = w.spin || 0; if (w.front) w.o.rotation.y = c.steer || 0; { const a = c.av ? c.av[ruedaI(c, w)] : 0; w.o.rotation.z = a > .3 ? (w.o.position.x > 0 ? 1 : -1) * a * .2 * (1 + .35 * sin(w.spin || 0)) : 0 } if (c.veh && S.mode !== 'menu') { const L = c.veh.wheelSuspensionLength(i), y = c.wY + (w.dY || 0) - (L ?? .3); w.y = w.y === undefined ? y : w.y + (y - w.y) * .5; w.o.position.y = w.y } });
}
const vTot = { x: 0, y: 0, z: 0 };
function stepPhysics(dt) {
  pClock += dt; PW.step(PEV); const ev = []; PEV.drainContactForceEvents(e => { const n = e.maxForceDirection(vTot); ev.push([e.collider1(), e.collider2(), n.x, n.y, n.z]) });
  for (const c of cars) { afterCar(c, dt); place(c, c.vf * dt) }
  for (const [h1, h2, nx, ny, nz] of ev) contact(h1, h2, nx, ny, nz);
  for (const p of W.props) if (p.body && !p.body.isSleeping()) { const t = p.body.translation(), q = p.body.rotation(), l = p.body.linvel(); p.x = t.x; p.y = t.y; p.z = t.z; p.vx = l.x; p.vz = l.z; if (p.tr && !p.st) { MA.compose(vT.set(t.x, t.y + .1, t.z), qT.set(q.x, q.y, q.z, q.w), ONE3); for (const g of p.g) g.M[p.i].copy(MA); continue } if (hypot(p.x - p.X, p.z - p.Z) > .05 || p.st) { p.st = 1; MA.compose(vT.set(t.x, t.y - .02, t.z), qT.set(q.x, q.y, q.z, q.w), ONE3); for (const g of p.g) g.M[p.i].copy(MA); if (p.m < 100 && !p.off && (p.ht += dt) > .35) { p.off = true; for (const k of p.col) k.setCollisionGroups(groups(G_BODY, G_WORLD)) } } } // lo ligero, una vez golpeado, no se queda atascado bajo los coches
}
const ONE3 = new T.Vector3(1, 1, 1);
function contact(h1, h2, nx, ny, nz) { // golpe: daño según la velocidad de cierre antes del paso
  let A = pCol.get(h1), B = pCol.get(h2); if (!A || !B) return; if (!A.car || B.car && B.car.me) { [A, B] = [B, A]; [h1, h2] = [h2, h1]; nx = -nx; ny = -ny; nz = -nz } const a = A.car, b = B.car, p = B.prop; if (!a) return; const key = h1 * 1e4 + h2, id = b ? 'c' + min(cars.indexOf(a), cars.indexOf(b)) + '-' + max(cars.indexOf(a), cars.indexOf(b)) : p ? 'p' + cars.indexOf(a) + '-' + p.id : 'w' + cars.indexOf(a), last = pHit.get(id) ?? -9; if (pClock - last < .22) return;
  let P = null; PW.contactPair(PW.getCollider(h1), PW.getCollider(h2), m => { if (!P && m.numSolverContacts() > 0) { const q = m.solverContactPoint(0); if (q) P = { x: q.x, y: q.y, z: q.z } } });
  const va0 = a.v0 || [0, 0, 0], vb0 = b ? b.v0 : p ? [p.pvx || 0, 0, p.pvz || 0] : [0, 0, 0]; let va = va0[0] * nx + va0[1] * ny + va0[2] * nz, vb = -(vb0[0] * nx + vb0[1] * ny + vb0[2] * nz); if (va + vb < 0) { va = -va; vb = -vb; nx = -nx; ny = -ny; nz = -nz } const rv = va + vb, X = P ? P.x : a.x + nx * a.d.l * .4, Z = P ? P.z : a.z + nz * a.d.l * .4, Y = P ? P.y : .8;
  if (b) { if (rv <= 5) return; pHit.set(id, pClock); if ((a.me || b.me) && rv > 8) { const o = a.me ? b : a, mine = a.me ? va : vb; if (!o.dead) talk(o, mine > (a.me ? vb : va) ? 'duele' : 'pega') } const ram = (a.me || b.me) && S.ram > 0, ma = a.d.mass * (a.me && ram ? 5 : 1), mb = b.d.mass * (b.me && ram ? 5 : 1);
    for (const q of [a, b]) if (q.ai && (a.me || b.me)) q.cool = rnd(2, 5) / D.rs; const e = (rv - 3) * 1.5, t = max(.01, max(0, va) + max(0, vb)), sa = max(0, va) / t; if (!b.dead) hurt(b, e * (.3 + sa) * min(2.2, ma / mb) * (a.d.atk || 1), X, Z, a); if (!a.dead) hurt(a, e * (.3 + 1 - sa) * min(2.2, mb / ma) * (b.d.atk || 1), X, Z, b);
    if (ram) { const o = a.me ? b : a, g = a.me ? 1 : -1; o.vx += nx * g * rv * .9; o.vz += nz * g * rv * .9; o.vy += min(7, rv * .3) }
    sparks(X, Y, Z, min(30, floor(rv * 1.3)), (a.vx + b.vx) / 2, (a.vz + b.vz) / 2, 9); drops(X, 1, Z, 8, [COL.glass], { v: 5, up: 5, s: .07 }); if (a.me || b.me) hit(.4, 1900, min(1, rv * .035)) }
  else if (p && p.k === 'cis') { if (rv < 3) return; pHit.set(id, pClock); golpeCisterna(a, rv); hurt(a, (rv - 4) * .9, X, Z); sparks(X, Y, Z, 16, a.vx, a.vz); hit(.4, 900, min(1, rv * .04)) }
  else if (p && p.k !== 'car') { if (rv < 2.5) return; pHit.set(id, pClock); const nw = !p.st, f = min(1, p.m / 150); p.st = 1; if (rv > 6) { if (p.m > 100) hurt(a, (rv - 6) * .12, X, Z); if (p.k !== 'silla' && p.k !== 'mesa' && p.k !== 'pap') sparks(X, .7, Z, min(10, floor(rv * .5)), a.vx, a.vz) } if (a.me) { if (nw) S.pts += p.m > 40 ? 25 : 10; hit(.12 + f * .2, p.m > 40 ? 1500 : 2900, min(.7, rv * (.012 + f * .02)), p.m > 40 ? undefined : 'bandpass') } }
  else if (p) { if (rv < 3) return; pHit.set(id, pClock); p.st = 1; if (rv > 7) { hurt(a, (rv - 6) * .3, X, Z); sparks(X, .8, Z, min(16, floor(rv)), a.vx, a.vz); drops(X, 1, Z, 8, [COL.glass], { v: 4, up: 4, s: .08 }); if (a.me) { S.pts += 50; hit(.35, 1900, min(.8, rv * .035)) } } }
  else { const v = abs(va0[0] * nx + va0[2] * nz); if (v < 3) return; if (hypot(a.vx, a.vz) > 9 && Math.random() < .5) sparks(X, .7, Z, 2, a.vx, a.vz, 3); if (v > 7) { pHit.set(id, pClock); hurt(a, (v - 5) * .62, X, Z); sparks(X, .8, Z, min(20, floor(v)), a.vx, a.vz, 6); smoke(X, .8, Z, 3, COL.dust, { s: 1, a: .35 }); if (a.me) hit(.3, 1500, min(.9, v * .03)) } }
}
function hitLamps(c) { // farolas: se arrancan sin frenar casi el coche
  const sp = hypot(c.vx, c.vz); if (sp < 4 || c.y > 1.3) return; for (const p of W.props) { if (p.k !== 'lamp' || p.st || abs(p.x - c.x) > 4 || abs(p.z - c.z) > 4) continue; const dx = p.x - c.x, dz = p.z - c.z, s = sin(c.h), k = cos(c.h), lx = dx * k - dz * s, lz = dx * s + dz * k; if (abs(lx) > c.d.w / 2 + .3 || abs(lz) > c.d.l / 2 + .4) continue; p.st = 1; Object.assign(p, { vx: c.vx * .6, vz: c.vz * .6, vy: 5, w: rnd(2, 4), a: atan2(c.vx, c.vz) }); c.vx *= .95; c.vz *= .95; sparks(p.x, 1, p.z, 10, c.vx, c.vz); if (c.me) { S.pts += 25; hit(.25, 3200, .3, 'bandpass') } }
}
