// Ruido procedural: una sola textura que se repite sin costuras, calculada al arrancar, y que usan el suelo, las fachadas, el cielo, los charcos, el humo y el fuego.
// Canales: r nubes suaves (fbm), g grietas (borde entre celdas), b bolas (celdas de Worley), a grano fino.
const ruU = { ruM: { value: null }, ruT: { value: 0 }, ruQ: { value: 1 }, ruN: { value: 0 }, ruB: { value: 0 }, ruH: { value: 0 }, ruL: { value: 0 }, ruV: { value: new THREE.Vector2() }, ruR: { value: null }, ruS: { value: 0 }, ruK: { value: null } };
ruU.ruM.value = (() => {
  let s = 90210; const az = () => (s = (s * 16807) % 2147483647) / 2147483647, N = 256, F = Math.floor, D = new Uint8Array(N * N * 4), sua = t => t * t * t * (t * (t * 6 - 15) + 10);
  const perlin = per => { const G = Array.from({ length: per * per }, () => { const a = az() * 6.2832; return [Math.cos(a), Math.sin(a)] }), g = (i, j, x, y) => { const v = G[(j % per) * per + i % per]; return v[0] * x + v[1] * y }; return (x, y) => { x *= per; y *= per; const i = F(x), j = F(y), u = x - i, v = y - j, a = sua(u), b = sua(v), p = g(i, j, u, v), q = g(i, j + 1, u, v - 1); return (p + (g(i + 1, j, u - 1, v) - p) * a) * (1 - b) + (q + (g(i + 1, j + 1, u - 1, v - 1) - q) * a) * b } };
  const fbm = (per, n) => { const L = Array.from({ length: n }, (_, i) => perlin(per << i)); return (x, y) => { let r = 0, a = 1; for (const f of L) { r += f(x, y) * a; a *= .52 } return r } };
  const celdas = per => { const P = Array.from({ length: per * per }, () => [az(), az()]); return (x, y) => { x = (x % 1 + 1) % 1 * per; y = (y % 1 + 1) % 1 * per; const i = F(x), j = F(y); let a = 9, b = 9; for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const p = P[((j + m + per) % per) * per + (i + n + per) % per], u = i + n + p[0] - x, v = j + m + p[1] - y, d = u * u + v * v; if (d < a) { b = a; a = d } else if (d < b) b = d } a = Math.sqrt(a); return [a, Math.sqrt(b) - a] } };
  const f1 = fbm(4, 5), f2 = fbm(16, 3), c1 = celdas(9), c2 = celdas(6), c3 = celdas(13), C = [0, 1, 2, 3].map(() => new Float32Array(N * N));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, k = j * N + i, a = f1(x, y), b = f2(x, y); C[0][k] = a; C[1][k] = c1(x + a * .05 + b * .012, y - a * .05 + b * .014)[1]; C[2][k] = -c2(x, y)[0] - .45 * c3(x, y)[0]; C[3][k] = b }
  const E = []; C.forEach((c, q) => { const o = Float32Array.from(c).sort(), lo = o[F(o.length * .004)], hi = o[F(o.length * .996)]; E.push([lo, hi - lo]); for (let k = 0; k < c.length; k++) D[k * 4 + q] = Math.max(0, Math.min(255, (c[k] - lo) / (hi - lo) * 255)) });
  // el mismo ruido como mapa de normales: rg nubes y grano, ba bordes de grieta
  const A = new Float32Array(N * N), B = new Float32Array(N * N), R = new Uint8Array(N * N * 4), v = (q, k) => (C[q][k] - E[q][0]) / E[q][1]; for (let k = 0; k < A.length; k++) { A[k] = v(0, k) * 9 + v(3, k) * 2.6; const g = Math.min(1, Math.max(0, v(1, k) / .075)); B[k] = g * g * (3 - 2 * g) * 1.1 }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, a = j * N + (i + N - 1) % N, b = j * N + (i + 1) % N, c = ((j + N - 1) % N) * N + i, d = ((j + 1) % N) * N + i, p = (x, q) => Math.max(0, Math.min(255, x * 127.5 + 127.5)); R[k * 4] = p(A[a] - A[b]); R[k * 4 + 1] = p(A[c] - A[d]); R[k * 4 + 2] = p(B[a] - B[b]); R[k * 4 + 3] = p(B[c] - B[d]) }
  { const n = new THREE.DataTexture(R, N, N, THREE.RGBAFormat); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.magFilter = THREE.LinearFilter; n.minFilter = THREE.LinearMipmapLinearFilter; n.generateMipmaps = true; n.needsUpdate = true; ruU.ruR.value = n }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t })();

