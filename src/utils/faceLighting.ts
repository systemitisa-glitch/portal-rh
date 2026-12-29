import * as faceapi from '@vladmandic/face-api';

export type LightingCondition = 'dark' | 'low' | 'optimal' | 'bright';

export interface FrameAnalysis {
  luminance: number;
  condition: LightingCondition;
  canvas: HTMLCanvasElement;
}

let sharedModelsPromise: Promise<void> | null = null;

/**
 * Loads face-api models from local `/models` directory (with CDN fallback).
 * Caches the promise so models are only loaded once across components.
 */
export async function loadFaceModels(): Promise<void> {
  if (sharedModelsPromise) return sharedModelsPromise;

  sharedModelsPromise = (async () => {
    const LOCAL_URL = '/models';
    try {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(LOCAL_URL),
        faceapi.nets.ssdMobilenetv1.loadFromUri(LOCAL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(LOCAL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(LOCAL_URL),
      ]);
    } catch (localErr) {
      console.warn('No se pudieron cargar modelos locales, intentando CDN:', localErr);
      const CDN_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(CDN_URL),
        faceapi.nets.ssdMobilenetv1.loadFromUri(CDN_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(CDN_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(CDN_URL),
      ]);
    }
  })();

  return sharedModelsPromise;
}

/**
 * Captures a video frame onto an offscreen canvas, measures average luminance,
 * and applies adaptive gamma + contrast normalization when the environment is
 * too dark or overexposed.
 */
export function preprocessVideoFrame(
  video: HTMLVideoElement,
  targetCanvas?: HTMLCanvasElement,
  maxWidth = 480
): FrameAnalysis | null {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }

  const scale = Math.min(1, maxWidth / video.videoWidth);
  const width = Math.round(video.videoWidth * scale);
  const height = Math.round(video.videoHeight * scale);

  const canvas = targetCanvas || document.createElement('canvas');
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Sample center 50% of frame (where the face is) to avoid bright windows/backlights skewing exposure
  let lumSum = 0;
  let sampleCount = 0;
  const xStart = Math.floor(width * 0.25);
  const xEnd = Math.floor(width * 0.75);
  const yStart = Math.floor(height * 0.15);
  const yEnd = Math.floor(height * 0.85);
  for (let y = yStart; y < yEnd; y += 2) {
    for (let x = xStart; x < xEnd; x += 2) {
      const idx = (y * width + x) * 4;
      lumSum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      sampleCount++;
    }
  }
  const avgLum = sampleCount > 0 ? lumSum / sampleCount : 128;

  let condition: LightingCondition = 'optimal';
  let gamma = 1.0;
  let contrast = 1.0;

  if (avgLum < 55) {
    condition = 'dark';
    gamma = 0.45;
    contrast = 1.25;
  } else if (avgLum < 90) {
    condition = 'low';
    gamma = 0.65;
    contrast = 1.15;
  } else if (avgLum > 200) {
    condition = 'bright';
    gamma = 1.25;
    contrast = 1.1;
  }

  if (gamma !== 1.0 || contrast !== 1.0) {
    // Precompute 256-entry lookup table for instant pixel transformation
    const lut = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) {
      let v = Math.pow(i / 255, gamma) * 255;
      v = (v - 128) * contrast + 128;
      lut[i] = v < 0 ? 0 : v > 255 ? 255 : v;
    }

    for (let i = 0; i < data.length; i += 4) {
      data[i] = lut[data[i]];
      data[i + 1] = lut[data[i + 1]];
      data[i + 2] = lut[data[i + 2]];
    }
    ctx.putImageData(imageData, 0, 0);
  }

  return { luminance: avgLum, condition, canvas };
}

/**
 * Averages multiple 128-d face descriptors into a single normalized descriptor
 * for more reliable matching across lighting variations.
 */
export function averageDescriptors(descriptors: Float32Array[]): number[] {
  if (descriptors.length === 0) return [];
  const length = descriptors[0].length;
  const avg = new Float32Array(length);

  for (const desc of descriptors) {
    for (let i = 0; i < length; i++) {
      avg[i] += desc[i];
    }
  }

  let norm = 0;
  for (let i = 0; i < length; i++) {
    avg[i] /= descriptors.length;
    norm += avg[i] * avg[i];
  }
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < length; i++) {
    avg[i] /= norm;
  }

  return Array.from(avg);
}
