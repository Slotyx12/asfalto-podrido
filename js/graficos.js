// Motor gráfico: renderizador, cielo, luz, posproceso, texturas procedurales, partículas y calcas.
const T = THREE, $ = i => document.getElementById(i);
const { sin, cos, abs, min, max, hypot, PI, floor, exp, atan2 } = Math, clamp = (v, a, b) => min(b, max(a, v)), rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const wrapA = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a }, pick = a => a[floor(rnd(a.length))];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let seed = 77; const sr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const lin = h => new T.Color(h).convertSRGBToLinear();

const ren = new T.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
ren.shadowMap.type = T.PCFSoftShadowMap; ren.physicallyCorrectLights = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(65, 1, .3, 1500);
const hemi = new T.HemisphereLight(0xffffff, 0x807060, .5), sun = new T.DirectionalLight(0xffffff, 2); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 320 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
const beam = new T.SpotLight(0xfff0d0, 0, 70, .55, .6, 1.2); scene.add(hemi, sun, sun.target, beam, beam.target);

/* ---- cielo ---- */
const skyU = { up: { value: lin(0x3f7fc8) }, hor: { value: lin(0xd8e4ea) }, sunC: { value: lin(0xfff2d0) }, sunD: { value: new T.Vector3(-.5, .6, .6).normalize() }, cloud: { value: .5 }, night: { value: 0 }, flash: { value: 0 }, t: { value: 0 }, pk: { value: 0 }, ov: { value: 0 }, od: { value: 1 }, fk: { value: 0 }, p1: { value: null }, p2: { value: null }, a1: { value: new T.Vector3() }, a2: { value: new T.Vector3() }, g1: { value: new T.Vector3(1, 1, 1) }, ruM: ruU.ruM, ruV: ruU.ruV };
const skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 up,hor,sunC,sunD;uniform float cloud,night,flash,t,pk,ov,od,fk;uniform sampler2D p1,p2,ruM;uniform vec3 a1,a2,g1;uniform vec2 ruV;
vec3 foto(sampler2D s,vec3 a,vec3 v){float e=asin(clamp(v.y,0.,1.));e=e<a.z?e*a.y/a.z:a.y+(e-a.z)*(1.5708-a.y)/(1.5708-a.z);return pow(texture2D(s,vec2(a.x+(atan(v.x,v.z)-atan(sunD.x,sunD.z))/6.28318,clamp(e/1.5708,.002,.998))).rgb,vec3(2.2));}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float fb(vec2 p){vec2 w=texture2D(ruM,p*.11+ruV).ra-.5;p+=w*.55;return .48+(texture2D(ruM,p*.17+ruV).r-.5)*.5+(texture2D(ruM,p*.43+ruV*2.).r-.5)*.17+(texture2D(ruM,p*.71+ruV*3.).a-.5)*.08;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,up,pow(y,.55));float s=max(dot(v,sunD),0.);
if(pk>.5){vec3 f=foto(p2,a2,v)*1.5*od;if(ov>.02&&v.y>.03)f*=mix(1.,.45+1.15*fb(v.xz/(v.y+.16)*1.1),smoothstep(.03,.3,v.y));f=mix(foto(p1,a1,v)*g1,f,ov);f+=sunC*(pow(s,900.)*3.+pow(s,40.)*.08)*(1.-ov);c=mix(hor,mix(f,hor,fk),smoothstep(0.,.13,v.y));}else{
c+=sunC*(pow(s,900.)*mix(4.,3.2,night)+pow(s,12.)*mix(.12,.28,night));if(night>.5){c+=sunC*smoothstep(.9988,.9992,s)*1.4;vec2 q=v.xz/(v.y+.2)*90.;c+=vec3(step(.997,h(floor(q))))*.5*y;}
if(v.y>.02){vec2 p=v.xz/(v.y+.12)*1.5+t*.006;float f=fb(p),k=smoothstep(1.-cloud*.75,1.2-cloud*.45,f+.28)*smoothstep(.02,.22,v.y);vec3 cc=mix(hor*1.05,sunC*.95,.35+.5*fb(p+sunD.xz*.35));cc=mix(cc,hor*.55,smoothstep(.55,.9,f)*.5);c=mix(c,cc*(1.-night*.6)+flash*vec3(.7,.75,.9),k*.9);}}
c+=flash*.12;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}` });
const sky = new T.Mesh(new T.SphereGeometry(1200, 32, 20), skyMat); sky.renderOrder = -5; sky.frustumCulled = false; scene.add(sky);
const SKIES = {
  dia: { up: 0x2f6fc0, hor: 0xc9dce6, sun: 0xfff1d2, dir: [-.5, .75, .45], cl: .5, I: 2.5, amb: .55, fog: [160, 900], ex: 1 },
  tarde: { up: 0x4a6fae, hor: 0xf2c690, sun: 0xffcf8a, dir: [-.75, .42, .35], cl: .55, I: 2.7, amb: .5, fog: [130, 800], ex: 1.02 },
  niebla: { up: 0x9aa6ae, hor: 0xc3c7c6, sun: 0xf4ead8, dir: [-.4, .55, .5], cl: 1, I: 1.1, amb: .95, fog: [18, 230], ex: 1 },
  ocaso: { up: 0x2b3a72, hor: 0xf0875a, sun: 0xff9a58, dir: [-.62, .22, .62], cl: .62, I: 2.4, amb: .5, fog: [110, 800], ex: 1.08, lamps: .7 },
  amanecer: { up: 0x5a7fb8, hor: 0xf2b79c, sun: 0xffc084, dir: [.78, .22, .42], cl: .42, I: 2.2, amb: .5, fog: [80, 620], ex: 1.04, lamps: .3 },
  luna: { up: 0x060a1c, hor: 0x1a2740, sun: 0xa4bcec, dir: [-.45, .5, .62], cl: .4, I: 1, amb: .5, fog: [60, 480], ex: 1.5, lamps: 1, night: 1 },
  noche: { gore: 1, up: 0x05060d, hor: 0x2a1216, sun: 0xb04a3a, dir: [-.45, .5, .62], cl: .8, I: 1, amb: .5, fog: [45, 360], ex: 1.55, lamps: 1, night: 1 } };
const pmrem = new T.PMREMGenerator(ren); let envRT = null, SKY = SKIES.dia;
function setSky(id) { // hora de base; las nubes y demás las mezcla lookSky (clima.js)
  SKY = SKIES[id]; skyU.sunD.value.set(...SKY.dir).normalize(); const fh = setSkyFoto(id); SKY = SKYB = fh ? { ...SKY, hor: fh } : SKY; skyU.night.value = SKY.night || 0; scene.fog = new T.Fog(0, ...SKY.fog); if (finalPass) finalPass.uniforms.ex.value = SKY.ex; ren.toneMappingExposure = SKY.ex; lookSky(true);
}

/* ---- posproceso ---- */
let aoPass = null, comp = null, finalPass = null, fxaa = null, bloom = null;
const FINAL = dep => ({ defines: dep ? { DEP: 1 } : {}, uniforms: { tDiffuse: { value: null }, t: { value: 0 }, ex: { value: 1 }, night: { value: 0 }, hurt: { value: 0 }, speed: { value: 0 }, glare: { value: 0 }, sunP: { value: new T.Vector2() }, asp: { value: 1 }, ...dep ? { dep: { value: null }, dofT: { value: null }, dofK: { value: 0 }, dofP: { value: new T.Vector2() }, mb: { value: 0 }, f: { value: new T.Vector2() }, cw: { value: new T.Matrix4() }, pv: { value: new T.Matrix4() }, cP: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, cV: { value: Array.from({ length: 6 }, () => new T.Vector3()) } } : {} }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,ex,night,hurt,speed,glare,asp;uniform vec2 sunP;
// ACES completo (RRT y ODT, ajuste de Stephen Hill): las luces fuertes pierden color poco a poco, como en el cine, en vez de quemarse
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
#ifdef DEP
uniform sampler2D dofT;uniform float dofK,mb;uniform vec2 dofP;uniform vec2 f;uniform mat4 cw,pv;uniform vec4 cP[6];uniform vec3 cV[6];${OPT_Z()}
vec3 I(vec2 p){vec3 c=texture2D(tDiffuse,p).rgb;if(dofK>.5){vec4 d=texture2D(dofT,p);c=mix(c,d.rgb,smoothstep(.02,.4,d.a));}return c;}
#else
#define I(p) texture2D(tDiffuse,p).rgb
#endif
void main(){vec2 q=u-.5;float r=dot(q,q);vec3 c=I(u);
#ifdef DEP
if(dofK>.5&&mb<=0.){vec4 d=vec4(0.);for(int i=0;i<4;i++)d+=texture2D(dofT,u+dofP*vec2(i<2?1.:-1.,i==1||i==3?1.:-1.))*.25;c=mix(texture2D(tDiffuse,u).rgb,d.rgb,smoothstep(.02,.4,texture2D(dofT,u).a));}
#endif
#ifdef DEP
if(mb>0.){vec3 P=cw[3].xyz+(cw*vec4((u*2.-1.)*f,-1.,0.)).xyz*Z(u);for(int i=0;i<6;i++){vec3 e=P-cP[i].xyz;if(dot(e,e)<cP[i].w*cP[i].w&&e.y>-.55){P-=cV[i];break;}}
vec4 w=pv*vec4(P,1.);vec2 v=w.w>.1?(u-(w.xy/w.w*.5+.5))*mb:vec2(0.);float m=length(v);v*=min(1.,.045/max(m,1e-5));if(m>.0012){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;for(int i=0;i<7;i++)c+=I(clamp(u+v*((float(i)+.5+j)/7.-.5),.001,.999));c/=8.;}}
#else
if(speed>.01){for(int i=1;i<6;i++)c+=I(u-q*float(i)*.012*speed*smoothstep(.02,.3,r));c/=6.;}
#endif
if(glare>.01){vec2 e=(u-sunP)*vec2(asp,1.);float gd=dot(e,e);c+=vec3(1.,.74,.42)*glare*(exp(-gd*70.)*.5+exp(-gd*14.)*.09)*smoothstep(sunP.y-.2,sunP.y-.04,u.y);}
c=aces(c*ex*1.33);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,mix(1.12,.9,night));c=mix(c,c*c*(3.-2.*c),.35);
c*=1.-r*mix(.55,1.1,night);c=mix(c,vec3(.45,0.,0.)*(l+.25),hurt*smoothstep(.08,.45,r));c+=(fract(sin(dot(u*913.+t,vec2(12.9,78.2)))*43758.5)-.5)*mix(.018,.045,night);gl_FragColor=vec4(c,1.);}` });
// oclusión de pantalla: con la profundidad de la imagen oscurece rincones, bajos y pies de fachada, a dos escalas (medio metro y dos metros y medio), y solo en la parte de luz ambiente, que viene en el alfa. Se calcula a media resolución; con calidad automática es lo primero que se apaga
let AO = !matchMedia('(pointer:coarse)').matches; // en móvil, solo con calidad alta
class Contact extends T.Pass {
  constructor(N) {
    super(); this.needsSwap = false; const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', near = cam.near.toFixed(3), far = cam.far.toFixed(1); this.a = new T.WebGLRenderTarget(4, 4, o); this.b = new T.WebGLRenderTarget(4, 4, o);
    const dep = `uniform sampler2D dep;float Z(vec2 p){float d=texture2D(dep,p).x;return ${near}*${far}/(${far}-d*(${far}-${near}));}`;
    this.ao = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { dep: { value: null }, px: { value: new T.Vector2() }, f: { value: new T.Vector2() } }, vertexShader: vs, fragmentShader: `varying vec2 u;uniform vec2 px,f;${dep}
vec3 V(vec2 p){float z=Z(p);return vec3((p*2.-1.)*f*z,-z);}
void main(){vec3 P=V(u);float z=-P.z;if(z>90.){gl_FragColor=vec4(1.);return;}
vec3 l=P-V(u-vec2(px.x,0.)),r=V(u+vec2(px.x,0.))-P,d=P-V(u-vec2(0.,px.y)),t=V(u+vec2(0.,px.y))-P;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));
float rf=mix(.55,2.5,smoothstep(8.,30.,z)),j=mod(floor(gl_FragCoord.x)*4.+mod(floor(gl_FragCoord.y),4.)*5.,16.)/16.,a=j*6.2831,o=0.;
for(int i=0;i<${N};i++){bool fi=i-(i/2)*2==0;float R=fi?rf:2.5,s=min(R/(z*f.y*2.),.22),k=(float(i)+fract(j*9.888+.3))/${N}.,g=a+float(i)*2.39996;vec2 q=u+vec2(cos(g)*f.y/f.x,sin(g))*s*k;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)continue;vec3 v=V(q)-P;float m=dot(v,v);o+=R*.5*max(0.,dot(v,n)-.01*R-z*.0025)/(m+.02*R)*max(0.,1.-m/(R*R));}
gl_FragColor=vec4(vec3(mix(pow(clamp(1.-o*5./${N}.,.08,1.),1.35),1.,smoothstep(45.,90.,z))),1.);}` });
    this.bl = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { dep: { value: null }, src: { value: null }, col: { value: null }, k: { value: 0 }, dir: { value: new T.Vector2() } }, vertexShader: vs, fragmentShader: `varying vec2 u;uniform sampler2D src,col;uniform vec2 dir;uniform float k;${dep}
void main(){float z=Z(u),s=0.,w=0.;for(int i=-2;i<=2;i++){vec2 q=u+dir*float(i);float e=(i==2||i==-2?.5:1.)*max(0.,1.-abs(Z(q)-z)/(.25+z*.02));s+=texture2D(src,q).r*e;w+=e;}s/=max(w,1e-4);
if(k>0.)s=mix(1.,s,k*mix(clamp(texture2D(col,u).a,0.,1.),1.,1.-smoothstep(.35,.75,s)));gl_FragColor=vec4(vec3(s),1.);}` });
    this.mul = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, uniforms: { src: { value: null } }, vertexShader: vs, fragmentShader: 'varying vec2 u;uniform sampler2D src;void main(){gl_FragColor=vec4(texture2D(src,u).rrr,1.);}' }); this.q = new T.FullScreenQuad(null);
  }
  setSize(w, h) { w = max(1, w >> 1); h = max(1, h >> 1); this.a.setSize(w, h); this.b.setSize(w, h); this.w = w; this.h = h }
  dispose() { this.a.dispose(); this.b.dispose() }
  go(r, m, to) { this.q.material = m; r.setRenderTarget(to); this.q.render(r) }
  render(r, wb, rb) {
    const D = rb.depthTexture, t = Math.tan(cam.fov * PI / 360), ac = r.autoClear; r.autoClear = false; this.ao.uniforms.dep.value = this.bl.uniforms.dep.value = D; this.ao.uniforms.px.value.set(1 / this.w, 1 / this.h); this.ao.uniforms.f.value.set(t * cam.aspect, t); this.go(r, this.ao, this.a);
    const B = this.bl.uniforms; B.src.value = this.a.texture; B.k.value = 0; B.col.value = rb.texture; B.dir.value.set(1 / this.w, 0); this.go(r, this.bl, this.b); B.src.value = this.b.texture; B.k.value = 1 - .3 * CW.fog; /* segunda vuelta: pesa el resultado con la parte de luz ambiente */ B.dir.value.set(0, 1 / this.h); this.go(r, this.bl, this.a);
    this.mul.uniforms.src.value = this.a.texture; this.go(r, this.mul, rb); r.autoClear = ac
  }
}
function setQuality() {
  const q = CFG.q; ren.setPixelRatio(min(devicePixelRatio || 1, [.8, 1, 1.6][q]) * RS); ren.shadowMap.enabled = q > 0; ren.shadowMap.type = q > 1 ? T.PCFSoftShadowMap : T.PCFShadowMap; /* decide cuántas muestras toma sombras.js */ const sz = q > 1 ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null } }
  if (comp) { comp.renderTarget1.dispose(); comp.renderTarget2.dispose(); bloom.dispose(); if (aoPass) aoPass.dispose() } aoPass = null;
  if (q === 0) { comp = finalPass = fxaa = bloom = null; ren.toneMapping = T.ACESFilmicToneMapping; ren.outputEncoding = T.sRGBEncoding }
  else {
    ren.toneMapping = T.NoToneMapping; ren.outputEncoding = T.LinearEncoding;
    comp = new T.EffectComposer(ren, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }));
    comp.addPass(new T.RenderPass(scene, cam)); if ((q > 1 || AO) && ren.capabilities.isWebGL2) { for (const t of [comp.renderTarget1, comp.renderTarget2]) t.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); comp.addPass(aoPass = new Contact(q > 1 ? 14 : 9)) } else aoPass = null; lentes(q); bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .4, .6, .95); brilloEmisor(bloom); comp.addPass(bloom); if (enfoque) comp.addPass(enfoque);
    finalPass = new T.ShaderPass(FINAL(!!aoPass)); comp.addPass(finalPass); fxaa = new T.ShaderPass(T.FXAAShader); comp.addPass(fxaa); finalPass.uniforms.ex.value = SKY.ex;
  }
  ren.toneMappingExposure = SKY.ex; scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true }); fit();
}
function fit() {
  const w = innerWidth || 800, h = innerHeight || 600, p = ren.getPixelRatio(); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  if (comp) { comp.setPixelRatio(p); comp.setSize(w, h); fxaa.material.uniforms.resolution.value.set(1 / (w * p), 1 / (h * p)) } const s = $('sangre'); s.width = w / 2; s.height = h / 2;
}
addEventListener('resize', fit);
const render = () => { verCalle(); ruU.ocA.value = 0; reflejos(); reflejoSuelo(); movimiento(); ruU.ocA.value = aoPass ? 1 : 0; comp ? comp.render() : ren.render(scene, cam) };

