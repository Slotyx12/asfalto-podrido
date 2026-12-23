// Espectáculo: piezas que se sueltan, lluvia con charcos, turbo de derrape y repetición a cámara lenta.

/* ---- piezas sueltas ---- */
// cada zona recorta los triángulos de la chapa que caen dentro y los lanza como una pieza aparte
const TEAR = {
  capo: (x, y, z, n, w, l) => z > .14 * l && z < .47 * l && abs(x) < .4 * w && n.y > .45 && y > .5,
  maletero: (x, y, z, n, w, l) => z < -.28 * l && abs(x) < .42 * w && n.y > .45 && y > .55,
  puertaI: (x, y, z, n, w, l) => x > .34 * w && n.x > .5 && z > -.14 * l && z < .15 * l && y > .26 && y < 1.15,
  puertaD: (x, y, z, n, w, l) => x < -.34 * w && n.x < -.5 && z > -.14 * l && z < .15 * l && y > .26 && y < 1.15 };
let debris = [];
function dropDebris(d) { scene.remove(d.m); if (d.own) d.m.geometry.dispose() }
function clearDebris() { debris.forEach(dropDebris); debris = [] }
function throwPiece(c, m, at, dir, flat, own) { // sale despedida desde su sitio en el coche
  const p = c.mesh.localToWorld(at.clone()), s = sin(c.h), k = cos(c.h), v = rnd(2.5, 5); m.position.copy(p); m.rotation.set(0, c.h, 0, 'YXZ'); m.castShadow = CFG.q > 0; scene.add(m);
  debris.push({ m, own, flat, vx: c.vx * .75 + (dir[0] * k + dir[2] * s) * v + rnd(-1, 1), vy: rnd(5, 9), vz: c.vz * .75 + (-dir[0] * s + dir[2] * k) * v + rnd(-1, 1), wx: rnd(-9, 9), wy: rnd(-5, 5), wz: rnd(-9, 9), st: 0 }); if (debris.length > 28) dropDebris(debris.shift());
}
function tear(c, k) {
  const U = c.mesh.userData, m = U.paint, g = m.geometry, P0 = m.userData.p0, w = c.d.w, l = c.d.l, hitT = []; c.torn = c.torn || {}; if (c.torn[k]) return false; const n = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), mid = new T.Vector3();
  for (let i = 0; i < P0.length; i += 9) { const x = (P0[i] + P0[i + 3] + P0[i + 6]) / 3, y = (P0[i + 1] + P0[i + 4] + P0[i + 7]) / 3, z = (P0[i + 2] + P0[i + 5] + P0[i + 8]) / 3; if (k === 'capo' ? z < 0 : k === 'maletero' ? z > 0 : abs(z) > .2 * l) continue; a.set(P0[i + 3] - P0[i], P0[i + 4] - P0[i + 1], P0[i + 5] - P0[i + 2]); b.set(P0[i + 6] - P0[i], P0[i + 7] - P0[i + 1], P0[i + 8] - P0[i + 2]); n.crossVectors(a, b).normalize(); if (TEAR[k](x, y, z, n, w, l)) { hitT.push(i / 3); mid.x += x; mid.y += y; mid.z += z } }
  c.torn[k] = true; if (hitT.length < 6) return false; mid.multiplyScalar(1 / hitT.length);
  const G = new T.BufferGeometry(); for (const q in g.attributes) { const A = g.attributes[q], z = A.itemSize, o = new Float32Array(hitT.length * 3 * z); hitT.forEach((v, i) => { for (let e = 0; e < 3 * z; e++) o[i * 3 * z + e] = A.array[v * z + e] }); if (q === 'position') for (let i = 0; i < o.length; i += 3) { o[i] -= mid.x; o[i + 1] -= mid.y; o[i + 2] -= mid.z } G.setAttribute(q, new T.BufferAttribute(o, z)) }
  const A = g.attributes.position; for (const v of hitT) for (let e = 0; e < 3; e++) { A.array[(v + e) * 3] = A.array[(v + e) * 3 + 2] = 0; A.array[(v + e) * 3 + 1] = -1000 } A.needsUpdate = true;
  const side = k === 'puertaI' ? 1 : k === 'puertaD' ? -1 : 0, F = []; // lo que queda a la vista debajo
  if (k === 'capo') { F.push([box(w * .56, .08, l * .17), M4(0, mid.y - .3, mid.z - l * .03), 0x0c0c0e], [box(w * .3, .2, l * .17), M4(0, mid.y - .2, mid.z), 0x55585e]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.push([cyl(.05, .05, .12, 8), M4(s * w * .1, mid.y - .08, mid.z + (i - 1.5) * l * .042), 0xb3271c]) }
  else if (side) F.push([box(.05, .5, l * .27), M4(mid.x - side * .16, mid.y, mid.z), 0x101012], [box(.12, .16, l * .1), M4(mid.x - side * .12, mid.y - .05, mid.z - .1), 0x3a2a22]); else F.push([box(w * .64, .06, l * .16), M4(0, mid.y - .16, mid.z), 0x0e0e10]);
  const f = new T.Mesh(merge(F), new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .3 })); c.mesh.add(f); (U.fill = U.fill || []).push(f);
  const pm = new T.Mesh(G, m.material); pm.material.side = T.DoubleSide; throwPiece(c, pm, mid, side ? [side, 0, 0] : [0, 0, k === 'capo' ? .3 : -.6], side ? [0, PI / 2] : [0, 0], true); return true;
}
function shed(c, hp0, wx, wz) { // al bajar de ciertos niveles de chapa cae la pieza más cercana al golpe
  if (![72, 46, 22].some(t => hp0 > t && c.hp <= t)) return; const dx = wx - c.x, dz = wz - c.z, s = sin(c.h), k = cos(c.h), lx = (dx * k - dz * s) / c.d.w, lz = (dx * s + dz * k) / c.d.l, L = [['capo', lz], ['maletero', -lz], ['puertaI', lx], ['puertaD', -lx]].sort((a, b) => b[1] - a[1]);
  for (const [q] of L) if (!(c.torn && c.torn[q]) && tear(c, q)) { sparks(wx, .8, wz, 12, c.vx, c.vz); if (Math.hypot(c.x - me.x, c.z - me.z) < 50) hit(.3, 2600, .35, 'bandpass', .8); return }
}
function wreckage(c) { // al reventar vuela todo lo que quedaba y un par de ruedas
  for (const k in TEAR) tear(c, k); const L = c.mesh.userData.wh.slice().sort(() => Math.random() - .5).slice(0, 2); for (const w of L) { if (!w.o.visible) continue; w.o.visible = false; const g = new T.Group(); w.m.children.forEach(q => g.add(q.clone())); g.scale.copy(w.m.scale); throwPiece(c, g, w.o.position, [Math.sign(w.o.position.x), 0, .2], [0, PI / 2], false) }
}
function mend(c) { const U = c.mesh.userData; for (const f of U.fill || []) { c.mesh.remove(f); f.geometry.dispose(); f.material.dispose() } U.fill = []; c.torn = null; U.wh.forEach(w => w.o.visible = true) }
function stepDebris(dt) {
  for (const d of debris) { if (d.st) continue; const p = d.m.position, r = d.m.rotation; d.vy -= 20 * dt; p.x += d.vx * dt; p.y += d.vy * dt; p.z += d.vz * dt; if (isSolid(p.x, p.z)) { p.x -= d.vx * dt; p.z -= d.vz * dt; d.vx *= -.4; d.vz *= -.4 } const g = ground(p.x, p.z) + (d.own ? .07 : .16); if (p.y < g) { p.y = g; if (d.vy < -3) { d.vy *= -.35; d.vx *= .7; d.vz *= .7; d.wx *= .5; d.wz *= .5; sparks(p.x, g + .1, p.z, 3, d.vx, d.vz, 3) } else { d.vy = 0; const f = exp(-3 * dt); d.vx *= f; d.vz *= f; d.wx = d.wz = 0; d.wy *= f; const e = min(1, dt * 9), near = (v, t) => t + Math.round((v - t) / PI) * PI; r.x += (near(r.x, d.flat[0]) - r.x) * e; r.z += (near(r.z, d.flat[1]) - r.z) * e; if (hypot(d.vx, d.vz) < .3) d.st = 1 } } r.x += d.wx * dt; r.y += d.wy * dt; r.z += d.wz * dt }
}

