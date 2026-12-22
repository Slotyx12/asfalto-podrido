// Zombis y peatones: seis piezas articuladas por persona, que se separan en los impactos fuertes.
const limb = (r0, r1, l, col) => [[new T.CylinderGeometry(r0, r1, l, 9), M4(0, -l / 2, 0), col], [new T.SphereGeometry(r0, 9, 7), null, col], [new T.SphereGeometry(r1, 9, 7), M4(0, -l, 0), col]];
const PG = (() => {
  const head = merge([[new T.SphereGeometry(.15, 14, 11).scale(.88, 1.12, 1), M4(0, .15, 0)], [cyl(.06, .07, .14, 9), M4(0, -.02, -.01)], [new T.SphereGeometry(.03, 6, 5), M4(0, .13, .15)], ...[-1, 1].flatMap(s => [[new T.SphereGeometry(.028, 7, 5), M4(s * .055, .18, .125), 0x181210], [new T.SphereGeometry(.03, 6, 5).scale(.5, 1, .8), M4(s * .135, .15, 0)]]), [box(.08, .015, .02), M4(0, .065, .135), 0x5a2420]]);
  const hair = merge([[new T.SphereGeometry(.165, 12, 8, 0, 2 * PI, 0, 1.75).scale(.92, 1.1, 1.05), M4(0, .165, -.018, 0, -.32)]]);
  const torso = merge([[loft([[-.02, -.12, .12, .3], [.1, -.13, .13, .33], [.3, -.12, .14, .35], [.46, -.12, .13, .42], [.55, -.08, .08, .3]], { n: 14, sub: 2, sq: 2.6 }).rotateX(-PI / 2), null], ...[-1, 1].map(s => [new T.SphereGeometry(.095, 9, 7), M4(s * .21, .47, 0)]), ...[-1, 1].map(s => [cyl(.075, .068, .2, 8), M4(s * .235, .38, 0, 0, 0, s * .12)])]);
  const arm = merge([...limb(.058, .047, .3), ...limb(.047, .036, .25).map(([g, m, c]) => [g, M4(0, -.3, 0, 0, -.25).multiply(m || M4()), c]), [new T.SphereGeometry(.05, 7, 6).scale(.7, 1.2, 1), M4(0, -.58, .08)]]);
  const leg = merge([...limb(.092, .07, .42), ...limb(.07, .05, .38).map(([g, m, c]) => [g, M4(0, -.42, 0, 0, .05).multiply(m || M4()), c]), [box(.1, .08, .27), M4(0, -.84, .05), 0x2a2220]]);
  return [head, hair, torso, arm, arm, leg, leg] })();
