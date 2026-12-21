import { ImageSegmenter } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
let model;
export async function foreground(img) {
  model ??= ImageSegmenter.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    {
      baseOptions: { modelAssetPath: "/deeplab.tflite" },
      outputConfidenceMasks: false,
      outputCategoryMask: true,
      runningMode: "IMAGE",
    },
  );
  const detector = await model.catch((error) => {
    model = undefined;
    throw error;
  });
  const result = detector.segment(img);
  try {
    const mask = result.categoryMask;
    if (mask.width !== img.width || mask.height !== img.height)
      throw Error("Unexpected mask dimensions");
    return mask.getAsUint8Array().slice();
  } finally {
    result.close();
  }
}