/* ---- lluvia ---- */
let WET = false, puds = [];
const wetSky = s => ({ ...s, up: s.night ? 0x040509 : 0x59636d, hor: s.night ? 0x1c1416 : 0x949ea5, sun: s.night ? s.sun : 0xd4dbe0, cl: 1, I: s.I * (s.night ? .7 : .34), amb: s.amb * (s.night ? 1 : 1.25), fog: [min(30, s.fog[0]), min(330, s.fog[1])] });
const NPUD = 80, pudM = (() => { const [c, x] = canvas(256); const s0 = seed; seed = 31; x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.filter = 'blur(5px)'; x.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(128 + (sr() - .5) * 100, 128 + (sr() - .5) * 80, 26 + sr() * 38, 20 + sr() * 28, sr() * 3, 0, 7); x.fill() } seed = s0; const m = inst(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshStandardMaterial({ alphaMap: tex(c, false, false), color: lin(0x14171a), roughness: .03, metalness: .1, envMapIntensity: 1.5, transparent: true, opacity: .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), NPUD); m.receiveShadow = true; m.renderOrder = 1; m.visible = false; return m })();
const rainU = { t: { value: 0 }, c: { value: new T.Vector3() }, a: { value: .3 } }, rain = (() => { // la caja de gotas acompaña a la cámara
  const n = 1500, g = new T.BufferGeometry(), P = new Float32Array(n * 6), E = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const v = [rnd(40), rnd(24), rnd(40)]; P.set([...v, ...v], i * 6); E[i * 2 + 1] = 1 } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('e', new T.BufferAttribute(E, 1));
  const o = new T.LineSegments(g, new T.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false, vertexShader: 'attribute float e;uniform float t;uniform vec3 c;varying float k;void main(){vec3 s=vec3(40.,24.,40.),v=vec3(1.6,-30.,.8);vec3 p=mod(position+v*t-c,s)-s*.5;k=1.-smoothstep(12.,20.,length(p.xz));gl_Position=projectionMatrix*viewMatrix*vec4(p+c+v*e*.022,1.);}', fragmentShader: 'uniform float a;varying float k;void main(){gl_FragColor=vec4(.78,.85,.92,a*k);}' })); o.frustumCulled = false; o.renderOrder = 7; o.visible = false; scene.add(o); return o })();