/* ---- geometría ---- */
const M4 = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, s, s));
const box = (w, h, d, a = 1, b = 1, c = 1) => new T.BoxGeometry(w, h, d, a, b, c), cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n);
function merge(parts) { // une piezas [geometría, matriz, color] en una malla con color por vértice
  let n = 0; const L = parts.map(([g0, m, col]) => { const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); n += g.attributes.position.count; return [g, col] });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  for (const [g, col] of L) { const a = g.attributes, k = a.position.count, c = lin(col === undefined ? 0xffffff : col); P.set(a.position.array, o * 3); N.set(a.normal.array, o * 3); if (a.uv) U.set(a.uv.array, o * 2); if (a.color) C.set(a.color.array, o * 3); else for (let i = 0; i < k; i++) { C[(o + i) * 3] = c.r; C[(o + i) * 3 + 1] = c.g; C[(o + i) * 3 + 2] = c.b } o += k; g.dispose() }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); return g;
}
// superficie suave a partir de secciones [z, abajo, arriba, ancho]; cut limita la franja (para las rayas del capó)
function loft(st, { n = 24, sq = 5, sub = 3, cut = 0, up = 0, taper = 0 } = {}) {
  const S = []; for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < sub; k++) { const t = k / sub, a = st[max(0, i - 1)], b = st[i], c = st[i + 1], d = st[min(st.length - 1, i + 2)]; S.push(b.map((v, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))) } S.push(st[st.length - 1]);
  const P = [], I = [], m = n + 1, pw = v => Math.sign(v) * Math.pow(abs(v), 2 / sq);
  for (const [z, y0, y1, w] of S) for (let j = 0; j <= n; j++) { let x, y; if (cut) { x = (j / n * 2 - 1) * cut; const u = clamp(abs(x) / (w / 2), 0, .999); y = (y0 + y1) / 2 + (y1 - y0) / 2 * Math.pow(1 - Math.pow(u, sq), 1 / sq) + up } else { const a = j / n * 2 * PI + PI / 2, sy = pw(sin(a)); x = pw(cos(a)) * w / 2 * (1 - taper * max(0, (sy + 1) / 2)); y = (y0 + y1) / 2 + sy * (y1 - y0) / 2 } P.push(x, y, z) }
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; I.push(a, b, c, b, d, c) }
  if (!cut) for (const [i, f] of [[0, 1], [S.length - 1, 0]]) { const k = P.length / 3, s = S[i]; P.push(0, (s[1] + s[2]) / 2, s[0]); for (let j = 0; j < n; j++) f ? I.push(k, i * m + j + 1, i * m + j) : I.push(k, i * m + j, i * m + j + 1) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  if (!cut) { const N = g.attributes.normal; for (let i = 0; i < S.length; i++) { const a = i * m, b = a + n, v = new T.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z) } }
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return g;
}
const O = new T.Object3D(), HIDE = new T.Matrix4().makeScale(0, 0, 0);
const inst = (g, m, n, cast = false, par = scene) => { const o = new T.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = cast; o.receiveShadow = cast; for (let i = 0; i < n; i++) o.setMatrixAt(i, HIDE); par.add(o); return o };

