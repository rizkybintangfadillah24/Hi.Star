import vertex from "../shaders/horizon.vert?raw";
import fragment from "../shaders/horizon.frag?raw";

// Satu segitiga memenuhi layar. Tekstur noise dibuat sekali, tanpa aset eksternal.
export function createHorizon(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (
    !gl ||
    !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision
  )
    return;
  const program = gl.createProgram();
  if (!program) return;
  function compile(
    context: WebGLRenderingContext,
    type: number,
    source: string,
  ) {
    const shader = context.createShader(type);
    if (!shader) return false;
    context.shaderSource(shader, source);
    context.compileShader(shader);
    context.attachShader(program!, shader);
    context.deleteShader(shader);
    return true;
  }
  if (
    !compile(gl, gl.VERTEX_SHADER, vertex) ||
    !compile(gl, gl.FRAGMENT_SHADER, fragment)
  )
    return;
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const pos = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  let seed = 3107;
  const noise = Uint8Array.from(
    { length: 65536 },
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24,
  );
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.LUMINANCE,
    256,
    256,
    0,
    gl.LUMINANCE,
    gl.UNSIGNED_BYTE,
    noise,
  );
  const loc = (name: string) => gl.getUniformLocation(program, name);
  const size = loc("resolution"),
    pointer = loc("pointer"),
    time = loc("clock"),
    approach = loc("approach"),
    flight = loc("flight");
  let budget = matchMedia("(pointer: coarse)").matches ? 640000 : 1550000;
  let slow = 0;
  return (
    width: number,
    height: number,
    dt: number,
    t: number,
    x: number,
    y: number,
    z: number,
    f: number,
  ) => {
    // Turunkan resolusi bertahap jika perangkat tidak mempertahankan 30 fps.
    if (dt > 0.037 && dt < 0.18 && budget > 330000 && !f) {
      if (++slow > 18) {
        budget = Math.max(320000, Math.floor(budget * 0.68));
        slow = 0;
      }
    } else slow = Math.max(0, slow - 1);
    const scale = Math.min(
      1.8,
      devicePixelRatio || 1,
      Math.sqrt(budget / (width * height)),
    );
    const w = Math.max(1, Math.round(width * scale)),
      h = Math.max(1, Math.round(height * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(size, w, h);
    gl.uniform2f(pointer, x, y);
    gl.uniform1f(time, t);
    gl.uniform1f(approach, z);
    gl.uniform1f(flight, f);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