function weather(on, sky = true) { // deja la ciudad seca o mojada
  WET = on; if (W) W.wet = on; if (sky) setSky(skyFor(W.city), on); const M = mats(); M.road.roughness = on ? .3 : .92; M.road.color.setScalar(on ? .5 : 1); M.road.envMapIntensity = on ? 1.15 : 1; for (const k of ['walk', 'panot']) { M[k].roughness = on ? .42 : k === 'walk' ? .9 : .85; M[k].color.setScalar(on ? .66 : 1) }
  rain.visible = pudM.visible = on; puds = []; if (!on) return; rainU.a.value = SKY.night ? .2 : .34;
  for (let n = 0; n < 900 && puds.length < NPUD; n++) { let x, z; if (puds.length < 52) { const p = routeAt(rnd(W.len)), o = rnd(-1, 1) * (p.w - 1.5); x = p.x + cos(p.h) * o; z = p.z - sin(p.h) * o } else [x, z] = freeSpot(-2, (a, b) => occ(a, b) === 1); if (occ(x, z) !== 1 || ground(x, z) > .02 || puds.some(p => hypot(p.x - x, p.z - z) < 11)) continue; const a = rnd(3.5, 7.5), b = a * rnd(.5, .85), r = rnd(6); puds.push({ x, z, r: (a + b) / 4 * .72 }); O.position.set(x, .024, z); O.rotation.set(0, r, 0); O.scale.set(a, 1, b); O.updateMatrix(); pudM.setMatrixAt(puds.length - 1, O.matrix) }
  for (let i = puds.length; i < NPUD; i++) pudM.setMatrixAt(i, HIDE); pudM.instanceMatrix.needsUpdate = true;
}
const inPud = c => WET && c.y < .4 && puds.some(p => abs(p.x - c.x) < p.r + .6 && abs(p.z - c.z) < p.r + .6);
function rainStep(dt) {
  if (!WET) return; for (let i = 0; i < 4; i++) { const x = cam.position.x + rnd(-16, 16), z = cam.position.z + rnd(-16, 16); if (!isSolid(x, z)) soft.add({ x, y: ground(x, z) + .06, z, vx: 0, vy: 0, vz: 0, s: .1, t: .16, g: 0, a: .5, c: COL.water, grow: 2.5 }) }
  if (S.mode === 'menu') return; for (const c of cars) { const v = hypot(c.vx, c.vz), p = c.pud = inPud(c); if (v < 7 || c.air) continue; const s = sin(c.h), k = cos(c.h); if (p) { for (const q of [-1, 1]) drops(c.x + k * q * c.d.w * .55, .25, c.z - s * q * c.d.w * .55, 3, [COL.water], { v: 1.6, up: 2.5 + v * .07, vx: c.vx * .35 + k * q * 4, vz: c.vz * .35 - s * q * 4, s: .07 }); if (c.me && !(S.splT > S.el)) { S.splT = S.el + .35; hit(.35, 1300, .3, 'bandpass', .6) } } else if (Math.random() < dt * v * .4) smoke(c.x - s * c.d.l * .45, .3, c.z - k * c.d.l * .45, 1, COL.water, { v: .7, up: 1, s: .7, life: .45, a: .11, vx: c.vx * .4, vz: c.vz * .4 }) }
}

