"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[463],{463:(e,t,a)=>{a.r(t),a.d(t,{startDisk:()=>g,startStars:()=>w});var o=a(8744),r=a(2159),i=a(8154),n=a(5857),s=a(4451),l=a(8790),u=a(8184);let d=`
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
`,v=`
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
  varying float vAlpha;

  float rand(float n) {
    return fract(sin(n * 127.1) * 43758.5453);
  }

  void main() {
    // aStar: x brightness class (0 faint .. 1 brightest), y temperature (0 cool red .. 1 hot blue),
    // z per-star random number.
    float t = aStar.y;
    vec3 red = vec3(1.0, 0.48, 0.28);
    vec3 yellow = vec3(1.0, 0.84, 0.58);
    vec3 white = vec3(1.0, 0.97, 0.94);
    vec3 blue = vec3(0.48, 0.66, 1.0);
    vColor = t < 0.33 ? mix(red, yellow, t / 0.33) : t < 0.66 ? mix(yellow, white, (t - 0.33) / 0.33) : mix(white, blue, (t - 0.66) / 0.34);

    // Every star twinkles at its own rate and depth. Two waves of unrelated period are
    // multiplied so the brightness does not repeat in an obvious rhythm.
    float rate = 0.5 + 3.0 * rand(aStar.z + 1.0);
    float depth = 0.25 + 0.75 * rand(aStar.z + 2.0);
    float wave = (0.5 + 0.5 * sin(uTime * rate + aStar.z * 6.28318)) * (0.5 + 0.5 * sin(uTime * rate * 0.37 + aStar.z * 17.0));
    float twinkle = 1.0 - depth * 0.7 + depth * 1.6 * wave;
    vAlpha = (0.7 + 0.3 * rand(aStar.z + 3.0) + 1.6 * aStar.x) * twinkle;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // The sprite is much wider than the visible core, which the fragment shader keeps to
    // about a tenth of it.
    // Never smaller than the size at which the core still covers about one screen pixel.
    gl_PointSize = max((5.0 + 6.0 * aStar.x) * uPixel, 8.0 + 6.0 * aStar.x);
  }
