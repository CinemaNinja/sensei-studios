"use client";
import {
  program
} from "./chunk-TAHAJZYF.js";
import {
  PREPARE,
  orb_glsl_default
} from "./chunk-QFN7IPGW.js";

// crates/glass-core/bindings/orb/goo_core.js
var GlassLattice = class {
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    GlassLatticeFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_glasslattice_free(ptr, 0);
  }
  /**
   * @returns {Float32Array}
   */
  cells() {
    try {
      const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
      wasm.glasslattice_cells(retptr, this.__wbg_ptr);
      var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
      var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
      var v1 = getArrayF32FromWasm0(r0, r1).slice();
      wasm.__wbindgen_export(r0, r1 * 4, 4);
      return v1;
    } finally {
      wasm.__wbindgen_add_to_stack_pointer(16);
    }
  }
  /**
   * @param {number} level
   */
  constructor(level) {
    const ret = wasm.glasslattice_new(level);
    this.__wbg_ptr = ret;
    GlassLatticeFinalization.register(this, this.__wbg_ptr, this);
    return this;
  }
};
if (Symbol.dispose) GlassLattice.prototype[Symbol.dispose] = GlassLattice.prototype.free;
var GlassShape = class {
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    GlassShapeFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_glassshape_free(ptr, 0);
  }
  /**
   * @param {Uint8Array | number[]} alpha
   * @param {number} resolution
   */
  constructor(alpha, resolution) {
    try {
      const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
      const val2 = +resolution;
      const ptr0 = passArray8ToWasm0(alpha, wasm.__wbindgen_export2);
      const len0 = WASM_VECTOR_LEN;
      wasm.glassshape_new(retptr, ptr0, len0, val2);
      var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
      var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
      var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
      if (r2) {
        throw takeFromExternrefTable0(r1);
      }
      this.__wbg_ptr = r0;
      GlassShapeFinalization.register(this, this.__wbg_ptr, this);
      return this;
    } finally {
      wasm.__wbindgen_add_to_stack_pointer(16);
    }
  }
  /**
   * @returns {number}
   */
  pixels_len() {
    const ret = wasm.glassshape_pixels_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  pixels_ptr() {
    const ret = wasm.glassshape_pixels_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
};
if (Symbol.dispose) GlassShape.prototype[Symbol.dispose] = GlassShape.prototype.free;
var Orb = class {
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    OrbFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_orb_free(ptr, 0);
  }
  clear_shape() {
    wasm.orb_clear_shape(this.__wbg_ptr);
  }
  /**
   * @returns {number}
   */
  frame_len() {
    const ret = wasm.orb_frame_len(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @returns {number}
   */
  frame_ptr() {
    const ret = wasm.orb_frame_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @param {number} now
   */
  grab(now) {
    wasm.orb_grab(this.__wbg_ptr, now);
  }
  /**
   * @param {number} now
   * @param {number} x
   * @param {number} y
   * @param {number} size
   * @param {boolean} reduced
   * @returns {boolean}
   */
  hit(now, x, y, size, reduced) {
    const ret = wasm.orb_hit(this.__wbg_ptr, now, x, y, size, reduced);
    return ret !== 0;
  }
  /**
   * @param {number} now
   * @param {number} x
   * @param {number} y
   */
  move_by(now, x, y) {
    wasm.orb_move_by(this.__wbg_ptr, now, x, y);
  }
  constructor() {
    const ret = wasm.orb_new();
    this.__wbg_ptr = ret;
    OrbFinalization.register(this, this.__wbg_ptr, this);
    return this;
  }
  /**
   * @returns {number}
   */
  position_ptr() {
    const ret = wasm.orb_position_ptr(this.__wbg_ptr);
    return ret >>> 0;
  }
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} size
   */
  pull(x, y, size) {
    wasm.orb_pull(this.__wbg_ptr, x, y, size);
  }
  /**
   * @param {number} now
   * @param {number} vx
   * @param {number} vy
   * @param {number} size
   */
  release(now, vx, vy, size) {
    wasm.orb_release(this.__wbg_ptr, now, vx, vy, size);
  }
  /**
   * @param {GlassShape} shape
   */
  set_shape(shape) {
    _assertClass(shape, GlassShape);
    wasm.orb_set_shape(this.__wbg_ptr, shape.__wbg_ptr);
  }
  /**
   * @param {number} now
   * @param {number} size
   * @param {boolean} reduced
   */
  write_frame(now, size, reduced) {
    wasm.orb_write_frame(this.__wbg_ptr, now, size, reduced);
  }
  /**
   * @param {number} now
   * @param {boolean} reduced
   */
  write_position(now, reduced) {
    wasm.orb_write_position(this.__wbg_ptr, now, reduced);
  }
};
if (Symbol.dispose) Orb.prototype[Symbol.dispose] = Orb.prototype.free;
function orb_appearance(dark, refraction, dispersion, shadow, highlights) {
  try {
    const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
    wasm.orb_appearance(retptr, dark, refraction, dispersion, shadow, highlights);
    var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
    var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
    var v1 = getArrayF32FromWasm0(r0, r1).slice();
    wasm.__wbindgen_export(r0, r1 * 4, 4);
    return v1;
  } finally {
    wasm.__wbindgen_add_to_stack_pointer(16);
  }
}
function orb_canvas() {
  const ret = wasm.orb_canvas();
  return ret;
}
function __wbg_get_imports() {
  const import0 = {
    __proto__: null,
    __wbg_Error_208446807d0d1e30: function(arg0, arg1) {
      const ret = Error(getStringFromWasm0(arg0, arg1));
      return ret;
    },
    __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
      throw new Error(getStringFromWasm0(arg0, arg1));
    },
    __wbindgen_init_externref_table: function() {
      const table = wasm.__wbindgen_externrefs;
      table.set(0, void 0);
      table.set(1024, void 0);
      table.set(1025, null);
      table.set(1026, true);
      table.set(1027, false);
    }
  };
  return {
    __proto__: null,
    "./goo_core_bg.js": import0
  };
}
var GlassLatticeFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_glasslattice_free(ptr, 1));
var GlassShapeFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_glassshape_free(ptr, 1));
var OrbFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_orb_free(ptr, 1));
function _assertClass(instance, klass) {
  if (!(instance instanceof klass)) {
    throw new Error(`expected instance of ${klass.name}`);
  }
}
function getArrayF32FromWasm0(ptr, len) {
  ptr = ptr >>> 0;
  return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}