/* ---- texturas procedurales ---- */
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] };
const tex = (c, srgb = true, rep = true) => { const t = new T.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = min(8, ren.capabilities.getMaxAnisotropy()); if (srgb) t.encoding = T.sRGBEncoding; return t };
function speckle(x, s, n, cols, a, r = [.5, 2]) { for (let i = 0; i < n; i++) { x.fillStyle = cols[floor(sr() * cols.length)]; x.globalAlpha = a * sr(); const q = r[0] + sr() * (r[1] - r[0]); x.fillRect(sr() * s, sr() * s, q, q) } x.globalAlpha = 1 }
function texAsphalt() {
  if (PH.asfalto) return tile('asfalto', 3, BIG ? 2048 : 1024, x => { // manchas anchas y alguna junta de alquitrán, para que no se note la repetición
    speckle(x, 1024, BIG ? 60000 : 30000, ['#1f1f21', '#b4b0aa', '#77757a', '#2c2c2f'], .5, [.4, 1.3]); for (let i = 0; i < 26; i++) { const X = sr() * 1024, Y = sr() * 1024, r = 60 + sr() * 200, dk = sr() < .55; for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) { const g = x.createRadialGradient(X + ox, Y + oy, 0, X + ox, Y + oy, r); g.addColorStop(0, dk ? 'rgba(24,23,26,.17)' : 'rgba(150,147,142,.1)'); g.addColorStop(1, dk ? 'rgba(24,23,26,0)' : 'rgba(150,145,138,0)'); x.fillStyle = g; x.fillRect(X + ox - r, Y + oy - r, 2 * r, 2 * r) } }
    for (let i = 0; i < 5; i++) { let X = 200 + sr() * 600, Y = 200 + sr() * 600, a = sr() * 6; x.strokeStyle = 'rgba(20,19,21,.5)'; x.lineWidth = .8 + sr() * .9; x.beginPath(); x.moveTo(X, Y); for (let k = 0; k < 34; k++) { a += (sr() - .5) * .9; X += cos(a) * 5; Y += sin(a) * 5; x.lineTo(X, Y) } x.stroke() } });
  const [c, x] = canvas(1024); x.fillStyle = '#4b4a4c'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 40; i++) { const X = sr() * 1024, Y = sr() * 1024, r = 60 + sr() * 200; for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) { const g = x.createRadialGradient(X + ox, Y + oy, 0, X + ox, Y + oy, r); g.addColorStop(0, sr() < .5 ? 'rgba(30,29,32,.25)' : 'rgba(110,106,102,.2)'); g.addColorStop(1, 'rgba(70,70,70,0)'); x.fillStyle = g; x.fillRect(X + ox - r, Y + oy - r, 2 * r, 2 * r) } }
  speckle(x, 1024, 42000, ['#1d1d1f', '#8a8783', '#6b696a', '#2a2a2c'], .6);
  for (let i = 0; i < 9; i++) { let X = sr() * 1024, Y = sr() * 1024, a = sr() * 6; x.strokeStyle = 'rgba(18,17,19,.75)'; x.lineWidth = 1.5 + sr() * 2; x.beginPath(); x.moveTo(X, Y); for (let k = 0; k < 30; k++) { a += (sr() - .5) * 1.1; X += cos(a) * 12; Y += sin(a) * 12; x.lineTo(X, Y) } x.stroke() }
  x.fillStyle = 'rgba(48,47,50,.3)'; x.fillRect(610, 180, 170, 90); return c;
}
function texWalk(panot) {
  if (!panot && PH.acera) return tile('acera', 3, 1024);
  const [c, x] = canvas(512); x.fillStyle = panot ? '#a9a397' : '#b3a797'; x.fillRect(0, 0, 512, 512); if (PH.revoco && PH.asfalto) { x.drawImage(PH.revoco, 0, 0, 512, 512); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#c2bcb0'; x.fillRect(0, 0, 512, 512); x.globalCompositeOperation = 'overlay'; x.globalAlpha = .55; x.drawImage(PH.asfalto, 0, 0, 512, 512); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over' } const n = panot ? 4 : 8, s = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = `rgba(${sr() < .5 ? '40,34,30' : '255,250,235'},${sr() * .1})`; x.fillRect(i * s, j * s, s, s); if (panot) { x.strokeStyle = 'rgba(60,54,48,.55)'; x.lineWidth = 5; const X = i * s + s / 2, Y = j * s + s / 2; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; x.beginPath(); x.arc(X + cos(a) * s * .19, Y + sin(a) * s * .19, s * .145, 0, 7); x.stroke() } x.beginPath(); x.arc(X, Y, s * .07, 0, 7); x.stroke() } x.strokeStyle = 'rgba(50,44,40,.6)'; x.lineWidth = 2.5; x.strokeRect(i * s, j * s, s, s) }
  speckle(x, 512, 9000, ['#5a5048', '#d8cfc0'], .3); return c;
}
function texGrass() { if (PH.cesped) return tile('cesped', 3, 1024, x => { x.globalCompositeOperation = 'multiply'; x.fillStyle = '#a3bd78'; x.fillRect(0, 0, 1024, 1024) }); const [c, x] = canvas(512); x.fillStyle = '#5d6f33'; x.fillRect(0, 0, 512, 512); speckle(x, 512, 26000, ['#3c5222', '#7f8f45', '#6f7f3a', '#8d8350', '#49602a'], .7, [1, 4]); return c }
function texRoof() { if (PH.teja) return tile('teja', 2, 1024); const [c, x] = canvas(512); x.fillStyle = '#a4583a'; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0), k = sr() * 30 - 15; g.addColorStop(0, '#5e2c1c'); g.addColorStop(.5, `rgb(${188 + k},${108 + k},${72 + k})`); g.addColorStop(1, '#6e3522'); x.fillStyle = g; x.fillRect(i * 32, j * 32, 32, 32); x.fillStyle = 'rgba(40,15,8,.45)'; x.fillRect(i * 32, j * 32, 32, 4) } return c }
const NAMES = ['FORN DE PA', 'BAR', 'FARMÀCIA', 'ESTANC', 'FERRETERIA', 'PERRUQUERIA', 'FRUITES', 'LLIBRERIA', 'CARNISSERIA', 'TALLER', 'CAFÈ', 'FLORS', 'SABATERIA', 'JOGUINES', 'QUEVIURES', 'ÒPTICA', 'PEIXATERIA', 'BICICLETES'];
// fachada de 4 × 4 vanos: devuelve color, rugosidad, relieve y luz. st: 0 balcones, 1 obra vista, 2 revoco con postigos, 3 Eixample, 4 planta baja
function facade(st) {
  const v2 = st > 7; if (v2) st -= 4; const alt = st === 5; if (alt) st = 4; // 8 y 9 son otras tiendas con el reparto de 4 y 5
  const K = BIG && PH.revoco ? 2 : 1, [c, x] = canvas(1024 * K), [rc, r] = canvas(512), [bc, b] = canvas(512 * K), [ec, e] = canvas(512); x.scale(K, K); r.scale(.5, .5); b.scale(.5 * K, .5 * K); e.scale(.5, .5);
  r.fillStyle = '#d8d8d8'; r.fillRect(0, 0, 1024, 1024); b.fillStyle = '#808080'; b.fillRect(0, 0, 1024, 1024); e.fillStyle = '#000'; e.fillRect(0, 0, 1024, 1024);
  x.fillStyle = st === 1 ? '#b57a5c' : '#efe9dd'; x.fillRect(0, 0, 1024, 1024); const R = (X, Y, w, h, col, bump, rough) => { x.fillStyle = col; x.fillRect(X, Y, w, h); if (bump !== undefined) { b.fillStyle = `rgb(${bump},${bump},${bump})`; b.fillRect(X, Y, w, h) } if (rough !== undefined) { r.fillStyle = `rgb(${rough},${rough},${rough})`; r.fillRect(X, Y, w, h) } };
  const wall = st === 1 ? PH.ladrillo : PH.revoco, streaks = (n, a) => { for (let i = 0; i < n; i++) { const X = sr() * 1024, g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, `rgba(70,55,40,${a})`); g.addColorStop(1, 'rgba(70,55,40,0)'); x.fillStyle = g; x.fillRect(X, 0, 6 + sr() * 24, 1024) } };
  if (wall) { const nx = st === 1 ? 6 : 4, ny = st === 4 ? 1 : st === 1 ? 6 : 4, w = 1024 / nx, h = 1024 / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { x.drawImage(wall, i * w, j * h, w, h); b.globalAlpha = .55; b.drawImage(wall, i * w, j * h, w, h); b.globalAlpha = 1; r.globalAlpha = .45; r.drawImage(wall, i * w, j * h, w, h); r.globalAlpha = 1 } streaks(22, st === 1 ? .1 : .13) }
  else if (st === 1) for (let j = 0; j < 64; j++) for (let i = -1; i < 26; i++) { const k = sr() * 34 - 17; R(i * 40 + (j % 2) * 20, j * 16, 38, 14, `rgb(${172 + k},${108 + k * .8},${80 + k * .7})`, 150) }
  else { speckle(x, 1024, 9000, ['#9c8f7a', '#fffaf0', '#c2b59e'], .28, [1, 5]); streaks(26, .16) }
  const glass = (X, Y, w, h, lit) => { const g = x.createLinearGradient(X, Y, X + w, Y + h); g.addColorStop(0, '#4b5a66'); g.addColorStop(.5, '#1c232b'); g.addColorStop(1, '#2d3841'); x.fillStyle = g; x.fillRect(X, Y, w, h); x.fillStyle = 'rgba(230,225,210,.32)'; x.fillRect(X, Y, w * .28, h); { const q = r.createLinearGradient(X, Y, X, Y + h); q.addColorStop(0, '#2c2c2c'); q.addColorStop(.15, '#161616'); q.addColorStop(.75, '#1c1c1c'); q.addColorStop(1, '#444444'); r.fillStyle = q; r.fillRect(X, Y, w, h) } b.fillStyle = '#383838'; b.fillRect(X, Y, w, h); if (lit) { e.fillStyle = pick(['#ffb860', '#ffd090', '#ffc070', '#b8d0ff']); e.globalAlpha = .55 + sr() * .45; e.fillRect(X, Y, w, h); e.fillStyle = 'rgba(0,0,0,.5)'; e.fillRect(X, Y, w * .3, h); e.globalAlpha = 1 } };
  if (st === 4) { const D = v2 ? ['#20303a', '#8a3a5a', '#3a3a3c', '#a8641c'] : ['#7c2f28', '#2f5a4b', '#33506e', '#6b4a2c'];
    for (let i = 0; i < 4; i++) { const X = i * 256; for (let j = 0; j < 8; j++) R(X, j * 128, 256, 5, '#a89c88', 60); R(X, 860, 256, 164, '#8d8272', 170);
      if (i === (alt ? 2 : 1)) { R(X + 60, 210, 136, 814, '#d0c5b0', 190); R(X + 76, 230, 104, 794, '#4b2e1c', 90, 120); for (let j = 0; j < 4; j++) R(X + 90, 420 + j * 145, 76, 118, '#5e3b25', 120); glass(X + 84, 250, 88, 130, true) }
      else if (i === (alt ? 0 : 3)) { R(X + 18, 190, 220, 834, '#8f959a', 90, 110); for (let j = 0; j < 28; j++) R(X + 18, 190 + j * 30, 220, 5, '#5d6266', 40); }
      else { R(X + 12, 250, 232, 700, '#2b2624', 100, 90); glass(X + 22, 330, 100, 600, true); glass(X + 134, 330, 100, 600, true); R(X + 8, 180, 240, 92, pick(D), 200, 150); x.fillStyle = '#f4ead2'; x.font = 'bold 44px Arial'; x.textAlign = 'center'; sr(); x.fillText(NAMES[(v2 ? 10 : 0) + (alt ? 4 : 0) + i], X + 128, 242, 220); e.fillStyle = 'rgba(255,220,160,.5)'; e.fillRect(X + 8, 180, 240, 92); for (let k = 0; k < 8; k++) R(X + 6 + k * 30.5, 280, 30.5, 58, k % 2 ? '#e8e0d0' : D[(i + 1) % 4], 210) } } }
  else for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = i * 256, Y = j * 256, lit = sr() < .4, k = sr();
    if (st === 0) { R(X + 66, Y + 36, 124, 208, '#d9cfbd', 190); glass(X + 78, Y + 48, 100, 190, lit); R(X + 125, Y + 48, 6, 190, '#e9e2d4', 74); if (k < .55) { const g = k < .28 ? '#3f5e46' : '#6a4a33'; for (const q of [42, 180]) { R(X + q, Y + 48, 34, 190, g, 210, 170); for (let s = 0; s < 18; s++) R(X + q + 4, Y + 54 + s * 10, 26, 3, '#0000004a', 120) } } R(X + 34, Y + 238, 188, 14, '#b3a78f', 230); x.fillStyle = '#25211f'; for (let q = 0; q < 17; q++) x.fillRect(X + 38 + q * 11, Y + 158, 3, 80); x.fillRect(X + 36, Y + 154, 184, 6) }
    else if (st === 1) { R(X + 36, Y + 62, 184, 134, '#d8d6d0', 90); glass(X + 44, Y + 70, 168, 118, lit); R(X + 125, Y + 70, 7, 118, '#d8d6d0', 74); if (k < .6) { const h = 24 + k * 110; R(X + 44, Y + 70, 168, h, '#cfc8b8', 170, 190); for (let s = 0; s < h / 9; s++) R(X + 44, Y + 70 + s * 9, 168, 2, '#8f887a', 110) } R(X + 30, Y + 196, 196, 12, '#cabfae', 220); if (k > .82) R(X + 150, Y + 212, 66, 34, '#dedcd6', 240) }
    else if (st === 6) { R(X, Y, 256, 5, '#b9bcbc', 70); R(X, Y, 5, 256, '#b9bcbc', 70); R(X + 20, Y + 54, 216, 148, '#3a3d40', 100, 80); glass(X + 28, Y + 62, 200, 132, lit); for (const q of [92, 160]) R(X + q, Y + 62, 6, 132, '#3a3d40', 74); if (k < .5) R(X + 28, Y + 62, 64, 30 + k * 200, '#d8d4ca', 160, 190); R(X + 12, Y + 204, 232, 46, k < .5 ? '#c98a5a' : '#cfd3d2', 200, 150) }
    else if (st === 7) { const ar = (q, x0, y0, w, h, c, bm) => { x.fillStyle = c; x.beginPath(); x.moveTo(x0, y0 + h); x.lineTo(x0, y0 + w / 2); x.arc(x0 + w / 2, y0 + w / 2, w / 2, PI, 0); x.lineTo(x0 + w, y0 + h); x.fill(); b.fillStyle = `rgb(${bm},${bm},${bm})`; b.beginPath(); b.moveTo(x0, y0 + h); b.lineTo(x0, y0 + w / 2); b.arc(x0 + w / 2, y0 + w / 2, w / 2, PI, 0); b.lineTo(x0 + w, y0 + h); b.fill() }; ar(0, X + 66, Y + 24, 124, 190, '#e6d8ba', 200); glass(X + 80, Y + 40, 96, 170, lit); for (const s of [0, 1]) { x.fillStyle = '#e6d8ba'; b.fillStyle = 'rgb(200,200,200)'; for (const u of [x, b]) { u.beginPath(); u.moveTo(X + (s ? 176 : 80), Y + 40); u.lineTo(X + (s ? 176 : 80), Y + 88); u.arc(X + 128, Y + 88, 48, s ? 0 : PI, s ? -PI / 2 : PI * 1.5, !!s); u.closePath(); u.fill() } } e.fillStyle = '#000'; e.fillRect(X + 78, Y + 38, 14, 22); e.fillRect(X + 164, Y + 38, 14, 22); R(X + 125, Y + 40, 6, 170, '#4a6a5a', 74); R(X + 80, Y + 86, 96, 5, '#4a6a5a', 74); R(X + 58, Y + 212, 140, 14, '#cbb990', 235); for (let q = 0; q < 4; q++) R(X + (q % 2 ? 0 : 6), Y + q * 64, 30, 60, '#dccfae', 170) }
    else if (st === 2) { R(X + 72, Y + 52, 112, 160, '#fbf5e8', 190); glass(X + 82, Y + 62, 92, 146, lit); R(X + 125, Y + 62, 6, 146, '#7b5a3c', 74); R(X + 82, Y + 130, 92, 5, '#7b5a3c', 74); const g = k < .5 ? '#7b4a2c' : '#4c6a58'; for (const q of [26, 184]) { R(X + q, Y + 56, 46, 156, g, 215, 180); for (let s = 0; s < 14; s++) R(X + q + 6, Y + 64 + s * 10.4, 34, 3, '#00000050', 130) } R(X + 64, Y + 210, 128, 11, '#c9bda6', 230) }
    else { R(X, Y + 244, 256, 12, '#cdbf9f', 225); R(X + 58, Y + 22, 140, 222, '#ddd0b2', 205); R(X + 50, Y + 12, 156, 20, '#c9b98f', 240); glass(X + 76, Y + 44, 104, 198, lit); R(X + 125, Y + 44, 6, 198, '#5a4633', 74); R(X + 76, Y + 96, 104, 5, '#5a4633', 74); for (let q = 0; q < 4; q++) { x.strokeStyle = 'rgba(150,120,80,.4)'; x.lineWidth = 3; x.beginPath(); x.arc(X + 28, Y + 50 + q * 52, 15, 0, 5); x.stroke(); x.beginPath(); x.arc(X + 228, Y + 50 + q * 52, 15, 2, 7); x.stroke() } R(X + 38, Y + 236, 180, 14, '#b8a684', 240); x.strokeStyle = '#1e1b1a'; x.lineWidth = 3; for (let q = 0; q < 12; q++) { x.beginPath(); x.moveTo(X + 44 + q * 15, Y + 236); x.quadraticCurveTo(X + 34 + q * 15, Y + 200, X + 44 + q * 15, Y + 162); x.stroke() } x.fillStyle = '#1e1b1a'; x.fillRect(X + 38, Y + 158, 180, 6) } }
  huecosFachada(rc, bc); return { map: tex(c), roughnessMap: tex(rc, false), bumpMap: ren.capabilities.isWebGL2 ? normalDe(bc, 1.5 * K, st === 4 ? 3 * K : 1.5 * K) : tex(bc, false), emissiveMap: tex(ec) };
}
let FAC = null; // se crean una sola vez
function facades() { if (FAC) return FAC; seed = 4242; FAC = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => relieve(new T.MeshStandardMaterial({ ...facade(s), vertexColors: true, bumpScale: .06, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0 }), s === 4 || s === 5 || s > 7 ? 1 / 4.2 : 1 / 14)); return FAC }

