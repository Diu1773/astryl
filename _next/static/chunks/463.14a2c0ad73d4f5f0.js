"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[463],{463:(e,t,a)=>{a.r(t),a.d(t,{startDisk:()=>h});var o=a(8744),r=a(2159),i=a(8154),n=a(5857),s=a(4451),u=a(8790),l=a(8184);let v=`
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
`,f=`
  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseOn;
  attribute vec3 aStar;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    // aStar: x size in pixels, y color temperature (0 warm .. 1 blue), z twinkle phase.
    vColor = mix(vec3(1.0, 0.86, 0.70), vec3(0.74, 0.84, 1.0), aStar.y);
    vAlpha = (0.35 + 0.65 * aStar.y * aStar.y) * (0.82 + 0.18 * sin(uTime * 1.3 + aStar.z * 6.28318));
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
`,c={uniforms:{tDiffuse:{value:null},uMouse:{value:new o.I9Y(9,9)},uAspect:{value:1},uRing:{value:0}},vertexShader:`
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
  `};function h(e,t={}){let{speed:a=.22,bloom:g=.32,pointSize:w=1,shiftX:x=0,shiftY:M=0,camY:y=27,camZ:S=37}=t,b=Math.hypot(y,S),T=new r.JeP({canvas:e,antialias:!1,alpha:!1,powerPreference:"high-performance"});T.setPixelRatio(1),T.setClearColor(0,1);let z=new o.Z58,C=new o.ubm(42,1,.1,2e3);C.position.set(0,9,44),C.lookAt(0,1.2,0);let P=new n.s(T);P.addPass(new u.A(z,C));let A=new s.p(c);P.addPass(A);let D=new l.C(new o.I9Y(256,256),g,.5,.7);P.addPass(D);let F=new i.d(512,512,T),k=F.createTexture(),_=k.image.data;for(let e=0;e<262144;e++){let t=.12+15.3*Math.pow(Math.random(),.8),a=Math.random()*Math.PI*2;_[4*e]=t*Math.cos(a),_[4*e+1]=(Math.random()-.5)*.3/(1+.1*t),_[4*e+2]=t*Math.sin(a),_[4*e+3]=0}let O=F.addVariable("texturePosition",v,k);F.setVariableDependencies(O,[O]),O.material.uniforms.uDt={value:.01},O.material.uniforms.uSpeed={value:a},O.material.uniforms.uFrame={value:0};let R=F.init();if(null!==R)throw Error(R);let E=new Float32Array(524288);for(let e=0;e<512;e++)for(let t=0;t<512;t++){let a=(512*e+t)*2;E[a]=(t+.5)/512,E[a+1]=(e+.5)/512}let Y=new o.LoY;Y.setAttribute("position",new o.THS(new Float32Array(786432),3)),Y.setAttribute("aTexCoord",new o.THS(E,2));let L=new o.Tap().load("/astryl/sites/astryl/milkyway.jpg");L.colorSpace=o.er$;let I=new o.BKk({vertexShader:d,fragmentShader:m,uniforms:{uPositionTexture:{value:null},uPointSize:{value:w},uScale:{value:1.5},uTime:{value:0},uWarm:{value:0},uTurn:{value:0},uMap:{value:L},uMapScale:{value:.4775/15},uAspect:{value:1},uMouse:{value:new o.I9Y(9,9)},uMouseOn:{value:0}},transparent:!0,blending:o.EZo,depthWrite:!1}),W=new o.ONl(Y,I);W.frustumCulled=!1;let H=new o.YJl;H.rotation.z=-.1,H.add(W),z.add(H),z.add(C);let V=new Float32Array(4200),j=new Float32Array(4200);for(let e=0;e<1400;e++)V[3*e]=(Math.random()-.5)*260,V[3*e+1]=(Math.random()-.5)*150,V[3*e+2]=-110-40*Math.random(),j[3*e]=1.2+3.6*Math.pow(Math.random(),6),j[3*e+1]=Math.random(),j[3*e+2]=Math.random();let G=new o.LoY;G.setAttribute("position",new o.THS(V,3)),G.setAttribute("aStar",new o.THS(j,3));let N=new o.BKk({vertexShader:f,fragmentShader:p,uniforms:{uTime:{value:0},uAspect:{value:1},uMouse:{value:new o.I9Y(9,9)},uMouseOn:{value:0}},transparent:!0,blending:o.EZo,depthWrite:!1,depthTest:!1}),U=new o.ONl(G,N);U.frustumCulled=!1,U.renderOrder=-2,C.add(U);let q=()=>{let t=e.clientWidth||1,a=e.clientHeight||1;T.setSize(t,a,!1),P.setSize(t,a),C.aspect=t/a,C.setViewOffset(t,a,-x*t,-M*a,t,a),I.uniforms.uAspect.value=t/a,N.uniforms.uAspect.value=t/a,A.uniforms.uAspect.value=t/a,C.updateProjectionMatrix()};q();let B=new ResizeObserver(q);B.observe(e);let Z=!0,J=new IntersectionObserver(([e])=>{Z=e.isIntersecting});J.observe(e);let K={x:0,y:0,on:0},X=t=>{let a=e.getBoundingClientRect();K.x=(t.clientX-a.left)/a.width*2-1,K.y=-((t.clientY-a.top)/a.height*2-1),K.on=+!!(1>=Math.abs(K.x)&&1>=Math.abs(K.y))},$=()=>{K.on=0};window.addEventListener("pointermove",X,{passive:!0}),document.addEventListener("pointerleave",$);let Q=0,ee=()=>{Q=Math.min(Math.max(window.scrollY/(.9*window.innerHeight),0),1)};window.addEventListener("scroll",ee,{passive:!0}),ee();let et=Q,ea=0,eo=-.1,er=0,ei=new o.Pq0,en=0,es=()=>{en=requestAnimationFrame(es),Z&&!document.hidden&&(O.material.uniforms.uFrame.value+=1,I.uniforms.uTime.value+=.016,N.uniforms.uTime.value+=.016,et+=(Q-et)*.06,C.position.set(0,y+et*(.99*b-y),S+et*(.13*b-S)),ei.set(0,0,0),C.lookAt(ei),O.material.uniforms.uSpeed.value=a*(1+.8*et),I.uniforms.uWarm.value=et,I.uniforms.uTurn.value+=.325*.01*O.material.uniforms.uSpeed.value,eo+=(-.1-K.x*K.on*.14-eo)*.04,ea+=(-K.y*K.on*.1-ea)*.04,H.rotation.set(ea,0,eo),er+=(K.on-er)*.08,I.uniforms.uMouse.value.set(K.x,K.y),I.uniforms.uMouseOn.value=er,A.uniforms.uMouse.value.x+=(K.x-A.uniforms.uMouse.value.x)*.25,A.uniforms.uMouse.value.y+=(K.y-A.uniforms.uMouse.value.y)*.25,A.uniforms.uRing.value=.06*er,N.uniforms.uMouse.value.set(K.x,K.y),N.uniforms.uMouseOn.value=er,F.compute(),I.uniforms.uPositionTexture.value=F.getCurrentRenderTarget(O).texture,P.render())};return es(),()=>{cancelAnimationFrame(en),window.removeEventListener("pointermove",X),document.removeEventListener("pointerleave",$),window.removeEventListener("scroll",ee),B.disconnect(),J.disconnect(),Y.dispose(),G.dispose(),N.dispose(),L.dispose(),I.dispose(),F.dispose(),T.dispose()}}}}]);