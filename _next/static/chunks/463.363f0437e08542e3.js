"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[463],{463:(e,t,a)=>{a.r(t),a.d(t,{startDisk:()=>x,startStars:()=>w});var o=a(8744),i=a(2159),r=a(8154),n=a(5857),l=a(4451),s=a(8790),u=a(8184);let v=`
  uniform float uDt;
  uniform float uSpeed;
  uniform float uFrame;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec4 pos = texture2D(texturePosition, uv);
    float x = pos.x;
    float y = pos.y;
    float z = pos.z;

    float r = length(vec2(x, z));
    float dt = uDt * uSpeed;

    // Flat rotation curve: the speed levels off outside the center, so the inner
    // parts turn only a few times faster than the rim.
    float orbitalSpeed = 2.6 * r / (r + 1.0);
    float angle = atan(z, x);
    angle += orbitalSpeed * dt / r;

    // Slow inward spiral.
    r -= 0.005 * dt * orbitalSpeed;

    // Settle toward the midplane with a small ripple.
    y *= 0.998;
    y += sin(angle * 3.0 + uFrame * 0.01) * 0.002;

    x = r * cos(angle);
    z = r * sin(angle);

    // Particles that reach the center respawn in the outer disk.
    if (r < 0.12) {
      float h1 = hash(uv * 500.0 + uFrame * 0.1);
      float h2 = hash(uv * 700.0 + uFrame * 0.1 + 50.0);
      r = 1.0 + sqrt(h1) * 14.5;
      angle = h2 * 6.28318;
      x = r * cos(angle);
      z = r * sin(angle);
      y = (hash(uv * 900.0 + uFrame) - 0.5) * 0.2;
    }

    gl_FragColor = vec4(x, y, z, orbitalSpeed);
  }
`,d=`
  uniform sampler2D uPositionTexture;
  uniform float uPointSize;
  uniform float uPixel;
  uniform float uScale;
  uniform float uTime;
  uniform float uWarm;
  uniform float uTurn;
  uniform sampler2D uMap;
  uniform float uMapScale;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseOn;
  attribute vec2 aTexCoord;
  varying vec3 vColor;
  varying float vFade;

  void main() {
    vec4 posData = texture2D(uPositionTexture, aTexCoord);
    float r = length(posData.xz);
    float angle = atan(posData.z, posData.x);
    float seed = fract(sin(dot(aTexCoord, vec2(12.9898, 78.233))) * 43758.5453);
    float s2 = fract(seed * 91.73 + 0.37);
    float s3 = fract(seed * 57.31 + 0.11);
    float s4 = fract(seed * 13.17 + 0.71);
    // Sum of three uniform values: roughly bell-shaped, centered on zero.
    float bell = (s2 + s3 + s4 - 1.5) / 1.5;

    // Diffuse gas is drawn as large soft points, the rest as stars.
    float isGas = step(seed, 0.42);

    // Thin disk with a thicker layer of gas and a round bulge in the middle.
    float thick = (0.2 + r * 0.02) * mix(1.0, 2.0, isGas) + 1.5 * exp(-r * r / 9.0);
    vec3 pos = vec3(posData.x, posData.y * 1.2 + bell * thick, posData.z) * uScale;

    // Color and brightness come from the reference picture. The picture turns slowly as a whole
    // while the particles orbit faster and stream through its arms.
    float turn = uTurn;
    vec2 p = vec2(posData.x * cos(turn) + posData.z * sin(turn), -posData.x * sin(turn) + posData.z * cos(turn));
    vec2 uv = vec2(0.5 + p.x * uMapScale, 0.5 - p.y * uMapScale);
    vec3 map = texture2D(uMap, uv).rgb;
    float lum = dot(map, vec3(0.299, 0.587, 0.114));
    // Raising the contrast keeps the gaps between the arms dark when many points overlap.
    vec3 tint = map * pow(lum + 0.02, 0.9) * 2.6;
    tint = mix(tint, vec3(lum) * vec3(1.0, 0.8, 0.6), uWarm * 0.12);
    // The bright core is held back so it does not burn out to white.
    float brightness = mix(1.0, 0.24, isGas) * 0.62 * mix(1.0, 0.4, smoothstep(0.45, 0.95, lum));

    // The rim thins out instead of ending at a hard edge.
    vFade = 1.0 - smoothstep(11.0, 15.5, r + (seed - 0.5) * 3.0);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float size = uPointSize * (0.6 + s3 * 0.9) * mix(1.0, 5.5, isGas);
    gl_PointSize = max(size * (60.0 / -mvPosition.z), 0.6) * uPixel;
    gl_Position = projectionMatrix * mvPosition;

    vColor = tint * brightness;
  }