/* ---- partículas ---- */
class Particles {
  constructor(n, add) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ t: 0 })); const g = this.g = new T.BufferGeometry(); g.setAttribute('position', this.P = new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('c', this.C = new T.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('s', this.S = new T.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { h: { value: 600 }, ruM: ruU.ruM }, defines: add ? { FUEGO: 1 } : {}, vertexShader: 'attribute vec4 c;attribute vec3 s;varying vec4 k;varying vec2 q;uniform float h;void main(){k=c;q=s.yz;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(300.,s.x*h/-m.z);gl_Position=projectionMatrix*m;}',
      fragmentShader: RU_HUMO });
    this.o = new T.Points(g, m); this.o.frustumCulled = false; this.o.renderOrder = add ? 6 : 5; scene.add(this.o);
  }
  add(o) { this.p[this.i] = o; o.l = o.t; this.i = (this.i + 1) % this.n }
  clear() { this.p.forEach(p => p.t = 0) }
  step(dt) {
    const P = this.P.array, C = this.C.array, S = this.S.array; this.o.material.uniforms.h.value = innerHeight * ren.getPixelRatio() * .9;
    for (let i = 0; i < this.n; i++) { const p = this.p[i]; if (p.t <= 0) { S[i * 3] = 0; C[i * 4 + 3] = 0; continue } p.t -= dt; p.vy -= p.g * dt; const d = exp(-(p.drag || 0) * dt); p.vx *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g > 0 && p.y < .16) { p.y = .16; if (p.land) { p.land(p); p.t = 0 } p.vx *= .4; p.vz *= .4; p.vy *= -.2 }
      const k = clamp(1 - p.t / p.l, 0, 1); P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; C[i * 4] = p.c.r; C[i * 4 + 1] = p.c.g; C[i * 4 + 2] = p.c.b; C[i * 4 + 3] = p.a * (p.hard ? min(1, (1 - k) * 4) : (1 - k) * min(1, k * 8 + .2)); S[i * 3] = p.s * (1 + (p.grow || 0) * k); S[i * 3 + 2] = k; S[i * 3 + 1] = p.hard ? 1 : p.q || (p.q = Math.random() * .48) }
    this.P.needsUpdate = this.C.needsUpdate = this.S.needsUpdate = true;
  }
}
const soft = new Particles(900, false), glow = new Particles(500, true);
const COL = { smoke: lin(0x55504e), dark: lin(0x151314), dust: lin(0xa89a84), tyre: lin(0xcfcac4), fire: lin(0xff7a1c).multiplyScalar(3), spark: lin(0xffc060).multiplyScalar(5), goo: lin(0x5f8a14), goo2: lin(0x88b52a), blood: lin(0x7c0404), blood2: lin(0x4c0202), glass: lin(0xb8d0d8), water: lin(0xb8d4e0) };
function smoke(x, y, z, n, c, o = {}) { const { v = 1.5, up = 2, s = 1.2, life = 1.2, a = .5, grow = 2.5, vx = 0, vz = 0 } = o; for (let i = 0; i < n; i++) soft.add({ x: x + rnd(-.3, .3), y, z: z + rnd(-.3, .3), vx: vx + rnd(-v, v), vy: rnd(.4, 1) * up, vz: vz + rnd(-v, v), s: s * rnd(.6, 1.3), t: life * rnd(.7, 1.3), g: 0, grow, a, c, drag: 1.2 }) }
function sparks(x, y, z, n, vx = 0, vz = 0, v = 8) { for (let i = 0; i < n; i++) glow.add({ x, y, z, vx: vx * .4 + rnd(-v, v), vy: rnd(1, 7), vz: vz * .4 + rnd(-v, v), s: rnd(.08, .2), t: rnd(.25, .7), g: 16, a: 1, c: COL.spark, hard: true }) }
function fire(x, y, z, n, o = {}) { const { v = 3, up = 5, s = 2 } = o; for (let i = 0; i < n; i++) glow.add({ x: x + rnd(-.5, .5), y, z: z + rnd(-.5, .5), vx: rnd(-v, v), vy: rnd(.3, 1) * up, vz: rnd(-v, v), s: s * rnd(.5, 1.3), t: rnd(.3, .9), g: 0, a: .8, c: COL.fire, grow: .8, drag: 2 }) }
function drops(x, y, z, n, cs, o = {}) { const { v = 5, up = 6, vx = 0, vz = 0, s = .16, land } = o; for (let i = 0; i < n; i++) soft.add({ x: x + rnd(-.2, .2), y: y + rnd(-.3, .3), z: z + rnd(-.2, .2), vx: vx + rnd(-v, v), vy: rnd(.1, 1) * up, vz: vz + rnd(-v, v), s: s * rnd(.5, 1.7), t: rnd(.6, 1.3), g: 17, a: .95, c: pick(cs), hard: true, land: land && i % 4 === 0 ? land : null }) }

