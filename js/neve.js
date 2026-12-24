/* NEVE da Noite Feliz: flocos caindo em volta da câmera e neve assentada no que está virado para cima.
   Os flocos são mexidos pela placa de vídeo, então pesam pouco. O campo fica limpo para dar para ver a bola e o giz. */
import * as THREE from 'three';
const RUIDO = `float nvH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nvN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nvH(i),nvH(i+vec2(1,0)),f.x),mix(nvH(i+vec2(0,1)),nvH(i+vec2(1,1)),f.x),f.y);}
float nvM(vec2 p){return nvN(p)*.6+nvN(p*2.7+4.)*.28+nvN(p*7.1)*.12;}`;
/* põe neve num material: telhado, copa, carro e árvore quase cobertos; calçada e terra em manchas; asfalto só rente ao meio-fio */
export function assenta(mt) {
  mt.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNv=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNv;\n' + RUIDO).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float cima=inverseTransformDirection(normal,viewMatrix).y,az=abs(vNv.z),n=nvM(vNv.xz*1.15),q;
        if(vNv.y>.3) q=smoothstep(.42,.72,cima+(n-.5)*.3)*.94;
        else if(az<4.02&&abs(vNv.x)<28.) q=smoothstep(.0,.22,az-3.72+(n-.5)*.5)*.8;
        else if(az<6.5) q=smoothstep(.5,.62,n+(az-5.3)*.22)*.85*step(.5,cima);
        else q=smoothstep(.3,.46,n)*.92*step(.5,cima);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,1.)*(.93+.07*nvN(vNv.xz*9.)),q); }`);
  };
  mt.customProgramCacheKey = () => 'neve'; return mt;
}
export function flocos(g) {
  const N = matchMedia('(pointer: coarse)').matches ? 1200 : 2600, p = new Float32Array(N * 3), a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p.set([Math.random() * 46, Math.random() * 13, Math.random() * 38], i * 3); a.set([Math.random(), Math.random() * 6.283, .7 + Math.random() * .7], i * 3); }
  const u = { t: { value: 0 }, c: { value: new THREE.Vector3() }, k: { value: 1 } }, ge = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)).setAttribute('a', new THREE.BufferAttribute(a, 3));
  const mt = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec3 a;uniform float t,k;uniform vec3 c;varying float o;
    void main(){vec3 b=vec3(46.,13.,38.),q=position;q.y-=t*(.75+a.x*.75);q.x+=t*.32+sin(t*.8+a.y)*.45;q.z+=cos(t*.6+a.y*2.)*.35;
    vec3 m=vec3(c.x-23.,0.,c.z-19.);q=mod(q-m,b)+m;vec4 v=viewMatrix*vec4(q,1.);float d=-v.z;gl_Position=projectionMatrix*v;gl_PointSize=min(k*.085*a.z/max(d,.1),k*.012);
    /* perto demais da câmera o floco some, para não tampar o jogo */ o=smoothstep(2.5,6.,d)*smoothstep(48.,26.,d)*smoothstep(0.,.5,q.y);}`,
    fragmentShader: 'varying float o;void main(){float r=length(gl_PointCoord-.5);float f=smoothstep(.5,.12,r)*o*.9;if(f<.01)discard;gl_FragColor=vec4(.95,.97,1.,f);}' });
  const pt = new THREE.Points(ge, mt), v = new THREE.Vector3(), tm = new THREE.Vector2(); pt.frustumCulled = false; pt.renderOrder = 5;
  pt.onBeforeRender = (r, _, cam) => { cam.getWorldDirection(v); v.y = 0; v.normalize(); u.c.value.copy(cam.position).addScaledVector(v, 15); r.getDrawingBufferSize(tm); u.k.value = tm.y * cam.projectionMatrix.elements[5] * .5; };
  g.add(pt); return t => { u.t.value = t; pt.visible = t > 0; /* quem pede menos movimento no aparelho vê só a neve parada no chão */ };
}
