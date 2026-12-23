// Fantasma de la contrarreloj: graba el recorrido, lo guarda comprimido y lo dibuja corriendo a tu lado.
const G_DT = .2, G_MAX = 1800, G_KEY = 'asfalto-podrido-fantasmas';
let GH = {}, ghost = null, lead = {}; try { GH = JSON.parse(localStorage.getItem(G_KEY) || '{}') || {} } catch (e) { }
const FANT = [['yo', 'Tu mejor tiempo'], ['lider', 'El líder del mes'], ['no', 'Ninguno']];
const clearGhosts = () => { GH = {}; lead = {}; try { localStorage.removeItem(G_KEY) } catch (e) { } };

/* ---- grabar y comprimir: 2 bytes de cabecera y 7 por muestra (x, z, altura y rumbo) ---- */
function ghostRec(end) { if (S.game !== 'crono') return; const T = S.gt || (S.gt = []); if ((end || S.el >= T.length * G_DT - .001) && T.length < G_MAX) T.push([me.x, me.z, me.mesh.position.y, me.h]) }
function packGhost(T, car) {
  const b = new Uint8Array(2 + T.length * 7), v = new DataView(b.buffer); b[0] = 1; b[1] = car; T.forEach(([x, z, y, h], i) => { const o = 2 + i * 7; v.setInt16(o, clamp(Math.round(x * 40), -32768, 32767)); v.setInt16(o + 2, clamp(Math.round(z * 40), -32768, 32767)); b[o + 4] = clamp(Math.round(y * 20), 0, 255); v.setUint16(o + 5, Math.round((wrapA(h) + PI) / (2 * PI) * 65535)) });
  let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s);
}
function readGhost(f) { // null si el dato no es válido: puede venir de otra persona
  try { const s = atob(f), n = (s.length - 2) / 7; if (s.charCodeAt(0) !== 1 || !Number.isInteger(n) || n < 20 || n > G_MAX) return null; const b = Uint8Array.from(s, c => c.charCodeAt(0)), v = new DataView(b.buffer), T = []; for (let i = 0; i < n; i++) { const o = 2 + i * 7; T.push([v.getInt16(o) / 40, v.getInt16(o + 2) / 40, b[o + 4] / 20, v.getUint16(o + 5) / 65535 * 2 * PI - PI]) } return { T, car: CARS[b[1]] ? b[1] : 0 } } catch (e) { return null }
}
function ghostSave(t) { // al acabar una contrarreloj: se queda el mejor recorrido grabado
  ghostRec(true); const g = GH[W.id]; if (!S.gt || S.gt.length >= G_MAX || g && g.t <= t) return; GH[W.id] = { t, f: packGhost(S.gt, SAVE.car) }; try { localStorage.setItem(G_KEY, JSON.stringify(GH)) } catch (e) { }
}
const ghostFor = (city, t) => GH[city] && abs(GH[city].t - t) < .001 ? { f: GH[city].f } : {};

/* ---- el del líder ---- */
async function fetchLead(city) { const l = lead[city]; if (l && Date.now() - l.at < 3e5) return l.g; if (marksOn === false) return null; const r = await marksApi('GET', city + '&fantasma=1'), g = r && r.fantasma || null; if (r && !r.error) lead[city] = { at: Date.now(), g }; return g }

/* ---- en carrera ---- */
const ghostMat = new T.ShaderMaterial({ uniforms: { c: { value: new T.Color() }, a: { value: 1 } }, transparent: true, side: T.DoubleSide, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float a;varying vec3 n,v;void main(){float r=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*(.55+r*1.3),a*(.2+.6*r*r));}' });
function clearGhost() { if (!ghost) return; scene.remove(ghost.m); ghost.m.traverse(o => { if (o.isMesh && !SHARED.has(o.geometry)) o.geometry.dispose() }); ghost.tag.material.map.dispose(); ghost.tag.material.dispose(); ghost = null }
function putGhost(led) { // se llama con la parrilla ya puesta
  clearGhost(); if (S.game !== 'crono' || SAVE.fan === 'no') return; const own = GH[W.id], src = led || own, d = src && readGhost(src.f); if (!d) return; const t = led ? led.t / 1000 : own.t, m = carMesh({ ...CARS[d.car] }), drop = [], old = new Set();
  m.traverse(o => { if (o.isSprite || o === m.userData.brk) drop.push(o); else if (o.isMesh) { if (!SHARED.has(o.geometry)) old.add(o.material); o.material = ghostMat; o.castShadow = o.receiveShadow = false; o.renderOrder = 5 } }); drop.forEach(o => o.parent && o.parent.remove(o)); old.forEach(q => q.dispose()); ghostMat.uniforms.c.value.copy(lin(led ? 0xffc53a : 0x6fd6ff));
  const [c, x] = canvas(256, 64); x.font = '700 40px "Barlow Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#1a1119'; x.fillStyle = led ? '#ffd766' : '#a8e6ff'; const n = led ? led.apodo : 'Tú'; x.strokeText(n, 128, 34); x.fillText(n, 128, 34); const tag = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthWrite: false })); tag.scale.set(3.4, .85, 1); tag.position.y = 2.1; m.add(tag); scene.add(m); ghost = { m, tag, T: d.T, t, led: !!led, x: d.T[0][0], z: d.T[0][1], h: d.T[0][3], sp: led ? ghostSplits(d.T, t) : null };
}
const gTime = (T, t, i) => i >= T.length - 1 ? t : i * G_DT;
function ghostSplits(T, t) { // cuándo pasó por cada control, con las mismas reglas que el jugador
  const o = []; let k = 0; for (let i = 0; i < T.length - 1; i++) for (let j = 0; j < 12; j++) { const q = j / 12, p = routeAt(W.cps[k]); if (hypot(T[i][0] + (T[i + 1][0] - T[i][0]) * q - p.x, T[i][1] + (T[i + 1][1] - T[i][1]) * q - p.z) < p.w + 5) { const a = gTime(T, t, i); o.push(a + (gTime(T, t, i + 1) - a) * q); k = (k + 1) % NCP } } if (o.length <= LAPS * NCP) o.push(t); return o }
