// Stand-in for Node built-ins that TensorFlow.js / onnxruntime-web reach for when they think they run in Node
// (Deno has a `process` global). Only these few names are ever used on the paths photo-check takes.
module.exports = {
  TextEncoder: globalThis.TextEncoder,
  TextDecoder: globalThis.TextDecoder,
  performance: globalThis.performance,
  types: { isFloat32Array: (a) => a instanceof Float32Array, isInt32Array: (a) => a instanceof Int32Array, isUint8Array: (a) => a instanceof Uint8Array },
};
