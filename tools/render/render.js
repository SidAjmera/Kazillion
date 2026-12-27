/* Renders the art in public/img from the shaders here.
   Usage: node render.js <outdir> finds [size] | lagoon [width height]. Writes PNGs; needs Playwright. */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const [out, what, a, b] = process.argv.slice(2), src = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const NAMES = ['bubble', 'pebble', 'shell', 'starfish', 'urchin', 'pearl', 'chrysalis', 'angel'];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const shot = async (shader, w, h, kind, name) => {
    const page = await browser.newPage();
    const url = await page.evaluate(async ({ shader, w, h, kind }) => {
      const T = 128, gc = Object.assign(document.createElement('canvas'), { width: T, height: T }), gl = gc.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true });
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, shader]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
      gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0);
      const u = n => gl.getUniformLocation(p, n), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d');
      gl.uniform2f(u('res'), w, h); gl.uniform1f(u('kind'), kind);
      for (let i = 0; i < w; i += T) for (let j = 0; j < h; j += T) { gl.uniform2f(u('off'), i, j); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); x.drawImage(gc, i, h - j - T); }
      return c.toDataURL('image/png');
    }, { shader, w, h, kind });
    fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(url.split(',')[1], 'base64')); await page.close();
  };
  const common = src('common.glsl');
  if (what === 'finds') { const s = +a || 768; for (let k = 0; k < 8; k++) await shot(common + src('finds.glsl'), s, s, k, NAMES[k]); }
  else await shot(common + src('lagoon.glsl'), +a || 1920, +b || 1200, 0, 'lagoon');
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
