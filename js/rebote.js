// Iluminación global: la luz que rebota. Al cargar la ciudad se calcula, en una rejilla de puntos cada 4 m y a cuatro alturas, cuánta luz del sol
// (o de la luna) llega devuelta por las fachadas, con su color, y por el suelo; y cuánta dan de noche las farolas y los escaparates.
// Todo se guarda para un sol de fuerza 1: el tiempo, la nieve y las farolas rotas lo cambian en marcha sin volver a calcularlo.
// giA rgb luz de las fachadas, a luz del suelo · giB rgb de dónde viene la de las fachadas, a farolas · giK escala · giS sol · giG tono del suelo · giL farolas · giF, giC mancha de los faros
const GI_Y = [1.2, 4, 12, 28], giTex = (D, s, k) => { const t = new THREE.DataTexture3D(D, s, s, k); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t };
Object.assign(ruU, { giA: { value: giTex(new Uint16Array(4), 1, 1) }, giB: { value: giTex(new Uint16Array(4), 1, 1) }, giK: { value: 0 }, giS: { value: new THREE.Color(0) }, giG: { value: new THREE.Color(0) }, giL: { value: new THREE.Color(0) }, giF: { value: new THREE.Vector3() }, giC: { value: new THREE.Color(0) } });
const GI_G = ren.capabilities.isWebGL2 ? `uniform highp sampler3D giA,giB;uniform float giK;uniform vec3 giS,giG,giL,giF,giC;
vec3 giE(vec3 p,vec3 n){vec3 q=p+n*1.2,u=vec3(q.xz*giK+.5,(log2(1.+max(q.y,0.)*.25)+.5)*.25);if(giK<=0.||min(u.x,u.y)<0.||max(u.x,u.y)>1.)return vec3(0.);
vec4 a=texture(giA,u),b=texture(giB,u);vec3 w=giF-p;float d=dot(w,w);
a.rgb=max(vec3(0.),mix(vec3(dot(a.rgb,vec3(.3,.6,.1))),a.rgb,1.35));
return giS*(a.rgb*max(0.,.25+.5*dot(b.rgb,n))+giG*a.a*.25*(1.-n.y))+giL*b.a*(.7-.3*n.y)+giC*(.5+.5*dot(w,n)/sqrt(d+.01))/(1.+d*.07);}
` : 'vec3 giE(vec3 p,vec3 n){return vec3(0.);}\n';

const GI = { t: 0, s: 0, L: null, B: null, d: 9 };
let giCol = null; const giFach = F => giCol = giCol || F.map(m => { const [, x] = canvas(16); x.imageSmoothingQuality = 'high'; x.drawImage(m.map.image, 0, 0, 16, 16); const I = x.getImageData(0, 0, 16, 16).data, c = [0, 0, 0]; for (let i = 0; i < I.length; i++) if (i % 4 < 3) c[i % 4] += ((I[i] / 255) ** 2.2) / 256; return c }); // color medio de cada tipo de fachada