var cachedDataViewMemory0 = null;
function getDataViewMemory0() {
  if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || cachedDataViewMemory0.buffer.detached === void 0 && cachedDataViewMemory0.buffer !== wasm.memory.buffer) {
    cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
  }
  return cachedDataViewMemory0;
}
var cachedFloat32ArrayMemory0 = null;
function getFloat32ArrayMemory0() {
  if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.byteLength === 0) {
    cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
  }
  return cachedFloat32ArrayMemory0;
}
function getStringFromWasm0(ptr, len) {
  ptr = ptr >>> 0;
  return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}
var cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
  if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
    cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
  }
  return cachedUint8ArrayMemory0;
}
function passArray8ToWasm0(arg, malloc) {
  const ptr = malloc(arg.length * 1, 1) >>> 0;
  getUint8ArrayMemory0().set(arg, ptr / 1);
  WASM_VECTOR_LEN = arg.length;
  return ptr;
}
function takeFromExternrefTable0(idx) {
  const value = wasm.__wbindgen_externrefs.get(idx);
  wasm.__wbindgen_export3(idx);
  return value;
}
var cachedTextDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
cachedTextDecoder.decode();
var MAX_SAFARI_DECODE_BYTES = 2146435072;
var numBytesDecoded = 0;
function decodeText(bytes) {
  numBytesDecoded += bytes.length;
  if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
    cachedTextDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
    cachedTextDecoder.decode();
    numBytesDecoded = bytes.length;
  }
  return cachedTextDecoder.decode(bytes);
}
var WASM_VECTOR_LEN = 0;
var wasmModule;
var wasmInstance;
var wasm;
function __wbg_finalize_init(instance, module) {
  wasmInstance = instance;
  wasm = instance.exports;
  wasmModule = module;
  cachedDataViewMemory0 = null;
  cachedFloat32ArrayMemory0 = null;
  cachedUint8ArrayMemory0 = null;
  wasm.__wbindgen_start();
  return wasm;
}
async function __wbg_load(module, imports) {
  if (typeof Response === "function" && module instanceof Response) {
    if (!module.ok) {
      throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
    }
    if (typeof WebAssembly.instantiateStreaming === "function") {
      try {
        return await WebAssembly.instantiateStreaming(module, imports);
      } catch (e) {
        const validResponse = expectedResponseType(module.type);
        if (validResponse && module.headers.get("Content-Type") !== "application/wasm") {
          console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);
        } else {
          throw e;
        }
      }
    }
    const bytes = await module.arrayBuffer();
    return await WebAssembly.instantiate(bytes, imports);
  } else {
    const instance = await WebAssembly.instantiate(module, imports);
    if (instance instanceof WebAssembly.Instance) {
      return { instance, module };
    } else {
      return instance;
    }
  }
  function expectedResponseType(type) {
    switch (type) {
      case "basic":
      case "cors":
      case "default":
        return true;
    }
    return false;
  }
}
var __wbg_init_promise;
async function __wbg_init(module_or_path) {
  if (wasm !== void 0) return wasm;
  if (__wbg_init_promise === void 0) {
    __wbg_init_promise = __wbg_init_once(module_or_path);
    __wbg_init_promise.catch(() => {
      __wbg_init_promise = void 0;
    });
  }
  return __wbg_init_promise;
}
async function __wbg_init_once(module_or_path) {
  if (module_or_path !== void 0) {
    if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
      ({ module_or_path } = module_or_path);
    } else {
      console.warn("using deprecated parameters for the initialization function; pass a single object instead");
    }
  }
  if (module_or_path === void 0) {
    module_or_path = new URL("goo_core_bg.wasm", import.meta.url);
  }
  const imports = __wbg_get_imports();
  if (typeof module_or_path === "string" || typeof Request === "function" && module_or_path instanceof Request || typeof URL === "function" && module_or_path instanceof URL) {
    module_or_path = fetch(module_or_path);
  }
  const { instance, module } = await __wbg_load(await module_or_path, imports);
  return __wbg_finalize_init(instance, module);
}

