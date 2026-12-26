// Mapas de normales: guardan hacia dónde mira cada punto de una superficie, así la luz dibuja juntas, marcos, ladrillos y grietas sin añadir triángulos.
// Las fotos de asfalto, acera, césped y teja traen el suyo; aquí se calculan los demás a partir de su relieve.
function mapaNormal(D, w, h, wrap = true) { // textura de datos con repetición y copias reducidas
  const t = new THREE.DataTexture(D, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t }
function normalDe(c, kx, ky = kx) { // de un lienzo de alturas (canal rojo) a normales; la altura se guarda en alfa. kx y ky: pendiente por píxel
  const w = c.width, h = c.height, A = c.getContext('2d').getImageData(0, 0, w, h).data, D = new Uint8Array(w * h * 4); kx /= 255; ky /= 255;
  for (let j = 0; j < h; j++) { const f = j * w, a = ((j + h - 1) % h) * w, b = ((j + 1) % h) * w, o = (h - 1 - j) * w * 4; // la fila se guarda del revés, como hace el navegador con las imágenes
    for (let i = 0; i < w; i++) { const p = i ? i - 1 : w - 1, n = i + 1 < w ? i + 1 : 0; let x = (A[(f + p) * 4] - A[(f + n) * 4]) * kx, y = (A[(b + i) * 4] - A[(a + i) * 4]) * ky; x /= 1 + .3 * (x < 0 ? -x : x); y /= 1 + .3 * (y < 0 ? -y : y); const l = 127.5 / Math.sqrt(x * x + y * y + 1), q = o + i * 4; D[q] = x * l + 127.5; D[q + 1] = y * l + 127.5; D[q + 2] = l + 127.5; D[q + 3] = A[(f + i) * 4] } }
  const t = mapaNormal(D, w, h); t.anisotropy = min(8, ren.capabilities.getMaxAnisotropy()); return t }

/* ---- alturas dibujadas: loseta de Barcelona y sillares de piedra ---- */
function altPanot() { const [c, x] = canvas(512), s = 128; x.fillStyle = '#c0c0c0'; x.fillRect(0, 0, 512, 512); x.filter = 'blur(1.2px)'; x.strokeStyle = '#505050'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.lineWidth = 6; const X = i * s + s / 2, Y = j * s + s / 2; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; x.beginPath(); x.arc(X + cos(a) * s * .19, Y + sin(a) * s * .19, s * .145, 0, 7); x.stroke() } x.beginPath(); x.arc(X, Y, s * .07, 0, 7); x.stroke() } x.strokeStyle = '#282828'; x.lineWidth = 5; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, 512); x.moveTo(0, i * s); x.lineTo(512, i * s); x.stroke() } return c }
function altSillar() { const [c, x] = canvas(512), s0 = seed; seed = 612; x.fillStyle = '#303030'; x.fillRect(0, 0, 512, 512); x.filter = 'blur(2px)'; for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) { const k = 150 + floor(((i + 2) % 2 * 37 + j * 23) % 70), X = i * 256 + (j % 2) * 128; x.fillStyle = `rgb(${k},${k},${k})`; x.fillRect(X + 4, j * 128 + 4, 248, 120) } x.filter = 'none'; speckle(x, 512, 5000, ['#404040', '#e0e0e0'], .12, [1, 5]); seed = s0; return c }

