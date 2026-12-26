// Velocidad y explosiones: onda expansiva, resplandor en las fachadas, quemaduras en el suelo, fuego que queda ardiendo, hojas que vuelan al pasar y estela de polvo.

/* ---- explosión ---- */
const boomL = new T.PointLight(0xffa040, 0, 46, 1.6); scene.add(boomL); let boomT = 0, boomK = 0, llamas = [];
const ondas = Array.from({ length: 5 }, () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;void main(){float r=length(u),w=smoothstep(.62,.93,r)*(1.-smoothstep(.93,1.,r))+.22*(1.-smoothstep(.0,.9,r))*(1.-k);gl_FragColor=vec4(vec3(1.,.72,.42)*w*(1.-k)*1.3,1.);}' })); m.visible = false; m.renderOrder = 4; m.t = 0; scene.add(m); return m });
const NQ = 26, quemM = inst(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), (() => { // hollín con borde irregular
  const [c, x] = canvas(256); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); const g = x.createRadialGradient(128, 128, 8, 128, 128, 112); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.45, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#fff'; for (let i = 0; i < 70; i++) { const a = Math.random() * 6.3, r = 30 + Math.random() * 40, l = 20 + Math.random() * 50; x.globalAlpha = .12 + Math.random() * .3; x.lineWidth = 1 + Math.random() * 5; x.beginPath(); x.moveTo(128 + cos(a) * r, 128 + sin(a) * r); x.lineTo(128 + cos(a) * min(124, r + l), 128 + sin(a) * min(124, r + l)); x.stroke() }
  return new T.MeshStandardMaterial({ color: lin(0x0b0a0a), alphaMap: tex(c, false, false), transparent: true, opacity: .85, roughness: .96, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) })(), NQ); ruidoso(quemM.material, 'hollin', [['#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a=smoothstep(.12,.72,diffuseColor.a*(.35+.8*texture2D(ruM,ruP.xz*.19).b+.45*texture2D(ruM,ruP.xz*.31).a))*.88;']]); quemM.renderOrder = 2; quemM.receiveShadow = true; let quemI = 0;
function quemadura(x, z, r) { O.position.set(x, ground(x, z) + .025, z); O.rotation.set(0, rnd(6.3), 0); O.scale.set(r * 2, 1, r * 2 * rnd(.85, 1.15)); O.updateMatrix(); quemM.setMatrixAt(quemI, O.matrix); quemM.instanceMatrix.needsUpdate = true; quemI = (quemI + 1) % NQ }
function clearImpacto() { for (let i = 0; i < NQ; i++) quemM.setMatrixAt(i, HIDE); quemM.instanceMatrix.needsUpdate = true; ondas.forEach(o => { o.visible = false; o.t = 0 }); llamas = []; boomT = 0; boomL.intensity = 0 }
function explosion(x, y, z, k = 1) { // k: 1 una mina, 1.5 un coche, 3 una cisterna
  const g = ground(x, z), big = min(k, 2); espanta(x, z, 24); ondaExpansiva(x, y, z, big); fire(x, y, z, floor(14 + 10 * k), { v: 5 * big, up: 6 * big, s: 3 * big }); fire(x, y + .6 * k, z, 6, { v: 1.6, up: 3 * big, s: 5.5 * big }); sparks(x, y, z, floor(22 + 12 * k), 0, 0, 9 + 3 * k);
  smoke(x, y + .4, z, floor(8 + 6 * k), COL.dark, { v: 2.6 * big, up: 5 * big, s: 2.6 * big, life: 2.4, a: .75, grow: 2.2 }); smoke(x, g + .3, z, floor(8 + 3 * k), COL.dust, { v: 7 * big, up: 1.4, s: 1.8 * big, life: .9, a: .42 });
  const o = ondas.reduce((a, b) => a.t < b.t ? a : b); o.position.set(x, g + .22, z); o.t = o.T = .3 + .1 * k; o.R = 5 + 4 * k; o.visible = true; quemadura(x, z, 1.7 + .9 * k); llamas.push({ x, z, y: g, t: 1.6 + k, k: big }); if (llamas.length > 8) llamas.shift();
  if (CFG.q > 0) { boomL.position.set(x, y + 2.4, z); boomT = 1; boomK = min(9, 3 + 2.4 * k) }
}
function impactoStep(dt) {
  if (boomT > 0) { boomT = max(0, boomT - dt * 2.2); boomL.intensity = boomK * boomT * boomT * (calm ? .4 : .85 + .15 * sin(boomT * 60)) }
  for (const o of ondas) if (o.t > 0) { o.t -= dt; const k = 1 - max(0, o.t) / o.T; o.material.uniforms.k.value = k; o.scale.setScalar(.6 + o.R * (1 - (1 - k) * (1 - k))); if (o.t <= 0) o.visible = false }
  for (const l of llamas) { l.t -= dt; if (Math.random() < dt * 26) fire(l.x + rnd(-.7, .7) * l.k, l.y + .15, l.z + rnd(-.7, .7) * l.k, 1, { v: .4, up: 2.2, s: 1.1 * l.k }); if (Math.random() < dt * 7) smoke(l.x, l.y + .9, l.z, 1, COL.dark, { v: .4, up: 2.4, s: 1.2 * l.k, life: 1.6, a: .4 }) } if (llamas.length) llamas = llamas.filter(l => l.t > 0);
  estelas(dt); hojasStep(dt);
}