// ruT tiempo · ruQ calidad · ruN fuerza de las sombras de nube · ruB bancos de niebla · ruH suelo mojado · ruL lluvia · ruS nieve · ruV lo que han avanzado las nubes
const RU_G = 'uniform sampler2D ruM,ruR,ruK;uniform float ruT,ruQ,ruN,ruB,ruH,ruL,ruS;uniform vec2 ruV;varying vec3 ruP;\nuniform sampler2D ocM;uniform vec3 ocK;uniform float ocA;uniform sampler2D plT;uniform mat4 plM;uniform float plK;float ocI=-1.,ocQ=1.,ocE=0.;float ocV(vec3 p){vec2 u=p.xz*ocK.x+.5;if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)return 1.;vec2 a=texture2D(ocM,u).rg;return mix(1.,mix(a.r,1.,clamp(p.y/(a.g*51.+.5),0.,1.)),ocK.y);}\n';
// deja en el alfa de la imagen qué parte del color es luz ambiente: es lo único que oscurece la oclusión de pantalla
const RU_FIN = '\n#ifdef USE_FOG\nif(ocA>.5&&ocI>=0.)gl_FragColor.a=clamp(ocI*(1.-fogFactor)/max(dot(gl_FragColor.rgb,vec3(.3,.6,.1)),1e-4),0.,1.);\nif(ocA>.5&&ocE>.05)gl_FragColor.a=-clamp(ocE*(1.-fogFactor)/max(dot(gl_FragColor.rgb,vec3(.3,.6,.1)),1e-4),0.,1.);\n#endif';
const RU_SOL = '\nif(ruN>.01){float ruS=1.-ruN*smoothstep(.46,.72,texture2D(ruM,ruP.xz*.0047+ruV).r);reflectedLight.directDiffuse*=ruS;reflectedLight.directSpecular*=ruS;}'; // sombras de nube que cruzan la ciudad
const RU_LUZ = ['#include <lights_fragment_end>', '#include <lights_fragment_end>' + RU_SOL];
const RU_NIE = ['#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(', 'if(ruB>.01)fogFactor=clamp(fogFactor*(1.+ruB*(texture2D(ruM,ruP.xz*.0083+ruV*4.+ruP.y*.006).r-.5)*.62),0.,1.);\ngl_FragColor.rgb = mix(') + RU_FIN]; // bancos de niebla
const RU_ONDA = k => ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec2 w=ruP.xz;vec2 o=texture2D(ruM,w*.21+ruT*vec2(.021,.013)).ra+texture2D(ruM,w*.33-ruT*vec2(.017,.024)).ar-1.;vec2 g=texture2D(ruM,w*.37+vec2(ruT*.09,-ruT*.07)).ra-.5;o=o*${k}+g*ruL*.035;normal=normalize(normal+(viewMatrix*vec4(o.x,0.,o.y,0.)).xyz);}`]; // agua que se riza

function ruidoso(m, id, cambios, local) { // añade el ruido a un material sin quitarle lo que ya tuviera; ruP es el punto en la ciudad o, con local, dentro del objeto
  const antes = m.onBeforeCompile; m.onBeforeCompile = s => { antes.call(m, s); Object.assign(s.uniforms, ruU); s.vertexShader = 'varying vec3 ruP;\n' + s.vertexShader.replace('#include <fog_vertex>', local ? '#include <fog_vertex>\nruP=position;' : '#include <fog_vertex>\n{vec4 q=vec4(position,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nruP=(modelMatrix*q).xyz;}'); let f = s.fragmentShader; for (const [a, b] of cambios) { if (!f.includes(a)) console.warn('ruido', id, a.slice(0, 60)); f = f.replace(a, () => b) } s.fragmentShader = RU_G + GI_G + f };
  m.customProgramCacheKey = () => 'ruido-' + id; m.needsUpdate = true; return m }

/* ---- suelo: manchas grandes, desgaste, grietas y zonas que se secan antes que otras ---- */
const RU_MAPA = '#include <map_fragment>', ruSuelo = {
  calzada: [[RU_MAPA, `vec4 ra=texture2D(ruM,ruP.xz*.0161),rb=texture2D(ruM,ruP.xz*.0737+.37);vec4 texelColor=texture2D(map,vUv);
vec2 ruX=mat2(.8,.6,-.6,.8)*vUv*.87+.31;float ruXk=ruQ>.5?smoothstep(.44,.56,rb.r*.75+ra.a*.25):0.;if(ruQ>.5)texelColor=mix(texelColor,texture2D(map,ruX),ruXk);
diffuseColor*=mapTexelToLinear(texelColor);float ruD=mix(.8,1.2,ra.r)*mix(.9,1.1,rb.r);ruD*=1.-.34*smoothstep(.66,.9,rb.b)*smoothstep(.4,.75,ra.a);
vec2 ruC=ruP.xz*.149+rb.ra*.035;float ruGm=0.;if(ruQ>.5){vec4 rc=texture2D(ruM,ruC);ruGm=smoothstep(.54,.74,ra.r*.5+rb.a*.5);float ruG=(1.-smoothstep(.0,.05,rc.g))*ruGm;ruD*=1.-.42*ruG;ocQ*=1.-.5*ruG;ruD*=.95+.1*rc.a;}
diffuseColor.rgb*=ruD;`]],
  acera: [[RU_MAPA, `#include <map_fragment>
