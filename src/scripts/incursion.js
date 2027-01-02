(() => {
  'use strict';
  const root = document.querySelector('.orbit-stage');
  if (!root) return;
  const $ = (s) => root.querySelector(s),
    all = (s) => Array.from(root.querySelectorAll(s));
  const stage = $('.orbit-frame'),
    skyLayer = $('.incursion-sky'),
    back = $('.back'),
    sky = back.getContext('2d', { willReadFrequently: true }),
    replay = $('[data-replay]'),
    field = $('.debris'),
    ctx = field.getContext('2d', { willReadFrequently: true }),
    portrait = $('.photo'),
    light = $('.orbit-light'),
    tail = $('.tail'),
    dock = document.querySelector('.nav-dock'),
    glass = Array.from(dock.querySelectorAll('.glass')),
    names = all('.name');
  const skip = $('[data-incursion-skip]'),
    reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let globe = $('.planets');
  const introRoot = document.documentElement;
  const shouldPlay = () => introRoot.classList.contains('incursion') && !location.hash && !reduced.matches;
  const sessionKey = 'histar-incursion-seen';
  const TAU = Math.PI * 2,
    imp = 2.65,
    peel = imp + 0.265,
    life = 1.84,
    end = 6.4,
    clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    mix = (a, b, t) => a + (b - a) * t,
    ease = (t) => t * t * (3 - 2 * t),
    smooth = (a, b, t) => ease(clamp((t - a) / (b - a))),
    off = (a, b, t) => 1 - smooth(a, b, t),
    sq = (x) => x * x;
  function seed(s) {
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function surface(w, h = w) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  const warm = '#f4c589',
    cold = '#b7dafa',
    white = '#fff3cd';
  const terrain = new Image();
  let lightRange = 0,
    lastStill = 0,
    W = 0,
    H = 0,
    coverHeight = 0,
    S = 0,
    CX = 0,
    CY = 0,
    A = 0,
    B = 0,
    D = 1,
    small = false,
    ready = false,
    visible = true,
    t = shouldPlay() ? 0 : end,
    playing = shouldPlay(),
    previous = 0,
    raf = 0,
    lastSize = 0,
    stellarTime = 0,
    fin = 0,
    force = 0,
    wind = 0,
    touchOff = 0;
  let stars = [],
    targets = [],
    grains = [],
    sparks = [],
    far = [],
    skyMap,
    streak,
    lum,
    renderBodies;
  const cursor = { x: 0, y: 0, u: 0, v: 0, alpha: 0, over: false, down: false, px: 0, py: 0, pulse: 0 };
  const gfx = (c, w, h) => {
    c.width = Math.ceil(w * D);
    c.height = Math.ceil(h * D);
    c.getContext('2d', { willReadFrequently: true }).setTransform(D, 0, 0, D, 0, 0);
  };
  function basePoint(side) {
    const radius = (side < 0 ? 0.788 : 0.718) * (small ? 1.07 : 1) * S;
    return { radius, side, cx: CX + side * radius * A, cy: CY + side * radius * B };
  }
  // Kompensasi jarak pusat menjaga tepi planet tetap bertemu tepat saat imp.
  const tide = () => 0.064 * smooth(1.18, imp, t) * off(imp, peel, t);
  function travel(k) {
    const p = clamp(t / imp),
      rem = 1 - (0.28 * p + 0.72 * p * p * p);
    const pull = (small ? 0.54 : 0.515) * rem + (k.radius / S) * tide() - 0.026 * smooth(imp, imp + 0.24, t);
    const arc = rem * (0.045 + wind * 0.17);
    return { x: k.cx + k.side * S * (pull * A - arc * B), y: k.cy + k.side * S * (pull * B + arc * A) };
  }
  // Satu peta untuk tepi yang terurai dan waktu lepas butiran.
  // (u, v) adalah koordinat lokal dengan titik sentuh di (1, 0).
  let heights;
  function readHeights() {
    const host = surface(672, 336);
    const g = host.getContext('2d', { willReadFrequently: true });
    g.drawImage(terrain, 0, 0, 672, 336);
    const data = g.getImageData(0, 0, 672, 336).data;
    heights = new Float32Array(672 * 336);
    for (let i = 0; i < heights.length; i++) heights[i] = data[i * 4] / 255;
  }
  function sample(x, y) {
    const i = Math.floor((x - Math.floor(x)) * 672);
    const j = Math.floor((y - Math.floor(y)) * 336);
    return heights[i + 672 * j];
  }
  // Perlahan saat tumbukan pertama. Sesudah itu permukaan meluruh lebih cepat.
  function front(age) {
    return age <= 0 ? age : age * (0.58 + 0.42 * age);
  }
  const releaseTime = (depth) => (2 * depth) / (0.58 + Math.sqrt(0.58 * 0.58 + 1.68 * depth));
  function erosion(u, v, side) {
    const path = clamp(0.49 * (1 - u) + 0.28 * v * v);
    const x = 0.5 + 0.39 * u,
      y = 0.5 + 0.4 * v * side;
    const relief = (sample(x, y) - 0.5) * 0.118 + (sample(3.2 * x, 3.2 * y) - 0.5) * 0.055;
    return path + relief * smooth(0.005, 0.13, path);
  }

  // Proyeksikan peta elevasi ke bola. Usia erosi diukur dari sisi yang bersentuhan.
  // Rumus yang sama dipakai pada jalur Canvas dan saat melepas partikel.
  const shader = `
precision highp float;
varying vec2 screen;
uniform sampler2D map;
uniform vec2 size,axis,c1,c2,steer;
uniform float age,clock,scale,boost,mobile;
float sat(float n){return clamp(n,0.,1.);}
float power(float n){return n*n;}
float ht(vec2 co){return texture2D(map,fract(co)).r;}
float noise(vec2 p){p=fract(p*vec2(43.83,51.378));p+=dot(p,p+26.17);return fract(p.x*p.y);}
vec4 planet(vec2 p,vec2 q,float side){
 float d0=length(q);
 if(d0>1.26) return vec4(0.);
 vec2 f=-side*axis;
 float tide=.064*smoothstep(1.18,2.65,clock)*(1.-smoothstep(2.65,2.915,clock));
 vec2 major=dot(q,f)*f;
 q=major/(1.+tide)+(q-major)*(1.+tide*.68);
 vec2 n=vec2(dot(q,f),dot(q,vec2(-f.y,f.x)));
 float wave=clock-2.695;
 if(wave>0.&&wave<.91){
   vec2 v=p-size*.5;
   float rim=(length(v)/scale-.92*(1.-pow(max(0.,1.-wave/.91),1.64)))*48.;
   q+=v/(scale*.75)*rim*exp(-rim*rim)*.055;
 }
 float rad=length(q);
 float z=sqrt(max(0.,1.-rad*rad));
 float edge=rad-1.;
 float cover=1.-smoothstep(-.0018,.0018,edge);
 float tilt=side<0.?-.26:.38;
 vec2 v=vec2(q.x*cos(tilt)-q.y*sin(tilt),q.x*sin(tilt)+q.y*cos(tilt));
 float spin=side<0.?.11+.021*clock:.67-.016*clock;
 vec2 uv=vec2(.5+atan(v.x,max(.00001,z))*.159155+spin,.5+asin(clamp(v.y,-1.,1.))*.31831);
 float a=ht(uv),b=ht(uv*2.82+vec2(.19,.32)),c=ht(uv*8.75+vec2(.05,-.02)),grain=noise(floor(p*1.5));
 float land=sat(a*.78+b*.21+c*.12-.08);
 float slope=clamp((a-ht(uv+vec2(.00152,-.0025)))*1.98+(b-ht(uv*2.82+vec2(.1916,.317)))*.49,-.82,.85);
 float ls=(side<0.?-.26:-.36)+steer.x*.28+steer.y*side*.21;
 float dotp=n.x*cos(ls)+n.y*sin(ls);
 float sun=pow(sat(dotp-z*.68+.083),.93);
 float ray=pow(sat((dotp+.03)/max(.1,rad)),3.);
 float glint=exp(-power((n.y-sin(ls))/.185)-power((n.x-cos(ls))/.166));
 vec3 dust=side<0.?vec3(.43,.63,.9):vec3(.81,.675,.49);
 vec3 rim=side<0.?vec3(.28,.59,1.):vec3(1.,.704,.429);
 vec3 base=vec3(.011,.022,.049)+vec3(.026,.039,.064)*land*max(.0,dotp);
 float relief=max(.12,1.+slope*.52);
 vec3 landColor=mix(vec3(.038,.081,.164),dust*1.3,pow(land,1.42))*relief;
 landColor+=smoothstep(.55,.86,land)*vec3(.31,.30,.25);
 float spec=pow(1.-land,4.)*pow(sat(dotp-.07),11.)*4.;
 vec3 col=base+(landColor*(sun*.88)+vec3(.95,.83,.63)*spec)*(.88+.29*boost);
 col+=sun*vec3(.06,.11,.19)*(1.-z);
 float air=(.05+ray)*(.39*exp(-abs(edge)*60.)+.67*exp(-abs(edge)*222.)+.126*exp(-abs(edge)*15.));
 float haze=(.26*glint+.1*ray)*exp(-abs(edge)*12.);
 float scatter=(.043+.16*ray)*exp(-abs(edge)*23.)*(.72+land*.64);
 float lum=air+haze+scatter;
 col+=rim*(1.-z)*(.04+.19*ray)*sun;
 float alpha=cover+(1.-cover)*sat(lum*1.31);
 col=col*cover+rim*lum+vec3(1.,.92,.76)*glint*lum*.9;
 float touch=smoothstep(2.65,2.72,clock)*(1.-smoothstep(2.69,3.18,clock));
 col+=vec3(1.,.62,.21)*touch*exp(-abs(edge)*9.-n.y*n.y*25.)*(.26+.35*land+.38*lum);
 float reflected=smoothstep(2.65,2.72,clock)*(1.-smoothstep(2.74,3.56,clock));
 col+=vec3(1.,.53,.27)*reflected*pow(sat(n.x+.22*z),6.)*cover*(.15+.52*land);
 if(age>=0.){
   float path=sat(.49*(1.-n.x)+.28*n.y*n.y);
   vec2 coord=.5+vec2(.39*n.x,.4*n.y*side);
   float reliefMap=(ht(coord)-.5)*.118+(ht(coord*3.2)-.5)*.055;
   float rough=(reliefMap+(land-.5)*.035+(grain-.5)*.038)*smoothstep(.005,.13,path);
   float until=path+rough-age;
   float solid=smoothstep(-.024,.018,until);
   float embers=exp(-abs(until)*64.)*pow(sat(b+.27*grain),3.)*smoothstep(.0,.07,age);
   col+=vec3(1.,.75,.41)*embers*1.45;
   float molten=exp(-abs(until)*47.)*smoothstep(.0,.07,age)*(.4+.6*c+grain*.42);
   float sparkle=pow(grain,5.)*exp(-abs(until)*21.);
   col+=cover*smoothstep(.0,.03,age)*(vec3(1.,.58,.18)*(molten+.8*sparkle)+vec3(.3,.6,1.)*sparkle*.73);
   col*=solid;alpha*=solid;
 }
 return vec4(clamp(col,0.,1.),alpha)*(1.-smoothstep(1.12,1.26,d0));
}
void main(){
 vec2 p=screen*size;
 float unit=scale*(1.+mobile*.07);
 vec2 q1=(p-c1)/(.788*unit),q2=(p-c2)/(.718*unit);
 float d1=length(q1),d2=length(q2);
 if(min(d1,d2)>1.26) discard;
 vec4 a=planet(p,q1,-1.);
 vec4 b=planet(p,q2,1.);
 // Permukaan terdekat menutupi yang jauh secara bertahap pada pertemuan atmosfer.
 // Alfa premultiplied menjaga cahaya kedua sisi tanpa garis potong di tengah.
 float w=smoothstep(-.12,.12,d1-d2);
 gl_FragColor=mix(a+b*(1.-a.a),b+a*(1.-b.a),w);
}`;
  function gpu(c) {
    const g = c.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: true,
    });
    if (!g) return null;
    try {
      const dbg = g.getExtension('WEBGL_debug_renderer_info');
      if (
        dbg &&
        /swiftshader|llvmpipe|software rasterizer/i.test(g.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
      )
        return null;
    } catch {}
    const pr = g.createProgram();
    function compile(type, code) {
      const s = g.createShader(type);
      g.shaderSource(s, code);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s));
      g.attachShader(pr, s);
      g.deleteShader(s);
    }
    compile(
      g.VERTEX_SHADER,
      'attribute vec2 pos;varying vec2 screen;void main(){screen=vec2(pos.x,-pos.y)*.5+.5;gl_Position=vec4(pos,0.,1.);}',
    );
    compile(g.FRAGMENT_SHADER, shader);
    g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(pr));
    g.useProgram(pr);
    const buf = g.createBuffer(),
      attr = g.getAttribLocation(pr, 'pos');
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(attr);
    g.vertexAttribPointer(attr, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture());
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, terrain);
    const un = {};
    for (const k of 'size scale axis c1 c2 clock age steer boost mobile'.split(' '))
      un[k] = g.getUniformLocation(pr, k);
    const sampling = 1.5;
    return {
      resize() {
        const q = Math.min(D, sampling, 1300 / Math.max(W, H));
        c.width = Math.round(W * q);
        c.height = Math.round(H * q);
        g.viewport(0, 0, c.width, c.height);
        g.uniform2f(un.size, W, H);
        g.uniform1f(un.scale, S);
        g.uniform2f(un.axis, A, B);
        g.uniform1f(un.mobile, small ? 1 : 0);
      },
      draw(a, b, age, px, py, lit) {
        g.uniform2f(un.c1, a.x, a.y);
        g.uniform2f(un.c2, b.x, b.y);
        g.uniform1f(un.clock, t);
        g.uniform1f(un.age, age);
        g.uniform2f(un.steer, px, py);
        g.uniform1f(un.boost, lit);
        g.clearColor(0, 0, 0, 0);
        g.clear(g.COLOR_BUFFER_BIT);
        g.drawArrays(g.TRIANGLES, 0, 3);
      },
    };
  }

  // Simpan koordinat tekstur dan pencahayaan agar tidak memproyeksikan ulang setiap bingkai.
  function software() {
    const raw = heights;
    const out = surface(1),
      o = out.getContext('2d', { willReadFrequently: true });
    out.className = 'planets';
    out.setAttribute('aria-hidden', 'true');
    globe.before(out);
    globe.hidden = true;
    let layers = [];
    function project(side) {
      const n = Math.min(680, Math.max(406, Math.round(S * 1.23))),
        c = surface(n),
        p = c.getContext('2d', { willReadFrequently: true }),
        img = p.createImageData(n, n),
        size = n * n;
      const uv = new Float32Array(size),
        rw = new Int32Array(size),
        mask = new Float32Array(size),
        mat = new Float32Array(size),
        light = new Float32Array(size),
        edge = new Float32Array(size),
        heat = new Float32Array(size),
        id = new Int32Array(size),
        alpha = new Uint8Array(size);
      const rand = seed(side + 555),
        angle = side < 0 ? -0.26 : 0.38,
        k = side < 0 ? -0.26 : -0.36,
        X = Math.cos(angle),
        Y = Math.sin(angle);
      let count = 0;
      const start = new Uint32Array(n + 1);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          if (!x) start[y] = count;
          const a = (x + 0.5 - n * 0.5) / (0.407 * n),
            b = (y + 0.5 - n * 0.5) / (0.407 * n),
            r = Math.sqrt(a * a + b * b);
          if (r > 1.226) continue;
          const z = Math.sqrt(Math.max(0, 1 - r * r)),
            u = -side * (A * a + B * b),
            v = -side * (A * b - B * a);
          const h = u * Math.cos(k) + v * Math.sin(k),
            sun = clamp(h - z * 0.68 + 0.082),
            ray = clamp(h / Math.max(0.1, r)) ** 3,
            dist = Math.abs(r - 1);
          const rim =
            (0.043 + ray) *
              (0.37 * Math.exp(-dist * 62) + 0.65 * Math.exp(-dist * 210) + 0.22 * Math.exp(-dist * 16)) +
            0.27 * Math.exp(-sq((u - Math.cos(k)) / 0.16) - sq((v - Math.sin(k)) / 0.19));
          if (r > 1 && rim < 0.002) continue;
          const i = count++;
          id[i] = 4 * (x + y * n);
          uv[i] = 672 * (0.5 + Math.atan2(X * a - Y * b, z) / TAU);
          rw[i] = 672 * Math.floor(335 * (0.5 + Math.asin(clamp(X * b + Y * a, -1, 1)) / Math.PI));
          const rough = erosion(u, v, side);
          mask[i] = rough + (rand() - 0.5) * 0.038 * smooth(0, 0.09, rough);
          mat[i] = r <= 1 ? sun : 0;
          light[i] = rim * off(1.1, 1.225, r);
          edge[i] = r <= 1 ? 1 : 0;
          heat[i] = Math.exp(-dist * 12 - v * v * 27) + 0.61 * clamp(u + 0.22 * z) ** 6;
          alpha[i] = r <= 1 ? 255 : Math.floor(255 * clamp(light[i] * 1.35));
        }
      start[n] = count;
      return (pt, age, px, py, lit) => {
        const pix = img.data,
          spin = 672 * (side < 0 ? 0.11 + 0.021 * t : 0.67 - 0.016 * t),
          hit = smooth(imp, imp + 0.07, t) * off(2.69, 3.18, t),
          bias = 0.92 + 0.28 * lit + side * (px * 0.19 + py * 0.075);
        const l = side < 0,
          red = l ? 98 : 254,
          green = l ? 156 : 185,
          blue = l ? 255 : 125;
        const sz = basePoint(side).radius / 0.407,
          dx = pt.x - sz / 2,
          dy = pt.y - sz / 2,
          ratio = n / sz;
        const pad = 2 + Math.ceil(n * tide()),
          top = clamp(Math.floor(-dy * ratio) - pad, 0, n),
          bot = clamp(Math.ceil((H - dy) * ratio) + pad, 0, n);
        const lo = clamp(Math.floor(-dx * ratio) - pad, 0, n),
          hi = clamp(Math.ceil((W - dx) * ratio) + pad, 0, n);
        for (let line = top; line < bot; line++) {
          const a0 = start[line],
            b0 = start[line + 1];
          if (a0 === b0) continue;
          const firstX = id[a0] / 4 - line * n,
            left = a0 + Math.max(0, lo - firstX),
            right = Math.min(b0, a0 + hi - firstX);
          for (let j = left; j < right; j++) {
            const at = id[j],
              dif = mask[j] - age;
            if (dif < -0.08) {
              pix[at + 3] = 0;
              continue;
            }
            let u = uv[j] + spin;
            if (u >= 672) u -= 672;
            const i = u | 0,
              row = rw[j],
              h = raw[row + i],
              h2 = raw[row + (i === 671 ? 0 : i + 1)],
              v = h + (h2 - h) * (u - i);
            const lum = light[j],
              a = mat[j] * bias,
              k = edge[j],
              surf = (0.09 + v * v * 0.66 + v * 0.32 + clamp(h - h2, -0.19, 0.19) * 0.53) * a;
            const wait = dif + (v - 0.5) * 0.035,
              litEdge = age < 0 ? 0 : clamp(1 - Math.abs(wait) * 20);
            const flash = heat[j] * hit * (0.23 + v * 0.33) + litEdge * litEdge * k;
            pix[at] = (3 + v * 5) * k + surf * (l ? 136 : 235) + lum * red + flash * 255;
            pix[at + 1] = (6 + v * 9) * k + surf * (l ? 183 : 192) + lum * green + flash * 147;
            pix[at + 2] = (12 + v * 17) * k + surf * (l ? 255 : 155) + lum * blue + flash * 71;
            pix[at + 3] = alpha[j] * smooth(-0.021, 0.014, wait) * (1 - 0.52 * hit * heat[j]);
          }
        }
        p.putImageData(img, 0, 0, lo, top, hi - lo, bot - top);
        const stretch = tide();
        o.save();
        if (stretch > 0) {
          const theta = Math.atan2(B, A);
          o.translate(pt.x, pt.y);
          o.rotate(theta);
          o.scale(1 + stretch, 1 / (1 + 0.68 * stretch));
          o.rotate(-theta);
          o.translate(-pt.x, -pt.y);
        }
        o.drawImage(c, dx, dy, sz, sz);
        o.restore();
      };
    }
    return {
      node: out,
      resize() {
        gfx(out, W, H);
        layers = [project(-1), project(1)];
      },
      draw(a, b, age, px, py, lit) {
        o.clearRect(0, 0, W, H);
        layers[0](a, age, px, py, lit);
        layers[1](b, age, px, py, lit);
      },
    };
  }
  function setupRenderer() {
    try {
      renderBodies = gpu(globe);
    } catch {
      renderBodies = null;
    }
    if (!renderBodies) renderBodies = software();
    globe.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (e.currentTarget === globe && renderBodies && !renderBodies.node) {
        renderBodies = software();
        renderBodies.resize();
        request();
      }
    });
  }
  function haze(g, x, y, r, color, intensity, ratio = 1) {
    if (intensity < 0.002 || r <= 0) return;
    g.save();
    g.globalAlpha = clamp(intensity);
    g.translate(x, y);
    g.scale(1, ratio);
    const m = g.createRadialGradient(0, 0, 0, 0, 0, r);
    m.addColorStop(0, color);
    m.addColorStop(0.16, color + 'ba');
    m.addColorStop(0.44, color + '52');
    m.addColorStop(0.8, color + '0f');
    m.addColorStop(1, color + '00');
    g.fillStyle = m;
    g.fillRect(-r, -r, r * 2, 2 * r);
    g.restore();
  }
  function star(g, x, y, size, color, a, big) {
    if (a < 0.009) return;
    if (big) {
      haze(g, x, y, size * 3.1, color, a * 0.34);
      g.fillStyle = color;
      g.globalAlpha = clamp(a);
      g.beginPath();
      g.moveTo(x, y - size);
      g.quadraticCurveTo(x + size * 0.11, y - size * 0.1, x + size * 0.87, y);
      g.quadraticCurveTo(x + size * 0.11, y + size * 0.1, x, y + size);
      g.quadraticCurveTo(x - size * 0.11, y + size * 0.1, x - size * 0.87, y);
      g.quadraticCurveTo(x - size * 0.11, y - size * 0.1, x, y - size);
      g.fill();
    } else {
      g.globalAlpha = clamp(a);
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, size, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  function createSky() {
    const rand = seed(2001);
    if (playing) {
      skyMap = surface(Math.round(W * D), Math.round(H * D));
      const g = skyMap.getContext('2d', { willReadFrequently: true });
      g.scale(D, D);
      haze(g, 0.41 * W, 0.62 * H, S * 0.84, '#274876', 0.2, 0.69);
      haze(g, 0.8 * W, 0.19 * H, S * 0.52, '#5d462e', 0.13);
      for (let i = 0; i < Math.min(1420, Math.round(W * H * 0.0022)); i++) {
        const x = rand() * W,
          y = rand() * H,
          s = rand() ** 4,
          bright = rand();
        star(g, x, y, 0.25 + s * 0.57, rand() < 0.18 ? warm : cold, 0.11 + bright * (0.22 + s * 0.3), false);
      }
      for (let i = 0; i < 11; i++)
        star(g, rand() * W, rand() * H, 1.3 + rand() * 1.7, i % 3 ? cold : warm, 0.28 + rand() * 0.33, true);
      far = [];
      for (let j = 0; j < 64; j++) far.push({ x: rand() * W, y: rand() * H, z: rand(), a: rand() * TAU });
    }
    // Titik akhir pecahan mengikuti sampul meski planet memenuhi layar.
    stars = [];
    const roll = seed(316);
    for (let i = 0; i < (small ? 72 : 139); i++) {
      const a = roll(),
        b = roll(),
        z = roll();
      if (
        b < 0.12 ||
        b > 0.91 ||
        (small ? b < 0.423 && a > 0.08 && a < 0.92 : a < 0.525 && a > 0.048 && b > 0.225 && b < 0.87)
      )
        continue;
      stars.push({
        x: a * W,
        y: b * coverHeight,
        z,
        r: 0.43 + z * 0.68,
        p: roll() * 0.37 + 0.34,
        warm: roll() < 0.2,
        dx: 0,
        dy: 0,
      });
    }
    const marks = small
      ? [
          [0.19, 0.128],
          [0.86, 0.28],
          [0.11, 0.58],
          [0.87, 0.54],
          [0.85, 0.8],
          [0.086, 0.77],
        ]
      : [
          [0.3, 0.18],
          [0.044, 0.58],
          [0.866, 0.255],
          [0.937, 0.64],
          [0.57, 0.385],
          [0.47, 0.796],
          [0.155, 0.18],
        ];
    marks.forEach(([x, y], j) =>
      stars.push({
        x: x * W,
        y: y * coverHeight,
        z: 1,
        r: j % 2 ? 3.4 : 4.1,
        p: 0.96,
        warm: j % 3 !== 1,
        big: true,
        dx: 0,
        dy: 0,
      }),
    );
  }
  // Sampel glif pada posisi dan garis dasar judul akhir, termasuk setelah rotasi layar.
  function shape() {
    const c = surface(Math.ceil(W * 2), Math.ceil(H * 2)),
      p = c.getContext('2d', { willReadFrequently: true });
    const out = [],
      bb = stage.getBoundingClientRect(),
      rnd = seed(71267);
    p.scale(2, 2);
    names.forEach((el, index) => {
      const rc = el.getBoundingClientRect(),
        base = el.querySelector('i').getBoundingClientRect(),
        font = getComputedStyle(el);
      p.clearRect(0, 0, W, H);
      p.font = font.fontWeight + ' ' + font.fontSize + ' ' + font.fontFamily;
      p.fillStyle = 'white';
      p.letterSpacing = font.letterSpacing;
      const x = rc.left - bb.left,
        y = base.top - bb.top,
        copy = el.textContent;
      const wid = p.measureText(copy).width;
      p.save();
      p.translate(x, y);
      p.scale(rc.width / wid, 1);
      p.fillText(copy, 0, 0);
      p.restore();
      const a = p.getImageData(0, 0, c.width, c.height).data,
        step = clamp(W * (small ? 0.0041 : 0.00235), 1.48, 2.65);
      for (let v = Math.max(0, rc.top - bb.top - 5); v < rc.bottom - bb.top + 6; v += step) {
        for (let u = Math.max(0, x - 6); u < x + rc.width + 8; u += step) {
          const tx = u + rnd() * step * 0.82,
            ty = v + rnd() * step * 0.82;
          if (a[4 * (Math.round(ty * 2) * c.width + Math.round(tx * 2)) + 3] > 108)
            out.push({ x: tx, y: ty, kind: index, progress: clamp((tx - x) / rc.width) });
        }
      }
    });
    return out;
  }
  function releasePoint(random, visible, early) {
    const side = random() < 0.5 ? -1 : 1,
      q = basePoint(side);
    let u, v, x, y;
    for (let i = 0; i < 100; i++) {
      const theta = (random() - 0.5) * Math.PI * (early ? 0.28 : 1.6),
        r = early ? 1 - 0.26 * random() : Math.sqrt(random());
      u = Math.cos(theta) * r;
      v = Math.sin(theta) * r;
      x = q.cx - side * S * 0.026 * A - q.radius * side * (A * u - B * v);
      y = q.cy - side * S * 0.026 * B - q.radius * side * (B * u + A * v);
      if (!visible || (x > 1 && x < W - 1 && y > 1 && y < H - 1)) break;
    }
    const at = peel + life * releaseTime(clamp(erosion(u, v, side) + (random() - 0.5) * 0.018, 0.001, 0.98));
    return { x, y, at, u, v, side };
  }
  function buildParticles() {
    const rnd = seed(47129),
      dots = shape();
    targets = [];
    grains = [];
    sparks = [];
    const stream = [...dots, ...stars.map((s, i) => ({ x: s.x, y: s.y, kind: 2, progress: rnd(), ref: i }))];
    stream.forEach((z) => {
      const e = releasePoint(rnd, true, rnd() < 0.21);
      const dx = (e.x - CX) / S,
        dy = (e.y - CY) / S;
      const left = e.side < 0;
      const arc = (left ? 1 : -1) * (0.076 + 0.24 * rnd()),
        depth = 0.6 + rnd() * 0.54;
      const time =
        z.kind === 2 ? 4.57 + 0.98 * rnd() : 4.49 + 0.3 * z.progress + z.kind * 0.175 + 0.21 * rnd();
      const at = e.at + (rnd() - 0.5) * 0.046;
      const ex = e.x + S * (dx * 0.13 - B * arc + (rnd() - 0.5) * 0.19);
      const ey = e.y + S * (dy * 0.11 + A * arc + (rnd() - 0.5) * 0.19);
      const scale = small ? 0.93 : 1;
      const gold = z.kind === 2 ? stars[z.ref].warm : z.kind === 1;
      targets.push({
        ...z,
        sx: e.x,
        sy: e.y,
        at,
        ex,
        ey,
        hx: z.x + S * ((left ? 0.26 : 0.13) + rnd() * 0.13),
        hy: z.y + S * ((left ? 0.19 : -0.19) * scale + (rnd() - 0.5) * 0.078),
        done: Math.max(at + 0.76, time),
        sz: (0.58 + 0.55 * rnd()) * scale,
        ink: gold ? warm : cold,
        depth,
        shade: rnd(),
        star: z.kind === 2,
      });
    });
    const budget = Math.min(1, (small ? 440 : 740) / S) * (renderBodies?.node ? 0.76 : 1);
    for (let i = 0; i < (small ? 3350 : 5800) * Math.max(0.63, budget); i++) {
      const e = releasePoint(rnd, true, false),
        s = rnd(),
        d = rnd(),
        d0 = e.side < 0 ? 1 : -1;
      const x = e.x - CX,
        y = e.y - CY;
      const vx = (x * 0.32 + S * ((rnd() - 0.5) * 0.28 - B * d0 * 0.16)) * (0.36 + d);
      const vy = (y * 0.3 + S * ((rnd() - 0.5) * 0.28 + A * d0 * 0.16)) * (0.36 + d);
      grains.push({
        ...e,
        vx,
        vy,
        shard: i % 24 === 0,
        z: d,
        spin: s * 8 + d * 3,
        r: (small ? 0.86 : 1) * (0.42 + s * s * 1.45),
        duration: 0.47 + d * 0.66,
        drift: (rnd() - 0.5) * 0.2,
        shine: rnd(),
      });
    }
    const dir = Math.atan2(A, -B);
    for (let i = 0; i < (small ? 315 : 516); i++) {
      const a = dir + Math.PI * (i % 2) + (rnd() - 0.5) * (i % 3 ? 1.05 : 6.28);
      const s = 0.22 + 0.89 * rnd(),
        p = rnd();
      sparks.push({
        x: Math.cos(a) * s * S,
        y: Math.sin(a) * s * S,
        a: imp + 0.033 + rnd() * 0.244,
        life: 0.52 + rnd() * 0.87,
        r: 0.31 + 0.72 * p,
        gold: rnd() < 0.82,
      });
    }
  }

  function makeShock() {
    const n = small ? 520 : 800;
    streak = surface(n);
    const g = streak.getContext('2d', { willReadFrequently: true });
    const i = g.createImageData(n, n),
      p = i.data,
      n2 = n / 2,
      r = n * 0.415,
      rnd = seed(6);
    const sin = Math.sin,
      exp = Math.exp;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const dx = x - n2,
          dy = y - n2,
          dist = Math.sqrt(dx * dx + dy * dy) / r;
        if (dist > 1.15 || dist < 0.54) continue;
        const k = Math.atan2(dy, dx),
          a = sin(k * 8 + dist * 7),
          b = sin(k * 17 + a * 4),
          c = sin(k * 37 + dist * 76 + b * 2),
          d = sin(k * 96 + b * 9 + dist * 166),
          e = sin(172 * k + dist * 334 + c * 3);
        const f = 0.24 * a + 0.19 * b + 0.16 * c + 0.13 * d + 0.13 * e + 0.16 * (rnd() - 0.5);
        const h = dist - 1 + 0.009 * f,
          m = 0.57 + 0.41 * sin(k * 2 + 0.7) ** 2;
        const core = exp(-sq(h * 297)) * 0.86 + exp(-Math.abs(h) * 76) * 0.45;
        const layer =
          exp(-sq((h + 0.021 + f * 0.017) * 97)) * 0.32 + exp(-sq((h + 0.042 + f * 0.04) * 63)) * 0.14;
        const air = exp(-Math.abs(h) * 14) * (0.18 + 0.1 * f);
        const spray = clamp(-h * 17) * exp(h * 11) * (f + 0.47) * 0.45;
        const k0 = 4 * (x + n * y);
        p[k0] = 134 + core * 134 + f * 32;
        p[k0 + 1] = 184 + core * 89 + f * 8;
        p[k0 + 2] = 240 + core * 44;
        p[k0 + 3] = 255 * clamp((core + air + layer + spray) * m * (0.82 + f * 0.45));
      }
    g.putImageData(i, 0, 0);
    lum = surface(600);
    const v = lum.getContext('2d', { willReadFrequently: true });
    v.translate(300, 300);
    v.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 150; j++) {
      const a = rnd() * TAU,
        l = 39 + 238 * rnd() ** 3,
        w = 0.18 + rnd() * 0.7;
      v.save();
      v.rotate(a);
      const line = v.createLinearGradient(0, 0, l, 0);
      line.addColorStop(0, '#fffffac8');
      line.addColorStop(0.29, '#ffd9a162');
      line.addColorStop(1, '#ffab4500');
      v.fillStyle = line;
      v.beginPath();
      v.moveTo(0, -w * 0.3);
      v.lineTo(l, w);
      v.lineTo(l, -w);
      v.closePath();
      v.fill();
      v.restore();
    }
  }
  // Kilatan dan gelombang tidak dapat aktif sebelum dua tepi bersentuhan.
  function impact() {
    const age = t - imp;
    if (age < 0 || age > 1.67) return;
    const fade = smooth(0, 0.07, age),
      hot = fade * off(0.068, 0.39, age),
      dim = fade * off(0.18, 1.45, age);
    ctx.save();
    ctx.translate(CX, CY);
    ctx.globalCompositeOperation = 'lighter';
    if (age > 0.045 && age < 1.07) {
      const p = clamp((age - 0.045) / 0.91),
        r = S * 0.92 * (1 - (1 - p) ** 1.64);
      ctx.globalAlpha = smooth(0, 0.08, p) * off(0.37, 1, p) * 0.9;
      const size = r / 0.415;
      ctx.drawImage(streak, -size / 2, -size / 2, size, size);
      ctx.globalAlpha *= 0.32;
      ctx.rotate(0.22);
      ctx.drawImage(streak, -size * 0.451, -size * 0.451, size * 0.902, size * 0.902);
      ctx.rotate(-0.22);
    }
    ctx.save();
    ctx.rotate(Math.atan2(A, -B));
    // Kilatan pendek mengembang dari titik kontak, tanpa sorot lurus melintasi layar.
    const spread = smooth(0, 0.42, age);
    haze(ctx, 0, 0, S * (0.28 + spread * 0.22), '#fb934c', dim * 0.46, 0.54);
    haze(ctx, 0, 0, S * (0.11 + spread * 0.19), '#ffdd9f', dim * 0.69, 0.56);
    haze(ctx, 0, 0, S * (0.075 + spread * 0.12), '#fff5d9', hot * 0.85, 0.66);
    ctx.restore();
    const r = S * (0.21 + age * 0.92);
    ctx.globalAlpha = dim * 0.7;
    ctx.drawImage(lum, -r, -r, 2 * r, 2 * r);
    haze(ctx, 0, 0, S * 0.9, '#e9b87f', 0.28 * hot);
    haze(ctx, 0, 0, S * (0.23 + 0.19 * hot), '#ffb359', 0.61 * dim);
    haze(ctx, 0, 0, S * (0.115 + 0.17 * hot), '#fff2cf', dim);
    haze(ctx, 0, 0, S * (0.075 + 0.125 * hot), '#fffaf0', hot);
    ctx.restore();
  }
  function flying() {
    ctx.globalCompositeOperation = 'lighter';
    if (t < 4.38) {
      for (const s of sparks) {
        const u = (t - s.a) / s.life;
        if (u < 0 || u >= 1) continue;
        const p = 1 - (1 - u) ** 2.27,
          v = Math.max(0, p - 0.052 * (1 - u));
        ctx.globalAlpha = 0.92 * off(0.03, 1, u);
        ctx.strokeStyle = s.gold ? '#ffbd71' : cold;
        ctx.lineWidth = s.r;
        ctx.beginPath();
        ctx.moveTo(CX + s.x * v, CY + s.y * v);
        ctx.lineTo(CX + s.x * p, CY + s.y * p);
        ctx.stroke();
      }
    }
    if (t > peel - 0.1 && t < 5.63) {
      let prev = '';
      for (const s of grains) {
        const u = (t - s.at) / s.duration;
        if (u < -0.055 || u > 1) continue;
        const v = Math.max(0, u),
          j = v * (1.31 - 0.41 * v);
        const x = s.x + s.vx * j + S * s.drift * j * j,
          y = s.y + s.vy * j - S * s.drift * j * j * 0.9;
        const r = s.r * (1 - 0.82 * v);
        ctx.globalAlpha = clamp((u + 0.055) * 20) * (0.4 + 0.58 * s.shine) * off(0.12, 0.995, u);
        const clr = s.shine < 0.27 ? '#93bffa' : s.shine < 0.74 ? '#ffaf58' : '#ffe6b0';
        if (clr !== prev) ctx.fillStyle = prev = clr;
        if (s.shard) {
          // Pecahan di depan memutar dua sisi dan mendingin menjadi debu.
          const heading = s.spin + v * (s.side * 6.5 + s.drift * 13);
          const length = (small ? 4.3 : 6.8) * (1 + s.z * 1.1) * off(0.14, 0.94, v);
          const w = length * (0.11 + 0.34 * Math.abs(Math.cos(heading * 1.37)));
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(heading);
          ctx.fillStyle = s.side < 0 ? '#a5d1fc' : '#f8b564';
          ctx.beginPath();
          ctx.moveTo(-length * 0.72, 0);
          ctx.lineTo(-length * 0.15, -w);
          ctx.lineTo(length * 0.68, w * 0.08);
          ctx.lineTo(length * 0.13, w * 0.85);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha *= 0.28 + 0.6 * Math.abs(Math.sin(heading));
          ctx.fillStyle = '#fff5d6';
          ctx.beginPath();
          ctx.moveTo(-length * 0.72, 0);
          ctx.lineTo(-length * 0.15, -w);
          ctx.lineTo(length * 0.68, w * 0.08);
          ctx.fill();
          ctx.restore();
        } else if (s.shine > 0.925 && s.r > 0.95) {
          ctx.strokeStyle = clr;
          ctx.lineWidth = r * 0.89;
          ctx.beginPath();
          ctx.moveTo(x - s.vx * 0.02, y - s.vy * 0.02);
          ctx.lineTo(x, y);
          ctx.stroke();
        } else ctx.fillRect(x - r / 2, y - r / 2, r, r);
      }
    }
    ctx.globalAlpha = 1;
    if (t > peel - 0.1 && t < 5.7)
      for (const s of targets) {
        if (t < s.at) continue;
        const u = clamp((t - s.at) / (s.done - s.at)),
          v = 1 - u;
        const z = u * u * (3 - 2 * u),
          l = 1 - z;
        const x = l * (l * l * s.sx + 3 * l * z * s.ex + 3 * z * z * s.hx) + z * z * z * s.x;
        const y = l * (l * l * s.sy + 3 * l * z * s.ey + 3 * z * z * s.hy) + z * z * z * s.y;
        const race = (u * (1 - u) * 6 * (0.009 + 0.012 * s.shade)) / (s.done - s.at);
        const vx = 3 * (l * l * (s.ex - s.sx) + 2 * l * z * (s.hx - s.ex) + z * z * (s.x - s.hx)) * race;
        const vy = 3 * (l * l * (s.ey - s.sy) + 2 * l * z * (s.hy - s.ey) + z * z * (s.y - s.hy)) * race;
        const spark = clamp(v * 2),
          strength = s.star
            ? off(s.done - 0.11, s.done + 0.1, t)
            : off(4.78 + s.kind * 0.21 + s.progress * 0.18, 5.13 + s.kind * 0.19 + s.progress * 0.1, t);
        if (strength < 0.004) continue;
        const op = clamp((t - s.at) * 15) * strength;
        const size = s.sz * (0.96 + spark * 0.39) * s.depth * (1 + 0.57 * Math.sin(u * Math.PI) * s.shade);
        const tone = u < 0.36 ? (s.shade > 0.2 ? '#ffcb88' : cold) : s.ink;
        if (u < 0.98 && s.shade < 0.67) {
          ctx.strokeStyle = tone;
          ctx.lineWidth = size * 0.77;
          ctx.globalAlpha = op * (0.16 + 0.25 * s.depth);
          ctx.beginPath();
          ctx.moveTo(x - vx, y - vy);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
        ctx.fillStyle = tone;
        ctx.globalAlpha = op * (0.6 + 0.4 * s.shade);
        const d = size * (1.46 + 0.25 * z);
        ctx.fillRect(x - d / 2, y - d / 2, d, d);
        if (s.shade > 0.927 && u < 0.98) haze(ctx, x, y, size * 5.7, tone, 0.46 * op * off(0.87, 0.98, u));
      }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function decorate(dt) {
    sky.clearRect(0, 0, W, H);
    const intro = off(2.82, 4.55, t),
      px = (cursor.u - CX) / CX,
      py = (cursor.v - CY) / CY;
    if (intro > 0.001) {
      sky.globalAlpha = intro * (0.5 + 0.5 * smooth(0, 0.55, t));
      sky.drawImage(skyMap, 0, 0, W, H);
      sky.globalAlpha = 1;
      const travel = clamp((t - imp - 0.045) / 0.91);
      const wave = S * 0.92 * (1 - (1 - travel) ** 1.64);
      for (const s of far) {
        const x = s.x + 9 * s.z * px * cursor.alpha,
          y = s.y + 8 * s.z * py * cursor.alpha;
        const d = Math.max(1, Math.hypot(x - CX, y - CY));
        const echo =
          travel > 0 && travel < 1
            ? (S * 0.051 * Math.exp(-sq((d - wave) / (0.053 * S))) * (1 - travel) * (0.4 + s.z)) / d
            : 0;
        star(
          sky,
          x + (x - CX) * echo,
          y + (y - CY) * echo,
          0.54 + s.z * 0.52,
          s.z > 0.33 ? cold : warm,
          (0.41 + 0.22 * Math.sin(t * 2 + s.a)) * intro,
          false,
        );
      }
    }
    const on = smooth(4.85, 5.98, t) * cursor.alpha,
      follow = 1 - Math.exp(-dt * 10),
      pulse = cursor.pulse;
    if (t > 4.3) {
      for (const s of stars) {
        const dx = s.x - cursor.x,
          dy = s.y - cursor.y,
          d = Math.max(1, Math.hypot(dx, dy));
        const q = (on * (small ? 29 : 49) * (1 + s.z) * clamp(1 - d / (small ? 96 : 158)) ** 1.83) / d;
        const ex = s.x - cursor.px,
          ey = s.y - cursor.py,
          r = Math.max(1, Math.hypot(ex, ey));
        const imp = (pulse * 46 * Math.exp(-sq((r - (1 - pulse) * (small ? 146 : 291)) / 46))) / r;
        const xx = dx * q - px * (2 + s.z * 8) * on + ex * imp,
          yy = dy * q - py * (2 + s.z * 6) * on + ey * imp;
        s.dx += (xx - s.dx) * follow;
        s.dy += (yy - s.dy) * follow;
        const a = smooth(s.done - 0.1, s.done + 0.09, t),
          k = s.big ? 0.89 + 0.11 * Math.sin(stellarTime * 1.44 + s.x) : 1;
        star(
          sky,
          s.x + s.dx,
          s.y + s.dy,
          s.r * mix(0.35, 1, a),
          s.warm ? '#e3c288' : '#dceeff',
          s.p * (0.71 + 0.29 * on) * a * k,
          s.big,
        );
      }
    }
    if (!reduced.matches && t > 5.78) {
      const v = ((t - 5.78 + fin) % 19.6) / 1.57;
      if (v < 1) {
        const m = 1 - (1 - v) ** 1.46;
        const x = W * (small ? 0.98 : 0.91) - m * W * 0.335,
          y = coverHeight * (small ? 0.435 : 0.13) + m * W * 0.11,
          op = smooth(0, 0.23, v) * off(0.54, 1, v);
        sky.save();
        sky.translate(x, y);
        sky.rotate(-0.317);
        haze(sky, 0, 0, 12, cold, op * 0.45);
        const l = sky.createLinearGradient(0, 0, W * 0.13, 0);
        l.addColorStop(0, '#fff6dc');
        l.addColorStop(0.33, '#cfe4ffa1');
        l.addColorStop(1, '#b7daf500');
        sky.fillStyle = l;
        sky.globalAlpha = op;
        sky.fillRect(0, -0.6, W * 0.13, 1.2);
        star(sky, 0, 0, 1.65, white, op, false);
        sky.restore();
      }
    }
  }
  // Titik hilang dari gelombang berubah menjadi pendar di belakang potret.
  // Koordinat diambil sekali dari CSS agar jalurnya mengikuti pergantian layout.
  let focusX = 0,
    focusY = 0;
  function carryLight() {
    if (t < 3.42 || t >= 6.24) return;
    const progress = clamp((t - 3.42) / 2.82);
    const gather = smooth(0.02, 0.58, progress);
    const opacity = smooth(0, 0.22, progress) * off(0.7, 1, progress);
    const angle = small ? -1 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (small ? 43 : 76); i++) {
      const seed = (i * 0.61803399) % 1;
      const u = smooth(0.08 + seed * 0.18, 0.69 + seed * 0.22, progress);
      const q = 1 - u;
      const radius = S * (0.046 + seed * 0.165) * (1 - 0.94 * u);
      const spin = angle * (i * 2.4 - u * (1.4 + seed * 1.7));
      const x = CX + (focusX - CX) * u + radius * Math.cos(spin);
      const y = CY + (focusY - CY) * u + radius * Math.sin(spin) * 0.74 - S * 0.15 * u * q * 4;
      const size = (0.65 + seed * 1.64) * (0.65 + Math.sin(u * Math.PI) * 0.55);
      ctx.globalAlpha = opacity * (0.26 + 0.52 * seed);
      ctx.fillStyle = u > 0.45 ? '#a8d7ff' : '#ffe1a2';
      ctx.beginPath();
      ctx.arc(x, y, size, 0, TAU);
      ctx.fill();
      if (i % 6 === 0) haze(ctx, x, y, size * 7, cold, 0.26 * opacity);
    }
    const m = smooth(0.21, 0.85, progress);
    const ax = mix(CX, focusX, m),
      ay = mix(CY, focusY, m) - S * 0.6 * m * (1 - m);
    haze(ctx, ax, ay, S * (0.15 + 0.19 * gather), warm, 0.13 * opacity * (1 - m));
    haze(ctx, ax, ay, S * (0.1 + 0.34 * m), cold, 0.35 * opacity * m);
    haze(ctx, ax, ay, S * 0.09, '#e8f1ff', 0.29 * opacity * m);
    ctx.restore();
  }

  function reveal() {
    const ink1 = smooth(4.835, 5.137, t),
      ink2 = smooth(5.02, 5.345, t),
      ph = smooth(5.44, 6.32, t),
      gain = cursor.alpha;
    const tx = cursor.u - cursor.x,
      ty = cursor.v - cursor.y;
    tail.style.width = Math.min(85, Math.hypot(tx, ty)) + 'px';
    tail.style.opacity = 0.93 * gain;
    tail.style.transform =
      'translate(' + cursor.x + 'px,' + cursor.y + 'px) rotate(' + Math.atan2(ty, tx) + 'rad)';
    if (t <= 3.8 && lastSize <= 3.8) return;
    const px = clamp((cursor.u - CX) / CX, -1, 1) * gain,
      py = clamp((cursor.v - CY) / CY, -1, 1) * gain;
    const vars = {
      '--paper': smooth(3.8, 5.51, t),
      '--ink1': ink1,
      '--ink2': ink2,
      '--profile': ph,
      '--greeting': smooth(5.35, 5.95, t),
      '--typeon': smooth(5.61, 6.23, t),
      '--indication': smooth(5.75, 6.4, t),
      '--shade': px * 5 + 'px ' + (py * 4 + 2) + 'px 6px #0007146e',
    };
    for (const k in vars) stage.style.setProperty(k, vars[k]);
    if (playing) {
      dock.style.setProperty('--indication', vars['--indication']);
      dock.toggleAttribute('data-ready', t >= 5.75);
    }
    const arrival = smooth(5.01, 5.76, t) * off(5.98, 6.4, t);
    light.style.opacity = clamp(arrival * 0.85 + gain * ph);
    light.style.transform =
      'translate(calc(-50% - ' +
      px * lightRange +
      'px),calc(-50% - ' +
      py * coverHeight * (small ? 0.09 : 0.15) +
      'px))';
    portrait.style.filter =
      'drop-shadow(' +
      -px * 4 +
      'px -2px 11px rgba(137,182,241,' +
      (0.15 + 0.24 * gain) +
      ')) drop-shadow(' +
      px * 10 +
      'px 6px 9px #03091875)';
    if (t > 4.46 && t < 5.62) {
      const m = clamp((t - 4.46) / 1.16);
      haze(
        ctx,
        (small ? 0.06 : 0.03) * W + m * W * (small ? 0.88 : 0.59),
        coverHeight * (small ? 0.235 : 0.438),
        S * 0.32,
        '#8cbbfc',
        0.18 * Math.sin(Math.PI * m),
        0.73,
      );
    }
    for (const el of glass) {
      const x = (cursor.x - el.anchorX) / el.sizeX,
        hot = gain > 0.25 && x >= 0 && x <= 1 && cursor.y < H * (small ? 0.095 : 0.125);
      el.style.setProperty('--gloss', (hot ? x * 100 : 50 - 39 * px) + '%');
    }
  }

  // Jalankan kilau di kompositor, terpisah dari siklus render planet dan partikel.
  const shines = new Map();
  function shine(el, automatic = false) {
    if (playing || reduced.matches || !el.animate || shines.has(el)) return;
    if (!window.KeyframeEffect || !('pseudoElement' in KeyframeEffect.prototype)) return;
    const motion = el.animate([{ transform: 'translateX(-110%)' }, { transform: 'translateX(110%)' }], {
      pseudoElement: '::before',
      duration: el.classList.contains('cv') ? 850 : 950,
      delay: automatic ? 150 : 0,
      easing: 'cubic-bezier(.35,0,.32,1)',
    });
    shines.set(el, motion);
    motion.oncancel = motion.onfinish = () => shines.delete(el);
  }
  for (const el of glass) {
    const control = el.closest('nav') || el;
    control.addEventListener('pointerenter', () => shine(el));
    control.addEventListener('focusin', () => shine(el));
  }

  function display(dt) {
    const g = cursor,
      lag = 1 - Math.exp(-dt * (g.over ? 11 : 5.4));
    g.u += (g.x - g.u) * lag;
    g.v += (g.y - g.v) * lag;
    g.alpha += ((g.over && !reduced.matches ? 1 : 0) - g.alpha) * lag;
    g.pulse = clamp(g.pulse - dt / 0.67);
    const px = ((g.u - CX) / CX) * g.alpha,
      py = ((g.v - CY) / CY) * g.alpha;
    wind += ((-B * px + A * py) * 0.66 - wind) * lag;
    force += ((g.down ? 1 : 0.11 * g.alpha) - force) * lag;
    decorate(dt);
    ctx.clearRect(0, 0, W, H);
    const age = front((t - peel) / life),
      displayPlanet = age < 1.1;
    const planetCanvas = renderBodies?.node || globe;
    planetCanvas.style.visibility = displayPlanet ? 'visible' : 'hidden';
    if (displayPlanet && renderBodies)
      renderBodies.draw(travel(basePoint(-1)), travel(basePoint(1)), age, px, py, g.alpha + 0.35 * force);
    if (t > imp && t < 5.72) {
      impact();
      flying();
    }
    if (playing) carryLight();
    reveal();
    lastSize = t;
    const phase =
      t < imp
        ? 'approach'
        : t < peel
          ? 'impact'
          : t < 4.27
            ? 'release'
            : t < 5.345
              ? 'assemble'
              : t < 5.44
                ? 'signature'
                : t < end
                  ? 'portrait'
                  : 'cover';
    if (stage.dataset.phase !== phase) stage.dataset.phase = phase;
  }
  function finish() {
    const completed = playing && t >= end;
    const returnFocus = skip === document.activeElement;
    playing = false;
    t = end;
    fin = 0;
    introRoot.classList.remove('incursion');
    skip.hidden = true;
    replay.hidden = reduced.matches;
    try {
      sessionStorage.setItem(sessionKey, '1');
    } catch {}
    // Bebaskan buffer besar setelah intro sekali putar.
    renderBodies = null;
    heights = streak = lum = skyMap = null;
    targets = [];
    grains = [];
    sparks = [];
    for (const c of all('.planets')) {
      c.hidden = true;
      c.width = c.height = 1;
    }
    if (returnFocus) $('#nama').focus({ preventScroll: true });
    if (ready) {
      // Sesuaikan tinggi tanpa meregangkan kanvas atau memindahkan bintang yang sudah tiba.
      if (H !== coverHeight) {
        H = coverHeight;
        CY = H / 2;
        gfx(field, W, H);
        gfx(back, W, H);
      }
      display(0);
      request();
    }
    if (completed) for (const el of glass) shine(el, true);
  }
  function request() {
    if (ready && visible && !document.hidden && !raf) raf = requestAnimationFrame(frame);
  }
  function frame(tm) {
    raf = 0;
    if (!visible || document.hidden || !ready) return;
    const dt = previous
      ? clamp((tm - previous) * 0.001, 0, t > imp - 0.15 && t < imp + 0.29 ? 0.068 : 0.11)
      : 0.016;
    previous = tm;
    if (
      !playing &&
      cursor.alpha < 0.002 &&
      !cursor.over &&
      !cursor.pulse &&
      previous - lastStill < 48 &&
      fin > 1.05
    ) {
      previous -= dt * 1000;
      request();
      return;
    }
    lastStill = tm;
    stellarTime += dt;
    if (playing) {
      const speed = 1 + (force * 1.06 + cursor.alpha * 0.087) * off(1.94, imp, t);
      t = Math.min(end, t + dt * speed);
      if (t >= end || reduced.matches || location.hash) {
        finish();
        return;
      }
    } else if (t === end) fin += dt;
    display(dt);
    const still =
      cursor.pulse > 0 ||
      (cursor.over
        ? cursor.alpha < 0.998 || Math.hypot(cursor.x - cursor.u, cursor.y - cursor.v) > 0.05
        : cursor.alpha > 0.003);
    if (playing || still || (!reduced.matches && t === end)) request();
    else previous = 0;
  }
  function layout() {
    const box = stage.getBoundingClientRect();
    if (!box.width || !box.height) return;
    W = box.width;
    coverHeight = box.height;
    H = skyLayer.getBoundingClientRect().height;
    small = W <= 615;
    lightRange = small ? W * 0.26 : portrait.clientWidth * 0.486;
    CX = W / 2;
    CY = H / 2;
    S = Math.min(W, H);
    A = small ? 0.537 : 0.849;
    B = -Math.sqrt(1 - A * A);
    for (const el of glass) {
      const b = el.getBoundingClientRect();
      el.anchorX = b.left - box.left;
      el.sizeX = b.width;
    }
    focusX = light.offsetLeft;
    focusY = light.offsetTop;
    D = Math.min(clamp(devicePixelRatio || 1, 1, 2), Math.sqrt(2400000 / (W * H)));
    gfx(field, W, H);
    gfx(back, W, H);
    createSky();
    if (playing) {
      renderBodies.resize();
      buildParticles();
      for (const s of targets) if (s.star) stars[s.ref].done = s.done;
    } else for (const s of stars) s.done = 5;

    cursor.x = cursor.u = CX;
    cursor.y = cursor.v = CY;
    ready = true;
    previous = 0;
    display(0.016);
    request();
  }
  function move(e) {
    if (reduced.matches || !ready) return;
    const b = stage.getBoundingClientRect();
    cursor.x = clamp(e.clientX - b.left, 0, W);
    cursor.y = clamp(e.clientY - b.top, 0, H);
    if (!cursor.over) {
      cursor.u = cursor.x;
      cursor.v = cursor.y;
    }
    cursor.over = true;
    stage.classList.add('guided');
    request();
  }
  function leave() {
    clearTimeout(touchOff);
    cursor.over = false;
    cursor.down = false;
    stage.classList.remove('guided');
    request();
  }
  stage.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0 || reduced.matches || e.target.closest('a,button')) return;
    clearTimeout(touchOff);
    move(e);
    cursor.down = true;
    cursor.px = cursor.x;
    cursor.py = cursor.y;
    cursor.pulse = t > 4.6 ? 1 : 0;
    if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', move);
  dock.addEventListener('pointermove', (e) => {
    if (scrollY < 25) move(e);
  });
  dock.addEventListener('pointerleave', leave);
  stage.addEventListener('pointerup', (e) => {
    cursor.down = false;
    if (e.pointerType !== 'mouse') touchOff = setTimeout(leave, 900);
    else if (
      e.clientX < stage.getBoundingClientRect().left ||
      e.clientX > stage.getBoundingClientRect().right
    )
      leave();
  });
  stage.addEventListener('pointercancel', leave);
  stage.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !cursor.down) leave();
  });
  window.addEventListener('blur', leave);
  skip.hidden = !playing;
  skip.onclick = finish;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && playing) finish();
  });
  window.addEventListener('hashchange', () => {
    if (playing) finish();
  });
  window.addEventListener(
    'scroll',
    () => {
      if (playing && window.scrollY > stage.clientHeight * 0.42) finish();
    },
    { passive: true },
  );
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    if (!document.hidden) request();
  });
  if ('IntersectionObserver' in window)
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        previous = 0;
        if (!visible && playing) finish();
        else if (visible) request();
      },
      { threshold: 0 },
    ).observe(stage);
  reduced.addEventListener('change', () => {
    leave();
    if (reduced.matches) {
      for (const anim of shines.values()) anim.cancel();
      finish();
    }
  });
  const resize = new ResizeObserver(() => {
    if (!ready) return;
    const r = stage.getBoundingClientRect();
    const h = skyLayer.getBoundingClientRect().height;
    if (Math.abs(r.width - W) > 0.15 || Math.abs(r.height - coverHeight) > 0.15 || Math.abs(h - H) > 0.15)
      layout();
  });
  resize.observe(stage);
  resize.observe(skyLayer);

  async function init() {
    const timeout = setTimeout(() => {
      if (playing) finish();
    }, 7200);
    try {
      if (playing) {
        terrain.src = stage.dataset.terrain;
        await Promise.all([terrain.decode(), document.fonts.ready, $('.photo img').decode()]);
        if (playing && shouldPlay()) {
          readHeights();
          makeShock();
          setupRenderer();
        } else finish();
      } else finish();
      layout();
    } catch {
      finish();
      if (!ready) layout();
    } finally {
      clearTimeout(timeout);
    }
  }
  // Pakai ulang pendengar dan langit tanpa memuat ulang halaman.
  replay.addEventListener('click', () => {
    if (!ready || playing || reduced.matches) return;
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: 'instant' });
    leave();
    for (const anim of shines.values()) anim.cancel();
    for (const c of all('.planets')) if (c !== globe) c.remove();
    const fresh = globe.cloneNode(false);
    globe.replaceWith(fresh);
    globe = fresh;
    globe.hidden = false;
    ready = false;
    playing = true;
    t = previous = lastSize = fin = force = wind = cursor.alpha = cursor.pulse = 0;
    dock.removeAttribute('data-ready');
    dock.style.removeProperty('--indication');
    for (const key of ['paper', 'ink1', 'ink2', 'profile', 'greeting', 'typeon', 'indication'])
      stage.style.removeProperty('--' + key);
    light.style.opacity = tail.style.opacity = '0';
    introRoot.classList.add('incursion');
    skip.hidden = false;
    replay.hidden = true;
    skip.focus({ preventScroll: true });
    init();
  });
  reduced.addEventListener('change', () => {
    replay.hidden = reduced.matches || playing;
  });
  init();
})();