/* ---- estela de polvo ---- */
function estelas(dt) { if (WET || CW.snow > .3) return; for (const c of cars) { const v = c.vf; if (v < 17 || !c.wheels || c.dead || Math.random() > dt * v * (c.me ? .42 : .22)) continue; const q = Math.random() < .5 ? -1 : 1, s = sin(c.h), k = cos(c.h), pasto = occ(c.x, c.z) !== 1; smoke(c.x - s * c.d.l * .45 + k * q * c.d.w * .42, c.y + .2, c.z - k * c.d.l * .45 - s * q * c.d.w * .42, 1, COL.dust, { v: .7, up: .7, s: pasto ? 1.3 : .8, life: pasto ? 1.1 : .75, a: pasto ? .34 : .13, grow: 3, vx: c.vx * .25, vz: c.vz * .25 }) } }

/* ---- hojas y papeles sueltos ---- */
const NH = 130, hojas = Array.from({ length: NH }, () => ({ x: 1e5, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: rnd(6), b: 0, w: 0, s: rnd(.13, .24), on: false }));
const hojaM = inst(new T.PlaneGeometry(1, .62).rotateX(-PI / 2), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .95 }), NH); { const c = [0x8a5a24, 0xa8742c, 0x6d6a2c, 0x7a3f1c, 0xd8d2c0].map(lin); hojas.forEach((h, i) => hojaM.setColorAt(i, c[i % 9 === 8 ? 4 : i % 4])) }
function hojasStep(dt) {
  const on = CFG.q > 0 && CW.snow < .4 && S.mode !== 'menu'; hojaM.visible = on; if (!on || !W) return; const X = me.x + sin(me.h) * 14, Z = me.z + cos(me.h) * 14; let mv = false;
  for (let i = 0; i < NH; i++) { const h = hojas[i]; if (abs(h.x - X) > 48 || abs(h.z - Z) > 48) { if (Math.random() > .3) continue; h.x = X + rnd(-46, 46); h.z = Z + rnd(-46, 46); if (occ(h.x, h.z) > 2) { h.x = 1e5; continue } h.y = ground(h.x, h.z) + .03; h.vx = h.vy = h.vz = h.b = 0; h.on = false; putHoja(h, i); mv = true; continue }
    if (!WET) for (const c of cars) { const dx = h.x - c.x, dz = h.z - c.z; if (abs(dx) > 4.5 || abs(dz) > 4.5) continue; const v = hypot(c.vx, c.vz); if (v < 7 || c.y > 1.5) continue; const f = v * dt * 5; h.vx += c.vx * dt * 3 + dx * f * .16; h.vz += c.vz * dt * 3 + dz * f * .16; h.vy += f * rnd(.5, 1.6); h.w = rnd(-12, 12); h.on = true }
    if (!h.on) continue; mv = true; const g = ground(h.x, h.z) + .03; h.vy -= 4.5 * dt; const d = exp(-1.7 * dt); h.vx = h.vx * d + windV.x * dt * .3; h.vz = h.vz * d + windV.z * dt * .3; h.vy = max(-1.5, h.vy * d); h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt; h.a += h.w * dt * .5; h.b += h.w * dt; if (isSolid(h.x, h.z)) { h.x -= h.vx * dt; h.z -= h.vz * dt; h.vx *= -.3; h.vz *= -.3 } if (h.y <= g) { h.y = g; h.vx *= .8; h.vz *= .8; h.b *= .7; if (hypot(h.vx, h.vz) < .3) { h.on = false; h.b = 0 } } putHoja(h, i) }
  if (mv) hojaM.instanceMatrix.needsUpdate = true;
}
function putHoja(h, i) { O.position.set(h.x, h.y, h.z); O.rotation.set(h.b, h.a, h.b * .7); O.scale.setScalar(h.s); O.updateMatrix(); hojaM.setMatrixAt(i, O.matrix) }
