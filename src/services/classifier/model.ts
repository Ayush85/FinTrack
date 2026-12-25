/* eslint-disable no-bitwise -- hashing and base64 need bit operations */
import {FEATURE_DIM, featurize} from './features';

/**
 * A linear (softmax) classifier over hashed text features. Weights are stored as int8 in
 * base64 so the model stays small (about 40 KB for 7 labels).
 */
export interface ModelFile {
  version: number;
  /** What the model was trained on, e.g. "made-up" or "labelled-real". */
  trainedOn: string;
  labels: string[];
  dim: number;
  /** int8 weights, label-major (labels x dim), base64. */
  weights: string;
  /** Multiply an int8 weight by this to get the real weight. */
  scale: number;
  bias: number[];
}

export interface Prediction {
  label: string;
  confidence: number;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Decodes base64 without atob, which older Hermes builds lack. */
export const decodeBase64 = (s: string): Uint8Array => {
  const clean = s.replace(/[=]+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let value = 0;
  let j = 0;
  for (let i = 0; i < clean.length; i++) {
    value = (value << 6) | B64.indexOf(clean[i]);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[j++] = (value >> bits) & 0xff;
    }
  }
  return out;
};

export const encodeBase64 = (bytes: Uint8Array): string => {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    out += i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? B64[n & 63] : '=';
  }
  return out;
};

export interface LoadedModel {
  file: ModelFile;
  weights: Int8Array;
}

export const loadModel = (file: ModelFile): LoadedModel => {
  if (file.dim !== FEATURE_DIM) {
    throw new Error(`Model expects ${file.dim} features, app has ${FEATURE_DIM}`);
  }
  const bytes = decodeBase64(file.weights);
  return {file, weights: new Int8Array(bytes.buffer, 0, file.labels.length * file.dim)};
};

export const predict = (model: LoadedModel, text: string): Prediction => {
  const {labels, dim, scale, bias} = model.file;
  const x = featurize(text);
  const logits = labels.map((_, c) => {
    let z = bias[c];
    x.forEach((v, k) => (z += model.weights[c * dim + k] * scale * v));
    return z;
  });
  const max = Math.max(...logits);
  const exps = logits.map(z => Math.exp(z - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  let best = 0;
  for (let c = 1; c < labels.length; c++) {
    if (exps[c] > exps[best]) {
      best = c;
    }
  }
  return {label: labels[best], confidence: exps[best] / sum};
};