/* ---- turbo de derrape: se carga cruzado y se suelta al enderezar ---- */
const DLV = [.75, 1.6, 2.6], DCO = [0x3aa0ff, 0xff9a1c, 0xd04aff].map(h => lin(h).multiplyScalar(5)), driftLv = () => DLV.filter(v => S.dch >= v).length;
function driftTurbo(dt) {
  S.mini = max(0, S.mini - dt); if (me.dr) { if (!me.air) { const a = driftLv(); S.dch = min(3, S.dch + dt * (.55 + .7 * (me.sl || 0))); const b = driftLv(); if (b > a) blip(380 + b * 160, 520 + b * 220, .12); if (b && Math.random() < dt * 60) for (const q of [-1, 1]) { const s = sin(me.h), k = cos(me.h); glow.add({ x: me.x - s * me.d.l * .33 + k * q * me.d.w * .45, y: .2, z: me.z - k * me.d.l * .33 - s * q * me.d.w * .45, vx: me.vx * .3 + rnd(-3, 3), vy: rnd(1, 4), vz: me.vz * .3 + rnd(-3, 3), s: rnd(.12, .26), t: rnd(.2, .45), g: 12, a: 1, c: DCO[b - 1], hard: true }) } } return }
  if (!S.dch) return; const n = driftLv(); S.dch = 0; if (!n || me.vf < 7 || me.dead) return; const v = [0, 2.5, 4, 6][n], r = clamp((me.d.top * 1.25 - me.vf) / v, 0, 1); S.mini = [0, .8, 1.4, 2.1][n]; me.vx += sin(me.h) * v * r; me.vz += cos(me.h) * v * r; blip(200, 700 + n * 200, .3); hit(.4, 2600, .25, 'bandpass'); buzz(40 * n, .4); fire(me.x - sin(me.h) * 2.4, .5, me.z - cos(me.h) * 2.4, 4 + n * 3, { v: 1.5, up: 1.2, s: .9 }); if (n === 3) { count('mini3'); say('¡Turbo de derrape!', 'Carga completa', 1) }
}

