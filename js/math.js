import { state } from './state.js';
import { SIGNALS } from './signals.js';

export const DT = 0.04;
export const RANGE_MIN = -5;
export const RANGE_MAX = 9;
export const SAMPLES = Math.round((RANGE_MAX - RANGE_MIN) / DT) + 1;

export function sample(key, param, tArr) {
  const sig = SIGNALS[key];
  return tArr.map(t => sig.fn(t, param));
}

export function convolve(fVals, gVals) {
  const n = SAMPLES;
  const result = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let k = 0; k < n; k++) {
      sum += fVals[k] * gVals[i - k + Math.floor(n/2)] * DT;
    }
    result[i] = sum;
  }
  return result;
}

export function buildGrid() {
  const tArr = [];
  for (let i = 0; i < SAMPLES; i++) tArr.push(RANGE_MIN + i * DT);
  return tArr;
}

export function precompute() {
  const tArr = buildGrid();
  const fVals = sample(state.fKey, state.p1f, tArr);
  const gVals = sample(state.gKey, state.p1g, tArr);

  const convResult = [];
  for (let ti = 0; ti < SAMPLES; ti++) {
    const t = tArr[ti];
    let sum = 0;
    for (let k = 0; k < SAMPLES; k++) {
      sum += fVals[k] * (SIGNALS[state.gKey].fn(t - tArr[k], state.p1g)) * DT;
    }
    convResult.push(sum);
  }

  const allVals = [...fVals, ...gVals, ...convResult];
  const maxVal = Math.max(...allVals.map(Math.abs), 0.01);

  state.precomputed = { tArr, fVals, gVals, convResult, maxVal };
}
