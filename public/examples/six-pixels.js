// One RGB texel per row of weights or column of inputs. The channels
// hold three small integers. All possible dot products fit in one byte.
const rows = w => new Uint8Array([w,1,3, 1,2,0]);
const columns = new Uint8Array([2,1,0, 4,2,1, 1,0,2]);

export function multiply(w) {
  const a = rows(w);
  const output = new Uint8Array(6);
  for (let y = 0; y < 2; y++)
    for (let x = 0; x < 3; x++)
      for (let k = 0; k < 3; k++)
        output[3*y+x] += a[3*y+k] * columns[3*x+k];
  return output;
}

const vertex = `#version 300 es
  void main() {
    vec2 point = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    gl_Position = vec4(2.0 * point - 1.0, 0.0, 1.0);
  }`;

const fragment = `#version 300 es
  precision highp float;
  uniform highp usampler2D weights, inputs;
  out vec4 pixel;
  void main() {
    int row = int(gl_FragCoord.y);
    int col = int(gl_FragCoord.x);
    uvec3 a = texelFetch(weights, ivec2(0, row), 0).rgb;
    uvec3 b = texelFetch(inputs, ivec2(col, 0), 0).rgb;
    uvec3 products = a * b;
    uint sum = products.r + products.g + products.b;
    pixel = vec4(float(sum) / 255.0, 0.0, 0.0, 1.0);
  }`;

export function makeRenderer(canvas) {
  canvas.width = 3;
  canvas.height = 2;
  const gl = canvas.getContext('webgl2', {antialias: false, depth: false});
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.disable(gl.DITHER);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const target = gl.TEXTURE_2D;
  function texture(name, unit, width, height, data) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target, gl.createTexture());
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(target, 0, gl.RGB8UI, width, height, 0, gl.RGB_INTEGER, gl.UNSIGNED_BYTE, data);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
  }
  texture('inputs', 0, 3, 1, columns);
  texture('weights', 1, 1, 2, rows(2));

  return w => {
    gl.texSubImage2D(target, 0, 0, 0, 1, 2, gl.RGB_INTEGER, gl.UNSIGNED_BYTE, rows(w));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const rgba = new Uint8Array(3 * 2 * 4);
    gl.readPixels(0, 0, 3, 2, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    // readPixels starts at the bottom. Treat that scanline as matrix row zero.
    return rgba.filter((_, i) => i % 4 === 0);
  };
}