function rebotes(d, F, mur, lamps, shops) {
  ruU.giK.value = 0; GI.L = null; if (!ren.capabilities.isWebGL2) return; const t0 = performance.now(), H = d.H, N = H * 2, [A2, s] = W.alt, A = new Float32Array(s * s), v = skyU.sunD.value, vh = max(.05, hypot(v.x, v.z)), T1 = v.y / vh, ux = v.x / vh, uz = v.z / vh; let top = 0; for (let k = 0; k < A.length; k++) { A[k] = A2[k] / 2; top = max(top, A[k]) }
  const alt = (x, z) => { const i = (x + H) >> 1, j = (z + H) >> 1; return i < 0 || j < 0 || i >= s || j >= s ? 0 : A[j * s + i] };
  const sombra = (x, z) => { let h = 0; for (let t = 2; t * T1 < top; t += 2) { const b = alt(x + ux * t, z + uz * t) - t * T1; if (b > h) h = b } return h }; // hasta qué altura no da el sol
  // paredes: color, orientación y altura desde la que les da el sol
  const nx = new Float32Array(s * s), nz = new Float32Array(s * s), C = new Float32Array(s * s * 3), Q = new Float32Array(s * s), S = new Float32Array(s * s).fill(99), fc = giFach(F), pared = (r, c) => { for (let i = 0; i < r.length; i += 2) { const n = (i + 2) % r.length, X = r[n] - r[i], Z = r[n + 1] - r[i + 1], L = hypot(X, Z), a = Z / L, b = -X / L; for (let t = .5; t < L; t++) { const p = (r[i] + X * t / L - a * .7 + H) >> 1, q = (r[i + 1] + Z * t / L - b * .7 + H) >> 1; if (p < 0 || q < 0 || p >= s || q >= s) continue; const k = q * s + p; nx[k] += a; nz[k] += b; C[k * 3] = c[0]; C[k * 3 + 1] = c[1]; C[k * 3 + 2] = c[2] } } };
  for (const [r, k, st] of mur) { const f = fc[st]; pared(r, [f[0] * k.r, f[1] * k.g, f[2] * k.b]) } for (const m of d.marks) if (m.k !== 'la porxada') for (const p of m.p) pared(ccw(p), [.45, .38, .28]);
  // suelo: cuánto devuelve cada punto si le da el sol
  const g = new Float32Array(s * s), kg = [.4, .1, .12, .05]; let gm = 0, gn = 0;
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const k = j * s + i, x = i * 2 + 1 - H, z = j * 2 + 1 - H; if (A[k]) { const l = hypot(nx[k], nz[k]); if (l > .01) { nx[k] /= l; nz[k] /= l; Q[k] = max(0, nx[k] * v.x + nz[k] * v.z); if (Q[k]) S[k] = sombra(x + nx[k] * 2.4, z + nz[k] * 2.4) } } else { g[k] = sombra(x, z) > .5 ? 0 : (kg[W.occ[j * 2 * N + i * 2]] || .3) * v.y; gm += g[k]; gn++ } } gm /= gn || 1;
  // de cada punto se mira en 12 direcciones (8 en el móvil) qué se ve: suelo, fachada al sol o en sombra, o cielo (que ya cuenta como luz ambiente)
  const m = s >> 1, n = m * m, K = 4, P = new Float32Array(n * K * 4), D = new Float32Array(n * K * 3), ok = new Uint8Array(n * K), R = [2.5, 4.5, 6.5, 9, 12, 16, 21, 28, 37], NA = BIG ? 12 : 8, da = 2 * PI / NA, E1 = new Float32Array(s * s * 3), G1 = new Float32Array(s * s * 3), VX = [], VZ = [], OI = new Int16Array(NA * 9), OJ = new Int16Array(NA * 9), IR = R.map(r => 1 / r), RS = R.map((r, o) => 1 / (o < 8 ? (r + R[o + 1]) / 2 : 90)); for (let a = 0; a < NA; a++) { VX.push(cos((a + .5) * da)); VZ.push(sin((a + .5) * da)); for (let o = 0; o < 9; o++) { OI[a * 9 + o] = Math.round(VX[a] * R[o] / 2); OJ[a * 9 + o] = Math.round(VZ[a] * R[o] / 2) } }
  const mira = seg => { const pa = seg ? 2 : 1, da = 2 * PI / NA * pa; P.fill(0); D.fill(0); for (let y = 0; y < K; y++) { const Y = GI_Y[y]; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const q = (y * m + j) * m + i, ci = i * 2 + 1, cj = j * 2 + 1; if (A[cj * s + ci] > Y) continue; ok[q] = 1; let r0 = 0, r1 = 0, r2 = 0, g0 = 0, mx = 0, my = 0, mz = 0;
    for (let a = 0; a < NA; a += pa) { const dx = VX[a], dz = VZ[a]; let e = -1, tg = -1e9; // e es el seno de la elevación hasta la que ya está todo visto
      for (let o = 0; o < 9; o++) { const r = R[o], X = ci + OI[a * 9 + o], Z = cj + OJ[a * 9 + o]; if (X < 0 || Z < 0 || X >= s || Z >= s) break; const k = Z * s + X, b = A[k], t = b ? (b - Y) * IR[o] : -Y * RS[o]; if (t <= tg) continue; const f = t / Math.sqrt(1 + t * t), w = (f - e) * da;
        if (!b) { if (seg) { r0 += G1[k * 3] * w; r1 += G1[k * 3 + 1] * w; r2 += G1[k * 3 + 2] * w; my += G1[k * 3 + 1] * w * (e + f) / 2 } else g0 += g[k] * w } else { const lo = max(0, Y + max(tg, -Y / r) * r), u = seg ? 1 : Q[k] ? Q[k] * clamp((b - max(lo, S[k])) / max(.5, b - lo), 0, 1) : 0; if (u) { const B = seg ? E1 : C, c0 = B[k * 3] * u * w, c1 = B[k * 3 + 1] * u * w, c2 = B[k * 3 + 2] * u * w, l = c0 * .3 + c1 * .6 + c2 * .1, me2 = (e + f) / 2, h = Math.sqrt(1 - me2 * me2); r0 += c0; r1 += c1; r2 += c2; mx += l * dx * h; mz += l * dz * h; my += l * me2 } } e = f; tg = t }
      if (e < 0 && !seg) g0 += gm * -e * da }
    P[q * 4] = r0; P[q * 4 + 1] = r1; P[q * 4 + 2] = r2; P[q * 4 + 3] = g0; D[q * 3] = mx; D[q * 3 + 1] = my; D[q * 3 + 2] = mz } }
    // lo que cae dentro de un edificio toma el valor de la calle de al lado
    for (let y = 0; y < K; y++) for (let z = 0; z < 2; z++) { const o0 = ok.slice(y * n, y * n + n); for (let j = 1; j < m - 1; j++) for (let i = 1; i < m - 1; i++) { const k = j * m + i, q = y * n + k; if (o0[k]) continue; let c = 0; for (const o of [1, -1, m, -m, m + 1, m - 1, 1 - m, -1 - m]) if (o0[k + o]) { c++; for (let e = 0; e < 4; e++) P[q * 4 + e] += P[(q + o) * 4 + e]; for (let e = 0; e < 3; e++) D[q * 3 + e] += D[(q + o) * 3 + e] } if (c) { ok[q] = 1; for (let e = 0; e < 4; e++) P[q * 4 + e] /= c; for (let e = 0; e < 3; e++) D[q * 3 + e] /= c } } } };
  mira(false); const P1 = P.slice(), D1 = D.slice(), ok1 = ok.slice();
  // segundo rebote: las fachadas y el suelo devuelven parte de lo que acaban de recibir
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const k = j * s + i, wall = A[k] > 0, X = min(m - 1, max(0, (i + (wall ? nx[k] * 1.6 : 0)) >> 1)), Z = min(m - 1, max(0, (j + (wall ? nz[k] * 1.6 : 0)) >> 1)), q = (wall ? n : 0) + Z * m + X, l = P1[q * 4] * .3 + P1[q * 4 + 1] * .6 + P1[q * 4 + 2] * .1 + 1e-6; if (wall) { if (!nx[k] && !nz[k]) continue; const e = max(0, .25 + .5 * (D1[q * 3] * nx[k] + D1[q * 3 + 2] * nz[k]) / l), u = P1[q * 4 + 3] * .25; for (let c = 0; c < 3; c++) E1[k * 3 + c] = C[k * 3 + c] * (P1[q * 4 + c] * e + u) / PI } else { const e = max(0, .25 + .5 * D1[q * 3 + 1] / l) * (kg[W.occ[j * 2 * N + i * 2]] || .3) / PI; for (let c = 0; c < 3; c++) G1[k * 3 + c] = P1[q * 4 + c] * e } }
  ok.fill(0); mira(true);
  const hf = T.DataUtils.toHalfFloat, a = new Uint16Array(n * K * 4), b = new Uint16Array(n * K * 4);
  for (let q = 0; q < n * K; q++) { const r = P1[q * 4] + P[q * 4], y = P1[q * 4 + 1] + P[q * 4 + 1], z = P1[q * 4 + 2] + P[q * 4 + 2], l = r * .3 + y * .6 + z * .1 + 1e-6; a[q * 4] = hf(r); a[q * 4 + 1] = hf(y); a[q * 4 + 2] = hf(z); a[q * 4 + 3] = hf(P1[q * 4 + 3]); for (let c = 0; c < 3; c++) b[q * 4 + c] = hf((D1[q * 3 + c] + D[q * 3 + c]) / l) }
  Object.assign(GI, { s: m, H, B: b, L: new Float32Array(n * K), alt }); if (W.dark) { lamps.forEach(([x, z, h]) => farola(x + sin(h) * 1.6, 5.2, z + cos(h) * 1.6, 1, 16)); for (const [x, z, X, Z] of shops) farola(x + X * 1.4, 2.4, z + Z * 1.4, .16, 9) }
  for (let q = 0; q < n * K; q++) b[q * 4 + 3] = hf(GI.L[q]);
  ruU.giA.value.dispose(); ruU.giB.value.dispose(); ruU.giA.value = giTex(a, m, K); ruU.giB.value = giTex(b, m, K); ruU.giK.value = 1 / N; GI.t = performance.now() - t0; }

