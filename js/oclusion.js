// Oclusión ambiental: la luz del cielo llega peor a rincones, juntas y calles estrechas. Va en tres escalas:
// 1) la ciudad, con un mapa de cuánto cielo ve cada punto entre los edificios; 2) los materiales, con los huecos de su relieve;
// 3) la pantalla, con los contactos entre objetos (Contact, en graficos.js). Solo quita luz ambiente: ni el sol ni los faros se oscurecen.
// ocM mapa de la ciudad (r cielo visible a ras de suelo, g altura a la que se despeja) · ocK escala, fuerza de la ciudad y de los huecos · ocA la pantalla está activa
Object.assign(ruU, { ocM: { value: null }, ocK: { value: new THREE.Vector3(1 / 660, .6, 1) }, ocA: { value: 0 } });
const ocTex = (D, s) => { const t = new THREE.DataTexture(D, s, s, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t };
ruU.ocM.value = ocTex(new Uint8Array([255, 0, 0, 255]), 1);

/* ---- trozos de sombreador ---- */
// p: punto de la ciudad; hueco: oclusión del propio material. La luz que rebota en superficies claras rellena parte de la sombra y la tiñe de su color
const OC_AO = '#include <aomap_fragment>', OC_W = '((vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition)';
const ocluye = (p, hueco = 'ocQ', q = p) => [OC_AO, `${OC_AO}
{float oc=ocV(${p})*mix(1.,${hueco},ocK.z);vec3 al=min(diffuseColor.rgb,vec3(.9)),o3=max(vec3(oc),((oc*(2.0404*al-.3324)+(.6417-4.7951*al))*oc+(2.7552*al+.6903))*oc);reflectedLight.indirectDiffuse*=o3;reflectedLight.indirectDiffuse+=giE(${q},inverseTransformDirection(normal,viewMatrix))*mix(1.,${hueco},ocK.z)*RECIPROCAL_PI*material.diffuseColor;
#if defined(USE_ENVMAP)&&defined(STANDARD)
reflectedLight.indirectSpecular*=computeSpecularOcclusion(saturate(dot(geometry.normal,geometry.viewDir)),oc,material.specularRoughness);
#endif
ocE=dot(totalEmissiveRadiance,vec3(.3,.6,.1));ocI=dot(reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular,vec3(.3,.6,.1));}`];
const OC_FIN = ['#include <fog_fragment>', '#include <fog_fragment>' + RU_FIN];
const OC = {
  suelo: ocluye('ruP'), objeto: [ocluye(OC_W, '1.'), OC_FIN],
  fachada: ocluye('ruP+vec3(vRn.x,0.,vRn.z)*2.4', 'ocQ', 'ruP'), piedra: ocluye('ruP', 'mix(1.,mix(.35,1.,smoothstep(.2,.6,sA.a*sW.x+sB.a*sW.z+sW.y)),sG)'),
  // coche: lo que mira hacia abajo y queda cerca del suelo apenas recibe cielo
  coche: [ocluye(OC_W, 'mix(1.,clamp(.16+ruP.y*1.15,0.,1.),clamp(.55-.9*inverseTransformDirection(normal,viewMatrix).y,0.,1.))'), OC_FIN] };

/* ---- huecos del relieve ---- */
function huecos(c, s, rango = 70) { // de un lienzo de alturas: lo hundido respecto a lo que tiene alrededor queda en sombra. Devuelve un valor de 0 a 1 por píxel
  const [, x] = canvas(s), O = new Float32Array(s * s).fill(0); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, s, s); const A = x.getImageData(0, 0, s, s).data;
  for (const n of [s >> 3, s >> 4]) { const [m, y] = canvas(n); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, n, n); x.clearRect(0, 0, s, s); x.drawImage(m, 0, 0, s, s); const B = x.getImageData(0, 0, s, s).data; for (let i = 0; i < O.length; i++) O[i] += .5 * max(0, min(1, (B[i * 4] - A[i * 4]) / rango)) }
  for (let i = 0; i < O.length; i++) O[i] = 1 - .85 * O[i]; return O }
function huecosFachada(rc, bc) { // los guarda en el rojo del mapa de rugosidad, que solo usa el verde
  const s = rc.width, x = rc.getContext('2d'), I = x.getImageData(0, 0, s, s), O = huecos(bc, s); for (let i = 0; i < O.length; i++) I.data[i * 4] = O[i] * 255; x.putImageData(I, 0, 0) }

/* ---- cielo visible en cada punto de la ciudad ---- */
function cieloCiudad(d) {
  const H = d.H, N = H * 2, F = new Uint8Array(N * N), s = N >> 1, A = new Uint8Array(s * s), V = new Float32Array(s * s).fill(-1), G = new Float32Array(s * s), D = new Uint8Array(s * s * 4);
  for (const [lv, r] of d.b) fillPoly(F, N, H, [r], min(255, 2 * ((lv > 1 ? 4.2 : 3.8) + (lv - 1) * 3.5))); for (const m of d.marks) if (m.k !== 'la porxada') for (const p of m.p) fillPoly(F, N, H, [p], 40);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const k = j * 2 * N + i * 2; A[j * s + i] = max(F[k], F[k + 1], F[k + N], F[k + N + 1]) }
  const P = [], R = [1, 2, 3.5, 5.5, 8, 12, 19]; for (let a = 0; a < 12; a++) for (const r of R) P.push(Math.round(cos(a * PI / 6) * r), Math.round(sin(a * PI / 6) * r), 1 / (r * 4)); // el 4: dos metros por casilla y alturas al doble
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { if (A[j * s + i]) continue; let v = 0, g = 0; for (let a = 0, q = 0; a < 12; a++) { let t = 0, h = 0; for (let e = 0; e < 7; e++, q += 3) { const u = i + P[q], w = j + P[q + 1]; if (u < 0 || w < 0 || u >= s || w >= s) continue; const b = A[w * s + u], z = b * P[q + 2]; if (z > t) { t = z; h = b } } v += 1 / (1 + t * t); g += h } V[j * s + i] = v / 12; G[j * s + i] = g / 24 }
  for (let n = 0; n < 2; n++) { const v0 = V.slice(); for (let j = 1; j < s - 1; j++) for (let i = 1; i < s - 1; i++) { const k = j * s + i; if (v0[k] >= 0) continue; let a = 0, g = 0, c = 0; for (const o of [1, -1, s, -s, s + 1, s - 1, 1 - s, -1 - s]) if (v0[k + o] >= 0) { a += v0[k + o]; g += G[k + o]; c++ } if (c) { V[k] = a / c; G[k] = g / c } } } // los bordes de los edificios toman el valor de la calle
  for (let k = 0; k < V.length; k++) { D[k * 4] = V[k] < 0 ? 255 : V[k] * 255; D[k * 4 + 1] = min(255, G[k] * 5); D[k * 4 + 3] = 255 }
  ruU.ocM.value.dispose(); ruU.ocM.value = ocTex(D, s); ruU.ocK.value.x = 1 / N; W.alt = [A, s] }