// desplazamiento de cada pieza: cabeza, pelo, tronco, brazos y piernas
const PO = [[0, 1.5, 0], [0, 1.5, 0], [0, .92, 0], [-.235, 1.38, 0], [.235, 1.38, 0], [-.095, .9, 0], [.095, .9, 0]];
const pMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .75 }), PM = PG.map((g, i) => inst(g, i === 3 || i === 5 ? pMat : pMat, NZ, true));
const SKIN = [0xe0ac88, 0xc68a62, 0x8d5a3c, 0xf0c8a8, 0x6a412c].map(lin), ZSK = [0x7d9a56, 0x93a56c, 0x6b8a5e, 0xa3a878].map(lin), SHIRT = [0xb03a34, 0xe8e2d4, 0x2f5f78, 0x8a4a86, 0xd8923a, 0x4a5a8a, 0x3f6a4a, 0x26262c, 0xc9b06a].map(lin), PANT = [0x2a3348, 0x3a3634, 0x5a5044, 0x20202a, 0x6a6a72].map(lin), HAIR = [0x20140e, 0x4a2c18, 0x8a6030, 0x9a9894, 0x101012].map(lin);
let zs = [];
function dress(gore) { for (let i = 0; i < NZ; i++) { const sk = pick(gore ? SKIN : ZSK), sh = pick(SHIRT), pa = pick(PANT), h = pick(HAIR); [sk, h, sh, sk, sk, pa, pa].forEach((c, k) => { const q = c.clone(); if (!gore && k > 1) q.multiplyScalar(.75); PM[k].setColorAt(i, q) }) } }
// las poses se guardan aparte y a la tarjeta gráfica solo va la gente que está cerca y delante de la cámara
for (const m of PM) { m.src = new Float32Array(NZ * 16); m.srcC = new Float32Array(NZ * 3); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(NZ * 3), 3); m.setMatrixAt = (i, M) => M.toArray(m.src, i * 16); m.setColorAt = (i, c) => c.toArray(m.srcC, i * 3); m.count = 0 }
const camF = new T.Vector3();
function packPeople() {
  cam.getWorldDirection(camF); const p = cam.position; let n = 0; for (let i = 0; i < NZ; i++) { const z = zs[i]; if (!z || z.gone) continue; const dx = z.x - p.x, dz = z.z - p.z; if (dx * dx + dz * dz > 19600 || dx * camF.x + dz * camF.z < -10) continue; for (const m of PM) { const A = m.instanceMatrix.array, C = m.instanceColor.array, a = n * 16, b = i * 16; for (let k = 0; k < 16; k++) A[a + k] = m.src[b + k]; for (let k = 0; k < 3; k++) C[n * 3 + k] = m.srcC[i * 3 + k] } n++ }
  for (const m of PM) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true }
}
const MA = new T.Matrix4(), MB = new T.Matrix4(), MR = new T.Matrix4(), QA = new T.Quaternion(), EA = new T.Euler(0, 0, 0, 'YXZ'), VA = new T.Vector3(), VS = new T.Vector3();
const comp3 = (m, x, y, z, ry, rx, rz, s = 1) => { EA.set(rx, ry, rz); return m.compose(VA.set(x, y, z), QA.setFromEuler(EA), VS.setScalar(s)) };
function pose(z, i, gore) { // coloca las piezas unidas al cuerpo
  const run = z.v > 2.5, a = sin(z.w) * (run ? .95 : gore ? .5 : .38), b = z.st ? sin(i * 7) * .8 : a; comp3(MR, z.x, z.y, z.z, z.h, z.st ? z.rx : gore ? (run ? .14 : 0) : .1 + sin(z.w * .5) * .05, z.st ? z.rz : gore ? 0 : sin(z.w) * .1, z.size);
  for (let k = 0; k < 7; k++) { const g = z.parts && z.parts[k]; if (g) { comp3(MA, g.x, g.y, g.z, g.a, g.b, 0, z.size); PM[k].setMatrixAt(i, MA); continue } const o = PO[k]; let rx = 0, rz = 0; if (k === 3 || k === 4) { const s = k === 3 ? 1 : -1; if (z.st) { rx = -1 + s * b; rz = s * -.9 } else if (gore) { rx = -b * s; rz = s * -.08; if (run) rx -= .5 } else { rx = -1.35 + b * s * .3 + z.lean * s; rz = s * .1 } } else if (k > 4) rx = b * (k === 5 ? 1 : -1); else if (k < 2 && !gore && !z.st) rz = z.lean; comp3(MB, o[0], o[1], o[2], 0, rx, rz); PM[k].setMatrixAt(i, MA.multiplyMatrices(MR, MB)) }
}
const hidePerson = i => { for (const m of PM) m.setMatrixAt(i, HIDE) };
function spawnPeople(gore, sx, sz) {
  dress(gore); zs = Array.from({ length: NZ }, (_, i) => { let x, z; const far = (a, b) => hypot(a - sx, b - sz) > 26; if (i < 78) { let n = 0; do { const p = routeAt(rnd(W.len)), o = rnd(-1, 1) * (p.w + 1.5); x = p.x + cos(p.h) * o; z = p.z - sin(p.h) * o } while ((occ(x, z) > 2 || !reach(x, z) || !far(x, z) || ground(x, z) > .2) && n++ < 200) } else[x, z] = freeSpot(2, far); return { x, z, y: ground(x, z), h: rnd(6), s: gore ? rnd(1, 1.6) : rnd(.6, 1.4), t: rnd(6), st: 0, brave: !gore && Math.random() < .55, size: rnd(.94, 1.08), v: 0, w: rnd(6), lean: rnd(-.25, .25), rx: 0, rz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, parts: null } }) }
