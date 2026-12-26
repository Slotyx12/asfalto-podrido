// Fotos de materiales y cielos (Poly Haven, CC0). Si alguna no carga, se usan las texturas dibujadas de graficos.js.
const PH = {}, BIG = !matchMedia('(pointer:coarse)').matches; // en ordenador, lienzos al doble de tamaño
const FOTOS = ['asfalto', 'asfalto-n', 'acera', 'acera-n', 'ladrillo', 'revoco', 'cesped', 'cesped-n', 'teja', 'teja-n'];
// cielos: sitio del sol en la foto (giro de 0 a 1 y altura en grados), brillo por color y horizonte a juego para la niebla
const CIELOS = {
  dia: { f: 'cielo-dia', u: .592, e: 49, g: [1.3, 1.45, 1.6], hor: 0xb4c6d8 },
  tarde: { f: 'cielo-tarde', u: .6, e: 20, g: [1.4, 1.25, 1.1], hor: 0xe6d3b6 },
  ocaso: { f: 'cielo-ocaso', u: .644, e: 8, g: [1.9, 1.35, 1.15], hor: 0xd9a183 },
  amanecer: { f: 'cielo-amanecer', u: .597, e: 11, g: [1.5, 1.25, 1.1], hor: 0xdcbda2 },
  niebla: { f: 'cielo-nublado', u: .586, e: 23, g: [1.5, 1.5, 1.45] } };
const loadFoto = n => PH[n] ? Promise.resolve() : new Promise(r => { const i = new Image(), t = setTimeout(r, 12000), end = () => { clearTimeout(t); r() }; i.onload = () => { PH[n] = i; (i.decode ? i.decode() : Promise.resolve()).then(end, end) }; i.onerror = end; i.src = 'textures/' + n + '.jpg' });
const loadFotos = sk => Promise.all([...(MATS ? [] : FOTOS), ...(CIELOS[sk] ? [CIELOS[sk].f, 'cielo-nublado'] : [])].map(loadFoto));
function tile(n, k, s, after) { // repite la foto k × k veces en un lienzo de s píxeles y pinta encima
  const [c, x] = canvas(s), d = s / k; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) x.drawImage(PH[n], i * d, j * d, d, d); if (after) { x.scale(s / 1024, s / 1024); after(x) } return c;
}
const skyTex = {}; function skyFoto(n) { if (!PH[n]) return null; if (skyTex[n]) return skyTex[n]; const t = new T.Texture(PH[n]); t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return skyTex[n] = t }
function setSkyFoto(id) { // pone la foto de la hora y la de nublado, giradas para que el sol coincida
  const c = CIELOS[id], a = c && skyFoto(c.f), b = c && skyFoto('cielo-nublado'), on = !!(a && b), eS = Math.asin(skyU.sunD.value.y); skyU.pk.value = on ? 1 : 0; if (!on) return null;
  const N = CIELOS.niebla; skyU.p1.value = a; skyU.p2.value = b; skyU.a1.value.set(c.u, c.e * PI / 180, eS); skyU.a2.value.set(N.u, N.e * PI / 180, eS); skyU.g1.value.set(...c.g); return c.hor;
}
