// Serve the exact matching runtime with the Vite build, not a third-party CDN.
// ?url makes both binary and module available as ordinary same-origin assets.
import wasmUrl from '../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url';
import moduleUrl from '../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.mjs?url';
export function setupOnnx(env){
 const base=globalThis.location.href;
 env.backends.onnx.wasm.wasmPaths={wasm:new URL(wasmUrl,base).href,mjs:new URL(moduleUrl,base).href};
 env.backends.onnx.wasm.numThreads=1;
}
