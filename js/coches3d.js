// Coches con modelo 3D de Daniel Zhabotinsky (CC BY 4.0; ver coches3d/LICENCIA.txt), reducidos con tools/coches3d.js.
// Si un modelo no carga, ese coche sale con la carrocería propia de js/coches.js.
const MOD3 = {}, modLoad = {}; let tex3 = null;
const foto3 = (n, srgb) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.flipY = false; t.anisotropy = min(8, ren.capabilities.getMaxAnisotropy()); if (srgb) t.encoding = T.sRGBEncoding; t.needsUpdate = true; ok(t) }; i.onerror = () => no(Error('imagen ' + n)); i.src = 'coches3d/' + n + '.jpg' });
const DIB3 = { phoenix93: 'patrulla', md84: 'blindado' }; // carrocerías con dibujo propio
function loadMod(id) {
  if (!id || !ren.capabilities.isWebGL2) return Promise.resolve(); if (modLoad[id]) return modLoad[id];
  tex3 = tex3 || Promise.all([foto3('coches', true), foto3('coches-mr')]).catch(e => { tex3 = null; throw e });
  const lim = new Promise((_, no) => setTimeout(() => no(Error('tarda demasiado')), 20000));
  return modLoad[id] = Promise.race([lim, Promise.all([fetch('coches3d/' + id + '.bin').then(r => { if (!r.ok) throw Error('coche ' + r.status); return r.arrayBuffer() }), tex3, DIB3[id] && foto3(DIB3[id], true)])]).then(([b, t, dib]) => { MOD3[id] = lee3(b, t, dib) }).catch(e => { modLoad[id] = null; console.warn('Sin modelo de coche ' + id + ':', e) });
}
const mods3 = (...L) => Promise.all(L.map(d => d && loadMod(d.mod))); let resto3 = null;
// los demás coches se piden cuando ya se puede jugar; si alguno está a la vista en la tienda, se cambia al llegar
const modsLuego = () => resto3 = resto3 || new Promise(r => setTimeout(r, 1500)).then(async () => { for (const d of [...CARS, BOSS, POLI]) if (d.mod && !MOD3[d.mod]) { await loadMod(d.mod); if (MOD3[d.mod] && S.mode === 'menu' && W && me && me.d.mod === d.mod) reset('menu') } });
// coches aparcados de Comrade1280 (CC BY 4.0), reducidos con tools/aparcados.js: chapa en gris que se tiñe y una pieza fija con cristales, luces y ruedas
let apar3 = null, aparL = null;
const loadApar = () => aparL = aparL || Promise.all([fetch('coches3d/aparcados.bin').then(r => { if (!r.ok) throw Error('aparcados ' + r.status); return r.arrayBuffer() }), foto3('aparcados', true)]).then(([b, map]) => {
  const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o0 = 4 + n, geo = (h, m) => { const q = new Uint16Array(b, o0 + m.P, m.v * 3), p = Float32Array.from(q, (x, i) => h.lo[i % 3] + x / 65535 * h.s[i % 3]), g = new T.BufferGeometry(), c = new Uint8Array(b, o0 + m.C, m.v), C = new Float32Array(m.v * 3); for (let i = 0; i < C.length; i++) C[i] = c[i / 3 | 0] / 255; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(new Int8Array(b, o0 + m.N, m.v * 3), x => x / 127), 3)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(new Uint16Array(b, o0 + m.U, m.v * 2), x => x / 65535), 2)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, o0 + m.I, m.i), 1)); return g };
  const chapa = new T.MeshStandardMaterial({ map, roughness: .27, metalness: .25, envMapIntensity: 1.1 }), fijo = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .62, metalness: .1 }); fijo.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vColor.r < .5) roughnessFactor = .06;') }; // los cristales van oscuros y pulidos
  rugoCoche(chapa, 'aparcado'); ruidoso(fijo, 'fijo', OC.coche, true); const V = []; for (const k in H.t) { const h = H.t[k], g = h.m.map(m => geo(h, m)); APAR[k] = { w: h.w, l: h.l, h: h.alto / 1.4, m: 510 * h.w * h.l }; if (!APK.includes(k)) APK.push(k); V.push({ v: APK.indexOf(k), g }) } apar3 = { V, chapa, fijo };
}).catch(e => { aparL = null; console.warn('Sin modelos de coches aparcados:', e) });
function lee3(b, t, dib) {
  const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o0 = 4 + n;
  const mall = (r, lo, s) => { const q = new Uint16Array(b, o0 + r.P, r.v * 3), P = new Float32Array(r.v * 3); for (let i = 0; i < P.length; i++) P[i] = lo[i % 3] + q[i] / 65535 * s[i % 3]; return { P, N: Float32Array.from(new Int8Array(b, o0 + r.N, r.v * 3), x => x / 127), U: Float32Array.from(new Uint16Array(b, o0 + r.U, r.v * 2), x => x / 65535), I: new Uint16Array(b, o0 + r.I, r.i), n: r.n } };
  const M = { L: H.L, t, dib, p: {} }; for (const k in H.p) M.p[k] = mall(H.p[k], H.lo, H.s);
  // chapa: triángulos sueltos y partidos hasta 24 cm, para que se abolle y se manche con detalle
  { const { P, N, U, I } = M.p.pintura, Z = []; H.p.pintura.z.forEach(([z, k]) => { for (let i = 0; i < k; i++) Z.push(z) }); const oP = [], oN = [], oU = [], oZ = [], v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1]], d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, me2 = (a, b) => { const m = a.map((x, i) => (x + b[i]) / 2), l = Math.hypot(m[3], m[4], m[5]) || 1; m[3] /= l; m[4] /= l; m[5] /= l; return m };
    const pon = (a, b, c, z, k) => { const A = d2(a, b), B = d2(b, c), C = d2(c, a), m = Math.max(A, B, C); if (m > .0576 && k < 7) { if (m === A) { const e = me2(a, b); pon(a, e, c, z, k + 1); pon(e, b, c, z, k + 1) } else if (m === B) { const e = me2(b, c); pon(a, b, e, z, k + 1); pon(a, e, c, z, k + 1) } else { const e = me2(c, a); pon(a, b, e, z, k + 1); pon(e, b, c, z, k + 1) } return } for (const q of [a, b, c]) { oP.push(q[0], q[1], q[2]); oN.push(q[3], q[4], q[5]); oU.push(q[6], q[7]) } oZ.push(z) };
    for (let i = 0; i < I.length; i += 3) pon(v(I[i]), v(I[i + 1]), v(I[i + 2]), Z[i / 3], 0); M.p.pintura = { P: new Float32Array(oP), N: new Float32Array(oN), U: new Float32Array(oU), Z: new Uint8Array(oZ) } }
  M.r = H.r.map(r => { const m = mall(r, r.lo, r.s), g = geo3(m, 1); SHARED.add(g); return { x: r.x, y: r.y, z: r.z, r: r.r, g } });
  // medidas para los choques: bajos, línea de cintura, techo y habitáculo
  const lim = (A, c, f = () => true) => { let a = 9e9, z = -9e9; for (let i = 0; i < A.length; i += 3) if (f(A[i], A[i + 1], A[i + 2])) { a = min(a, A[i + c]); z = max(z, A[i + c]) } return [a, z] }, P = M.p.pintura.P, V = M.p.cristal.P;
  const [y0, y1] = lim(V, 1), [z0, z1] = lim(V, 2); M.techo = lim(P, 1)[1]; M.cin = y0 + (y1 - y0) * .12; M.cab = [z0, z1]; M.lo = max(.17, lim(P, 1)[0]); const y = M.cin * .55; let zf = 0; for (const A of [P, M.p.resto.P]) zf = max(zf, lim(A, 2, (a, b) => abs(b - y) < .2 && abs(a) < .5)[1]); M.fr = zf; M.fy = y; return M;
}
function geo3({ P, N, U, I }, k) { const g = new T.BufferGeometry(), p = new Float32Array(P.length); for (let i = 0; i < p.length; i++) p[i] = P[i] * k; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(N.slice(), 3)); if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2)); if (I) g.setIndex(new T.BufferAttribute(I, 1)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.length).fill(1), 3)); return g }
const tinte = (g, h) => { const c = lin(h), C = g.attributes.color.array; for (let i = 0; i < C.length; i += 3) { C[i] = c.r; C[i + 1] = c.g; C[i + 2] = c.b } return g };
const mod3 = d => d.mod && MOD3[d.mod];
// altura, costado y morro exactos de la chapa en un punto: corta sus triángulos con un rayo
function toca3(M, k) {
  const Ls = [M.p.pintura.P, M.p.cristal], tri = f => { const { P: V, I } = Ls[1], P = Ls[0]; for (let i = 0; i < P.length; i += 9) f(P, i, i + 3, i + 6); for (let i = 0; i < I.length; i += 3) f(V, I[i] * 3, I[i + 1] * 3, I[i + 2] * 3) };
  return (a, b, u, v, pre) => { u /= k; v /= k; let r = -9e9; const e = 3 - a - b; tri((P, i, j, l) => { const x0 = P[i + a] - u, y0 = P[i + b] - v, x1 = P[j + a] - u, y1 = P[j + b] - v, x2 = P[l + a] - u, y2 = P[l + b] - v, A = x0 * y1 - x1 * y0, B = x1 * y2 - x2 * y1, C = x2 * y0 - x0 * y2, s = A + B + C; if (abs(s) < 1e-9 || !(A >= 0 && B >= 0 && C >= 0 || A <= 0 && B <= 0 && C <= 0)) return; const h = (B * P[i + e] + C * P[j + e] + A * P[l + e]) / s; if (h > r) r = h }); return r > -9e8 ? r * k : pre };
}
function mats3(M, d) {
  const [map, mr] = M.t, S3 = T.MeshStandardMaterial, v = { vertexColors: true };
  return { paint: new T.MeshPhysicalMaterial({ ...v, map: M.dib || null, roughness: d.mate || .34, metalness: d.mate ? .1 : .35, clearcoat: d.mate ? .25 : 1, clearcoatRoughness: d.mate ? .5 : .04, envMapIntensity: 1.1, side: T.DoubleSide }), resto: new S3({ ...v, map, roughnessMap: mr, metalnessMap: mr, metalness: 1, roughness: 1, side: T.DoubleSide }),
    glass: new S3({ ...v, roughness: .04, metalness: .3, envMapIntensity: 1.5, transparent: CFG.q > 0, opacity: CFG.q > 0 ? .62 : 1, side: CFG.q > 0 ? T.DoubleSide : T.FrontSide }), light: new S3({ ...v, map, roughness: .12, emissive: lin(0xfff0d0).multiplyScalar(2.6), emissiveMap: map, emissiveIntensity: .6 }), tail: new S3({ ...v, map, roughness: .18, emissive: lin(0xff3a20).multiplyScalar(1.8), emissiveMap: map, emissiveIntensity: .12 }) };
}
const brakeMat3 = brakeMat.clone(); brakeMat3.color.setRGB(2.6, .22, .07);
let rueda3 = null; const matRueda3 = M => rueda3 || (rueda3 = ruidoso(new T.MeshStandardMaterial({ map: M.t[0], roughnessMap: M.t[1], metalnessMap: M.t[1], metalness: 1, roughness: 1 }), 'rueda', OC.objeto));
