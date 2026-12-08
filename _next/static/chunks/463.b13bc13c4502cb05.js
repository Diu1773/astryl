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
    gl_PointSize = max(size * (60.0 / -mvPosition.z), 0.6);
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
  attribute vec3 aStar;
  varying vec3 vColor;
  varying float vAlpha;

  float rand(float n) {
    return fract(sin(n * 127.1) * 43758.5453);
  }

  void main() {
    // aStar: x size in pixels, y temperature (0 cool red .. 1 hot blue), z per-star random number.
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
    float twinkle = 1.0 - depth * 0.85 + depth * 1.7 * wave;
    vAlpha = (0.4 + 0.6 * rand(aStar.z + 3.0)) * twinkle;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aStar.x;
  }
`,p=`
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    gl_FragColor = vec4(vColor, exp(-d * d * 4.0) * vAlpha);
  }
`,f={uniforms:{tDiffuse:{value:null},uMouse:{value:new o.I9Y(9,9)},uAspect:{value:1},uRing:{value:0}},vertexShader:`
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
  `};function h(){let e=new Float32Array(4200),t=new Float32Array(4200);for(let a=0;a<1400;a++)e[3*a]=(Math.random()-.5)*260,e[3*a+1]=(Math.random()-.5)*150,e[3*a+2]=-110-40*Math.random(),t[3*a]=1.2+3.6*Math.pow(Math.random(),6),t[3*a+1]=Math.random(),t[3*a+2]=Math.random();let a=new o.LoY;return a.setAttribute("position",new o.THS(e,3)),a.setAttribute("aStar",new o.THS(t,3)),{geometry:a,material:new o.BKk({vertexShader:c,fragmentShader:p,uniforms:{uTime:{value:0}},transparent:!0,blending:o.EZo,depthWrite:!1,depthTest:!1})}}function w(e,t=.32){let a=new r.JeP({canvas:e,antialias:!1,alpha:!1,powerPreference:"low-power"});a.setPixelRatio(1),a.setClearColor(0,1);let i=new o.Z58,s=new o.ubm(42,1,.1,2e3);i.add(s);let{geometry:d,material:v}=h(),m=new o.ONl(d,v);m.frustumCulled=!1,s.add(m);let c=new n.s(a);c.addPass(new l.A(i,s)),c.addPass(new u.C(new o.I9Y(256,256),t,.5,.7));let p=()=>{let t=e.clientWidth||1,o=e.clientHeight||1;a.setSize(t,o,!1),c.setSize(t,o),s.aspect=t/o,s.updateProjectionMatrix()};p();let f=new ResizeObserver(p);f.observe(e);let g=!1,x=new IntersectionObserver(([e])=>{g=e.isIntersecting});x.observe(e);let y=0,b=()=>{y=requestAnimationFrame(b),g&&!document.hidden&&(v.uniforms.uTime.value+=.016,c.render())};return b(),()=>{cancelAnimationFrame(y),f.disconnect(),x.disconnect(),d.dispose(),v.dispose(),a.dispose()}}function g(e,t={}){let{speed:a=.22,bloom:c=.32,pointSize:p=1,shiftX:w=0,shiftY:x=0,camY:y=27,camZ:b=37}=t,S=Math.hypot(y,b),M=new r.JeP({canvas:e,antialias:!1,alpha:!1,powerPreference:"high-performance"});M.setPixelRatio(1),M.setClearColor(0,1);let z=new o.Z58,P=new o.ubm(42,1,.1,2e3);P.position.set(0,9,44),P.lookAt(0,1.2,0);let T=new n.s(M);T.addPass(new l.A(z,P));let C=new s.p(f);T.addPass(C);let A=new u.C(new o.I9Y(256,256),c,.5,.7);T.addPass(A);let D=new i.d(512,512,M),F=D.createTexture(),k=F.image.data;for(let e=0;e<262144;e++){let t=.12+15.3*Math.pow(Math.random(),.8),a=Math.random()*Math.PI*2;k[4*e]=t*Math.cos(a),k[4*e+1]=(Math.random()-.5)*.3/(1+.1*t),k[4*e+2]=t*Math.sin(a),k[4*e+3]=0}let _=D.addVariable("texturePosition",d,F);D.setVariableDependencies(_,[_]),_.material.uniforms.uDt={value:.01},_.material.uniforms.uSpeed={value:a},_.material.uniforms.uFrame={value:0};let R=D.init();if(null!==R)throw Error(R);let E=new Float32Array(524288);for(let e=0;e<512;e++)for(let t=0;t<512;t++){let a=(512*e+t)*2;E[a]=(t+.5)/512,E[a+1]=(e+.5)/512}let O=new o.LoY;O.setAttribute("position",new o.THS(new Float32Array(786432),3)),O.setAttribute("aTexCoord",new o.THS(E,2));let I=new o.Tap().load("/astryl/sites/astryl/milkyway.jpg");I.colorSpace=o.er$;let Y=new o.BKk({vertexShader:v,fragmentShader:m,uniforms:{uPositionTexture:{value:null},uPointSize:{value:p},uScale:{value:1.5},uTime:{value:0},uWarm:{value:0},uTurn:{value:0},uMap:{value:I},uMapScale:{value:.4775/15},uAspect:{value:1},uMouse:{value:new o.I9Y(9,9)},uMouseOn:{value:0}},transparent:!0,blending:o.EZo,depthWrite:!1}),L=new o.ONl(O,Y);L.frustumCulled=!1;let W=new o.YJl;W.rotation.z=-.1,W.add(L),z.add(W),z.add(P);let{geometry:H,material:j}=h(),V=new o.ONl(H,j);V.frustumCulled=!1,V.renderOrder=-2,P.add(V);let N=()=>{let t=e.clientWidth||1,a=e.clientHeight||1;M.setSize(t,a,!1),T.setSize(t,a),P.aspect=t/a,P.setViewOffset(t,a,-w*t,-x*a,t,a),Y.uniforms.uAspect.value=t/a,C.uniforms.uAspect.value=t/a,P.updateProjectionMatrix()};N();let q=new ResizeObserver(N);q.observe(e);let G=!0,U=new IntersectionObserver(([e])=>{G=e.isIntersecting});U.observe(e);let Z={x:0,y:0,on:0},B=t=>{let a=e.getBoundingClientRect();Z.x=(t.clientX-a.left)/a.width*2-1,Z.y=-((t.clientY-a.top)/a.height*2-1),Z.on=+!!(1>=Math.abs(Z.x)&&1>=Math.abs(Z.y))},J=()=>{Z.on=0};window.addEventListener("pointermove",B,{passive:!0}),document.addEventListener("pointerleave",J);let K=0,X=()=>{K=Math.min(Math.max(window.scrollY/(.9*window.innerHeight),0),1)};window.addEventListener("scroll",X,{passive:!0}),X();let $=K,Q=0,ee=-.1,et=0,ea=new o.Pq0,eo=0,er=()=>{eo=requestAnimationFrame(er),G&&!document.hidden&&(_.material.uniforms.uFrame.value+=1,Y.uniforms.uTime.value+=.016,j.uniforms.uTime.value+=.016,$+=(K-$)*.06,P.position.set(0,y+$*(.99*S-y),b+$*(.13*S-b)),ea.set(0,0,0),P.lookAt(ea),_.material.uniforms.uSpeed.value=a*(1+.8*$),Y.uniforms.uWarm.value=$,Y.uniforms.uTurn.value+=.325*.01*_.material.uniforms.uSpeed.value,ee+=(-.1-Z.x*Z.on*.14-ee)*.04,Q+=(-Z.y*Z.on*.1-Q)*.04,W.rotation.set(Q,0,ee),et+=(Z.on-et)*.08,Y.uniforms.uMouse.value.set(Z.x,Z.y),Y.uniforms.uMouseOn.value=et,C.uniforms.uMouse.value.x+=(Z.x-C.uniforms.uMouse.value.x)*.25,C.uniforms.uMouse.value.y+=(Z.y-C.uniforms.uMouse.value.y)*.25,C.uniforms.uRing.value=.06*et,D.compute(),Y.uniforms.uPositionTexture.value=D.getCurrentRenderTarget(_).texture,T.render())};return er(),()=>{cancelAnimationFrame(eo),window.removeEventListener("pointermove",B),document.removeEventListener("pointerleave",J),window.removeEventListener("scroll",X),q.disconnect(),U.disconnect(),O.dispose(),H.dispose(),j.dispose(),I.dispose(),Y.dispose(),D.dispose(),M.dispose()}}}}]);