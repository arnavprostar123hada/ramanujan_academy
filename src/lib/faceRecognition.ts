import * as faceapi from "@vladmandic/face-api";

const MODEL_BASE_URL = "https://cdn.jsdelivr.net/gh/vladmandic/face-api@1.7.12/model";
let modelPromise: Promise<void> | null = null;

export function loadFaceModels(): Promise<void> {
  if (!modelPromise) {
    modelPromise = Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_BASE_URL),
      faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_BASE_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_BASE_URL),
    ]).then(() => undefined).catch((error) => {
      modelPromise = null;
      throw error;
    });
  }
  return modelPromise;
}

export async function getSingleFaceDescriptor(video: HTMLVideoElement): Promise<Float32Array | null> {
  if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return null;
  const detections = await faceapi
    .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.55 }))
    .withFaceLandmarks(true)
    .withFaceDescriptors();
  if (detections.length !== 1) return null;
  return detections[0].descriptor;
}

export function averageFaceDescriptors(samples: Float32Array[]): number[] {
  if (samples.length < 3) throw new Error("Capture at least three clear face samples.");
  const average = new Float64Array(128);
  for (const sample of samples) {
    for (let index = 0; index < 128; index += 1) average[index] += sample[index];
  }
  for (let index = 0; index < 128; index += 1) average[index] /= samples.length;
  const norm = Math.sqrt(average.reduce((sum, value) => sum + value * value, 0)) || 1;
  return Array.from(average, (value) => Number((value / norm).toFixed(6)));
}