vec4 ra=texture2D(ruM,ruP.xz*.0193),rb=texture2D(ruM,ruP.xz*.0871+.21);diffuseColor.rgb*=mix(.84,1.14,ra.r)*mix(.92,1.07,rb.r)*(1.-.26*smoothstep(.62,.86,rb.a)*smoothstep(.45,.8,ra.a));`]],
  cesped: [[RU_MAPA, `#include <map_fragment>
vec4 ra=texture2D(ruM,ruP.xz*.021),rb=texture2D(ruM,ruP.xz*.11+.4);diffuseColor.rgb*=mix(.72,1.2,rb.r)*mix(vec3(.86,1.,.8),vec3(1.3,1.1,.78),smoothstep(.42,.78,ra.r));`]],
  tejado: [[RU_MAPA, `#include <map_fragment>
vec4 ra=texture2D(ruM,ruP.xz*.031),rb=texture2D(ruM,ruP.xz*.17+.6);diffuseColor.rgb*=mix(.78,1.16,ra.r)*mix(vec3(1.),vec3(.62,.68,.5),smoothstep(.6,.85,rb.r*.6+ra.a*.4)*.55);`]] };
/* ---- fachadas: chorretones, humedad al pie y manchas distintas en cada muro ---- */
const RU_MURO = `{vec3 w=ruP;float x=dot(w.xz,vec2(-vRn.z,vRn.x))+vMu*53.;vec4 a=texture2D(ruM,vec2(x,w.y)*.037),b=texture2D(ruM,vec2(x*.23,w.y*.017+vMu*3.));float m=mix(.86,1.12,a.r)*(1.-.24*smoothstep(.58,.9,b.a)*(.4+.6*a.a));
m*=1.-.34*exp(-max(w.y,0.)*.75)*smoothstep(.25,.75,texture2D(ruM,vec2(x*.09,.37)).r*.7+a.a*.3);diffuseColor.rgb*=m;}`;

/* ---- humo y llamas ---- */
const RU_HUMO = `uniform sampler2D ruM;varying vec4 k;varying vec2 q;
void main(){vec2 u=gl_PointCoord-.5;float r=length(u)*2.,a;vec3 c=k.rgb;if(q.x>.5){a=1.-smoothstep(.7,1.,r);c*=1.-.35*(u.y+u.x);}else{if(r>1.)discard;vec2 o=q.x*vec2(17.3,31.7);
#ifdef FUEGO
vec4 w=texture2D(ruM,u*vec2(.46,.3)+o+vec2(0.,q.y*.42));vec4 z=texture2D(ruM,u*.62+o.yx+(w.ra-.5)*.16+vec2(0.,q.y*.75));float d=1.05-r*1.1+(z.b*.5+w.r*.5-.5)*1.5-q.y*.35;a=smoothstep(0.,.75,d)*(1.-smoothstep(.75,1.,r));
c*=mix(mix(vec3(.5,.13,.05),vec3(1.05,.5,.17),smoothstep(.08,.45,a)),vec3(1.25,1.1,.8),smoothstep(.5,.98,a));
#else
vec4 w=texture2D(ruM,u*.4+o+vec2(0.,q.y*.1));vec2 p=u*.52+o.yx+(w.ra-.5)*.13;vec4 z=texture2D(ruM,p);float s=z.b-texture2D(ruM,p+vec2(-.018,-.034)).b,d=1.08-r*1.12+(z.b*.62+w.r*.38-.5)*1.25-q.y*.3;a=smoothstep(.02,.72,d)*(1.-smoothstep(.8,1.,r));c*=clamp(.98+s*1.5-u.y*.45+(z.b-.5)*.35,.45,1.55);
#endif
}if(a*k.a<.01)discard;gl_FragColor=vec4(c,a*k.a);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;

/* ---- lo que cambia en cada imagen ---- */
function ruidoDraw(dt) {
  ruU.ruT.value = tAll % 1000; ruU.ruQ.value = CFG.q; const V = ruU.ruV.value, k = dt * .0022; V.x = (V.x + (.5 + windV.x * 3) * k) % 1; V.y = (V.y + (.35 + windV.z * 3) * k) % 1;
  ruU.ruN.value = SKYB && !SKYB.night ? .5 * clamp(1 - CW.o * 1.1, 0, 1) * (1 - CW.fog) : 0; ruU.ruB.value = CW.fog * (CFG.q ? 1 : 0); ruU.ruH.value = CW.wet * (1 - CW.snow); ruU.ruL.value = CW.rain; const n = SKYB && SKYB.night; ruU.ocK.value.y = n ? .15 : .4; ruU.ocK.value.z = n ? .6 : 1; reboteDraw(dt) }
