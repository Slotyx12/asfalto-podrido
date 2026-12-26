// Sombras suaves del sol: nítidas donde el objeto toca el suelo y más difusas cuanto más lejos está lo que las proyecta.
// Primero se busca qué tapa el sol y a qué distancia; de ahí sale el ancho de la penumbra, y con ese ancho se promedia.
const SOL_M = 140, SOL_Z = 310; // metros que abarca el mapa de sombras a lo ancho y en profundidad (ver sun.shadow.camera)
if (ren.capabilities.isWebGL2) {
  const c = T.ShaderChunk.shadowmap_pars_fragment, i = c.indexOf('float getShadow('), j = c.indexOf('vec2 cubeToUV('); if (i < 0 || j < 0) console.warn('sombras: no encuentro el cálculo de three.js'); else
    T.ShaderChunk.shadowmap_pars_fragment = c.slice(0, i) + `
#ifdef SHADOWMAP_TYPE_PCF_SOFT
#define SOM_B 12
#define SOM_P 20
#else
#define SOM_B 8
#define SOM_P 11
#endif
// shadowRadius: metros de penumbra por cada metro que separa al objeto de su sombra
float getShadow(sampler2D m,vec2 tam,float sesgo,float shadowRadius,vec4 q){
vec3 p=q.xyz/q.w,dx=dFdx(p),dy=dFdy(p);vec2 e=abs(p.xy-.5);float bd=max(e.x,e.y);if(bd>=.5||p.z>1.)return 1.;
float dt=dx.x*dy.y-dx.y*dy.x;vec2 g=abs(dt)>1e-14?clamp(vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/dt,-2.6,2.6):vec2(0.),tx=1./tam; // inclinación de la superficie vista desde el sol
float z=p.z+sesgo-dot(abs(g),tx)*.5,K=shadowRadius*${(SOL_Z / SOL_M).toFixed(5)},R=${(1.3 / SOL_M).toFixed(6)},mn=1.5*tx.x,a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.,n=0.;
for(int i=0;i<SOM_B;i++){float k=(float(i)+.5)/float(SOM_B),r=R*k*k,h=a+float(i)*2.39996;vec2 o=r*vec2(cos(h),sin(h));float d=z+dot(o,g)-unpackRGBAToDepth(texture2D(m,p.xy+o));if(d>0.&&K*d+mn>=r){s+=d;n+=1.;}}
if(n<.5)return 1.;float fin=smoothstep(.42,.5,bd);if(n>float(SOM_B)-.5)return fin;
float pen=min(K*s/n,R),w=smoothstep(1.2*tx.x,2.6*tx.x,pen),A=0.,B=0.;
if(w<1.){vec2 f=fract(p.xy*tam+.5);for(int i=-1;i<3;i++)for(int j=-1;j<3;j++){vec2 v=vec2(float(i),float(j)),o=(v-f)*tx,c=mix(vec2(1.),mix(1.-f,f,step(1.5,v)),step(.75,abs(v-.5)));A+=c.x*c.y*step(z+dot(o,g),unpackRGBAToDepth(texture2D(m,p.xy+o)));}A/=9.;}
if(w>0.){for(int i=0;i<SOM_P;i++){float r=pen*sqrt((float(i)+.5)/float(SOM_P)),h=a+float(i)*2.39996;vec2 o=r*vec2(cos(h),sin(h));B+=step(z+dot(o,g),unpackRGBAToDepth(texture2D(m,p.xy+o)));}B/=float(SOM_P);}
return mix(mix(A,B,w),1.,fin);}
` + c.slice(j);
  sun.shadow.bias = -.0002;
}
const solX = new T.Vector3(), solY = new T.Vector3();
function sigueSol(x, z) { // el mapa acompaña al punto dado a saltos de un píxel exacto, para que los bordes no tiemblen al avanzar
  const v = skyU.sunD.value, t = SOL_M / sun.shadow.mapSize.x, p = sun.target.position.set(x, 0, z); solX.set(v.z, 0, -v.x).normalize(); solY.crossVectors(v, solX); const a = p.dot(solX), b = p.dot(solY);
  p.addScaledVector(solX, Math.round(a / t) * t - a).addScaledVector(solY, Math.round(b / t) * t - b); sun.position.copy(p).addScaledVector(v, 150);
  sun.shadow.radius = .032 + .05 * CW.o + .03 * CW.fog } // con nubes, el sol es una mancha más grande y las sombras se deshacen antes
