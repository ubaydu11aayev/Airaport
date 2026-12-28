import * as THREE from 'three'

const v = (...a) => new THREE.Vector3(...a)
export const TIMES = {
  day: { sun: v(-0.62, 0.55, -0.5), zen: v(0.03, 0.155, 0.40), hor: v(0.50, 0.70, 0.86), low: v(0.10, 0.25, 0.38), haze: v(0.66, 0.79, 0.88), sunCol: v(1, 0.9, 0.74), lit: v(1, 0.985, 0.955), shade: v(0.40, 0.53, 0.68), light: '#fff1de', power: 3.5, env: 0.62, hemi: 0.3, win: 0, star: 0, exp: 0.98, lamp: 0.22 },
  dusk: { sun: v(-0.80, 0.13, -0.55), zen: v(0.035, 0.075, 0.23), hor: v(0.95, 0.42, 0.17), low: v(0.10, 0.09, 0.17), haze: v(0.78, 0.40, 0.27), sunCol: v(1, 0.55, 0.2), lit: v(1, 0.60, 0.38), shade: v(0.17, 0.15, 0.29), light: '#ffad6b', power: 3.6, env: 0.95, hemi: 0.22, win: 1.1, star: 0, exp: 1.05, lamp: 0.8 },
  night: { sun: v(-0.55, 0.6, -0.45), zen: v(0.0035, 0.007, 0.02), hor: v(0.018, 0.034, 0.075), low: v(0.004, 0.008, 0.018), haze: v(0.022, 0.038, 0.078), sunCol: v(0.5, 0.6, 0.8), lit: v(0.075, 0.105, 0.19), shade: v(0.012, 0.02, 0.045), light: '#a9c1ff', power: 0.6, env: 0.6, hemi: 0.2, win: 2.1, star: 1, exp: 1.25, lamp: 1.2 },
}
for (const k in TIMES) TIMES[k].sun.normalize()

