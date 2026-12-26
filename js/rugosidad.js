// Mapas de rugosidad: dicen punto por punto qué brilla y qué es mate. Se sacan de las fotos y dibujos que ya usa cada material.
// En el rojo va la oclusión de sus huecos. El mapa guarda el detalle alrededor de 0,5 (más claro, más áspero) y cada material decide cuánto pesa en seco y en mojado.
function rugoDe(im, signo = 1, s = 512) { // de una foto: quita las manchas grandes y deja el grano; signo -1 si lo claro es lo pulido
  const [, x] = canvas(s), [m, y] = canvas(16); x.drawImage(im, 0, 0, s, s); const A = x.getImageData(0, 0, s, s).data; y.drawImage(im, 0, 0, 16, 16); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, s, s); const B = x.getImageData(0, 0, s, s).data, V = new Float32Array(s * s), D = new Uint8Array(s * s * 4), O = huecos(im, s, 60); let q = 0;
  for (let i = 0; i < V.length; i++) { const k = i * 4, v = (A[k] - B[k]) * .3 + (A[k + 1] - B[k + 1]) * .6 + (A[k + 2] - B[k + 2]) * .1; V[i] = v; q += v * v } const f = signo * 127 / (2.4 * Math.sqrt(q / V.length) || 1);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const k = ((s - 1 - j) * s + i) * 4, v = max(0, min(255, 127.5 + V[j * s + i] * f)); D[k] = O[j * s + i] * 255; D[k + 1] = D[k + 2] = v; D[k + 3] = 255 }
  const t = mapaNormal(D, s, s); t.anisotropy = min(4, ren.capabilities.getMaxAnisotropy()); return t }