`,m=`
  varying vec3 vColor;
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float glow = exp(-d * d * 3.0);
    float core = exp(-d * d * 12.0);
    gl_FragColor = vec4(vColor * (1.0 + core * 0.8), (glow * 0.16 + core * 0.38) * vFade);
  }
`,c=`
  uniform float uTime;
  uniform float uPixel;
  attribute vec3 aStar;
  varying vec3 vColor;
  varying float vFlux;
  varying float vSize;

  float rand2(float a, float b) {
    return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453);
  }

  void main() {
    // aStar: x flux (many faint, few bright), y temperature (0 cool red .. 1 hot blue),
    // z per-star random number.
    float t = aStar.y;
    vec3 red = vec3(1.0, 0.48, 0.28);
    vec3 yellow = vec3(1.0, 0.84, 0.58);
    vec3 white = vec3(1.0, 0.97, 0.94);
    vec3 blue = vec3(0.48, 0.66, 1.0);
    vec3 tint = t < 0.33 ? mix(red, yellow, t / 0.33) : t < 0.66 ? mix(yellow, white, (t - 0.33) / 0.33) : mix(white, blue, (t - 0.66) / 0.34);
    vFlux = aStar.x;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);

    // Twinkle as seen through air: about eight times a second a star is dimmed by a new random
    // amount with no memory of the previous one, each star on its own count. Height on screen
    // stands for height in the sky, so the effect is full at the bottom edge and a tenth of
    // that at the top.
    float up = clamp(gl_Position.y / gl_Position.w * 0.5 + 0.5, 0.0, 1.0);
    float low = 1.0 - 0.9 * sin(up * 1.5708);
    float tick = mod(floor(uTime * 62.5 + 0.5), 4096.0);
    float turn = floor((tick + floor(rand2(aStar.z, 1.0) * 8.0)) / 8.0);
    vColor = mix(vec3(1.0), tint, 0.55) * (1.0 - low * 0.6 * rand2(aStar.z * 311.7, turn));

    // Sprite wide enough to hold the profile down to where it is no longer visible.
    float reach = sqrt(max(pow(255.0 * aStar.x * 1.4, 0.4) - 1.0, 0.2)) * 1.45;
    float size = 2.0 * reach + 2.0;
    if (aStar.x > 0.9) size = max(size, 26.0);
    vSize = size * uPixel;
    gl_PointSize = vSize;
  }
`,f=`
  uniform float uPixel;
  uniform float uLinear;
  varying vec3 vColor;
  varying float vFlux;
  varying float vSize;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0;
    // Distance from the star centre in screen pixels.
    float r = length(q * vSize * 0.5 / uPixel);
    // Star profile of a telescope image: sharp core, wings that fall off as a power law.
    float light = pow(1.0 + r * r / (1.45 * 1.45), -2.5) * vFlux * 1.4;
    // The few brightest stars get a faint wide glow.
    if (vFlux > 0.9) light += exp(-r * r / 30.0) * 0.035 * (vFlux - 0.9);
    // Fade to exactly zero at the sprite border.
    light *= 1.0 - smoothstep(0.8, 1.0, max(abs(q.x), abs(q.y)));
    // Brightness saturates gradually instead of clipping.
    vec3 shown = 1.0 - exp(-vColor * light * 1.6);
    // Where a later pass converts linear light to display values, the star is written as the
    // linear value that ends up as the intended display value.
    vec3 lin = mix(shown / 12.92, pow((shown + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), shown));
    gl_FragColor = vec4(mix(shown, lin, uLinear), 1.0);
  }
