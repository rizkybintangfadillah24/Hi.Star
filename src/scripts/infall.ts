import vertex from "../shaders/infall.vert?raw";
import fragment from "../shaders/infall.frag?raw";

// Satu kisi per bukti. Sisi dekat inti tiba lebih dulu daripada sisi luar.
// Koordinat yang sama dipakai oleh WebGL dan jalur cadangan Canvas 2D.
const clamp = (x: number) => Math.min(1, Math.max(0, x));
function mesh(nx: number, ny: number) {
  const idx: number[] = [];
  const grid = new Float32Array((nx + 1) * (ny + 1) * 4);
  for (let y = 0; y <= ny; y++)
    for (let x = 0; x <= nx; x++) {
      const i = y * (nx + 1) + x;
      grid[i * 4 + 2] = x / nx;
      grid[i * 4 + 3] = y / ny;
      if (x < nx && y < ny)
        idx.push(i, i + 1, i + nx + 1, i + 1, i + nx + 2, i + nx + 1);
    }
  return { grid, index: new Uint16Array(idx) };
}
function renderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram()!;
  function attach(type: number, text: string) {
    const shader = gl!.createShader(type)!;
    gl!.shaderSource(shader, text);
    gl!.compileShader(shader);
    gl!.attachShader(program, shader);
    gl!.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  const { grid, index } = mesh(33, 23);
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, grid.byteLength, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, "point");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 4, gl.FLOAT, false, 0, 0);
  const uniform = (k: string) => gl.getUniformLocation(program, k);
  const phase = uniform("phase"),
    opacity = uniform("opacity"),
    core = uniform("core"),
    frame = uniform("frame");
  const images = new Map<HTMLCanvasElement, WebGLTexture>();
  return {
    grid,
    clear() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(frame, canvas.width, canvas.height);
    },
    draw(pic: HTMLCanvasElement, p: number, a: number, r: number) {
      if (!images.has(pic)) {
        const tx = gl.createTexture()!;
        images.set(pic, tx);
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
          gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pic,
        );
      }
      gl.bindTexture(gl.TEXTURE_2D, images.get(pic)!);
      gl.uniform1f(phase, p);
      gl.uniform1f(opacity, a);
      gl.uniform1f(core, r);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, grid);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      for (const tx of images.values()) gl.deleteTexture(tx);
      images.clear();
    },
  };
}
function software(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const { grid: g, index } = mesh(9, 6);
  return {
    grid: g,
    clear() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
    draw(pic: HTMLCanvasElement, p: number, alpha: number, core: number) {
      // Aproksimasi pemetaan tekstur per segitiga kecil.
      for (let i = 0; i < index.length; i += 3) {
        const a = index[i] * 4,
          b = index[i + 1] * 4,
          c = index[i + 2] * 4;
        const x = g[a],
          y = g[a + 1],
          dx = g[b] - x,
          dy = g[b + 1] - y,
          ex = g[c] - x,
          ey = g[c + 1] - y;
        const u = g[a + 2] * pic.width,
          v = g[a + 3] * pic.height;
        const du = g[b + 2] * pic.width - u,
          dv = g[b + 3] * pic.height - v,
          eu = g[c + 2] * pic.width - u,
          ev = g[c + 3] * pic.height - v;
        const det = du * ev - eu * dv;
        const m = (dx * ev - ex * dv) / det,
          n = (dy * ev - ey * dv) / det,
          q = (ex * du - dx * eu) / det,
          s = (ey * du - dy * eu) / det;
        const cx = x + (dx + ex) / 3,
          cy = y + (dy + ey) / 3;
        const k = clamp(
          (Math.hypot(cx - canvas.width / 2, cy - canvas.height / 2) / core -
            0.57) *
            2,
        );
        if (p > 0.6 && k === 0) continue;
        ctx.save();
        ctx.globalAlpha = alpha * (1 - (1 - k) * clamp((p - 0.16) * 2.2));
        ctx.beginPath();
        for (const j of [a, b, c]) {
          const vx = g[j] - cx,
            vy = g[j + 1] - cy,
            scale = 1 + Math.min(0.16, 1.25 / Math.max(1, Math.hypot(vx, vy)));
          ctx.lineTo(cx + vx * scale, cy + vy * scale);
        }
        ctx.closePath();
        ctx.clip();
        ctx.setTransform(m, n, q, s, x - u * m - v * q, y - u * n - v * s);
        ctx.drawImage(pic, 0, 0);
        ctx.restore();
      }
    },
    dispose() {},
  };
}
let cached: ReturnType<typeof initialize> | undefined;
function initialize() {
  let canvas = document.createElement("canvas");
  const gpu = renderer(canvas);
  if (!gpu) canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.addEventListener("webglcontextlost", () => {
    cached = undefined;
  });
  return { canvas, engine: gpu || software(canvas) };
}