// www/goo/orb/core.js
var ready;
var memory;
var load = (module_or_path) => ready ??= __wbg_init(module_or_path === void 0 ? void 0 : { module_or_path }).then((exports) => {
  memory = exports.memory;
  return exports;
}).catch((error) => {
  ready = null;
  throw error;
});
var Orb2 = class extends Orb {
  refresh() {
    if (this.buffer === memory.buffer) return;
    this.buffer = memory.buffer;
    this.geometry = new Float32Array(this.buffer, this.frame_ptr(), this.frame_len());
    this.translation = new Float64Array(this.buffer, this.position_ptr(), 2);
  }
  frame(now, size, reduced) {
    this.write_frame(now, size, reduced);
    this.refresh();
    return this.geometry;
  }
  position(now, reduced) {
    this.write_position(now, reduced);
    this.refresh();
    return this.translation;
  }
};
async function orbDefaults(dark = false) {
  await load();
  const p = orb_appearance(dark, NaN, NaN, NaN, NaN);
  return { refraction: p[3], dispersion: p[4], shadow: 1, highlights: 1, background: `rgb(${Array.from(p.slice(0, 3), (v) => v * 255).join(" ")})` };
}
async function initGlass(moduleOrPath) {
  await load(moduleOrPath);
}
function shapeFromAlpha(alpha, resolution) {
  const core = new GlassShape(alpha, resolution);
  let disposed = false;
  const live = () => {
    if (disposed) throw new Error("This glass shape has been destroyed.");
  };
  return {
    resolution,
    get pixels() {
      live();
      return new Float32Array(memory.buffer, core.pixels_ptr(), core.pixels_len());
    },
    apply(orb) {
      live();
      orb.set_shape(core);
    },
    destroy() {
      if (disposed) return;
      disposed = true;
      core.free();
    }
  };
}