const ghostRef = () => ghost && ghost.led ? { sp: ghost.sp, n: 'al líder' } : SAVE.crono[W.id] ? { sp: SAVE.crono[W.id].sp || [], n: 'a tu mejor tiempo' } : null;
function ghostDraw() { // curva suave entre muestras; se desvanece cerca de la cámara y al llegar a meta
  if (!ghost) return; const { T: L, t, m } = ghost, on = S.mode === 'play' || S.mode === 'count'; m.visible = on; if (!on) return; const el = S.mode === 'count' ? 0 : min(S.el, t), i = min(L.length - 2, floor(el / G_DT)), a = L[i], b = L[i + 1], t0 = gTime(L, t, i), dt = max(.001, gTime(L, t, i + 1) - t0), k = clamp((el - t0) / dt, 0, 1), far = hypot(b[0] - a[0], b[1] - a[1]) > 18;
  const P = L[max(0, i - 1)], N = L[min(L.length - 1, i + 2)], H = j => { const u = i ? (b[j] - P[j]) / 2 : b[j] - a[j], v = (N[j] - a[j]) / 2, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * u + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * v }; ghost.x = far ? a[0] : H(0); ghost.z = far ? a[1] : H(1); ghost.h = a[3] + wrapA(b[3] - a[3]) * k; const y = a[2] + (b[2] - a[2]) * k, run = hypot(b[0] - a[0], b[1] - a[1]);
  m.position.set(ghost.x, y, ghost.z); m.rotation.set(run > .8 && !far ? -Math.atan2(b[2] - a[2], run) : 0, ghost.h, 0, 'YXZ'); m.userData.wh.forEach(w => w.m.rotation.x = (w.m.rotation.x + run / G_DT / 60 / .4) % 6.283); const d = hypot(ghost.x - cam.position.x, ghost.z - cam.position.z), A = clamp((d - 3) / 6, 0, 1) * (S.el > t ? clamp(1 - (S.el - t), 0, 1) : 1); ghostMat.uniforms.a.value = A; ghost.tag.material.opacity = A * clamp((90 - d) / 30, 0, 1); m.visible = A > .01;
}
function ghostPick(pickOne, city) { // selector del menú
  const on = SAVE.game === 'crono'; $('fan').hidden = $('fanT').hidden = $('fanTxt').hidden = !on; if (!on) return; const L = FANT.filter(f => f[0] !== 'lider' || marksOn !== false), say2 = s => { if (SAVE.city === city && SAVE.game === 'crono') $('fanTxt').textContent = s }, mine = GH[city] ? 'Corres contra tu recorrido de ' + lapFmt(GH[city].t) + '.' : 'Aún no hay recorrido tuyo aquí. Se graba al terminar una contrarreloj.'; pickOne('fan', L.map(f => f[1]), max(0, L.findIndex(f => f[0] === SAVE.fan)), k => SAVE.fan = L[k][0]);
  if (SAVE.fan === 'no') say2('Corres solo, sin nadie delante.'); else if (SAVE.fan === 'lider' && marksOn !== false) { say2('Buscando al líder…'); fetchLead(city).then(g => { if (SAVE.fan === 'lider') say2(g ? `Corres contra ${g.apodo}, que lidera con ${lapFmt(g.t / 1000)}.` : 'Este mes aún no hay recorrido del líder. ' + mine) }) } else say2(mine);
}
