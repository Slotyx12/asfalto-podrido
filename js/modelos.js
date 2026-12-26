// Personas con modelo 3D y movimientos grabados (Microsoft Rocketbox, licencia MIT; ver modelos/LICENCIA.txt).
// Todas las posturas van en una textura y la tarjeta gráfica dobla cada cuerpo, así que mover a la gente casi no cuesta. Si algo no carga, se usan los muñecos de gente.js.
let GM = null, gmLoad = null; const PZ = 22 + 80, ZPART = { 0: 0, 2: 3, 3: 4, 4: 5, 5: 6 }, ZONES = [0, 2, 3, 4, 5], ROWS = 1024, NI = NZ * 2;
const gmU = { zo: { value: 0 }, bl: { value: 1 } };
const SKIN_V = `attribute vec4 gB,gW,iA;attribute vec3 iT,iU;attribute float iS;uniform sampler2D anT;varying vec3 vT,vU,vP;varying float vS,vC;
vec4 an(float r,float b,int k){float c=floor(r/${ROWS}.);return texelFetch(anT,ivec2(int(c*66.+b*3.+.5)+k,int(r-c*${ROWS}.+.5)),0);}
vec4 g0,g1,g2;void doblar(){g0=g1=g2=vec4(0.);for(int i=0;i<3;i++){float b=i==0?gB.x:i==1?gB.y:gB.z,w=i==0?gW.x:i==1?gW.y:gW.z;if(w<.004)continue;g0+=mix(an(iA.x,b,0),an(iA.y,b,0),iA.z)*w;g1+=mix(an(iA.x,b,1),an(iA.y,b,1),iA.z)*w;g2+=mix(an(iA.x,b,2),an(iA.y,b,2),iA.z)*w;}}
vec3 cuerpo(){vec4 p=vec4(position*1e-4,1.);vP=p.xyz;vT=iT;vU=iU;vS=iS;vC=gW.w;if(mod(floor(iA.w/exp2(gB.w)+.001),2.)<.5)return vec3(0.);return vec3(dot(g0,p),dot(g1,p),dot(g2,p));}
`;
const SKIN_F = `varying vec3 vT,vU,vP;varying float vS,vC;uniform float zo,bl,lT,lB;float gh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const SKIN_M = `vec3 ga=pow(texture2D(map,vUv).rgb,vec3(2.2));float gq=texture2D(map,vUv+vec2(0.,.5)).g,gm=texture2D(map,vec2(.5+vUv.x*.5,.5+vUv.y*.5)).g;if(vC<.5&&vUv.x>.75&&vUv.y<.5&&gq<.42)discard;if(vUv.x>.5)gm=0.;
float gl=dot(ga,vec3(.3,.6,.1)),gt=smoothstep(.6,.85,gm),gb=smoothstep(.25,.45,gm)*(1.-gt);if(vT.x>=0.)ga=mix(ga,min(vT*gl/lT,vec3(1.)),gt*.84);if(vU.x>=0.)ga=mix(ga,min(vU*gl/lB,vec3(1.)),gb*.84);
float gs=mod(vS,10.),hit=step(10.,vS),n1=gn(vP*6.+gs*31.),n2=gn(vP*21.+gs*17.);
if(zo>.5){float sk=1.-max(gt,gb);ga=mix(ga,mix(vec3(.13,.15,.08),vec3(.4,.47,.27),smoothstep(.02,.42,gl)),sk*.8);ga*=mix(1.,.45+.6*n2,.75);ga=mix(ga,vec3(.05,.035,.02),smoothstep(.5,.75,n1)*.6);
if(vUv.x>.5&&vUv.x<.75&&vUv.y<.5){vec2 h=(vUv-vec2(.5,0.))*vec2(4.,2.);float e=min(length((h-vec2(.44,.275))*vec2(1.,1.3)),length((h-vec2(.555,.275))*vec2(1.,1.3)));ga*=mix(.16,1.,smoothstep(.015,.065,e));ga=mix(ga,vec3(.1,.004,.002),bl*(1.-smoothstep(.02,.09,length((h-vec2(.5,.43))*vec2(.8,1.)))));}
ga=mix(ga,vec3(.12,.006,.003),bl*smoothstep(.6,.72,gn(vP*5.+gs*77.))*.85);}
ga=mix(ga,vec3(.22,.004,.003),hit*bl*smoothstep(.5,.64,n1*.7+n2*.3)*.9);if(vC>.5)ga=mix(vec3(.2,.004,.003),vec3(.42,.05,.04),n2);diffuseColor.rgb=ga;`;
function skinMat(tex, an, lT, lB) {
  const u = { anT: { value: an }, lT: { value: lT }, lB: { value: lB }, ...gmU }, vs = (s, n) => { Object.assign(s.uniforms, u); s.vertexShader = SKIN_V + s.vertexShader; if (n) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'doblar();vec3 objectNormal=vec3(dot(g0.xyz,normal),dot(g1.xyz,normal),dot(g2.xyz,normal));').replace('#include <begin_vertex>', 'vec3 transformed=cuerpo();'); else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'doblar();vec3 transformed=cuerpo();') };
  const m = new T.MeshStandardMaterial({ map: tex, roughness: .82, side: T.DoubleSide }), d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.customProgramCacheKey = () => 'gente'; d.customProgramCacheKey = () => 'gente-s';
  m.onBeforeCompile = s => { vs(s, true); s.fragmentShader = SKIN_F + s.fragmentShader.replace('#include <map_fragment>', SKIN_M) }; ruidoso(m, 'gente', OC.objeto); d.onBeforeCompile = s => vs(s, false); return [m, d];
}
function loadGente() {
  if (gmLoad) return gmLoad; if (!ren.capabilities.isWebGL2) return gmLoad = Promise.resolve();
  const lim = new Promise((_, no) => setTimeout(() => no('tarda demasiado'), 20000)), img = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'modelos/' + n + '.jpg' });
  return gmLoad = Promise.race([lim, fetch('modelos/gente.bin').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer() }).then(async b => { const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); return [H, b, 4 + n, await Promise.all(H.chars.map(c => img(c.n)))] })]).then(a => { GM = buildGente(...a) }).catch(e => { console.warn('Sin modelos de personas:', e) });
}
function buildGente(H, buf, o0, imgs) {
  const nb = H.huesos.length, F = H.frames, C = {}; H.clips.forEach((c, i) => { c.i = i; C[c.n] = c }); const Q = new Int16Array(buf, o0 + H.q, F * nb * 4), R = new Float32Array(buf, o0 + H.r, F * 3), cols = Math.ceil(F * H.chars.length / ROWS), W4 = cols * 66, A = new Float32Array(W4 * ROWS * 4);
  // posturas de cada personaje: del giro de cada hueso a la matriz que mueve sus puntos
  const M1 = H.chars.map(c => c.bind.map(b => new T.Matrix4().compose(new T.Vector3(b[4], b[5], b[6]), new T.Quaternion(b[0], b[1], b[2], b[3]).normalize(), new T.Vector3(1, 1, 1)).invert())), G = Array.from({ length: nb }, () => new T.Matrix4()), L = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  H.chars.forEach((c, ci) => { for (let f = 0; f < F; f++) { const row = ci * F + f, x0 = (row / ROWS | 0) * 66, y = row % ROWS; for (let b = 0; b < nb; b++) { const k = (f * nb + b) * 4, pa = H.par[b]; q.set(Q[k], Q[k + 1], Q[k + 2], Q[k + 3]).normalize(); if (pa < 0) G[b].compose(p.set(R[f * 3] * c.leg, R[f * 3 + 1] * c.leg, R[f * 3 + 2] * c.leg), q, one); else G[b].multiplyMatrices(G[pa], L.compose(p.set(...c.offs[b]), q, one)); L.multiplyMatrices(G[b], M1[ci][b]); const e = L.elements, t = (y * W4 + x0 + b * 3) * 4; for (let r = 0; r < 3; r++) for (let s = 0; s < 4; s++) A[t + r * 4 + s] = e[s * 4 + r] }
    if (f === C.im.at) { const mid = l => l.reduce((v, n) => v.add(new T.Vector3().setFromMatrixPosition(G[H.huesos.indexOf(n)])), new T.Vector3()).multiplyScalar(1 / l.length); c.piv = { 0: mid(['Head']), 2: mid(['L UpperArm', 'L Forearm', 'L Hand']), 3: mid(['R UpperArm', 'R Forearm', 'R Hand']), 4: mid(['L Thigh', 'L Calf', 'L Foot']), 5: mid(['R Thigh', 'R Calf', 'R Foot']) }; c.piv[0].y += .08 } } });
  const an = new T.DataTexture(A, W4, ROWS, T.RGBAFormat, T.FloatType); an.minFilter = an.magFilter = T.NearestFilter; an.needsUpdate = true;
  const at = (o, n, k, Ty, nz) => new T.BufferAttribute(new Ty(buf, o0 + o, n * k), k, nz), MS = H.chars.map((c, ci) => { const tx = new T.Texture(imgs[ci]); tx.flipY = false; tx.anisotropy = 4; tx.needsUpdate = true; const [m, d] = skinMat(tx, an, c.lt, c.lb);
    return c.lods.map(l => { const g = new T.BufferGeometry(); g.setAttribute('position', at(l.pos, l.v, 3, Int16Array)); g.setAttribute('normal', at(l.nor, l.v, 4, Int8Array, true)); g.setAttribute('uv', at(l.uv, l.v, 2, Uint16Array, true)); g.setAttribute('gB', at(l.bo, l.v, 4, Uint8Array)); g.setAttribute('gW', at(l.we, l.v, 4, Uint8Array, true)); g.setIndex(at(l.ix, l.i, 1, Uint16Array)); for (const [n, k] of [['iA', 4], ['iT', 3], ['iU', 3], ['iS', 1]]) g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(NI * k), k)); const o = new T.InstancedMesh(g, m, NI); o.customDepthMaterial = d; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.count = 0; o.visible = false; scene.add(o); return o }) });
  return { H, C, L: H.clips, F, MS, st: new Float32Array(NZ * PZ), look: [] };
}
const TOPS = [0x9c2f2a, 0xd9d4c6, 0x2f5f78, 0x6e3f6c, 0xc8862e, 0x3d4d80, 0x3f6a4a, 0x222228, 0xb79a5c, 0x7d8a94].map(lin), BOTS = [0x1c1e26, 0x4a4a4e, 0x6b5c45, 0x2a3a5a].map(lin), NOTINT = { r: -1, g: 0, b: 0 };
// reparte personajes y colores de ropa; las embarazadas llevan siempre el mismo modelo
function dressModels(gore) {
  gmU.zo.value = gore ? 0 : 1; const ot = [0, 1, 2, 4, 5, 6, 7]; GM.st.fill(0); for (let i = 0; i < NZ; i++) { GM.st[i * PZ + 21] = -1; const c = isMom(i) ? 3 : ot[(i * 5 + (i >> 3)) % 7]; GM.look[i] = { c, t: Math.random() < (isMom(i) ? .2 : .3) ? NOTINT : pick(isMom(i) ? GOWN : TOPS), u: Math.random() < .5 || isMom(i) ? NOTINT : pick(BOTS), s: rnd(0, 9), fem: GM.H.chars[c].fem, k: floor(rnd(3)) } }
}
const QV = new T.Vector3(), cen = (m, x, y, z, ry, rx, rz, s, px, py, pz) => { comp3(m, x, y, z, ry, rx, rz, s); const e = m.elements; for (let k = 0; k < 3; k++) e[12 + k] -= e[k] * px + e[4 + k] * py + e[8 + k] * pz; return m };
function poseModel(z, i, gore, dt) { // elige movimiento y lo avanza según lo que anda; devuelve false mientras el cuerpo se asienta
  const o = i * PZ, S0 = GM.st, K = GM.look[i], C = GM.C, H = GM.H.chars[K.c]; let c, done = true;
  if (z.st === 1) c = C.fly; else if (z.st) c = C.lie; else if (S.freeze > 0 && z.cl) c = z.cl; else if (z.mom) c = z.v < .05 ? C.pi : z.v > 2.5 ? C.pr : C.pw; else if (gore) c = z.v < .05 ? (K.fem ? C.if : C.im) : z.v > 2.5 ? (K.fem ? C.rf : C.rm) : K.fem ? C.wf : C.wm; else c = z.v > 1.6 ? (K.k === 2 ? C.zr : C.ri) : K.k === 2 ? C.zw : K.k ? (K.fem ? C.hf : C.bm) : K.fem ? C.df : C.dm;
  if (!z.cl) { z.cl = c; z.ph = rnd(0, 1); z.fd = 1 } if (c !== z.cl) { S0[o + 16] = z.cl.i; S0[o + 17] = z.ph; z.cl = c; z.fd = 0; if (c === C.lie) z.ph = (i % c.len + .01) / c.len }
  if (z.fd < 1) z.fd = min(1, z.fd + dt * (z.st ? 9 : 5)); if (c !== C.lie && !(S.freeze > 0 && !z.st)) z.ph = (z.ph + (c.stride ? z.v * dt / (c.stride * H.leg * z.size) : dt / c.dur)) % 1;
  if (z.st) { if (z.cy === undefined) { z.cy = .92; z.ax = 0; z.az = 0 } const l = z.st === 2, k = min(1, dt * (l ? 11 : 2.2)); z.cy += ((l ? 0 : .3) - z.cy) * k; if (l) { const t = z.rx + 2 * PI * Math.round((z.ax - z.rx) / (2 * PI)), u = z.rz + 2 * PI * Math.round((z.az - z.rz) / (2 * PI)); z.ax += (t - z.ax) * k; z.az += (u - z.az) * k; done = abs(t - z.ax) + abs(u - z.az) + z.cy < .02 && z.fd >= 1 } else { z.ax = z.rx; z.az = z.rz } cen(MR, z.x, z.y + z.cy, z.z, z.h, z.ax, z.az, z.size, 0, .92, 0) }
  else { z.cy = undefined; comp3(MR, z.x, z.y, z.z, z.h, 0, 0, z.size) } MR.toArray(S0, o);
  let mask = 63; if (z.parts) for (let j = 0; j < 5; j++) { const g = z.parts[ZPART[ZONES[j]]]; if (!g) continue; mask -= 1 << ZONES[j]; const v = H.piv[ZONES[j]]; cen(MA, g.x, g.y, g.z, g.a, g.b, 0, z.size, v.x, v.y, v.z).toArray(S0, o + 22 + j * 16) }
  S0[o + 18] = c.i; S0[o + 19] = z.ph; S0[o + 20] = z.fd; S0[o + 21] = mask;
  if (z.mom) { const g = z.parts && z.parts[9]; if (g) comp3(MA, g.x, g.y, g.z, g.a, g.b, 0, z.size); else MA.multiplyMatrices(MR, comp3(MB, 0, .5, .98, 0, 0, 0)); PM[9].setMatrixAt(i, MA) } return done;
}
const rowOf = (ci, c, ph) => ci * GM.F + c.at + floor(ph * c.len) % c.len;
function packModels() {
  gmU.bl.value = CFG.gore ? 1 : 0; cam.getWorldDirection(camF); const p = cam.position, S0 = GM.st, idle = GM.C.im; for (const m of PM) m.visible = false; for (const l of GM.MS) for (const m of l) m.count = 0; let np = 0; const pr = PM[9], near = CFG.q > 1 ? 34 : CFG.q ? 24 : 12;
  const put = (m, src, so, A, mk, K, hit) => { const n = m.count; if (n >= NI) return; m.count++; const M = m.instanceMatrix.array, a = m.geometry.attributes; for (let k = 0; k < 16; k++) M[n * 16 + k] = src[so + k]; const v = a.iA.array, t = a.iT.array, u = a.iU.array; v[n * 4] = A[0]; v[n * 4 + 1] = A[1]; v[n * 4 + 2] = A[2]; v[n * 4 + 3] = mk; t[n * 3] = K.t.r; t[n * 3 + 1] = K.t.g; t[n * 3 + 2] = K.t.b; u[n * 3] = K.u.r; u[n * 3 + 1] = K.u.g; u[n * 3 + 2] = K.u.b; a.iS.array[n] = K.s + (hit ? 10 : 0) }, A = [0, 0, 0];
  for (let i = 0; i < NZ; i++) { const z = zs[i], o = i * PZ, mk = S0[o + 21]; if (!z || z.gone || mk < 0) continue; const dx = S0[o + 12] - p.x, dz = S0[o + 14] - p.z, d2 = dx * dx + dz * dz; if (d2 > 25600 || dx * camF.x + dz * camF.z < -10) continue;
    const K = GM.look[i], m = GM.MS[K.c][d2 < near * near ? 0 : 1], c = GM.L[S0[o + 18]], ph = S0[o + 19], hit = z.st > 0; if (S0[o + 20] < 1) { A[0] = rowOf(K.c, GM.L[S0[o + 16]], S0[o + 17]); A[1] = rowOf(K.c, c, ph); A[2] = S0[o + 20] } else if (c === GM.C.lie) { A[0] = A[1] = rowOf(K.c, c, ph); A[2] = 0 } else { const f = ph * c.len; A[0] = rowOf(K.c, c, ph); A[1] = K.c * GM.F + c.at + (floor(f) + 1) % c.len; A[2] = f - floor(f) }
    put(m, S0, o, A, mk, K, hit); if (mk < 63) { A[0] = A[1] = K.c * GM.F + idle.at; A[2] = 0; for (let j = 0; j < 5; j++) if (!(mk >> ZONES[j] & 1)) put(m, S0, o + 22 + j * 16, A, 1 << ZONES[j], K, true) }
    if (z.mom) { const I = pr.instanceMatrix.array, c3 = pr.instanceColor.array; for (let k = 0; k < 16; k++) I[np * 16 + k] = pr.src[i * 16 + k]; for (let k = 0; k < 3; k++) c3[np * 3 + k] = pr.srcC[i * 3 + k]; np++ } }
  for (const l of GM.MS) for (const m of l) { m.visible = m.count > 0; if (!m.count) continue; const a = m.geometry.attributes; for (const [b, k] of [[m.instanceMatrix, 16], [a.iA, 4], [a.iT, 3], [a.iU, 3], [a.iS, 1]]) { b.updateRange.count = m.count * k; b.needsUpdate = true } }
  pr.count = np; pr.visible = np > 0; pr.instanceMatrix.needsUpdate = pr.instanceColor.needsUpdate = true;
}
// repetición: guarda y mezcla el estado de una persona
const packOne = i => { const a = new Float32Array(PZ + 16); a.set(GM.st.subarray(i * PZ, i * PZ + PZ)); a.set(PM[9].src.subarray(i * 16, i * 16 + 16), PZ); return a };
function blendOne(i, a, b, k) { const S0 = GM.st, o = i * PZ, same = a[18] === b[18]; for (let e = 0; e < PZ; e++) S0[o + e] = e > 15 && e < 22 ? a[e] : a[21] !== b[21] && e > 21 ? b[e] : a[e] + (b[e] - a[e]) * k; if (same) { const d = b[19] < a[19] - .5 ? b[19] + 1 : b[19]; S0[o + 19] = (a[19] + (d - a[19]) * k) % 1; S0[o + 20] = max(a[20], a[20] + (b[20] - a[20]) * k) } for (let e = 0; e < 16; e++) PM[9].src[i * 16 + e] = a[PZ + e] + (b[PZ + e] - a[PZ + e]) * k }