function farola(x, y, z, k, r) { // suma (o quita, con k negativo) lo que alumbra una luz, sin atravesar edificios
  const { s, H, L, B, alt } = GI, i0 = max(0, floor((x - r + H) / 4)), i1 = min(s - 1, floor((x + r + H) / 4)), j0 = max(0, floor((z - r + H) / 4)), j1 = min(s - 1, floor((z + r + H) / 4));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = i * 4 + 2 - H - x, Z = j * 4 + 2 - H - z, h = hypot(X, Z); if (h > r) continue; let t = 1; for (let u = 2; u < h - 1; u += 2) if (alt(x + X * u / h, z + Z * u / h) > 3) { t = 0; break } if (!t) continue;
    for (let q = 0; q < 4; q++) { const Y = GI_Y[q] - y, e = (1 - h / r) ** 2 * 26 / (10 + h * h + Y * Y), o = (q * s + j) * s + i; L[o] = max(0, L[o] + k * e); if (k < 0) B[o * 4 + 3] = T.DataUtils.toHalfFloat(L[o]) } } }
function apagaFarola(p, si) { if (!GI.L || !!p.giNo === si || !W.dark) return; p.giNo = si; farola(p.X + sin(p.A) * 1.6, 5.2, p.Z + cos(p.A) * 1.6, si ? -1 : 1, 16); const { L, B } = GI; if (!si) for (let q = 0; q < L.length; q++) B[q * 4 + 3] = T.DataUtils.toHalfFloat(L[q]); ruU.giB.value.needsUpdate = true }

