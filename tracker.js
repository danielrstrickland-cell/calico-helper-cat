// Finds a cat in a camera frame. Runs off the main thread so the headset stays smooth.
// Model: YOLOX-Nano (Apache-2.0, Megvii). Runtime: onnxruntime-web (MIT).
const CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
importScripts(CDN + 'ort.wasm.min.js');
ort.env.wasm.wasmPaths = CDN;
ort.env.wasm.numThreads = 1;
const N = 416, CAT = 15, DOG = 16; // seen from behind she can read as a dog, so both count
const ctx = new OffscreenCanvas(N, N).getContext('2d', { willReadFrequently: true });
const input = new Float32Array(3 * N * N);
let net;

const ready = ort.InferenceSession.create('yolox_nano.onnx')
  .then(s => { net = s; postMessage({ ready: true }); })
  .catch(e => postMessage({ error: String(e && e.message || e) }));

onmessage = async ({ data: { frame } }) => {
  await ready;
  if (!net) return;
  const W = frame.width, H = frame.height, r = N / Math.max(W, H);
  ctx.fillStyle = 'rgb(114,114,114)';
  ctx.fillRect(0, 0, N, N);
  ctx.drawImage(frame, 0, 0, W * r, H * r);
  frame.close();
  const px = ctx.getImageData(0, 0, N, N).data, A = N * N;
  for (let i = 0; i < A; i++) { // blue, green, red planes, 0 to 255
    input[i] = px[i * 4 + 2]; input[A + i] = px[i * 4 + 1]; input[2 * A + i] = px[i * 4];
  }
  try {
    const out = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, N, N]) });
    const y = out[net.outputNames[0]].data;
    let best = null, k = 0;
    for (const s of [8, 16, 32]) for (let gy = 0; gy < N / s; gy++) for (let gx = 0; gx < N / s; gx++, k += 85) {
      const score = y[k + 4] * Math.max(y[k + 5 + CAT], y[k + 5 + DOG]);
      if (!best || score > best.score) best = { score, x: (y[k] + gx) * s / r, y: (y[k + 1] + gy) * s / r, w: Math.exp(y[k + 2]) * s / r, h: Math.exp(y[k + 3]) * s / r };
    }
    postMessage({ hit: best.score > .35 ? best : null, W, H });
  } catch (e) { postMessage({ error: String(e && e.message || e) }); }
};