`,f=`
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    // Narrow core plus a faint skirt; the window brings both to exactly zero at the sprite edge,
    // so no rim shows where the sprite ends.
    float window = 1.0 - smoothstep(0.55, 1.0, d);
    float light = (exp(-d * d * 80.0) + exp(-d * d * 6.0) * 0.035) * window;
    // Brightness saturates gradually instead of clipping, so a bright star has no flat disc
    // with a hard border. Its middle whitens as all three channels approach full.
    gl_FragColor = vec4(1.0 - exp(-vColor * light * vAlpha * 2.8), 1.0);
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
      gl_FragColor = texture2D(tDiffuse, uv) * inside.x * inside.y * core;
    }
  `};function h(){let e=new Float32Array(4200),t=new Float32Array(4200);for(let a=0;a<1400;a++)e[3*a]=(Math.random()-.5)*260,e[3*a+1]=(Math.random()-.5)*150,e[3*a+2]=-110-40*Math.random(),t[3*a]=Math.pow(Math.random(),6),t[3*a+1]=Math.random(),t[3*a+2]=Math.random();let a=new o.LoY;return a.setAttribute("position",new o.THS(e,3)),a.setAttribute("aStar",new o.THS(t,3)),{geometry:a,material:new o.BKk({vertexShader:c,fragmentShader:f,uniforms:{uTime:{value:0},uPixel:{value:1}},transparent:!0,blending:o.bCz,blendSrc:o.qad,blendDst:o.qad,depthWrite:!1,depthTest:!1})}}function w(e,t=.32){let a=new r.JeP({canvas:e,antialias:!1,alpha:!1,powerPreference:"low-power"}),i=Math.min(window.devicePixelRatio||1,2);a.setPixelRatio(i),a.setClearColor(0,1);let s=new o.Z58,d=new o.ubm(42,1,.1,2e3);s.add(d);let{geometry:v,material:m}=h(),c=new o.ONl(v,m);c.frustumCulled=!1,d.add(c);let f=new n.s(a);f.setPixelRatio(i),f.addPass(new l.A(s,d)),f.addPass(new u.C(new o.I9Y(256,256),t,.5,.7)),m.uniforms.uPixel.value=i;let p=()=>{let t=e.clientWidth||1,o=e.clientHeight||1;a.setSize(t,o,!1),f.setSize(t,o),d.aspect=t/o,d.updateProjectionMatrix()};p();let g=new ResizeObserver(p);g.observe(e);let x=!1,b=new IntersectionObserver(([e])=>{x=e.isIntersecting});b.observe(e);let y=0,S=()=>{y=requestAnimationFrame(S),x&&!document.hidden&&(m.uniforms.uTime.value+=.016,f.render())};return S(),()=>{cancelAnimationFrame(y),g.disconnect(),b.disconnect(),v.dispose(),m.dispose(),a.dispose()}}function g(e,t={}){let{speed:a=.22,bloom:c=.32,pointSize:f=1,shiftX:w=0,shiftY:x=0,camY:b=27,camZ:y=37}=t,S=Math.hypot(b,y),M=new r.JeP({canvas:e,antialias:!1,alpha:!1,powerPreference:"high-performance"}),P=Math.min(window.devicePixelRatio||1,2);M.setPixelRatio(P),M.setClearColor(0,1);let z=new o.Z58,T=new o.ubm(42,1,.1,2e3);T.position.set(0,9,44),T.lookAt(0,1.2,0);let C=new n.s(M);C.setPixelRatio(P),C.addPass(new l.A(z,T));let A=new s.p(p);C.addPass(A);let D=new u.C(new o.I9Y(256,256),c,.5,.7);C.addPass(D);let F=new i.d(512,512,M),k=F.createTexture(),R=k.image.data;for(let e=0;e<262144;e++){let t=.12+15.3*Math.pow(Math.random(),.8),a=Math.random()*Math.PI*2;R[4*e]=t*Math.cos(a),R[4*e+1]=(Math.random()-.5)*.3/(1+.1*t),R[4*e+2]=t*Math.sin(a),R[4*e+3]=0}let _=F.addVariable("texturePosition",d,k);F.setVariableDependencies(_,[_]),_.material.uniforms.uDt={value:.01},_.material.uniforms.uSpeed={value:a},_.material.uniforms.uFrame={value:0};let O=F.init();if(null!==O)throw Error(O);let E=new Float32Array(524288);for(let e=0;e<512;e++)for(let t=0;t<512;t++){let a=(512*e+t)*2;E[a]=(t+.5)/512,E[a+1]=(e+.5)/512}let I=new o.LoY;I.setAttribute("position",new o.THS(new Float32Array(786432),3)),I.setAttribute("aTexCoord",new o.THS(E,2));let Y=new o.Tap().load("/astryl/sites/astryl/milkyway.jpg");Y.colorSpace=o.er$;let L=new o.BKk({vertexShader:v,fragmentShader:m,uniforms:{uPositionTexture:{value:null},uPointSize:{value:f},uPixel:{value:1},uScale:{value:1.5},uTime:{value:0},uWarm:{value:0},uTurn:{value:0},uMap:{value:Y},uMapScale:{value:.4775/15},uAspect:{value:1},uMouse:{value:new o.I9Y(9,9)},uMouseOn:{value:0}},transparent:!0,blending:o.EZo,depthWrite:!1}),W=new o.ONl(I,L);W.frustumCulled=!1;let q=new o.YJl;q.rotation.z=-.1,q.add(W),z.add(q),z.add(T);let{geometry:H,material:N}=h(),j=new o.ONl(H,N);j.frustumCulled=!1,j.renderOrder=-2,T.add(j);let V=()=>{let t=e.clientWidth||1,a=e.clientHeight||1;M.setPixelRatio(P),C.setPixelRatio(P),M.setSize(t,a,!1),C.setSize(t,a),L.uniforms.uPixel.value=P,N.uniforms.uPixel.value=P,T.aspect=t/a,T.setViewOffset(t,a,-w*t,-x*a,t,a),L.uniforms.uAspect.value=t/a,A.uniforms.uAspect.value=t/a,T.updateProjectionMatrix()};V();let B=new ResizeObserver(V);B.observe(e);let G=!0,U=new IntersectionObserver(([e])=>{G=e.isIntersecting});U.observe(e);let J={x:0,y:0,on:0},Z=t=>{let a=e.getBoundingClientRect();J.x=(t.clientX-a.left)/a.width*2-1,J.y=-((t.clientY-a.top)/a.height*2-1),J.on=+!!(1>=Math.abs(J.x)&&1>=Math.abs(J.y))},K=()=>{J.on=0};window.addEventListener("pointermove",Z,{passive:!0}),document.addEventListener("pointerleave",K);let X=0,$=()=>{X=Math.min(Math.max(window.scrollY/(.9*window.innerHeight),0),1)};window.addEventListener("scroll",$,{passive:!0}),$();let Q=X,ee=0,et=-.1,ea=0,eo=new o.Pq0,er=0,ei=0,en=0,es=0,el=e=>{if(es=requestAnimationFrame(el),!G||document.hidden){en=0;return}P>1&&er<150&&(en&&er>=30&&(ei+=e-en),en=e,150===(er+=1)&&ei/120>26&&(P=1,V())),_.material.uniforms.uFrame.value+=1,L.uniforms.uTime.value+=.016,N.uniforms.uTime.value+=.016,Q+=(X-Q)*.06,T.position.set(0,b+Q*(.99*S-b),y+Q*(.13*S-y)),eo.set(0,0,0),T.lookAt(eo),_.material.uniforms.uSpeed.value=a*(1+.8*Q),L.uniforms.uWarm.value=Q,L.uniforms.uTurn.value+=.325*.01*_.material.uniforms.uSpeed.value,et+=(-.1-J.x*J.on*.14-et)*.04,ee+=(-J.y*J.on*.1-ee)*.04,q.rotation.set(ee,0,et),ea+=(J.on-ea)*.08,L.uniforms.uMouse.value.set(J.x,J.y),L.uniforms.uMouseOn.value=ea,A.uniforms.uMouse.value.x+=(J.x-A.uniforms.uMouse.value.x)*.25,A.uniforms.uMouse.value.y+=(J.y-A.uniforms.uMouse.value.y)*.25,A.uniforms.uRing.value=.06*ea,F.compute(),L.uniforms.uPositionTexture.value=F.getCurrentRenderTarget(_).texture,C.render()};return es=requestAnimationFrame(el),()=>{cancelAnimationFrame(es),window.removeEventListener("pointermove",Z),document.removeEventListener("pointerleave",K),window.removeEventListener("scroll",$),B.disconnect(),U.disconnect(),I.dispose(),H.dispose(),N.dispose(),Y.dispose(),L.dispose(),F.dispose(),M.dispose()}}}}]);