// Takrorlanuvchi bulut xaritasi: Perlin va Worley aralashmasi, bir marta hisoblanadi
function bake(renderer, size) {
  const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false })
  rt.texture.anisotropy = 8
  const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 u;
    vec2 h2(vec2 p,float P){p=mod(p,P);vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
    float gn(vec2 p,float P){vec2 i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.);
      #define G(o) dot(normalize(h2(i+o,P)*2.-1.+1e-4),f-o)
      return mix(mix(G(vec2(0,0)),G(vec2(1,0)),w.x),mix(G(vec2(0,1)),G(vec2(1,1)),w.x),w.y);}
    float wo(vec2 p,float P){vec2 i=floor(p),f=fract(p);float d=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),r=o+h2(i+o,P)-f;d=min(d,dot(r,r));}return 1.-sqrt(d);}
    void main(){float p=0.,a=.62,P=5.;for(int i=0;i<7;i++){p+=a*gn(u*P+float(i)*3.,P);a*=.52;P*=2.;}
      float w=wo(u*9.,9.)*.52+wo(u*20.,20.)*.28+wo(u*44.,44.)*.14+wo(u*96.,96.)*.06;
      float h=clamp(.5+p*.72,0.,1.);h=h*.62+w*.45-.04;gl_FragColor=vec4(h,w,p*.5+.5,1.);}` })
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q)
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null); renderer.toneMapping = tm
  q.geometry.dispose(); m.dispose(); return rt
}

export function buildSky(renderer, low) {
  const U = { sun: { value: v(0, 1, 0) }, zen: { value: v() }, hor: { value: v() }, low: { value: v() }, haze: { value: v() }, sunCol: { value: v() }, lit: { value: v() }, shade: { value: v() }, star: { value: 0 }, t: { value: 0 } }
  const group = new THREE.Group(), rt = bake(renderer, low ? 1024 : 2048)
  const domeMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 sun,zen,hor,low,haze,sunCol;uniform float star;
      float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      void main(){vec3 n=normalize(d);float h=n.y,s=max(dot(n,sun),0.);
      vec3 c=mix(hor,zen,pow(clamp(h,0.,1.),.42));c=mix(c,haze,exp(-abs(h)*16.)*.75);c=mix(c,low,smoothstep(-.015,-.22,h));
      float up=smoothstep(-.05,.02,h);c+=sunCol*up*(smoothstep(.99965,.99985,s)*12.+pow(s,700.)*2.2+pow(s,60.)*.32+pow(s,7.)*.16);
      vec3 g=n*210.,id=floor(g);float r=hs(id);c+=star*up*step(.991,r)*smoothstep(.42,.0,length(fract(g)-.5))*(.5+1.2*fract(r*911.));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4200, 48, 32), domeMat); dome.renderOrder = -40; dome.frustumCulled = false; group.add(dome)
  // Haqiqiy balandlikdagi bulut qatlamlari (metr): namuna koordinatasi yerga bog'langan
  const S = 52000, Cu = { o1: { value: new THREE.Vector2() }, o5: { value: new THREE.Vector2() }, oc: { value: new THREE.Vector2() }, co: { value: v(S, 0.69, 0) }, sunL: { value: v(0, 1, 0) }, cover: { value: 1 } }
  const N = low ? 6 : 10, geo = new THREE.RingGeometry(0, 1, 56, 14).rotateX(-Math.PI / 2), clouds = new THREE.Group()
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1)
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, ...Cu, map: { value: rt.texture }, f: { value: f } },
      vertexShader: 'varying vec3 l,w;void main(){vec4 p=modelMatrix*vec4(position,1.);l=position*190000.;p.y-=dot(l.xz,l.xz)/12742000.;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `precision highp float;varying vec3 l,w;uniform sampler2D map;uniform vec3 sun,sunL,lit,shade,haze,sunCol,co;uniform vec2 o1,o5,oc;uniform float f,cover;
        float H(vec2 q){return texture2D(map,q+o1).r*.74+texture2D(map,q*5.3+o5).g*.26;}
        void main(){vec2 q=l.xz/co.x;float r=length(l.xz);
        float cov=(texture2D(map,q*.31+oc).b-.5)*1.5;float h=H(q)+cov;float th=co.y-cover*.14+f*.2;float a=smoothstep(th,th+.085,h);
        if(a<.01||r>186000.)discard;
        float d=h-(H(q+normalize(sunL.xz)*.007)+cov);
        float k=clamp(.26+f*.44+d*4.2+(h-th)*.4,0.,1.);vec3 c=mix(shade,lit,k);
        vec3 V=normalize(w-cameraPosition);c+=sunCol*pow(max(dot(V,sun),0.),6.)*(1.-a*.55)*.35;
        float fog=1.-exp(-pow(r/120000.,1.7));c=mix(c,haze,fog);gl_FragColor=vec4(c,a*mix(.5,.92,f)*(1.-smoothstep(130000.,186000.,r)));
        #include <colorspace_fragment>
        }` })
    const p = new THREE.Mesh(geo, m); p.scale.set(190000, 1, 190000); p.userData.f = f; p.renderOrder = -19 + i; p.frustumCulled = false; clouds.add(p)
  }
  const setAlt = (alt, low) => { const base = low ? 1900 : Math.max(-alt + 1900, -7600); clouds.children.forEach((m) => (m.position.y = base + m.userData.f * Math.min(1500, alt * 0.16))); return base }
  const fr = (x) => x - Math.floor(x)
  const moveClouds = (x, y, heading) => { Cu.o1.value.set(fr(x / S), fr(y / S)); Cu.o5.value.set(fr((x / S) * 5.3), fr((y / S) * 5.3)); Cu.oc.value.set(fr((x / S) * 0.31), fr((y / S) * 0.31)); Cu.sunL.value.copy(U.sun.value).applyAxisAngle(new THREE.Vector3(0, 1, 0), -heading) }
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(new THREE.Mesh(dome.geometry, domeMat)); let env = null
  function set(T) {
    for (const k of ['sun', 'zen', 'hor', 'low', 'haze', 'sunCol', 'lit', 'shade']) U[k].value.copy(T[k])
    U.star.value = 0; U.low.value.copy(T.shade).lerp(T.lit, 0.5)
    const old = env; env = pm.fromScene(es, 0, 1, 9000); old?.dispose()
    U.low.value.copy(T.low); U.star.value = T.star; return env.texture
  }
  return { group, clouds, map: rt.texture, C: Cu, U, setAlt, moveClouds, set, dispose() { env?.dispose(); pm.dispose(); rt.dispose() } }
}