`,p={uniforms:{tDiffuse:{value:null},uMouse:{value:new o.I9Y(9,9)},uAspect:{value:1},uRing:{value:0}},vertexShader:`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform vec2 uMouse;
    uniform float uAspect;
    uniform float uRing;
    varying vec2 vUv;
    void main() {
      vec2 t = vUv * 2.0 - 1.0 - uMouse;
      t.x *= uAspect;
      vec2 b = t * (1.0 - uRing * uRing / (dot(t, t) + 0.000001));
      b.x /= uAspect;
      vec2 uv = (uMouse + b) * 0.5 + 0.5;
      vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
      // Deep inside the ring the second image shrinks to noise, so it fades to a dark core.
      float core = smoothstep(0.35 * uRing, 0.75 * uRing, length(t));
      vec3 lin = texture2D(tDiffuse, uv).rgb * inside.x * inside.y * core;
      // Last pass: convert linear light to display values.
      vec3 hi = 1.055 * pow(max(lin, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
      gl_FragColor = vec4(mix(lin * 12.92, hi, step(vec3(0.0031308), lin)), 1.0);
    }
  `};function h(){let e=new Float32Array(4200),t=new Float32Array(4200);for(let a=0;a<1400;a++)e[3*a]=(Math.random()-.5)*260,e[3*a+1]=(Math.random()-.5)*150,e[3*a+2]=-110-40*Math.random(),t[3*a]=Math.min(.055*Math.pow(Math.max(Math.random(),1e-4),-.85),4),t[3*a+1]=Math.min(Math.max(.58+(Math.random()+Math.random()+Math.random()-1.5)*.42,0),1),t[3*a+2]=Math.random();let a=new o.LoY;return a.setAttribute("position",new o.THS(e,3)),a.setAttribute("aStar",new o.THS(t,3)),{geometry:a,material:new o.BKk({vertexShader:c,fragmentShader:f,uniforms:{uTime:{value:0},uPixel:{value:1},uLinear:{value:0}},transparent:!0,blending:o.bCz,blendSrc:o.qad,blendDst:o.qad,depthWrite:!1,depthTest:!1})}}function w(e){let t=new i.JeP({canvas:e,antialias:!1,alpha:!1,powerPreference:"low-power"}),a=Math.min(window.devicePixelRatio||1,2);t.setPixelRatio(a),t.setClearColor(0,1);let r=new o.Z58,n=new o.ubm(42,1,.1,2e3);r.add(n);let{geometry:l,material:s}=h(),u=new o.ONl(l,s);u.frustumCulled=!1,n.add(u),s.uniforms.uPixel.value=a;let v=()=>{let a=e.clientWidth||1,o=e.clientHeight||1;t.setSize(a,o,!1),n.aspect=a/o,n.updateProjectionMatrix(),u.scale.x=Math.max(1,.45*n.aspect)};v();let d=new ResizeObserver(v);d.observe(e);let m=!1,c=new IntersectionObserver(([e])=>{m=e.isIntersecting});c.observe(e);let f=0,p=()=>{f=requestAnimationFrame(p),m&&!document.hidden&&(s.uniforms.uTime.value+=.016,t.render(r,n))};return p(),()=>{cancelAnimationFrame(f),d.disconnect(),c.disconnect(),l.dispose(),s.dispose(),t.dispose()}}function x(e,t={}){let{speed:a=.22,bloom:c=.32,pointSize:f=1,shiftX:w=0,shiftY:g=0,camY:y=27,camZ:b=37}=t,M=Math.hypot(y,b),S=new i.JeP({canvas:e,antialias:!1,alpha:!1,powerPreference:"high-performance"}),P=Math.min(window.devicePixelRatio||1,2);S.setPixelRatio(P),S.setClearColor(0,1);let z=new o.Z58,T=new o.ubm(42,1,.1,2e3);T.position.set(0,9,44),T.lookAt(0,1.2,0);let C=new n.s(S);C.setPixelRatio(P);let F=new o.Z58,D=new o.ubm(42,1,.1,2e3);C.addPass(new s.A(z,T)),C.addPass(new u.C(new o.I9Y(256,256),c,.5,.7));let A=new s.A(F,D);A.clear=!1,C.addPass(A);let k=new l.p(p);C.addPass(k);let R=new r.d(512,512,S),_=R.createTexture(),L=_.image.data;for(let e=0;e<262144;e++){let t=.12+15.3*Math.pow(Math.random(),.8),a=Math.random()*Math.PI*2;L[4*e]=t*Math.cos(a),L[4*e+1]=(Math.random()-.5)*.3/(1+.1*t),L[4*e+2]=t*Math.sin(a),L[4*e+3]=0}let q=R.addVariable("texturePosition",v,_);R.setVariableDependencies(q,[q]),q.material.uniforms.uDt={value:.01},q.material.uniforms.uSpeed={value:a},q.material.uniforms.uFrame={value:0};let O=R.init();if(null!==O)throw Error(O);let E=new Float32Array(524288);for(let e=0;e<512;e++)for(let t=0;t<512;t++){let a=(512*e+t)*2;E[a]=(t+.5)/512,E[a+1]=(e+.5)/512}let W=new o.LoY;W.setAttribute("position",new o.THS(new Float32Array(786432),3)),W.setAttribute("aTexCoord",new o.THS(E,2));let H=new o.Tap().load("/astryl/sites/astryl/milkyway.jpg");H.colorSpace=o.er$;let I=new o.BKk({vertexShader:d,fragmentShader:m,uniforms:{uPositionTexture:{value:null},uPointSize:{value:f},uPixel:{value:1},uScale:{value:1.5},uTime:{value:0},uWarm:{value:0},uTurn:{value:0},uMap:{value:H},uMapScale:{value:.4775/15},uAspect:{value:1},uMouse:{value:new o.I9Y(9,9)},uMouseOn:{value:0}},transparent:!0,blending:o.EZo,depthWrite:!1}),Y=new o.ONl(W,I);Y.frustumCulled=!1;let j=new o.YJl;j.rotation.z=-.1,j.add(Y),z.add(j);let{geometry:V,material:N}=h(),B=new o.ONl(V,N);B.frustumCulled=!1,N.uniforms.uLinear.value=1,F.add(B);let G=()=>{let t=e.clientWidth||1,a=e.clientHeight||1;S.setPixelRatio(P),C.setPixelRatio(P),S.setSize(t,a,!1),C.setSize(t,a),I.uniforms.uPixel.value=P,N.uniforms.uPixel.value=P,T.aspect=t/a,D.aspect=t/a,D.updateProjectionMatrix(),T.setViewOffset(t,a,-w*t,-g*a,t,a),I.uniforms.uAspect.value=t/a,k.uniforms.uAspect.value=t/a,T.updateProjectionMatrix()};G();let U=new ResizeObserver(G);U.observe(e);let Z=!0,J=new IntersectionObserver(([e])=>{Z=e.isIntersecting});J.observe(e);let K={x:0,y:0,on:0},X=t=>{let a=e.getBoundingClientRect();K.x=(t.clientX-a.left)/a.width*2-1,K.y=-((t.clientY-a.top)/a.height*2-1),K.on=+!!(1>=Math.abs(K.x)&&1>=Math.abs(K.y))},$=()=>{K.on=0};window.addEventListener("pointermove",X,{passive:!0}),document.addEventListener("pointerleave",$);let Q=0,ee=()=>{Q=Math.min(Math.max(window.scrollY/(.9*window.innerHeight),0),1)};window.addEventListener("scroll",ee,{passive:!0}),ee();let et=Q,ea=0,eo=-.1,ei=0,er=new o.Pq0,en=0,el=0,es=0,eu=0,ev=e=>{if(eu=requestAnimationFrame(ev),!Z||document.hidden){es=0;return}P>1&&en<150&&(es&&en>=30&&(el+=e-es),es=e,150===(en+=1)&&el/120>26&&(P=1,G())),q.material.uniforms.uFrame.value+=1,I.uniforms.uTime.value+=.016,N.uniforms.uTime.value+=.016,et+=(Q-et)*.06,T.position.set(0,y+et*(.99*M-y),b+et*(.13*M-b)),er.set(0,0,0),T.lookAt(er),q.material.uniforms.uSpeed.value=a*(1+.8*et),I.uniforms.uWarm.value=et,I.uniforms.uTurn.value+=.325*.01*q.material.uniforms.uSpeed.value,eo+=(-.1-K.x*K.on*.14-eo)*.04,ea+=(-K.y*K.on*.1-ea)*.04,j.rotation.set(ea,0,eo),ei+=(K.on-ei)*.08,I.uniforms.uMouse.value.set(K.x,K.y),I.uniforms.uMouseOn.value=ei,k.uniforms.uMouse.value.x+=(K.x-k.uniforms.uMouse.value.x)*.25,k.uniforms.uMouse.value.y+=(K.y-k.uniforms.uMouse.value.y)*.25,k.uniforms.uRing.value=.06*ei,R.compute(),I.uniforms.uPositionTexture.value=R.getCurrentRenderTarget(q).texture,C.render()};return eu=requestAnimationFrame(ev),()=>{cancelAnimationFrame(eu),window.removeEventListener("pointermove",X),document.removeEventListener("pointerleave",$),window.removeEventListener("scroll",ee),U.disconnect(),J.disconnect(),W.dispose(),V.dispose(),N.dispose(),H.dispose(),I.dispose(),R.dispose(),S.dispose()}}}}]);