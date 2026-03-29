import { state } from './state.js';
import { SIGNALS } from './signals.js';
import { DT, SAMPLES, RANGE_MIN, RANGE_MAX } from './math.js';

const cvTop = document.getElementById('cv-top');
const cvBot = document.getElementById('cv-bot');
const ctxs = [cvTop, cvBot].map(c => c.getContext('2d'));

export function resize() {
  [cvTop, cvBot].forEach(c => {
    const r = c.parentElement.getBoundingClientRect();
    c.width = r.width * devicePixelRatio;
    c.height = r.height * devicePixelRatio;
    c.style.width = r.width + 'px';
    c.style.height = r.height + 'px';
  });
  if (state.precomputed) render();
}

function drawPanel(canvas, ctx, drawFn) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const W = canvas.width, H = canvas.height;
  const dpr = devicePixelRatio;

  const PAD_L = 48 * dpr, PAD_R = 20 * dpr, PAD_T = 32 * dpr, PAD_B = 28 * dpr;
  const pw = W - PAD_L - PAD_R, ph = H - PAD_T - PAD_B;

  const toX = t => PAD_L + (t - RANGE_MIN) / (RANGE_MAX - RANGE_MIN) * pw;
  const toY = (v, vmax) => PAD_T + ph/2 - (v / vmax) * (ph/2 - 4*dpr);

  if (state.showGrid) {
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = dpr * 0.5;
    for (let t = -4; t <= 8; t += 2) {
      const x = toX(t);
      ctx.beginPath(); ctx.moveTo(x, PAD_T); ctx.lineTo(x, PAD_T + ph); ctx.stroke();
    }
    for (let v = -1; v <= 1; v += 0.5) {
      const y = toY(v, 1.2);
      ctx.beginPath(); ctx.moveTo(PAD_L, y); ctx.lineTo(PAD_L + pw, y); ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = dpr;
  const y0 = toY(0, 1);
  ctx.beginPath(); ctx.moveTo(PAD_L, y0); ctx.lineTo(PAD_L + pw, y0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(PAD_L, PAD_T); ctx.lineTo(PAD_L, PAD_T + ph); ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.font = `${10*dpr}px "JetBrains Mono"`;
  ctx.textAlign = 'center';
  for (let t = -4; t <= 8; t += 2) {
    ctx.fillText(t, toX(t), PAD_T + ph + 14*dpr);
  }
  ctx.textAlign = 'right';
  ctx.fillText('0', PAD_L - 6*dpr, y0 + 4*dpr);
  ctx.fillText('1', PAD_L - 6*dpr, toY(1, 1.2) + 4*dpr);

  drawFn(ctx, W, H, toX, toY, pw, ph, PAD_L, PAD_T, dpr);
}

function drawCurve(ctx, tArr, yArr, vmax, color, lineW, dpr, toX, toY) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineW * dpr;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < tArr.length; i++) {
    const x = toX(tArr[i]);
    const y = toY(yArr[i], vmax);
    if (!started) { ctx.moveTo(x, y); started = true; }
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export function render() {
  if (!state.precomputed) return;
  const { tArr, fVals, convResult, maxVal } = state.precomputed;
  const t = state.t;
  const dpr = devicePixelRatio;

  const gShifted = tArr.map(tau => SIGNALS[state.gKey].fn(t - tau, state.p1g));

  let convNow = 0;
  for (let i = 0; i < SAMPLES; i++) convNow += fVals[i] * gShifted[i] * DT;

  const vmax = Math.max(maxVal, 0.01);

  drawPanel(cvTop, ctxs[0], (ctx, W, H, toX, toY, pw, ph, PL, PT, dpr) => {
    const y0 = toY(0, vmax);
    const xt = toX(t);

    if (state.showOverlap) {
      ctx.save();
      const grad = ctx.createLinearGradient(0, PT, 0, PT + ph);
      grad.addColorStop(0, 'rgba(255,112,67,0.28)');
      grad.addColorStop(1, 'rgba(255,112,67,0.05)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < tArr.length; i++) {
        const v = Math.min(Math.abs(fVals[i]), Math.abs(gShifted[i])) * Math.sign(fVals[i] * gShifted[i] >= 0 ? 1 : -1);
        const x = toX(tArr[i]);
        const y = toY(v, vmax);
        if (!started) { ctx.moveTo(x, y0); ctx.lineTo(x, y); started = true; }
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(toX(tArr[tArr.length-1]), y0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (state.showF) drawCurve(ctx, tArr, fVals, vmax, 'rgba(74,158,255,0.9)', 1.5, dpr, toX, toY);
    if (state.showG) drawCurve(ctx, tArr, gShifted, vmax, 'rgba(61,220,151,0.9)', 1.5, dpr, toX, toY);

    ctx.strokeStyle = 'rgba(255,112,67,0.5)';
    ctx.lineWidth = dpr;
    ctx.setLineDash([4*dpr, 4*dpr]);
    ctx.beginPath(); ctx.moveTo(xt, PT); ctx.lineTo(xt, PT + ph); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(74,158,255,0.8)';
    ctx.font = `${10*dpr}px "JetBrains Mono"`;
    ctx.textAlign = 'left';
    ctx.fillText('f(τ)', PL + 6*dpr, PT + 14*dpr);
    ctx.fillStyle = 'rgba(61,220,151,0.8)';
    ctx.fillText('g(t−τ)', PL + 6*dpr, PT + 26*dpr);
  });

  drawPanel(cvBot, ctxs[1], (ctx, W, H, toX, toY, pw, ph, PL, PT, dpr) => {
    if (!state.showResult) return;

    const xt = toX(t);
    const y0 = toY(0, vmax);

    ctx.save();
    const grad2 = ctx.createLinearGradient(0, PT, 0, PT + ph);
    grad2.addColorStop(0, 'rgba(255,112,67,0.2)');
    grad2.addColorStop(1, 'rgba(255,112,67,0.0)');
    ctx.fillStyle = grad2;
    ctx.beginPath();
    ctx.moveTo(toX(tArr[0]), y0);
    let reachedT = false;
    for (let i = 0; i < tArr.length; i++) {
      if (tArr[i] > t + 0.01) { reachedT = true; break; }
      ctx.lineTo(toX(tArr[i]), toY(convResult[i], vmax));
    }
    if (!reachedT) ctx.lineTo(toX(tArr[tArr.length-1]), y0);
    else ctx.lineTo(xt, y0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,112,67,0.9)';
    ctx.lineWidth = 2 * dpr;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < tArr.length; i++) {
      if (tArr[i] > t + 0.01) break;
      const x = toX(tArr[i]);
      const y = toY(convResult[i], vmax);
      if (!started) { ctx.moveTo(x, y); started = true; }
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,112,67,0.12)';
    ctx.lineWidth = dpr;
    ctx.beginPath();
    for (let i = 0; i < tArr.length; i++) {
      const x = toX(tArr[i]);
      const y = toY(convResult[i], vmax);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,112,67,1)';
    ctx.shadowColor = 'rgba(255,112,67,0.6)';
    ctx.shadowBlur = 8 * dpr;
    ctx.beginPath();
    ctx.arc(xt, toY(convNow, vmax), 5 * dpr, 0, Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = 'rgba(255,112,67,0.3)';
    ctx.lineWidth = dpr;
    ctx.setLineDash([4*dpr, 4*dpr]);
    ctx.beginPath(); ctx.moveTo(xt, PT); ctx.lineTo(xt, PT + ph); ctx.stroke();
    ctx.setLineDash([]);
  });

  const fNow = SIGNALS[state.fKey].fn(t, state.p1f);
  const gNow = SIGNALS[state.gKey].fn(-t, state.p1g);
  document.getElementById('stat-t').textContent = t.toFixed(2);
  document.getElementById('stat-f').textContent = fNow.toFixed(3);
  document.getElementById('stat-g').textContent = gNow.toFixed(3);
  document.getElementById('stat-conv').textContent = convNow.toFixed(3);
  document.getElementById('t-now').textContent = `t = ${t.toFixed(2)}`;
}