function texParcheR() { // las cuatro piezas de los parches: alquitrán, hormigón, tapa de hierro y grietas
  const [c, x] = canvas(256), s0 = seed; seed = 903; x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#8c8c8c'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#4c4c4c'; x.beginPath(); x.arc(64, 192, 50, 0, 7); x.fill(); x.fillStyle = '#b0b0b0'; for (let a = -5; a < 6; a++) for (let b = -5; b < 6; b++) if (hypot(a, b) < 5.2) x.fillRect(64 + a * 8.5 - 3, 192 + b * 8.5 - 1.5, 6, 3); speckle(x, 256, 2600, ['#303030', '#ffffff'], .2, [.5, 2]); seed = s0; return tex(c, false) }
function texChapa() { // rojo: arañazos y restregones; verde: polvo y salpicaduras
  const [c, x] = canvas(512), s0 = seed; seed = 417; x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); x.globalCompositeOperation = 'lighter';
  const rep = f => { for (const a of [-512, 0, 512]) for (const b of [-512, 0, 512]) { x.save(); x.translate(a, b); f(); x.restore() } };
  for (let i = 0; i < 26; i++) { const X = sr() * 512, Y = sr() * 512, r = 30 + sr() * 80, k = .1 + sr() * .2, v = sr() < .4; rep(() => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, v ? `rgba(255,0,0,${k})` : `rgba(0,255,0,${k * 1.5})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r) }) }
  for (let i = 0; i < 150; i++) { const X = sr() * 512, Y = sr() * 512, l = 12 + sr() * 90, a = (sr() - .5) * .7, w = .5 + sr() * 1.1, k = .2 + sr() * .5; x.strokeStyle = `rgba(255,0,0,${k})`; x.lineWidth = w; rep(() => { x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + l * .5, Y + l * a * .3, X + l, Y + l * a); x.stroke() }) }
  for (let i = 0; i < 1700; i++) { const X = sr() * 512, Y = sr() * 512, r = .5 + sr() * sr() * 3; x.fillStyle = `rgba(0,255,0,${.15 + sr() * .4})`; rep(() => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill() }) } seed = s0; return tex(c, false) }

/* ---- trozos de sombreador ---- */
const RG_MAPS = '#include <roughnessmap_fragment>';
// suelo: h es el detalle del mapa. En seco manda el material; en mojado, el agua se queda en los huecos y los deja como un espejo
const ruSueloR = (seco, mojado, osc, amp, h) => [RG_MAPS, `float roughnessFactor=roughness;
{vec2 rg=${h.replace(/\.g\b/g, '.rg')};ocQ*=mix(rg.x,1.,nv);float h=rg.y-.5,ruW=smoothstep(0.,1.,clamp(ruH*1.5-(rb.r*.7+ra.a*.3)*.66,0.,1.));roughnessFactor=mix(${seco}+h*${amp}+(rb.a-.5)*.12,${mojado}-h*.3+(ra.r*.4+rb.r*.6-.5)*.5,ruW);roughnessFactor=mix(clamp(roughnessFactor,.1,1.),.8+h*.2,nv);diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,${osc},ruW),diffuseColor.rgb,nv);}`];
const RG = {
  // muros: la suciedad apaga y el agua que escurre da brillo; el cristal conserva el suyo
  fachada: [RG_MAPS, `${RG_MAPS}
ocQ=texelRoughness.r;{float x=dot(ruP.xz,vec2(-vRn.z,vRn.x))+vMu*53.;vec4 a=texture2D(ruM,vec2(x,ruP.y)*.13),b=texture2D(ruM,vec2(x*.31,ruP.y*.023+vMu*3.));float g=smoothstep(.3,.6,roughnessFactor);roughnessFactor=clamp(roughnessFactor+mix((a.r*.5+b.a*.5-.4)*.22,(a.r-.5)*.3,g),.05,1.);roughnessFactor*=1.-ruH*g*(.22+.4*smoothstep(.45,.75,b.a));}`],
  piedra: [RG_MAPS, `${RG_MAPS}
{float a=texture2D(ruM,vec2(sP.x+sP.z,sP.y)*.11).r,b=texture2D(ruM,vec2((sP.x-sP.z)*.21,sP.y*.013)).a;roughnessFactor=mix(roughnessFactor,mix(1.,.72,smoothstep(.3,.65,sA.a*sW.x+sB.a*sW.z+sW.y))+(a-.5)*.3,sG);roughnessFactor*=1.-ruH*(.2+.35*smoothstep(.45,.75,b));}`],
  liso: [RG_MAPS, `${RG_MAPS}
roughnessFactor=clamp(roughnessFactor+(texture2D(ruM,(ruP.xz+ruP.y)*.23).r-.5)*.34,.05,1.)*(1.-.42*ruH);`],
  parche: [RG_MAPS, `${RG_MAPS}
roughnessFactor*=1.-.5*ruH;`],
  // chapa: arañazos, polvo y más barro cuanto más abajo; la lluvia lava el polvo. ruP es aquí el punto dentro del coche
  chapa: [RG_MAPS, `${RG_MAPS}
float rgS=0.;{vec3 n=abs(cross(dFdx(ruP),dFdy(ruP)));n/=n.x+n.y+n.z+1e-9;vec2 a=texture2D(ruK,ruP.zy*.4).rg*n.x+texture2D(ruK,ruP.xz*.4).rg*n.y+texture2D(ruK,ruP.xy*.4).rg*n.z;rgS=a.r*.5+a.g*(.3+.9*(1.-smoothstep(.2,.8,ruP.y)))*(1.-.75*ruH);roughnessFactor=clamp(roughnessFactor+rgS*RGP,.04,1.);}`],
  barniz: ['#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef CLEARCOAT
material.clearcoatRoughness=min(material.clearcoatRoughness+rgS*.2,1.);material.clearcoat*=1.-.25*min(rgS,1.);
#endif`] };
let rugoK = false; function rugoCoche(m, id, barniz) { if (!rugoK) { rugoK = true; ruU.ruK.value = texChapa() } const c = [RG.chapa[0], RG.chapa[1].replace('RGP', id === 'luna' ? '.13' : '.42')]; return ruidoso(m, id, barniz ? [c, RG.barniz, ...OC.coche] : id === 'luna' ? [c] : [c, ...OC.coche], true) }
