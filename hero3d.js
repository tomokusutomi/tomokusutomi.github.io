// 本物の3Dの立体（WebGL、外部ライブラリなし）。ヒーローの変化する立体と、お問い合わせの3つの立体
// WebGL が使えない端末では何もしない（CSSの平面の立体がそのまま出る）
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // 共通の部品（形の距離関数と、粘土の陰影）
  var COMMON = [
    'precision highp float;',
    'uniform vec2 R;uniform float T;uniform vec2 M;',
    'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
    'float sdBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}',
    'float smax(float a,float b,float k){float h=clamp(.5+.5*(a-b)/k,0.,1.);return mix(b,a,h)+k*h*(1.-h);}',
    'float sdTet(vec3 p){const float h=.40;float k=.16;float d=dot(p,vec3(0.,-1.,0.))-h;',
    '  d=smax(d,dot(p,vec3(0.,.3333,.9428))-h,k);d=smax(d,dot(p,vec3(.8165,.3333,-.4714))-h,k);d=smax(d,dot(p,vec3(-.8165,.3333,-.4714))-h,k);return d;}',
    'float ss(float a,float b,float x){return smoothstep(a,b,x);}',
    'float map(vec3 p);',
    'vec3 nrm(vec3 p){vec2 e=vec2(.002,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}',
    'void shade(vec3 ro,vec3 rd){',
    '  float d,tt=1.4,md=9.;bool hit=false;',
    '  for(int i=0;i<64;i++){d=map(ro+rd*tt);md=min(md,d);if(d<.0015){hit=true;break;}tt+=d*.85;if(tt>7.)break;}',
    '  float px=2.2/min(R.x,R.y);float al=hit?1.:1.-ss(0.,px*1.6,md);',
    '  if(al<=.001){gl_FragColor=vec4(0.);return;}',
    '  vec3 p=ro+rd*tt;vec3 n=nrm(p);',
    '  vec3 L=normalize(vec3(-.55+M.x*.5,.75-M.y*.4,.62));',
    '  float dif=dot(n,L)*.5+.5;dif*=dif;',
    '  float ao=clamp(map(p+n*.22)/.22,0.,1.);ao=mix(.55,1.,ao);',
    '  float fres=pow(1.-max(dot(n,-rd),0.),2.2);',
    '  float spec=pow(max(dot(reflect(-L,n),-rd),0.),18.);',
    '  vec3 dark=vec3(.66,.12,.0),base=vec3(1.,.216,.008),lite=vec3(1.,.62,.40);',
    '  vec3 col=mix(dark,base,ss(.08,.62,dif));col=mix(col,lite,ss(.66,1.,dif)*.75);',
    '  col*=ao;col+=spec*.22;col=mix(col,vec3(1.,.55,.32),fres*.28);',
    '  col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;',
    '  gl_FragColor=vec4(col*al,al);}'
  ].join('\n');
  // ヒーロー：1つの立体が 球 → 三角錐 → 立方体 に変わる（9秒で1周）
  var FS_HERO = COMMON + [
    '', 'vec3 W;',
    'float map(vec3 p){',
    '  p.yz*=rot(-.38+M.y*.25);p.xz*=rot(T*.45+M.x*.6);',
    '  return (length(p)-.92)*W.x+sdTet(p+vec3(0.,.12,0.))*W.y+sdBox(p,vec3(.70),.16)*W.z;}',
    'void main(){',
    '  float t=mod(T,9.)/9.;float s1=ss(.22,.33,t),s2=ss(.55,.66,t),s3=ss(.88,1.,t);',
    '  W=vec3(1.-s1+s3,s1-s2,s2-s3);',
    '  vec2 uv=(gl_FragCoord.xy*2.-R)/min(R.x,R.y);',
    '  shade(vec3(0.,0.,3.4),normalize(vec3(uv*.74,-1.6)));}'
  ].join('\n');
  // お問い合わせ：球・三角錐・立方体が並んで、それぞれ回りながら浮く
  var FS_TRIO = COMMON + [
    '', 'float map(vec3 p){',
    '  vec3 a=p-vec3(-1.75,.05+sin(T*1.2)*.10,0.);',
    '  vec3 b=p-vec3(0.,-.12+sin(T*1.0+1.7)*.10,0.);b.yz*=rot(-.30+M.y*.2);b.xz*=rot(T*.55+M.x*.5);',
    '  vec3 c=p-vec3(1.72,.14+sin(T*1.4+3.1)*.10,0.);c.yz*=rot(-.42+M.y*.2);c.xz*=rot(-T*.42+.6+M.x*.5);',
    '  return min(length(a)-.74,min(sdTet(b/1.25+vec3(0.,.12,0.))*1.25,sdBox(c,vec3(.56),.13)));}',
    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy*2.-R)/min(R.x,R.y);',
    '  shade(vec3(0.,0.,3.4),normalize(vec3(uv*.80,-1.6)));}'
  ].join('\n');
  function mount(cv, FS, area) {
    var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uM = gl.getUniformLocation(pr, 'M');
    var mx = 0, my = 0, tx = 0, ty = 0, visible = true, raf = null, t0 = performance.now();
    function draw(now) {
      raf = null;
      var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
      mx += (tx - mx) * 0.08; my += (ty - my) * 0.08;
      gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, reduced ? 0 : (now - t0) / 1000); gl.uniform2f(uM, mx, my);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (visible && !reduced) raf = requestAnimationFrame(draw);
    }
    function kick() { if (raf === null) raf = requestAnimationFrame(draw); }
    if (area) {
      area.addEventListener('pointermove', function (e) {
        var r = area.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; kick();
      }, { passive: true });
      area.addEventListener('pointerleave', function () { tx = 0; ty = 0; });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(cv);
    }
    window.addEventListener('resize', kick);
    kick();
    return true;
  }
  var mark = document.querySelector('.hero-mark'), flat = mark && mark.querySelector('.morph');
  if (mark && flat) {
    var cv = document.createElement('canvas'); cv.className = 'hero-3d'; cv.setAttribute('aria-hidden', 'true');
    mark.insertBefore(cv, flat);
    if (mount(cv, FS_HERO, document.querySelector('.hero'))) mark.classList.add('has-3d'); else mark.removeChild(cv);
  }
  var trio = document.querySelector('.contact-shapes');
  if (trio) {
    var c2 = document.createElement('canvas'); c2.className = 'contact-3d'; c2.setAttribute('aria-hidden', 'true');
    trio.appendChild(c2);
    if (mount(c2, FS_TRIO, document.querySelector('.contact'))) trio.classList.add('has-3d'); else trio.removeChild(c2);
  }
})();