const GI_W = new T.Color(1, .94, .84), GI_N = new T.Color(3.1, 3.3, 3.5), GI_F = lin(0xffb468);
function reboteDraw(dt) {
  ruU.giS.value.copy(sun.color).multiplyScalar(sun.intensity * GI_K.sol); ruU.giG.value.copy(GI_W).lerp(GI_N, CW.snow * .8); ruU.giL.value.copy(GI_F).multiplyScalar(W ? W.dark * GI_K.luz : 0);
  // los faros iluminan lo que tienen delante, y eso alumbra alrededor
  const c = ruU.giC.value.copy(beam.color); if (!W || !beam.visible || beam.intensity <= 0) { c.setScalar(0); return } const X = sin(me.h), Z = cos(me.h); let d = 3; while (d < 22 && !isSolid(me.x + X * d, me.z + Z * d)) d += 1; const muro = d < 22; GI.d += ((muro ? d - 1.6 : 9) - GI.d) * min(1, dt * 8 || 1); ruU.giF.value.set(me.x + X * GI.d, (me.vis || 0) + (muro ? 1 : .2), me.z + Z * GI.d); c.multiplyScalar(beam.intensity / 13 * GI_K.faro * (muro ? 1 : .35) / (1 + GI.d * GI.d * .02)) }
const GI_K = { sol: 2, luz: 8, faro: 4 }; // algo más de lo que tocaría, para que se note al conducir