export function pullCards(
  parent: HTMLElement,
  w: number,
  h: number,
  originX: number,
  originY: number,
) {
  const cards = Array.from(
    document.querySelectorAll<HTMLElement>(".awardCard:not([hidden])"),
  )
    .map((card) => ({
      card,
      img: card.querySelector("img")!,
      b: card.querySelector(".galleryMat")!.getBoundingClientRect(),
    }))
    .filter(({ img, b }) => b.bottom > 0 && b.top < h && img.naturalWidth > 0)
    .map(({ img, b, card }) => {
      const x = b.left + b.width / 2 - w / 2,
        y = b.top + b.height / 2 - h / 2;
      const d = Math.hypot(x, y);
      const photo = card.classList.contains("photoProof");
      const scale = photo
        ? Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight)
        : Math.min(
            (0.9 * b.width) / img.naturalWidth,
            (b.height - 0.08 * b.width) / img.naturalHeight,
          );
      const width = photo ? b.width : img.naturalWidth * scale,
        height = photo ? b.height : img.naturalHeight * scale;
      const pic = document.createElement("canvas");
      pic.width = Math.round(Math.min(width * 1.5, 560));
      pic.height = Math.round((pic.width * height) / width);
      const iw = width / scale,
        ih = height / scale;
      pic
        .getContext("2d")!
        .drawImage(
          img,
          (img.naturalWidth - iw) / 2,
          (img.naturalHeight - ih) / 2,
          iw,
          ih,
          0,
          0,
          pic.width,
          pic.height,
        );
      return { pic, x, y, width, height, d, card };
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, 9);
  if (!cards.length) return () => {};
  const { canvas, engine } = (cached ??= initialize());
  const ratio = Math.min(devicePixelRatio, 1.4, Math.sqrt(1600000 / (w * h)));
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  parent.append(canvas);
  const g = engine.grid;
  let frame = 0;
  const start = performance.now();
  function draw(now: number) {
    const time = Math.max(0, now - start);
    engine.clear();
    const shift = 1 - clamp(time / 820);
    for (const [i, item] of cards.entries()) {
      const { pic, x, y, width, height, d } = item;
      const p = clamp((time - 115 - i * 53) / 1300);
      if (p >= 1 || p <= 0) continue;
      const nx = d > 5 ? x / d : 0,
        ny = d > 5 ? y / d : 1;
      const size = Math.max(1, Math.abs(nx) * width + Math.abs(ny) * height);
      const gravity = clamp(p * 2);
      for (let j = 0; j < g.length; j += 4) {
        const dx = (g[j + 2] - 0.5) * width,
          dy = (g[j + 3] - 0.5) * height;
        const along = dx * nx + dy * ny;
        const across = dy * nx - dx * ny;
        // Tepi dekat mempercepat gerak, tepi jauh melengkung mengikuti orbit.
        const u = clamp(p - 0.51 * (along / size) * Math.sin(Math.PI * p));
        const k = u * u * (2 - u);
        const r = (d + along) * (1 - k);
        const tangent = across * (1 - k) * (1 - 0.81 * k);
        const angle = 1.48 * k + 0.22 * k * k;
        const a = Math.cos(angle),
          b = Math.sin(angle);
        const xx = r * nx - ny * tangent,
          yy = r * ny + nx * tangent;
        g[j] = ratio * (w * 0.5 + a * xx - b * yy + originX * k * shift);
        g[j + 1] = ratio * (h * 0.5 + b * xx + a * yy + originY * k * shift);
      }
      engine.draw(
        pic,
        p,
        clamp(9 * p) * clamp((1 - p) * 6),
        ratio * Math.min(w * 0.117, 67) * (1 + p * p * gravity),
      );
    }
    if (time < 1450 + cards.length * 53) frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    engine.dispose();
    canvas.remove();
  };
}
