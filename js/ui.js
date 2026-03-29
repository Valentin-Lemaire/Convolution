import { state } from './state.js';
import { SIGNALS } from './signals.js';
import { PRESETS } from './presets.js';
import { precompute } from './math.js';
import { resize, render } from './draw.js';

function populateSelects() {
  ['sel-f', 'sel-g'].forEach(id => {
    const sel = document.getElementById(id);
    Object.entries(SIGNALS).forEach(([key, sig]) => {
      const opt = document.createElement('option');
      opt.value = key; opt.textContent = sig.name;
      sel.appendChild(opt);
    });
  });
  document.getElementById('sel-f').value = state.fKey;
  document.getElementById('sel-g').value = state.gKey;
}

function applySignalParams() {
  const sf = SIGNALS[state.fKey];
  const sg = SIGNALS[state.gKey];

  document.getElementById('param-f1').min = sf.p1.min;
  document.getElementById('param-f1').max = sf.p1.max;
  document.getElementById('param-f1').value = state.p1f;
  document.getElementById('param-f1-name').textContent = sf.p1.name;
  document.getElementById('param-f1-val').textContent = state.p1f.toFixed(2);

  document.getElementById('param-g1').min = sg.p1.min;
  document.getElementById('param-g1').max = sg.p1.max;
  document.getElementById('param-g1').value = state.p1g;
  document.getElementById('param-g1-name').textContent = sg.p1.name;
  document.getElementById('param-g1-val').textContent = state.p1g.toFixed(2);
}

function buildPresets() {
  const grid = document.getElementById('examples-grid');
  PRESETS.forEach((p, i) => {
    const btn = document.createElement('button');
    btn.className = 'example-btn' + (i === 0 ? ' active' : '');
    btn.innerHTML = `<div class="ex-name">${p.name}</div><div class="ex-desc">${p.desc}</div>`;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.example-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.fKey = p.f; state.gKey = p.g;
      state.p1f = p.p1f; state.p1g = p.p1g;
      document.getElementById('sel-f').value = p.f;
      document.getElementById('sel-g').value = p.g;
      applySignalParams();
      document.getElementById('interp-text').textContent = p.interp;
      precompute(); render();
    });
    grid.appendChild(btn);
  });
}

function animate(ts) {
  if (!state.playing) return;
  if (state.lastTs !== null) {
    const dt = (ts - state.lastTs) / 1000 * state.speed * 2;
    state.t = Math.min(state.t + dt, 8);
    document.getElementById('progress-slider').value = state.t;
    render();
    if (state.t >= 8) {
      state.t = -4;
    }
  }
  state.lastTs = ts;
  state.animId = requestAnimationFrame(animate);
}

function togglePlay() {
  state.playing = !state.playing;
  document.getElementById('play-btn').textContent = state.playing ? '⏸' : '▶';
  if (state.playing) {
    state.lastTs = null;
    state.animId = requestAnimationFrame(animate);
  } else {
    cancelAnimationFrame(state.animId);
  }
}

function wireEvents() {
  document.getElementById('play-btn').addEventListener('click', togglePlay);

  document.getElementById('progress-slider').addEventListener('input', e => {
    state.t = parseFloat(e.target.value);
    render();
  });

  document.getElementById('sel-f').addEventListener('change', e => {
    state.fKey = e.target.value;
    state.p1f = SIGNALS[state.fKey].p1.val;
    applySignalParams();
    precompute(); render();
  });

  document.getElementById('sel-g').addEventListener('change', e => {
    state.gKey = e.target.value;
    state.p1g = SIGNALS[state.gKey].p1.val;
    applySignalParams();
    precompute(); render();
  });

  document.getElementById('param-f1').addEventListener('input', e => {
    state.p1f = parseFloat(e.target.value);
    document.getElementById('param-f1-val').textContent = state.p1f.toFixed(2);
    precompute(); render();
  });

  document.getElementById('param-g1').addEventListener('input', e => {
    state.p1g = parseFloat(e.target.value);
    document.getElementById('param-g1-val').textContent = state.p1g.toFixed(2);
    precompute(); render();
  });

  ['show-f','show-g','show-overlap','show-result','show-grid'].forEach(id => {
    document.getElementById(id).addEventListener('change', e => {
      const key = id.replace('show-','show').replace(/-([a-z])/g, (_,c) => c.toUpperCase());
      const map = {'showf':'showF','showg':'showG','showoverlap':'showOverlap','showresult':'showResult','showgrid':'showGrid'};
      state[map[key.toLowerCase()]] = e.target.checked;
      render();
    });
  });

  document.querySelectorAll('.speed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.speed = parseFloat(btn.dataset.speed);
    });
  });

  window.addEventListener('resize', resize);

  document.addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    if (e.code === 'ArrowRight') { state.t = Math.min(state.t + 0.2, 8); document.getElementById('progress-slider').value = state.t; render(); }
    if (e.code === 'ArrowLeft')  { state.t = Math.max(state.t - 0.2, -4); document.getElementById('progress-slider').value = state.t; render(); }
  });
}

export function init() {
  populateSelects();
  buildPresets();
  applySignalParams();
  wireEvents();
  resize();
  precompute();
  render();
}