/* ---- calcas del suelo ---- */
function texSplat() { const [c, x] = canvas(512); for (let q = 0; q < 4; q++) { const X = (q % 2) * 256 + 128, Y = floor(q / 2) * 256 + 128; x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * PI, r = 46 + 18 * sin(a * 3 + q * 2) + 10 * sin(a * 7 + q) + (sr() - .5) * 8; x.lineTo(X + cos(a) * r, Y + sin(a) * r) } x.fill(); for (let i = 0; i < 34; i++) { const a = sr() * 6.3, d = 50 + sr() * 66, r = 1.5 + sr() * 8 * (1 - d / 130); x.beginPath(); x.ellipse(X + cos(a) * d, Y + sin(a) * d, r * 2, r, a, 0, 7); x.fill() } } return tex(c, false, false) }
const SPL = texSplat(), plane = q => { const g = new T.PlaneGeometry(2.6, 2.6).rotateX(-PI / 2), u = g.attributes.uv; for (let i = 0; i < 4; i++)u.setXY(i, u.getX(i) * .5 + (q % 2) * .5, u.getY(i) * .5 + floor(q / 2) * .5); return g };
const NS = 90, splM = new T.MeshStandardMaterial({ alphaMap: SPL, transparent: true, depthWrite: false, roughness: .22, envMapIntensity: .22, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
const splats = [0, 1, 2, 3].map(q => { const m = inst(plane(q), splM, NS); m.receiveShadow = true; m.renderOrder = 2; m.i = 0; m.d = []; return m });
function splat(x, z, s, grow = 1) { const m = pick(splats), d = { x, z, r: rnd(6), s, k: grow > 1 ? .35 : 1, to: 1, y: ground(x, z) + .03 }; m.d[m.i] = d; putSplat(m, m.i, d); m.i = (m.i + 1) % NS }
function putSplat(m, i, d) { O.position.set(d.x, d.y, d.z); O.rotation.set(0, d.r, 0); O.scale.setScalar(d.s * d.k); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true }
const growSplats = dt => { for (const m of splats) m.d.forEach((d, i) => { if (d && d.k < d.to) { d.k = min(d.to, d.k + dt * .35); putSplat(m, i, d) } }) };
const flatMat = (c, o) => ruidoso(new T.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'marca', [[RU_MAPA, '#include <map_fragment>\ndiffuseColor.a*=smoothstep(.2,.62,texture2D(ruM,ruP.xz*.57).a*.6+texture2D(ruM,ruP.xz*.13).r*.4);']]);
const NT = 2400, skidM = inst(new T.PlaneGeometry(.3, 1).rotateX(-PI / 2), flatMat(0x0c0b0c, .5), NT), trackM = inst(new T.PlaneGeometry(.3, 1).rotateX(-PI / 2), flatMat(0x4a0202, .7), NT); skidM.i = trackM.i = 0; skidM.renderOrder = trackM.renderOrder = 1;
function tread(m, x, z, a, l) { O.position.set(x, ground(x, z) + .025, z); O.rotation.set(0, a, 0); O.scale.set(1, 1, l); O.updateMatrix(); m.setMatrixAt(m.i, O.matrix); m.i = (m.i + 1) % NT; m.instanceMatrix.needsUpdate = true }
function clearFx() { soft.clear(); glow.clear(); for (const m of [...splats, skidM, trackM]) { for (let i = 0; i < m.count; i++)m.setMatrixAt(i, HIDE); m.instanceMatrix.needsUpdate = true; m.i = 0; if (m.d) m.d = [] } const s = $('sangre'); s.getContext('2d').clearRect(0, 0, s.width, s.height) }