// www/goo/orb/glass.js
var STRIDE = 56;
function createGlass(gl, { maxTextures = 16 } = {}) {
  const limit = Math.min(maxTextures, gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS));
  const vertex = `#version 300 es
    precision highp float;
    ${PREPARE}
    ${Array.from({ length: 14 }, (_, i) => `layout(location=${i}) in vec4 A${i};`).join("\n")}
    uniform vec2 VIEW;
    flat out vec4 U[7]; flat out vec4 P[4]; flat out vec4 SOURCE; flat out vec4 MAPPING; flat out vec2 SHAPE;
    out vec2 POSITION;
    void main() {
        ${Array.from({ length: 7 }, (_, i) => `U[${i}]=A${i};`).join("")}
        ${Array.from({ length: 4 }, (_, i) => `P[${i}]=A${i + 7};`).join("")}
        SOURCE=vec4(A12.xy,orbLight(A2.w)); MAPPING=A13; SHAPE=vec2(A12.z,A3.w);
        // Reuse circle padding without adding inter-stage bandwidth.
        vec4 inverse=orbInverse(A1);
        U[3].w=inverse.x; U[4].w=inverse.y; U[5].w=inverse.z; U[6].w=inverse.w;
        vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
        POSITION=(q-0.5)*U[0].w+U[0].y*0.5;
        vec2 point=A11.xy+q*A11.zw;
        gl_Position=vec4(point/VIEW*vec2(2.0,-2.0)+vec2(-1.0,1.0),0,1);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    flat in vec4 U[7]; flat in vec4 P[4]; flat in vec4 SOURCE; flat in vec4 MAPPING; flat in vec2 SHAPE;
    in vec2 POSITION; out vec4 o;
    ${Array.from({ length: limit }, (_, i) => `uniform sampler2D T${i};`).join("\n")}
    vec4 sampleTexture(vec2 uv,float index) {
        ${Array.from({ length: limit }, (_, i) => `if(index<${i + 0.5})return texture(T${i},uv);`).join("\n")}
        return vec4(0);
    }
    vec4 sampleSource(vec2 uv,float index,float flip) {
        uv=uv*MAPPING.xy+MAPPING.zw;
        vec2 c=clamp(uv,vec2(0),vec2(1));
        vec4 s=sampleTexture(flip>0.5?vec2(c.x,1.0-c.y):c,index);
        if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))return vec4(0);
        return s;
    }
    vec3 shapeField(vec2 p) {
        vec2 uv=p/U[0].y+0.5;
        vec2 bounded=clamp(uv,vec2(0),vec2(1));
        vec3 field=sampleTexture(bounded,SHAPE.x).rgb;
        field.x+=length(uv-bounded)*U[0].y;
        return field;
    }
    #define ORB_SHAPE_SCALE SHAPE.y
    vec4 baseTap(vec2 uv) { return sampleSource(uv,SOURCE.x,SOURCE.y); }
    vec4 tap(vec2 uv) { return baseTap(uv); }
    #define ORB_LIGHT SOURCE.zw
    #define ORB_INVERSE vec4(U[3].w,U[4].w,U[5].w,U[6].w)
    ${orb_glsl_default}
    void main() { o=pixel(POSITION); }`;
  const pipeline = program(gl, fragment, "instanced glass", vertex), vao = gl.createVertexArray(), buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (let i = 0; i < 14; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  const view = gl.getUniformLocation(pipeline, "VIEW");
  gl.useProgram(pipeline);
  for (let i = 0; i < limit; i++) gl.uniform1i(gl.getUniformLocation(pipeline, `T${i}`), i);
  let allocated = 0, viewWidth = 0, viewHeight = 0;
  function bind() {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(pipeline);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.activeTexture(gl.TEXTURE0);
  }
  function drawBound(data, count, textures, cssWidth, cssHeight) {
    if (!count) return;
    if (data.byteLength > allocated) {
      allocated = data.byteLength;
      gl.bufferData(gl.ARRAY_BUFFER, allocated, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.length === count * STRIDE ? data : data.subarray(0, count * STRIDE));
    if (limit === 1) gl.bindTexture(gl.TEXTURE_2D, textures[0]);
    else for (let i = 0; i < limit; i++) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, textures[i] ?? textures[0]);
    }
    if (viewWidth !== cssWidth || viewHeight !== cssHeight) {
      gl.uniform2f(view, cssWidth, cssHeight);
      viewWidth = cssWidth;
      viewHeight = cssHeight;
    }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  }
  return {
    limit,
    bind,
    drawBound,
    clear(width, height) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.disable(gl.SCISSOR_TEST);
      gl.disable(gl.DEPTH_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    draw(data, count, textures, cssWidth, cssHeight) {
      if (!count) return;
      bind();
      drawBound(data, count, textures, cssWidth, cssHeight);
    },
    dispose() {
      gl.deleteProgram(pipeline);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
    }
  };
}

export {
  orb_appearance,
  orb_canvas,
  load,
  Orb2 as Orb,
  orbDefaults,
  initGlass,
  shapeFromAlpha,
  STRIDE,
  createGlass
};
//# sourceMappingURL=chunk-RI7EI26K.js.map