/* ---- repetición ---- */
const REC = 100, REP_PRE = 40, REP_POST = .7; let tape = [], recN = 0, rep = null, slowT = 0;
const grab = o => [o, ...o.position.toArray(), o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w];
function record() { // guarda las posiciones de cada paso; con esto se reproduce sin tocar la partida
  if (!CFG.replay) return; const P = []; for (let i = 0; i < NZ; i++) { const z = zs[i]; if (!z || z.gone || abs(z.x - me.x) > 34 || abs(z.z - me.z) > 34) continue; const a = new Float32Array(PM.length * 16); PM.forEach((m, k) => a.set(m.src.subarray(i * 16, i * 16 + 16), k * 16)); P.push([i, a]) }
  tape.push({ n: ++recN, C: cars.map(c => [...grab(c.mesh), c.mesh.userData.wh.map(w => [w.o.position.y, w.o.rotation.y, w.m.rotation.x])]), B: debris.map(d => grab(d.m)), P }); if (tape.length > REC) tape.shift();
}
function wantReplay(kind, c) { if (!CFG.replay || S.rep || S.game === 'crono' || S.el - (S.repT ?? -99) < 25) return; S.rep = { kind, c, at: recN + 1, t: REP_POST } }
function startReplay() {
  const r = S.rep; S.rep = null; const i0 = tape.findIndex(f => f.n >= r.at - REP_PRE); if (i0 < 0 || tape.length - i0 < 30 || r.c !== me && !cars.includes(r.c)) return; S.repT = S.el; const F = tape.slice(i0); rep = { ...r, F, f: 0, ev: clamp(r.at - F[0].n, 1, F.length - 2), a: 0, done: false, real: 0 }; S.mode = 'replay'; soft.clear(); glow.clear(); if (eng) eng.g.gain.value = 0;
  if (r.kind === 'coche') { // antes del golpe el coche se ve entero
    const U = r.c.mesh.userData; rep.keep = U.parts.map(m => ['position', 'normal', 'color'].map(k => m.geometry.attributes[k].array.slice())); rep.rough = U.parts.map(m => m.material.roughness); rep.wv = U.wh.map(w => w.o.visible); U.parts.forEach(m => { for (const [k, v] of [['position', 'p0'], ['normal', 'n0'], ['color', 'c0']]) { m.geometry.attributes[k].array.set(m.userData[v]); m.geometry.attributes[k].needsUpdate = true } m.material.roughness = .4 }); U.wh.forEach(w => w.o.visible = true); (U.fill || []).forEach(f => f.visible = false) }
  const T0 = F[rep.ev].C.find(q => q[0] === r.c.mesh) || F[rep.ev].C[0]; let best = -1; for (let i = 0; i < 12; i++) { const a = r.c.h + 2.2 + i / 12 * 6.283; let q = 0; for (const e of [0, .5, 1]) if (clear(T0[1], T0[3], T0[1] + sin(a + e) * 7.5, T0[3] + cos(a + e) * 7.5, .7)) q++; if (q > best) { best = q; rep.a = a } }
  $('hud').hidden = true; $('sangre').hidden = true; $('rep').hidden = false; blip(900, 300, .18);
}
function burnt() { if (!rep.keep) return; const U = rep.c.mesh.userData; U.parts.forEach((m, i) => { ['position', 'normal', 'color'].forEach((k, j) => { m.geometry.attributes[k].array.set(rep.keep[i][j]); m.geometry.attributes[k].needsUpdate = true }); m.material.roughness = rep.rough[i] }); U.wh.forEach((w, i) => w.o.visible = rep.wv[i]); (U.fill || []).forEach(f => f.visible = true); rep.keep = null }
const qR = new T.Quaternion(), lerpO = (a, b, k) => { const o = a[0]; o.position.set(a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k); o.quaternion.set(a[4], a[5], a[6], a[7]).slerp(qR.set(b[4], b[5], b[6], b[7]), k) };
function showFrame(f) {
  const F = rep.F, i = min(F.length - 2, floor(f)), k = f - i, A = F[i], B = F[i + 1]; for (const a of A.C) { const b = B.C.find(q => q[0] === a[0]) || a; lerpO(a, b, k); a[0].userData.wh.forEach((w, j) => { w.o.position.y = a[8][j][0]; w.o.rotation.y = a[8][j][1]; w.m.rotation.x = a[8][j][2] + (b[8][j][2] - a[8][j][2]) * k }) }
  for (const d of debris) { const a = A.B.find(q => q[0] === d.m); d.m.visible = !!a; if (a) lerpO(a, B.B.find(q => q[0] === d.m) || a, k) }
  for (const [n, a] of A.P) { const q = B.P.find(p => p[0] === n), b = q ? q[1] : a; PM.forEach((m, j) => { for (let e = 0; e < 16; e++) m.src[n * 16 + e] = a[j * 16 + e] + (b[j * 16 + e] - a[j * 16 + e]) * k }) }
}
function replayStep(dt) {
  rep.real += dt; const v = abs(rep.f - rep.ev) < 11 ? .24 : .72; rep.f += v * dt * 60; if (!rep.done && rep.f >= rep.ev) { rep.done = true; burnt(); const q = rep.F[rep.ev].C.find(o => o[0] === rep.c.mesh), x = q ? q[1] : me.x, z = q ? q[3] : me.z; if (rep.kind === 'coche') { fire(x, 1.2, z, 36, { v: 9, up: 11, s: 4.5 }); sparks(x, 1.2, z, 40, 0, 0, 14); smoke(x, 1.5, z, 18, COL.dark, { v: 4, up: 7, s: 3.5, life: 2.4, a: .8 }); hit(1.8, 420, .9) } else { drops(x + sin(me.h) * 2.4, 1, z + cos(me.h) * 2.4, CFG.gore ? 40 : 14, [COL.blood, COL.blood2], { v: 5, up: 7, vx: me.vx * .4, vz: me.vz * .4 }); hit(.7, 380, .7) } }
  if (rep.f >= rep.F.length - 1.01) { endReplay(); return } showFrame(rep.f); soft.step(dt * v); glow.step(dt * v);
}
function endReplay() { // vuelve a la partida justo donde estaba, con una salida suave
  if (!rep) return; burnt(); showFrame(rep.F.length - 1.001); debris.forEach(d => d.m.visible = true); rep = null; S.mode = 'play'; slowT = 1; snapCam = true; $('rep').hidden = true; $('hud').hidden = $('sangre').hidden = !!screenId; tape = [];
}
function replayCam() { const F = rep.F, q = F[min(F.length - 1, floor(rep.f))].C.find(o => o[0] === rep.c.mesh), m = rep.c.mesh.position, a = rep.a + rep.f / F.length; let d = 7.5; while (d > 3.5 && !clear(m.x, m.z, m.x + sin(a) * d, m.z + cos(a) * d, .5)) d -= .4; cp.set(m.x + sin(a) * d, max(1, m.y * .4) + 1.1, m.z + cos(a) * d); ct.set(m.x, m.y + .7, m.z) }
