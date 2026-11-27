/**
 * Лист бумаги, который комкается в шарик (по мотивам paper-crumple), — чистый WebGL1.
 * Сетка ~2 тыс. вершин; геометрия считается на CPU (дёшево), свет — в шейдере.
 * c = 0 — ровный лист, c = 1 — плотный шарик. residual — «память» заломов после расправления.
 */

const DIST = 5.12;

const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUv;
uniform mat4 uMVP; uniform mat3 uRot;
varying vec3 vN; varying vec2 vUv; varying float vZ;
void main(){ vec3 p = uRot * aPos; vN = uRot * aNor; vUv = aUv; vZ = p.z; gl_Position = uMVP * vec4(p,1.0); }`;

const FS = `
precision mediump float;
uniform sampler2D uTex; uniform float uC;
varying vec3 vN; varying vec2 vUv; varying float vZ;
void main(){
  vec3 n = normalize(vN);
  vec3 base;
  if (gl_FrontFacing) { base = texture2D(uTex, vUv).rgb; } else { n = -n; base = vec3(0.93,0.91,0.80); }
  vec3 L = normalize(vec3(-0.45, 0.6, 0.9));
  float dif = max(dot(n, L), 0.0);
  float rim = pow(1.0 - max(n.z, 0.0), 2.0);
  vec3 H = normalize(L + vec3(0.0,0.0,1.0));
  float spec = pow(max(dot(n, H), 0.0), 24.0) * 0.12;
  vec3 col = base * (0.42 + 0.7 * dif) - rim * 0.12 * uC + spec;
  gl_FragColor = vec4(col, 1.0);
}`;

function mulberry(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PaperState {
  c: number; // комкание 0..1
  residual: number; // заломы после расправления
  x: number; // смещение в мировых координатах (единица = ширина листа)
  y: number;
  rx: number; // повороты
  ry: number;
  rz: number;
  scale: number;
}

export function createPaper(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: false });
  if (!gl) return null;

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const NX = 36;
  const NY = 46;
  const SW = 1;
  const SH = 1.3;
  const count = (NX + 1) * (NY + 1);
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const idx = new Uint16Array(NX * NY * 6);
  for (let j = 0, k = 0; j <= NY; j++)
    for (let i = 0; i <= NX; i++, k++) {
      uv[k * 2] = i / NX;
      uv[k * 2 + 1] = j / NY;
    }
  for (let j = 0, k = 0; j < NY; j++)
    for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i;
      idx.set([a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2], k);
      k += 6;
    }

  // поле заломов: сумма «гребней» |sin| случайных направлений — похоже на смятую бумагу
  const rnd = mulberry(17);
  const folds = Array.from({ length: 9 }, () => {
    const a = rnd() * Math.PI;
    return { dx: Math.cos(a), dy: Math.sin(a), f: 4 + rnd() * 9, ph: rnd() * 6.28, amp: 0.4 + rnd() * 0.6 };
  });
  const fold = (u: number, v: number) => {
    let s = 0;
    for (const f of folds) s += f.amp * (0.5 - Math.abs(Math.sin((u * f.dx + v * f.dy * 1.3) * f.f + f.ph)));
    return s / folds.length;
  };
  const F = new Float32Array(count);
  const J = new Float32Array(count * 2);
  for (let k = 0; k < count; k++) {
    F[k] = fold(uv[k * 2], uv[k * 2 + 1]);
    J[k * 2] = (rnd() - 0.5) * 0.08;
    J[k * 2 + 1] = (rnd() - 0.5) * 0.08;
  }

  const buf = (data: ArrayBufferView, target: number = gl.ARRAY_BUFFER, usage: number = gl.DYNAMIC_DRAW) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(target, b);
    gl.bufferData(target, data as ArrayBuffer, usage);
    return b;
  };
  const bPos = buf(pos);
  const bNor = buf(nor);
  const bUv = buf(uv, gl.ARRAY_BUFFER, gl.STATIC_DRAW);
  buf(idx, gl.ELEMENT_ARRAY_BUFFER, gl.STATIC_DRAW);
  const attr = (name: string, b: WebGLBuffer, size: number) => {
    const loc = gl.getAttribLocation(prog, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };
  attr("aUv", bUv, 2);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const uMVP = gl.getUniformLocation(prog, "uMVP");
  const uRot = gl.getUniformLocation(prog, "uRot");
  const uC = gl.getUniformLocation(prog, "uC");
  gl.enable(gl.DEPTH_TEST);

  const setTexture = (src: HTMLCanvasElement) => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  };

  const smooth = (t: number) => t * t * (3 - 2 * t);

  const geometry = (c: number, residual: number) => {
    const e = smooth(Math.min(1, c));
    const R = 0.3;
    const rmax = Math.hypot(SW / 2, SH / 2);
    const crease = 0.11 * Math.sin(Math.min(1, c) * Math.PI) + 0.05 * e + residual * 0.035;
    for (let k = 0; k < count; k++) {
      const u = uv[k * 2];
      const v = uv[k * 2 + 1];
      const x0 = (u - 0.5) * SW;
      const y0 = (0.5 - v) * SH;
      // сферическая «обёртка» листа вокруг шарика: центр листа — спереди, углы уходят назад
      const th = Math.atan2(y0, x0);
      const rho = Math.hypot(x0, y0) / rmax;
      const ph = rho * Math.PI * 0.93;
      const bx = R * Math.sin(ph) * Math.cos(th);
      const by = R * Math.sin(ph) * Math.sin(th);
      const bz = R * Math.cos(ph);
      let px = x0 + (bx - x0) * e + J[k * 2] * e;
      let py = y0 + (by - y0) * e + J[k * 2 + 1] * e;
      let pz = bz * e;
      // заломы вдоль «нормали» текущей формы
      const nx = (bx / R) * e;
      const ny = (by / R) * e;
      const nz = 1 - e + (bz / R) * e;
      const nl = Math.hypot(nx, ny, nz) || 1;
      const d = F[k] * crease * (1 + e * 1.5);
      px += (nx / nl) * d;
      py += (ny / nl) * d;
      pz += (nz / nl) * d;
      pos[k * 3] = px;
      pos[k * 3 + 1] = py;
      pos[k * 3 + 2] = pz;
    }
    // нормали по соседям
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        const k = j * (NX + 1) + i;
        const l = j * (NX + 1) + Math.max(0, i - 1);
        const r = j * (NX + 1) + Math.min(NX, i + 1);
        const t = Math.max(0, j - 1) * (NX + 1) + i;
        const b = Math.min(NY, j + 1) * (NX + 1) + i;
        const ax = pos[r * 3] - pos[l * 3];
        const ay = pos[r * 3 + 1] - pos[l * 3 + 1];
        const az = pos[r * 3 + 2] - pos[l * 3 + 2];
        const cx = pos[t * 3] - pos[b * 3];
        const cy = pos[t * 3 + 1] - pos[b * 3 + 1];
        const cz = pos[t * 3 + 2] - pos[b * 3 + 2];
        let nx = ay * cz - az * cy;
        let ny = az * cx - ax * cz;
        let nz = ax * cy - ay * cx;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl;
        ny /= nl;
        nz /= nl;
        nor[k * 3] = nx;
        nor[k * 3 + 1] = ny;
        nor[k * 3 + 2] = nz;
      }
  };

  const rotMat = (rx: number, ry: number, rz: number) => {
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
    // Rz * Ry * Rx (column-major для GLSL)
    return new Float32Array([
      cz * cy, sz * cy, -sy,
      cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx,
      cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx,
    ]);
  };

  let W = 1;
  let H = 1;
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    unit = (H / 2) * (1 / Math.tan((28 * Math.PI) / 360) / DIST);
  };
  /** пикселей экрана на единицу мира в плоскости листа */
  let unit = 1;
  resize();
  const draw = (st: PaperState) => {
    geometry(st.c, st.residual);
    gl.bindBuffer(gl.ARRAY_BUFFER, bPos);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
    attr("aPos", bPos, 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, bNor);
    gl.bufferData(gl.ARRAY_BUFFER, nor, gl.DYNAMIC_DRAW);
    attr("aNor", bNor, 3);

    // перспектива: камера на z=dist, лист шириной ~ 360px при scale=1
    const f = 1 / Math.tan((28 * Math.PI) / 360);
    const aspect = W / H;
    const dist = DIST;
    const n = 0.1;
    const fa = 20;
    const s = st.scale;
    // MVP = P * T(x, y, -dist) * S(s)
    const P = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0];
    const M = [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, st.x, st.y, -dist, 1];
    const mvp = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++) {
        let v = 0;
        for (let k = 0; k < 4; k++) v += P[k * 4 + r] * M[c * 4 + k];
        mvp[c * 4 + r] = v;
      }
    gl.uniformMatrix4fv(uMVP, false, mvp);
    gl.uniformMatrix3fv(uRot, false, rotMat(st.rx, st.ry, st.rz));
    gl.uniform1f(uC, Math.min(1, st.c));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  };

  return {
    draw,
    resize,
    setTexture,
    /** экранные пиксели → мировые единицы (плоскость листа) */
    toWorld: (px: number, py: number) => ({ x: (px - W / 2) / unit, y: -(py - H / 2) / unit }),
    get unit() {
      return unit;
    },
  };
}