/* ---- trozos de sombreador ---- */
const NM_MAPS = '#include <normal_fragment_maps>', NM_SUELO = f => [NM_MAPS, `${NM_MAPS}
{vec2 o=${f};if(nv>.01){vec2 s=(texture2D(ruR,ruP.xz*.09).xy*2.-1.)*.5+(texture2D(ruR,ruP.xz*.41).xy*2.-1.)*.22;o=mix(o,s,nv);normal=mix(normal,geometryNormal,nv*.8);}normal=normalize(normal+(viewMatrix*vec4(o.x,0.,o.y,0.)).xyz);}`];
const NM = {
  // grietas hundidas y calzada con ondulaciones suaves, que se notan sobre todo en mojado
  calzada: NM_SUELO('(texture2D(ruR,ruP.xz*.0737+.37).xy*2.-1.)*(.08-.045*ruH)+(texture2D(ruR,ruC).zw*2.-1.)*ruGm*.95'), acera: NM_SUELO('vec2(0.)'), cesped: NM_SUELO('(texture2D(ruR,ruP.xz*.19).xy*2.-1.)*.45'),
  // fachada: normal del dibujo en su punto hundido y, de cerca, grano de revoco fuera de los cristales
  fachada: [NM_MAPS, `{vec4 h=textureGrad(bumpMap,vUv,dFdx(rO()),dFdy(rO()));vec3 m=h.xyz*2.-1.,n=normalize(vRn),t=vec3(-n.z,0.,n.x);float d=length(vRw);if(ruQ>.5&&d<34.)m.xy+=(texture2D(ruR,vec2(dot(ruP.xz,t.xz),ruP.y)*1.1).xy*2.-1.)*.12*smoothstep(.5,.58,h.a)*(1.-smoothstep(16.,34.,d));normal=normalize((viewMatrix*vec4(t*m.x+vec3(0.,1.,0.)*m.y+n*m.z,0.)).xyz);}`],
  // bordillos, cornisas y remates: aspereza de cerca
  liso: [NM_MAPS, `${NM_MAPS}
if(ruQ>.5){float d=length(vViewPosition);if(d<30.){vec3 a=abs(inverseTransformDirection(normal,viewMatrix));bool y=a.y>max(a.x,a.z),x=a.x>a.z;vec2 r=(texture2D(ruR,(y?ruP.xz:x?ruP.zy:ruP.xy)*.97).xy*2.-1.)*.14*(1.-smoothstep(12.,30.,d));normal=normalize(normal+(viewMatrix*vec4(y?vec3(r.x,0.,r.y):x?vec3(0.,r.y,r.x):vec3(r,0.),0.)).xyz);}}`] };

let PIED = null; function piedra() { // monumentos: hiladas de sillares proyectadas por los dos costados
  if (PIED) return PIED; const m = PIED = new T.MeshStandardMaterial({ vertexColors: true, roughness: .88 }), S = { value: normalDe(altSillar(), 2.2) };
  m.onBeforeCompile = s => { s.uniforms.silM = S; const V = 'varying vec3 sP,sN,sX,sZ;\n'; s.vertexShader = V + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsP=position;sN=normal;sX=(modelViewMatrix*vec4(1.,0.,0.,0.)).xyz;sZ=(modelViewMatrix*vec4(0.,0.,1.,0.)).xyz;'); s.fragmentShader = 'uniform sampler2D silM;' + V + s.fragmentShader };
  return ruidoso(m, 'piedra', [[RU_MAPA, `#include <map_fragment>
vec3 sW=pow(abs(normalize(sN)),vec3(5.));sW/=sW.x+sW.y+sW.z;float sG=step(.12,vColor.r);vec4 sA=texture2D(silM,sP.zy*.42),sB=texture2D(silM,sP.xy*.42);float sH=mix(1.,smoothstep(.22,.55,sA.a*sW.x+sB.a*sW.z+sW.y),.42);{vec4 a=texture2D(ruM,vec2(sP.x+sP.z,sP.y)*.031),b=texture2D(ruM,vec2((sP.x-sP.z)*.21,sP.y*.013));diffuseColor.rgb*=mix(1.,sH*mix(.84,1.12,a.r)*(1.-.28*smoothstep(.55,.9,b.a)),sG);}`],
  [NM_MAPS, `${NM_MAPS}
{vec2 a=(sA.xy*2.-1.)*sW.x,b=(sB.xy*2.-1.)*sW.z;vec2 g=texture2D(ruR,vec2(sP.x+sP.z,sP.y)*.37).xy*2.-1.;normal=normalize(normal+sG*(sZ*a.x+sX*b.x+(viewMatrix*vec4(0.,a.y+b.y+g.y*.2*(1.-sW.y),0.,0.)).xyz+(sX*sW.z+sZ*sW.x)*g.x*.2));}`], RG.piedra, RU_LUZ, RU_NIE, OC.piedra]) }
