/* QWEN // MOONLIT LAKE — 月夜湖畔音频响应动态壁纸
 * 纯 Canvas 渲染 · 适配 Wallpaper Engine 与浏览器
 * 基于网页端 Gemini (hydrogen) 生成的 qwen_moonlit_lake.html 重构：
 *   - 移除构成主义建筑层 / 瑞士排版 HUD（本片壁纸不含构成主义元素）
 *   - 不含底图色相 / 饱和调节（底图永远保持原画色彩）
 *   - 保留并新增 UI 主题配色切换（月夜蓝 / 莲灯暖 / 樱雨 / 青碧）
 *   - WE 加固：无 backdrop-filter、像素预算、帧率上限、三档质量、自动降级
 *   - 确定性离线逐帧接口 window.WallpaperAPI（供宣传视频逐帧渲染）
 * 二创非商用 · 素材版权归原作者（见 CREDITS.md）
 */
(() => {
  "use strict";

  const W = 2560;
  const H = 1440;
  const FORCE_WE =
    new URLSearchParams(window.location.search).has("we") || window.location.hash.includes("we=1");
  const IS_WE =
    FORCE_WE ||
    typeof window.wallpaperRegisterAudioListener === "function" ||
    (typeof window.wallpaperPropertyListener === "object" && window.wallpaperPropertyListener !== null);

  /* ---------------- parameters ---------------- */
  const params = {
    audioSource: "demo",
    playing: false,
    volume: 0.8,
    intensity: 1,
    parallax: 1,
    breath: 1,
    blossoms: 68,
    bokeh: 16,
    glow: 1,
    loop: 15,
    theme: "moonlit",
    quality: IS_WE ? "medium" : "high",
    sensitivity: 1,
    agc: true,
    spectrum: true,
    wordmark: true,
    notes: true,
    showPanel: false,
    // 原稿视觉层独立开关（恢复 qwen_moonlit_lake.html 的完整版面）
    hud: true,
    grid: true,
    astrolabe: true,
    beams: true,
    watermark: true
  };
  const PARAM_RANGE = {
    volume: [0, 1], intensity: [0, 2], parallax: [0, 2], breath: [0, 2],
    blossoms: [0, 120], bokeh: [0, 32], glow: [0, 2], loop: [7.5, 30],
    sensitivity: [0.25, 3]
  };
  const clampParam = (k, v) => {
    const r = PARAM_RANGE[k];
    if (!r) return v;
    return Math.max(r[0], Math.min(r[1], v));
  };

  /* ---------------- UI themes (背景原画色彩不受影响) ---------------- */
  const THEMES = {
    moonlit: {
      label: "月夜蓝", ui: "#8ce8ff", ui2: "#748ffc", ink: "#f0f6ff",
      spec: ["#748ffc", "#8ce8ff", "#ffd68a", "#f7b2d9"],
      flare: "#bceeff", flareGlow: "rgba(140, 232, 255, 0.42)",
      moonFlare: "#e8f4ff", lanternFlare: "#ffe2a8",
      bokeh: ["rgba(255, 214, 138, 0.14)", "rgba(140, 232, 255, 0.13)", "rgba(116, 143, 252, 0.14)"],
      noteGlow: "rgba(140, 232, 255, 0.85)", seal: "#8fa8ff"
    },
    lantern: {
      label: "莲灯暖", ui: "#ffd68a", ui2: "#ff9ec7", ink: "#fff6e8",
      spec: ["#ff9ec7", "#ffd68a", "#fff2c8", "#8ce8ff"],
      flare: "#ffe2a8", flareGlow: "rgba(255, 214, 138, 0.42)",
      moonFlare: "#fff2d8", lanternFlare: "#ffcf7e",
      bokeh: ["rgba(255, 214, 138, 0.16)", "rgba(255, 158, 199, 0.12)", "rgba(255, 242, 200, 0.12)"],
      noteGlow: "rgba(255, 214, 138, 0.85)", seal: "#ffd68a"
    },
    sakura: {
      label: "樱雨", ui: "#f7b2d9", ui2: "#ff9ec7", ink: "#fff2f8",
      spec: ["#ff9ec7", "#f7b2d9", "#ffffff", "#9ab0ff"],
      flare: "#ffd2e6", flareGlow: "rgba(247, 178, 217, 0.42)",
      moonFlare: "#ffe8f3", lanternFlare: "#ffc7dd",
      bokeh: ["rgba(247, 178, 217, 0.15)", "rgba(255, 158, 199, 0.13)", "rgba(255, 242, 248, 0.12)"],
      noteGlow: "rgba(247, 178, 217, 0.85)", seal: "#f7b2d9"
    },
    jade: {
      label: "青碧", ui: "#7ef0c8", ui2: "#4fd8b0", ink: "#eafff6",
      spec: ["#4fd8b0", "#7ef0c8", "#e8fff6", "#8ce8ff"],
      flare: "#b8ffe8", flareGlow: "rgba(126, 240, 200, 0.42)",
      moonFlare: "#e8fff6", lanternFlare: "#a8ffd8",
      bokeh: ["rgba(126, 240, 200, 0.14)", "rgba(79, 216, 176, 0.13)", "rgba(232, 255, 246, 0.12)"],
      noteGlow: "rgba(126, 240, 200, 0.85)", seal: "#7ef0c8"
    }
  };
  const theme = () => THEMES[params.theme] || THEMES.moonlit;

  /* smooth theme crossfade (~0.5s): UI 主题切换时灯光层柔和过渡，底图不动 */
  const COLOR_KEYS = ["ui", "ui2", "ink", "flare", "moonFlare", "lanternFlare", "seal",
    "spec0", "spec1", "spec2", "spec3", "bokeh0", "bokeh1", "bokeh2", "noteGlow", "flareGlow"];
  function parseColor(s) {
    if (s[0] === "#") {
      const n = parseInt(s.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
    }
    const m = s.match(/rgba?\(([^)]+)\)/);
    const p = m[1].split(",").map(Number);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  function flatTheme(t) {
    return {
      ui: t.ui, ui2: t.ui2, ink: t.ink, flare: t.flare, moonFlare: t.moonFlare,
      lanternFlare: t.lanternFlare, seal: t.seal,
      spec0: t.spec[0], spec1: t.spec[1], spec2: t.spec[2], spec3: t.spec[3],
      bokeh0: t.bokeh[0], bokeh1: t.bokeh[1], bokeh2: t.bokeh[2],
      noteGlow: t.noteGlow, flareGlow: t.flareGlow
    };
  }
  const liveColors = {};
  const liveIsHex = {};
  {
    const f0 = flatTheme(THEMES.moonlit);
    for (const k of COLOR_KEYS) {
      liveColors[k] = parseColor(f0[k]);
      liveIsHex[k] = f0[k][0] === "#";
    }
  }
  function fmtColor(k) {
    const c = liveColors[k];
    if (liveIsHex[k]) {
      return "#" + [c[0], c[1], c[2]].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
    }
    return `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${c[3].toFixed(3)})`;
  }
  function liveTheme() {
    const t = {};
    for (const k of COLOR_KEYS) t[k] = fmtColor(k);
    t.spec = [t.spec0, t.spec1, t.spec2, t.spec3];
    t.bokeh = [t.bokeh0, t.bokeh1, t.bokeh2];
    t.label = theme().label;
    return t;
  }
  function blendTheme(dt) {
    const target = flatTheme(theme());
    const k = Math.min(1, dt * 6);
    for (const key of COLOR_KEYS) {
      const tc = parseColor(target[key]);
      const lc = liveColors[key];
      for (let i = 0; i < 4; i++) lc[i] += (tc[i] - lc[i]) * k;
    }
  }

  function applyThemeToCSS() {
    const t = theme();
    const r = document.documentElement.style;
    r.setProperty("--ui", t.ui);
    r.setProperty("--ui2", t.ui2);
    r.setProperty("--ink", t.ink);
    r.setProperty("--ui-soft", hexA(t.ui, 0.26));
    r.setProperty("--ui-mid", hexA(t.ui, 0.45));
  }
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }

  /* ---------------- canvas & budget ---------------- */
  const canvas = document.getElementById("wallpaper-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  let bw = W, bh = H;          // backing pixels
  let u = 1;                   // uniform size scale (viewport space)
  let renderScale = 0;         // >0 = offline fixed backing = W*renderScale
  let fpsCapOverride = 0;
  let errorStreak = 0;

  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rr = Math.min(typeof r === "number" ? r : 0, w / 2, h / 2);
      this.moveTo(x + rr, y);
      this.arcTo(x + w, y, x + w, y + h, rr);
      this.arcTo(x + w, y + h, x, y + h, rr);
      this.arcTo(x, y + h, x, y, rr);
      this.arcTo(x, y, x + w, y, rr);
      this.closePath();
      return this;
    };
  }

  function resize() {
    if (renderScale > 0) {
      bw = Math.round(W * renderScale);
      bh = Math.round(H * renderScale);
    } else if (IS_WE) {
      const dpr = Math.min(1.25, window.devicePixelRatio || 1);
      let w = Math.round(window.innerWidth * dpr);
      let h = Math.round(window.innerHeight * dpr);
      const budget = 4.2e6;
      if (w * h > budget) {
        const k = Math.sqrt(budget / (w * h));
        w = Math.round(w * k); h = Math.round(h * k);
      }
      const longest = Math.max(w, h);
      if (longest > 3840) { const k = 3840 / longest; w = Math.round(w * k); h = Math.round(h * k); }
      bw = Math.max(2, w); bh = Math.max(2, h);
    } else {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      let w = Math.round(rect.width * dpr) || W;
      let h = Math.round(rect.height * dpr) || H;
      const budget = 4.2e6;
      if (w * h > budget) { const k = Math.sqrt(budget / (w * h)); w = Math.round(w * k); h = Math.round(h * k); }
      bw = Math.max(2, w); bh = Math.max(2, h);
    }
    canvas.width = bw;
    canvas.height = bh;
    u = Math.min(bw / W, bh / H);
    if (IS_WE) {
      canvas.style.width = "100%";
      canvas.style.height = "100%";
    }
  }

  /* ---------------- deterministic PRNG ---------------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const SEED = 20261205;
  let rand = mulberry32(SEED);

  /* ---------------- atmosphere pools (normalized coords) ---------------- */
  const blossomPalettes = [
    { outer: "#ffb6d5", inner: "#fff2f8", stamen: "#ffe08a" },
    { outer: "#ff9ec7", inner: "#ffe8f3", stamen: "#ffd478" },
    { outer: "#ffd2e6", inner: "#ffffff", stamen: "#ffe69e" },
    { outer: "#f7b2d9", inner: "#fff5fa", stamen: "#ffd68a" }
  ];
  let blossoms = [];
  let bokehOrbs = [];
  function initPools() {
    const r = mulberry32(SEED);
    blossoms = Array.from({ length: 120 }, (_, i) => ({
      nx: r(), ny: r(),
      size: i % 3 === 0 ? 11 + r() * 10 : 8 + r() * 8,
      speedX: -22 - r() * 30,
      speedY: 14 + r() * 24,
      swayAmp: 14 + r() * 22,
      swayFreq: 0.7 + r() * 0.9,
      rot: r() * Math.PI * 2,
      rotSpeed: (r() - 0.5) * 1.1,
      flutterSpeed: 1.4 + r() * 1.8,
      phase: r() * Math.PI * 2,
      kind: i % 5 === 0 ? "peach" : i % 5 === 2 ? "plum" : "petal",
      palette: blossomPalettes[i % blossomPalettes.length],
      baseAlpha: 0.58 + r() * 0.34
    }));
    bokehOrbs = Array.from({ length: 32 }, (_, i) => ({
      nx: 0.38 + r() * 0.58,
      ny: 0.08 + r() * 0.72,
      r: 26 + r() * 64,
      driftX: (r() - 0.5) * 10,
      driftY: -7 - r() * 13,
      phase: r() * Math.PI * 2,
      ci: i % 3
    }));
  }
  initPools();
  const notes = [];
  const noteGlyphs = ["♪", "♫", "✧", "✦"];
  let noteCooldown = 0;

  /* ---------------- background ---------------- */
  const bgImage = new Image();
  let bgLoaded = false;
  let lastBgError = null;
  bgImage.onload = () => { bgLoaded = true; };
  bgImage.src = "assets/bg.png";
  const bgReady = new Promise((resolve) => {
    if (bgLoaded) resolve(true);
    else bgImage.addEventListener("load", () => resolve(true), { once: true });
  });
  // 预热 alternate 底图缓存：无头环境下二次冷加载大图可能静默失败
  const bgAltPreload = new Image();
  bgAltPreload.src = "assets/bg-alt.png";
  function setBackgroundImageSrc(src) {
    console.log("[bg] set", src);
    return new Promise((resolve) => {
      const next = new Image();
      next.onload = () => { console.log("[bg] loaded", src); bgImage.src = src; bgLoaded = true; resolve(true); };
      next.onerror = (e) => { lastBgError = src + " :: " + (e && e.message ? e.message : "error-event"); resolve(false); };
      next.src = src;
      // 缓存命中时 onload 可能已派发完毕：complete 同步兜底
      if (next.complete && next.naturalWidth > 0) {
        bgImage.src = src; bgLoaded = true; resolve(true);
      }
    });
  }

  /* ---------------- pointer parallax ---------------- */
  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    if (panelDrag || panelHoverSlider) return;
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    pointer.tx = Math.max(-1, Math.min(1, nx));
    pointer.ty = Math.max(-1, Math.min(1, ny));
  });
  window.addEventListener("pointerleave", () => { pointer.tx = 0; pointer.ty = 0; });

  /* ---------------- audio ---------------- */
  const bgm = document.getElementById("bgm");
  let audioCtx = null, analyser = null, mediaSource = null;
  let freqBuffer = new Uint8Array(1024);
  let externalAudioData = null;
  // 离线全谱序列：warmup 每一步取"该步时刻"的频谱，保证 state(t) 是 t 的平滑纯函数
  let spectrumBin = null, spectrumFps = 30;
  let demoPlaying = false, demoTimer = null, demoGain = null;

  function ensureAudioGraph() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.78;
      freqBuffer = new Uint8Array(analyser.frequencyBinCount);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  }
  function connectBgmElement() {
    ensureAudioGraph();
    if (!mediaSource) {
      mediaSource = audioCtx.createMediaElementSource(bgm);
      mediaSource.connect(analyser);
    }
  }
  function applyVolume() {
    bgm.volume = Math.max(0, Math.min(1, params.volume));
    if (demoGain) demoGain.gain.value = 0.24 * params.volume;
  }

  function startDemoSynth() {
    ensureAudioGraph();
    stopBgmOnly();
    if (!demoGain) {
      demoGain = audioCtx.createGain();
      demoGain.gain.value = 0.24 * params.volume;
      demoGain.connect(analyser);
    }
    demoPlaying = true;
    params.playing = true;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    let step = 0;
    function tickNote() {
      if (!demoPlaying || !audioCtx) return;
      const now = audioCtx.currentTime;
      if (step % 2 === 0) {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(128, now);
        o.frequency.exponentialRampToValueAtTime(42, now + 0.18);
        g.gain.setValueAtTime(0.95, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        o.connect(g); g.connect(demoGain);
        o.start(now); o.stop(now + 0.3);
      }
      if (step % 4 === 0) {
        const chord = step % 8 === 0 ? [220.0, 261.63, 329.63, 392.0] : [196.0, 246.94, 293.66, 392.0];
        chord.forEach((f) => {
          const o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = "triangle"; o.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.11, now + 0.09);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
          o.connect(g); g.connect(demoGain);
          o.start(now); o.stop(now + 0.94);
        });
      }
      const bf = scale[(step * 3 + (step % 5)) % scale.length];
      const b = audioCtx.createOscillator(), bg2 = audioCtx.createGain();
      b.type = "sine"; b.frequency.setValueAtTime(bf, now);
      bg2.gain.setValueAtTime(0.001, now);
      bg2.gain.linearRampToValueAtTime(0.24, now + 0.015);
      bg2.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      b.connect(bg2); bg2.connect(demoGain);
      b.start(now); b.stop(now + 0.48);
      step++;
    }
    tickNote();
    demoTimer = setInterval(tickNote, 240);
    showToast("已开启内置月夜清音演示律动 ✨");
    syncUI();
  }
  function stopDemoSynth() {
    demoPlaying = false;
    if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
    syncUI();
  }
  function stopBgmOnly() {
    if (!bgm.paused) bgm.pause();
    params.playing = false;
    syncUI();
  }
  async function playBgm() {
    if (demoPlaying) stopDemoSynth();
    if (!bgm.getAttribute("src")) bgm.setAttribute("src", "assets/bgm.mp3");
    try {
      connectBgmElement();
      applyVolume();
      await bgm.play();
      params.playing = true;
      showToast("音频播放中 ♫");
    } catch (err) {
      showToast("未找到内置 BGM，请拖入音频或点击「演示律动」");
    }
    syncUI();
  }
  async function togglePlay() {
    if (params.audioSource === "demo") {
      if (demoPlaying) { stopDemoSynth(); params.playing = false; }
      else startDemoSynth();
      syncUI();
      return;
    }
    if (params.audioSource === "idle") { showToast("静音呼吸模式：无音频输入"); return; }
    if (demoPlaying) stopDemoSynth();
    if (bgm.paused) await playBgm();
    else { bgm.pause(); params.playing = false; syncUI(); }
  }

  function loadLocalAudioFile(file) {
    if (!file) return;
    stopDemoSynth();
    bgm.src = URL.createObjectURL(file);
    params.audioSource = "file";
    connectBgmElement();
    applyVolume();
    bgm.play().then(() => {
      params.playing = true;
      showToast(`已载入音频：${file.name}`);
      syncUI();
    }).catch(() => {
      showToast(`已载入 ${file.name}，点击「播放」开始`);
      syncUI();
    });
  }
  function loadLocalImageFile(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const next = new Image();
    next.onload = () => {
      bgImage.src = url; bgLoaded = true;
      showToast(`已切换背景图：${file.name}`);
    };
    next.src = url;
  }

  /* ---------------- audio bands ---------------- */
  const audioState = {
    bass: 0, mid: 0, high: 0, energy: 0,
    bassBeatImpulse: 0, prevBass: 0,
    spectrumBars: new Float32Array(56),
    isLiveAudio: false, gain: 1
  };
  // listening-volume-independent response: slow-decaying peak reference + gain
  let agcLevel = 0;
  function updateAudioBands(timeSec, dt) {
    let data = null, usingLive = false;
    if (spectrumBin && spectrumBin.length >= 1024) {
      const idx = Math.max(0, Math.min((spectrumBin.length / 1024) - 1, Math.floor(timeSec * spectrumFps)));
      data = spectrumBin.subarray(idx * 1024, idx * 1024 + 1024);
      usingLive = true;
    } else if (externalAudioData && externalAudioData.length > 0) { data = externalAudioData; usingLive = true; }
    else if (analyser && ((bgm && !bgm.paused && !bgm.muted) || demoPlaying)) {
      analyser.getByteFrequencyData(freqBuffer);
      data = freqBuffer; usingLive = true;
    }
    audioState.isLiveAudio = usingLive;
    const gain = params.intensity * params.sensitivity;
    let rawBass = 0, rawMid = 0, rawHigh = 0;
    if (usingLive && data) {
      const sampleRate = audioCtx ? audioCtx.sampleRate : 44100;
      const binHz = sampleRate / (data.length * 2);
      const bassStart = Math.max(1, Math.floor(20 / binHz));
      const bassEnd = Math.min(data.length - 1, Math.ceil(150 / binHz));
      const midStart = bassEnd + 1;
      const midEnd = Math.min(data.length - 1, Math.ceil(1500 / binHz));
      const highStart = midEnd + 1;
      const highEnd = Math.min(data.length - 1, Math.ceil(8000 / binHz));
      const avgRange = (s, e) => {
        if (e <= s) return 0;
        let sum = 0;
        for (let i = s; i <= e; i++) sum += data[i];
        return sum / ((e - s + 1) * 255);
      };
      const b0 = avgRange(bassStart, bassEnd) * 1.45;
      const m0 = avgRange(midStart, midEnd) * 1.65;
      const h0 = avgRange(highStart, highEnd) * 2.1;
      const level = Math.max(b0, m0 * 0.9, h0 * 0.8);
      agcLevel = Math.max(level, agcLevel * Math.pow(0.995, dt * 60));
      const agcGain = params.agc ? Math.min(6, 0.62 / Math.max(0.02, agcLevel)) : 1;
      const g = gain * agcGain;
      audioState.gain = g;
      rawBass = Math.min(1, b0 * g);
      rawMid = Math.min(1, m0 * g);
      rawHigh = Math.min(1, h0 * g);
      const nBars = audioState.spectrumBars.length;
      for (let i = 0; i < nBars; i++) {
        const frac = i / (nBars - 1);
        const hz = 45 * Math.pow(200, frac);
        const idx = Math.min(data.length - 1, Math.max(0, Math.round(hz / binHz)));
        const val = Math.min(1, (data[idx] / 255) * g);
        const prev = audioState.spectrumBars[i];
        audioState.spectrumBars[i] = val > prev ? prev + (val - prev) * 0.55 : prev + (val - prev) * 0.18;
      }
    } else {
      agcLevel *= Math.pow(0.995, dt * 60);
      audioState.gain = 1;
      const period = params.loop;
      const t = (((timeSec % period) + period) % period) / period;
      const tau = Math.PI * 2;
      rawBass = (0.14 + 0.10 * (0.5 + 0.5 * Math.sin(tau * 2 * t))) * gain;
      rawMid = (0.24 + 0.18 * (0.5 + 0.5 * Math.sin(tau * 1 * t - 0.6))) * gain;
      rawHigh = (0.18 + 0.16 * (0.5 + 0.5 * Math.cos(tau * 3 * t + 0.4))) * gain;
      const nBars = audioState.spectrumBars.length;
      for (let i = 0; i < nBars; i++) {
        const uu = i / (nBars - 1);
        const wave = 0.22 + 0.18 * Math.sin(tau * (2 * t + uu * 1.5)) + 0.12 * Math.cos(tau * (3 * t - uu * 2.4));
        const target = Math.max(0.06, Math.min(0.75, wave)) * Math.min(1.4, gain);
        audioState.spectrumBars[i] += (target - audioState.spectrumBars[i]) * 0.2;
      }
    }
    const smoothBand = (curr, target, attack, release) => {
      const k = target > curr ? attack : release;
      return curr + (target - curr) * Math.min(1, k * dt * 60);
    };
    audioState.bass = smoothBand(audioState.bass, rawBass, 0.42, 0.11);
    audioState.mid = smoothBand(audioState.mid, rawMid, 0.22, 0.08);
    audioState.high = smoothBand(audioState.high, rawHigh, 0.35, 0.12);
    audioState.energy = audioState.bass * 0.45 + audioState.mid * 0.3 + audioState.high * 0.25;
    const bassDelta = audioState.bass - audioState.prevBass;
    if (bassDelta > 0.045 && audioState.bass > 0.34) {
      audioState.bassBeatImpulse = Math.min(1, audioState.bassBeatImpulse + 0.65);
    } else {
      audioState.bassBeatImpulse *= Math.pow(0.86, dt * 60);
    }
    audioState.prevBass = audioState.bass;
  }

  /* ---------------- drawing helpers ---------------- */
  function drawFourPointStar(c, x, y, outerR, innerR, rotation, fillStyle, alpha = 1, strokeStyle = null, lw = 0) {
    c.save();
    c.translate(x, y); c.rotate(rotation); c.globalAlpha = alpha;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    if (fillStyle) { c.fillStyle = fillStyle; c.fill(); }
    if (strokeStyle && lw > 0) { c.strokeStyle = strokeStyle; c.lineWidth = lw; c.stroke(); }
    c.restore();
  }
  function drawQwenEmblem(c, x, y, outerR, rotation, fillStyle, alpha = 1, strokeStyle = null, lw = 0, innerCut = 0.42) {
    c.save();
    c.translate(x, y); c.rotate(rotation); c.globalAlpha = alpha;
    c.beginPath();
    const points = 6;
    for (let i = 0; i < points; i++) {
      const a0 = (i / points) * Math.PI * 2 - Math.PI / 2;
      const aMid = ((i + 0.5) / points) * Math.PI * 2 - Math.PI / 2;
      const ox = Math.cos(a0) * outerR, oy = Math.sin(a0) * outerR;
      const ix = Math.cos(aMid) * (outerR * 0.72), iy = Math.sin(aMid) * (outerR * 0.72);
      if (i === 0) c.moveTo(ox, oy); else c.lineTo(ox, oy);
      c.quadraticCurveTo(Math.cos(aMid) * (outerR * 0.88), Math.sin(aMid) * (outerR * 0.88), ix, iy);
    }
    c.closePath();
    const rIn = outerR * innerCut;
    c.moveTo(Math.cos(-Math.PI / 2) * rIn, Math.sin(-Math.PI / 2) * rIn);
    for (let i = points - 1; i >= 0; i--) {
      const a = (i / points) * Math.PI * 2 - Math.PI / 2;
      c.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    }
    c.closePath();
    if (fillStyle) { c.fillStyle = fillStyle; c.fill("evenodd"); }
    if (strokeStyle && lw > 0) { c.strokeStyle = strokeStyle; c.lineWidth = lw; c.stroke(); }
    c.restore();
  }
  function drawLensFlare(c, x, y, intensity, timeSec, tint, glowRgba) {
    if (intensity <= 0.02) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    const coreR = (54 + intensity * 92) * u;
    const gc = parseColor(glowRgba);
    const grad = c.createRadialGradient(x, y, 0, x, y, coreR);
    grad.addColorStop(0, `rgba(255, 255, 255, ${0.68 * intensity})`);
    grad.addColorStop(0.30, `rgba(${Math.round(gc[0])}, ${Math.round(gc[1])}, ${Math.round(gc[2])}, ${(gc[3] * intensity).toFixed(3)})`);
    grad.addColorStop(1, "rgba(116, 143, 252, 0)");
    c.fillStyle = grad;
    c.beginPath(); c.arc(x, y, coreR, 0, Math.PI * 2); c.fill();
    const armLen = (58 + intensity * 135) * u;
    const rot = Math.sin(timeSec * 1.4) * 0.14;
    drawFourPointStar(c, x, y, armLen, (4 + intensity * 5.5) * u, rot, tint, 0.72 * intensity);
    drawFourPointStar(c, x, y, armLen * 0.52, 2.4 * u, rot + Math.PI / 4, "#ffffff", 0.52 * intensity);
    c.restore();
  }
  function drawPeachPlumBlossom(c, x, y, size, rot, flutter, kind, palette, alpha) {
    c.save();
    c.translate(x, y); c.rotate(rot); c.globalAlpha = alpha;
    if (kind === "petal") {
      c.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(flutter)));
      const g = c.createLinearGradient(0, -size, 0, size);
      g.addColorStop(0, palette.inner); g.addColorStop(1, palette.outer);
      c.fillStyle = g;
      c.shadowColor = "rgba(255, 182, 213, 0.45)";
      c.shadowBlur = 8 * u * qualityGlow();
      c.beginPath();
      c.moveTo(0, size * 0.85);
      c.bezierCurveTo(-size * 0.85, size * 0.15, -size * 0.65, -size * 0.9, -size * 0.12, -size * 0.85);
      c.lineTo(0, -size * 0.64);
      c.lineTo(size * 0.12, -size * 0.85);
      c.bezierCurveTo(size * 0.65, -size * 0.9, size * 0.85, size * 0.15, 0, size * 0.85);
      c.closePath(); c.fill();
    } else {
      const tilt = 0.78 + 0.22 * Math.sin(flutter);
      c.scale(1, tilt);
      c.shadowColor = "rgba(255, 182, 213, 0.48)";
      c.shadowBlur = 10 * u * qualityGlow();
      for (let p = 0; p < 5; p++) {
        c.save();
        c.rotate((p * Math.PI * 2) / 5);
        const pg = c.createRadialGradient(0, -size * 0.2, 0, 0, -size * 0.55, size * 0.85);
        pg.addColorStop(0, palette.inner); pg.addColorStop(1, palette.outer);
        c.fillStyle = pg;
        c.beginPath();
        if (kind === "plum") {
          c.moveTo(0, 0);
          c.bezierCurveTo(-size * 0.48, -size * 0.26, -size * 0.52, -size * 0.98, 0, -size);
          c.bezierCurveTo(size * 0.52, -size * 0.98, size * 0.48, -size * 0.26, 0, 0);
        } else {
          c.moveTo(0, 0);
          c.bezierCurveTo(-size * 0.44, -size * 0.24, -size * 0.46, -size * 0.88, -size * 0.11, -size * 0.98);
          c.lineTo(0, -size * 0.82);
          c.lineTo(size * 0.11, -size * 0.98);
          c.bezierCurveTo(size * 0.46, -size * 0.88, size * 0.44, -size * 0.24, 0, 0);
        }
        c.closePath(); c.fill();
        c.restore();
      }
      c.shadowBlur = 0;
      c.fillStyle = palette.stamen;
      c.beginPath(); c.arc(0, 0, size * 0.14, 0, Math.PI * 2); c.fill();
      for (let s = 0; s < 5; s++) {
        const sa = (s * Math.PI * 2) / 5 + 0.31;
        const sx = Math.cos(sa) * size * 0.26, sy = Math.sin(sa) * size * 0.26;
        c.strokeStyle = palette.stamen;
        c.lineWidth = Math.max(0.8, size * 0.05);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(sx, sy); c.stroke();
        c.beginPath(); c.arc(sx, sy, Math.max(1.0, size * 0.06), 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
  }
  function qualityGlow() {
    const q = params.quality;
    const base = q === "high" ? 1 : q === "medium" ? 0.7 : 0;
    return base * params.glow;
  }

  /* ---------------- update (state only, deterministic) ---------------- */
  let simTime = 0;
  function update(t, dt) {
    simTime = t;
    blendTheme(dt);
    updateAudioBands(t, dt);
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, 0.1 * dt * 60);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, 0.1 * dt * 60);

    const nOrb = Math.round(params.bokeh);
    for (let i = 0; i < nOrb; i++) {
      const orb = bokehOrbs[i];
      orb.nx += (orb.driftX * u * dt) / bw;
      orb.ny += ((orb.driftY - audioState.high * 22) * u * dt) / bh;
      if (orb.ny < -0.06) orb.ny = 0.82;
      if (orb.nx < 0.30) orb.nx = 0.96;
      if (orb.nx > 1.05) orb.nx = 0.38;
    }
    const breezeBoost = 1 + audioState.high * 1.9 + audioState.mid * 0.8;
    const nBl = Math.round(params.blossoms);
    for (let i = 0; i < nBl; i++) {
      const bl = blossoms[i];
      bl.nx += ((bl.speedX * breezeBoost + Math.sin(t * bl.swayFreq + bl.phase) * bl.swayAmp) * u * dt) / bw;
      bl.ny += ((bl.speedY * breezeBoost + Math.cos(t * bl.swayFreq * 0.8 + bl.phase) * 8) * u * dt) / bh;
      bl.rot += bl.rotSpeed * dt;
      if (bl.nx < -0.03) { bl.nx = 1.02; bl.ny = rand(); }
      if (bl.ny > 1.05) { bl.ny = -0.03; bl.nx = 0.15 + rand() * 0.85; }
    }
    // 音符的生成 / 演化 / 绘制统一在 drawSwissHUD（设计坐标）内完成
  }

  /* ============ 原稿完整版面（port 自 qwen_moonlit_lake.html，逐层可开关） ============
     设计坐标 2560×1440；颜色跟随 UI 主题；辉光跟随画质档。 */
  function drawConstructivistBackdrop(p, offsetX, offsetY) {
    const th = liveTheme();
    const cyn = th.ui, qBlue = th.ui2, gold = "#ffd68a";
    const t2pi = p * Math.PI * 2;
    const impact = audioState.bassBeatImpulse;
    const qg = Math.max(0.35, qualityGlow());

    if (params.grid) {
      ctx.save();
      ctx.strokeStyle = "rgba(168, 214, 255, 0.075)";
      ctx.lineWidth = 1.2;
      const step = 160;
      for (let x = 80; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 80; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = hexA(cyn, 0.22);
      for (let x = 240; x < W - 120; x += step * 2) {
        for (let y = 240; y < H - 120; y += step * 2) {
          ctx.beginPath();
          ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y);
          ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 8);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    if (params.watermark) {
      ctx.save();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = `rgba(160, 216, 255, ${0.09 + audioState.mid * 0.08})`;
      ctx.font = `900 310px "Arial Black", "Segoe UI", sans-serif`;
      ctx.textBaseline = "middle";
      const wmX = Math.sin(t2pi) * 34 + offsetX * 0.35;
      ctx.strokeText("QWEN//AI", 310 + wmX, 240);
      ctx.strokeText("TONGYI", 640 - wmX, 1210);
      ctx.restore();
    }

    if (params.astrolabe) {
      const ax = W * 0.69 + offsetX * 0.45;
      const ay = H * 0.45 + offsetY * 0.45;
      const kickR = impact * 28 + audioState.bass * 18;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.save();
      ctx.rotate(t2pi);
      const rOuter = 540 + kickR;
      ctx.strokeStyle = "rgba(188, 226, 255, 0.16)";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, rOuter, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const isMajor = i % 6 === 0;
        const len = isMajor ? 26 : 11;
        ctx.strokeStyle = isMajor
          ? (i % 12 === 0 ? hexA(cyn, 0.56) : "rgba(255, 214, 138, 0.50)")
          : "rgba(220, 238, 255, 0.18)";
        ctx.lineWidth = isMajor ? 2.6 : 1.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (rOuter - len), Math.sin(a) * (rOuter - len));
        ctx.lineTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
        ctx.stroke();
      }
      ctx.strokeStyle = hexA(cyn, 0.52);
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 0, rOuter + 18, -0.5, 0.72); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 214, 138, 0.52)";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, rOuter + 18, 2.3, 3.25); ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.rotate(-t2pi * 2);
      const rMid = 425 + kickR * 0.7;
      ctx.strokeStyle = hexA(qBlue, 0.28);
      ctx.lineWidth = 12;
      ctx.setLineDash([96, 52, 28, 46]);
      ctx.beginPath(); ctx.arc(0, 0, rMid, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 4; k++) {
        const a = k * (Math.PI / 2) + 0.4;
        const col = k % 2 === 0 ? cyn : gold;
        drawFourPointStar(ctx, Math.cos(a) * (rMid + 48), Math.sin(a) * (rMid + 48), 13, 3.8, a, col, 0.75);
      }
      ctx.restore();
      ctx.save();
      ctx.rotate(t2pi);
      const rIn = 300 + kickR * 0.4;
      ctx.strokeStyle = hexA(cyn, 0.26);
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
        else ctx.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
      }
      ctx.closePath(); ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    if (params.beams) {
      const blPush = Math.sin(t2pi) * 28 + impact * 44 + audioState.bass * 26;
      const drawBLBeam = (x0, thk, len, col, alpha = 1) => {
        const ux = Math.SQRT1_2, uy = -Math.SQRT1_2;
        const nx = -uy, ny = ux;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x0, H);
        ctx.lineTo(x0 + ux * len, H + uy * len);
        ctx.lineTo(x0 + ux * len + nx * thk, H + uy * len + ny * thk);
        ctx.lineTo(x0 + nx * thk, H + ny * thk);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      };
      drawBLBeam(420, 44, 620 + blPush * 1.2, "#0d163b", 0.65);
      drawBLBeam(476, 16, 520 + blPush * 1.5, cyn, 0.66);
      drawBLBeam(240, 26, 360 + blPush * 1.1, qBlue, 0.5);
      drawBLBeam(278, 8, 560 + blPush * 1.8, gold, 0.74);
      drawBLBeam(0, 36, 220 + blPush * 0.8, "#0d163b", 0.58);
      drawBLBeam(48, 10, 260 + blPush * 1.0, cyn, 0.68);
      const floaters = [
        [940, 210, 20, 1, cyn],
        [1320, 150, 15, -2, gold],
        [980, 460, 13, 2, "#eef6ff"],
        [2140, 190, 18, -1, "#8fa8ff"]
      ];
      for (const [fx, fy, sz, dir, col] of floaters) {
        ctx.save();
        ctx.translate(fx + Math.sin(t2pi * Math.abs(dir) + fx) * 16, fy + Math.cos(t2pi * Math.abs(dir)) * 12);
        ctx.rotate(t2pi * dir + Math.PI / 4);
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.68;
        ctx.lineWidth = 2.4;
        ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
    }
  }

  function drawSwissHUD(p, timeSec, dt) {
    const th = liveTheme();
    const cyn = th.ui, qBlue = th.ui2, gold = "#ffd68a", lotus = "#f7b2d9";
    const t2pi = p * Math.PI * 2;
    const surge = audioState.bassBeatImpulse;
    const deepShadow = "rgba(6, 10, 30, 0.88)";
    const qg = Math.max(0.35, qualityGlow());
    ctx.save();

    if (params.hud) {
      ctx.strokeStyle = "rgba(188, 226, 255, 0.28)";
      ctx.lineWidth = 1.4;
      for (let x = 280; x <= 2280; x += 36) {
        const big = (x - 280) % 180 === 0;
        ctx.beginPath();
        ctx.moveTo(x, 0); ctx.lineTo(x, big ? 20 : 10);
        ctx.moveTo(x, H); ctx.lineTo(x, H - (big ? 20 : 10));
        ctx.stroke();
      }
      const vX = 280 + ((p * 2) % 1) * 2000;
      ctx.fillStyle = cyn;
      ctx.beginPath(); ctx.moveTo(vX, 24); ctx.lineTo(vX - 9, 8); ctx.lineTo(vX + 9, 8); ctx.closePath(); ctx.fill();
      const vX2 = 2280 - ((p * 2) % 1) * 2000;
      ctx.fillStyle = gold;
      ctx.beginPath(); ctx.moveTo(vX2, H - 24); ctx.lineTo(vX2 - 9, H - 8); ctx.lineTo(vX2 + 9, H - 8); ctx.closePath(); ctx.fill();

      ctx.strokeStyle = hexA(cyn, 0.78);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(310, 68); ctx.lineTo(310, 86);
      ctx.moveTo(301, 77); ctx.lineTo(319, 77);
      ctx.moveTo(310, 98); ctx.lineTo(310, 168);
      ctx.stroke();
      const swatches = [qBlue, "#ffffff", cyn, gold];
      swatches.forEach((c, idx) => {
        const py = Math.sin(t2pi * 2 - idx * 0.7) * 4.5 - audioState.bass * 6;
        ctx.fillStyle = c;
        ctx.fillRect(346 + idx * 30, 140 + py, 20, 20);
      });
      const barsCode = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2];
      let bx = 346;
      ctx.fillStyle = "rgba(220, 240, 255, 0.85)";
      for (let i = 0; i < barsCode.length; i++) {
        if (i % 2 === 0) ctx.fillRect(bx, 96, barsCode[i] * 2.5, 26);
        bx += barsCode[i] * 2.5 + 3;
      }
      const deg = String(Math.floor(p * 360)).padStart(3, "0");
      ctx.font = `700 17px "JetBrains Mono", "Consolas", monospace`;
      ctx.fillStyle = "#e8f4ff";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.shadowColor = deepShadow;
      ctx.shadowBlur = 10 * qg;
      ctx.fillText(`PHASE ${p.toFixed(2)} // ${deg}° // 60FPS`, 476, 109);
      const modeText = audioState.isLiveAudio
        ? "LIVE AUDIO REACTIVE" + (params.agc ? ` // AGC x${audioState.gain.toFixed(1)}` : "")
        : `${params.loop}S IDLE BREATH`;
      ctx.fillStyle = audioState.isLiveAudio ? cyn : gold;
      ctx.beginPath(); ctx.arc(484, 150, 6 + surge * 2, 0, Math.PI * 2); ctx.fill();
      ctx.font = `700 16px "JetBrains Mono", "Consolas", monospace`;
      ctx.fillStyle = "#cfe6ff";
      ctx.fillText(modeText, 502, 150);
      ctx.shadowBlur = 0;
    }

    if (params.wordmark) {
      ctx.fillStyle = hexA(cyn, 0.85);
      ctx.font = `800 26px "Quicksand", "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("T  O  N  G  Y  I     Q  W  E  N", 112, 330);
      // QWEN 字标锁组 + 徽记
      ctx.save();
      ctx.translate(112, 368);
      const titleScale = 1.06 + audioState.bass * 0.02;
      ctx.scale(titleScale, titleScale);
      ctx.font = `900 116px "Quicksand", "Nunito", "PingFang SC", "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.save();
      ctx.shadowColor = `rgba(38, 74, 196, ${0.58 + audioState.bass * 0.25})`;
      ctx.shadowBlur = (26 + audioState.bass * 14) * qg;
      ctx.shadowOffsetY = 6;
      const fillGrad = ctx.createLinearGradient(0, -10, 440, 96);
      fillGrad.addColorStop(0.0, "#ffffff");
      fillGrad.addColorStop(0.42, "#e0f2ff");
      fillGrad.addColorStop(0.76, hexA(cyn, 1));
      fillGrad.addColorStop(1.0, hexA(qBlue, 1));
      ctx.fillStyle = fillGrad;
      ctx.fillText("QWEN", 0, 44);
      ctx.restore();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = hexA(cyn, 0.55);
      ctx.strokeText("QWEN", 0, 44);
      const textW = ctx.measureText("QWEN").width;
      const emblemPulse = 1 + Math.sin(t2pi * 2) * 0.05 + surge * 0.14;
      ctx.save();
      ctx.translate(textW + 52, 42);
      ctx.scale(emblemPulse, emblemPulse);
      ctx.shadowColor = hexA(cyn, 0.85);
      ctx.shadowBlur = (20 + audioState.high * 18) * qg;
      const eg = ctx.createLinearGradient(-34, -34, 34, 34);
      eg.addColorStop(0, "#ffffff");
      eg.addColorStop(0.55, cyn);
      eg.addColorStop(1, qBlue);
      drawQwenEmblem(ctx, 0, 0, 36, t2pi * 0.5, eg, 0.96, "rgba(255, 255, 255, 0.72)", 1.4, 0.42);
      ctx.restore();
      ctx.save();
      ctx.translate(textW + 102, 4);
      ctx.scale(emblemPulse, emblemPulse);
      ctx.shadowColor = "rgba(255, 214, 138, 0.88)";
      ctx.shadowBlur = (16 + audioState.high * 14) * qg;
      drawFourPointStar(ctx, 0, 0, 17, 4.2, 0.22 + Math.cos(t2pi * 2) * 0.08, gold, 0.95, "#ffffff", 1.0);
      ctx.restore();
      ctx.restore();
      ctx.fillStyle = "#d8ebff";
      ctx.font = `800 34px "Quicksand", "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText("Q W E N   //   M O O N L I T   L A K E", 112, 514);
      ctx.fillStyle = cyn;
      ctx.fillRect(112, 558, 680, 5);
      const sigX = 112 + ((p * 4) % 1) * 570;
      ctx.fillStyle = gold;
      ctx.fillRect(sigX, 556, 110, 9);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.fillRect(112, 570, 240, 2);
      ctx.fillStyle = "#b9d4ff";
      ctx.font = `800 21px "Quicksand", "Segoe UI", sans-serif`;
      ctx.fillText("M O O N L I T   E D I T I O N   ·   Q W E N   R E S O N A N C E", 112, 608);
    }

    if (params.spectrum) {
      const sealX = 144, sealY = 768;
      ctx.save();
      ctx.strokeStyle = qBlue;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sealX, sealY, 32, 0, Math.PI * 2); ctx.stroke();
      drawQwenEmblem(ctx, sealX, sealY, 22, t2pi, "#ffffff", 0.95, null, 0, 0.44);
      drawFourPointStar(ctx, sealX, sealY, 9, 2.8, -t2pi * 2, gold, 0.95);
      ctx.restore();
      const specX = 208, specBaseY = 824, specW = 584, specMaxH = 146;
      const bars = audioState.spectrumBars;
      const n = bars.length;
      const step = specW / n;
      const barW = Math.max(4, step * 0.56);
      const specGrad = ctx.createLinearGradient(specX, 0, specX + specW, 0);
      specGrad.addColorStop(0.0, qBlue);
      specGrad.addColorStop(0.35, cyn);
      specGrad.addColorStop(0.72, gold);
      specGrad.addColorStop(1.0, lotus);
      ctx.save();
      let maxIdx = 0, maxVal = 0;
      for (let i = 0; i < n; i++) {
        const val = bars[i];
        if (val > maxVal) { maxVal = val; maxIdx = i; }
        const bh2 = Math.max(8, val * specMaxH);
        const x = specX + i * step + (step - barW) * 0.5;
        const y = specBaseY - bh2;
        ctx.fillStyle = specGrad;
        ctx.shadowColor = hexA(cyn, 0.52);
        ctx.shadowBlur = 12 * qg;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, bh2, barW * 0.5);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
        ctx.fillRect(x, y - 6, barW, 2.5);
      }
      ctx.fillStyle = hexA(cyn, 0.58);
      ctx.fillRect(specX, specBaseY + 6, specW, 2.5);
      ctx.restore();
      // 漂浮音符（频谱峰值生成）
      noteCooldown -= dt;
      const spawnThreshold = audioState.isLiveAudio ? 0.40 : 0.46;
      if (params.notes && noteCooldown <= 0 && (maxVal > spawnThreshold || audioState.high > 0.34)) {
        const peakX = specX + maxIdx * step + step * 0.5;
        const peakY = specBaseY - maxVal * specMaxH - 14;
        notes.push({
          x: peakX, y: peakY,
          vx: (rand() - 0.5) * 34, vy: -52 - rand() * 42,
          size: 20 + rand() * 12,
          glyph: noteGlyphs[Math.floor(rand() * noteGlyphs.length)],
          life: 0, maxLife: 1.5 + rand() * 0.7
        });
        noteCooldown = audioState.isLiveAudio ? Math.max(0.14, 0.38 - audioState.high * 0.25) : 0.62;
      }
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = notes.length - 1; i >= 0; i--) {
        const nt = notes[i];
        nt.life += dt;
        if (nt.life >= nt.maxLife) { notes.splice(i, 1); continue; }
        nt.x += nt.vx * dt + Math.sin(timeSec * 4 + i) * 16 * dt;
        nt.y += nt.vy * dt;
        const np = nt.life / nt.maxLife;
        const alpha = np < 0.2 ? np / 0.2 : 1 - (np - 0.2) / 0.8;
        ctx.globalAlpha = Math.max(0, alpha * 0.94);
        ctx.font = `700 ${nt.size}px "Quicksand", "PingFang SC", sans-serif`;
        ctx.fillStyle = "#eef7ff";
        ctx.shadowColor = th.noteGlow;
        ctx.shadowBlur = 10 * qg;
        ctx.fillText(nt.glyph, nt.x, nt.y);
      }
      ctx.restore();
    }

    if (params.hud) {
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const energyPct = (audioState.energy * 100).toFixed(1).padStart(4, "0");
      ctx.font = `700 17px "JetBrains Mono", "Consolas", monospace`;
      ctx.fillStyle = "#eef6ff";
      ctx.fillText("TONGYI QWEN ARCHIVE // 2560×1440 · 60FPS", 112, 886);
      ctx.fillText(
        `ENERGY: ${energyPct}%   //   BASS ${(audioState.bass * 100).toFixed(0)} · MID ${(audioState.mid * 100).toFixed(0)} · HIGH ${(audioState.high * 100).toFixed(0)}`,
        112, 914
      );
      ctx.fillStyle = "#9fd8ff";
      ctx.fillText("PRECISION · KINETIC · MOONLIT RESONANCE", 112, 942);
      const stripes = [qBlue, "#ffffff", cyn, gold, lotus];
      stripes.forEach((col, i) => {
        const sx = 112 + i * 32 + Math.sin(t2pi * 2 + i * 0.5) * 6 + audioState.bass * 8;
        const sy = 986;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(sx + 12, sy); ctx.lineTo(sx + 30, sy);
        ctx.lineTo(sx + 18, sy + 22); ctx.lineTo(sx, sy + 22);
        ctx.closePath(); ctx.fill();
      });
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 6; c++) {
          const a = 0.25 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin(t2pi * 2 - (r + c) * 0.5), 2);
          ctx.globalAlpha = Math.min(1, a + audioState.high * 0.25);
          ctx.fillStyle = (r + c) % 3 === 0 ? cyn : (r + c) % 2 === 0 ? gold : "#ffffff";
          ctx.beginPath();
          ctx.arc(112 + c * 28, 1084 + r * 28, 3.2 + audioState.bass * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(238, 246, 255, 0.92)";
      ctx.font = `700 28px "JetBrains Mono", "Consolas", monospace`;
      ctx.textAlign = "right";
      ctx.fillText("01", 2486, 1300);
      ctx.fillStyle = cyn;
      ctx.fillRect(2422, 1326, 64, 3);
      ctx.fillStyle = "rgba(232, 244, 255, 0.90)";
      ctx.font = `700 20px "Quicksand", "Segoe UI", sans-serif`;
      ctx.fillText("Q W E N · M O O N L I T", 2486, 1358);
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.fillRect(2306, 1384, 180, 5);
      ctx.fillStyle = cyn;
      ctx.fillRect(2306, 1384, 180 * p, 5);
      ctx.fillStyle = gold;
      ctx.fillRect(2306 + 180 * p - 10, 1381, 10, 11);
    }
    ctx.restore();
  }

  /* ---------------- draw ---------------- */
  function draw(t) {
    const th = liveTheme();
    const qg = qualityGlow();
    const period = params.loop;
    const p = (((t % period) + period) % period) / period;
    const idlePhase = p * Math.PI * 2;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#0b112c";
    ctx.fillRect(0, 0, bw, bh);

    // background cover + breathing + parallax
    const breathZoom = Math.sin(idlePhase) * 0.004 * params.breath;
    const totalScale = 1.04 + breathZoom;
    let imgRect = { x: 0, y: 0, w: bw, h: bh };
    if (bgLoaded) {
      const ir = bgImage.naturalWidth / Math.max(1, bgImage.naturalHeight);
      const cr = bw / bh;
      let dw, dh;
      if (ir > cr) { dh = bh * totalScale; dw = dh * ir; }
      else { dw = bw * totalScale; dh = dw / ir; }
      const maxShiftX = bw * (totalScale - 1) * 0.42 * params.parallax;
      const maxShiftY = bh * (totalScale - 1) * 0.42 * params.parallax;
      const ox = -pointer.x * maxShiftX + Math.cos(idlePhase) * 8 * u * params.parallax;
      const oy = -pointer.y * maxShiftY + Math.sin(idlePhase * 2) * 5 * u * params.parallax;
      const dx = (bw - dw) * 0.5 + ox;
      const dy = (bh - dh) * 0.5 + oy;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bgImage, dx, dy, dw, dh);
      imgRect = { x: dx, y: dy, w: dw, h: dh };
    }

    // bokeh orbs
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const nOrb = Math.round(params.bokeh);
    for (let i = 0; i < nOrb; i++) {
      const orb = bokehOrbs[i];
      const x = orb.nx * bw, y = orb.ny * bh;
      const pulse = 0.75 + 0.25 * Math.sin(t * 1.4 + orb.phase) + audioState.mid * 0.35;
      const r = orb.r * u * pulse;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, th.bokeh[orb.ci]);
      g.addColorStop(1, "rgba(140, 232, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // blossoms
    const beatScale = 1 + audioState.bassBeatImpulse * 0.16 + audioState.bass * 0.08;
    const nBl = Math.round(params.blossoms);
    const parX = -pointer.x * bw * 0.012 * params.parallax;
    const parY = -pointer.y * bh * 0.012 * params.parallax;
    for (let i = 0; i < nBl; i++) {
      const bl = blossoms[i];
      const alpha = Math.min(0.95, bl.baseAlpha + audioState.high * 0.18);
      drawPeachPlumBlossom(
        ctx,
        bl.nx * bw + parX * 0.35,
        bl.ny * bh + parY * 0.35,
        bl.size * u * beatScale,
        bl.rot,
        t * bl.flutterSpeed + bl.phase,
        bl.kind, bl.palette, alpha
      );
    }

    // lens flares anchored to background image fractions
    const flareIntensity = (0.16 + 0.06 * (0.5 + 0.5 * Math.sin(idlePhase * 2)) + audioState.high * 0.08) * params.glow;
    const fx = (f) => imgRect.x + imgRect.w * f;
    const fy = (f) => imgRect.y + imgRect.h * f;
    drawLensFlare(ctx, fx(0.635), fy(0.088), flareIntensity, t, th.flare, th.flareGlow);
    drawLensFlare(ctx, fx(0.075), fy(0.105), flareIntensity * 0.52, t + 1.1, th.moonFlare, "rgba(200, 232, 255, 0.42)");
    drawLensFlare(ctx, fx(0.975), fy(0.34), flareIntensity * 0.58, t + 2.2, th.lanternFlare, "rgba(255, 214, 138, 0.42)");

    // 原稿完整版面：设计坐标 2560×1440 统一缩放居中（任意桌面比例不变形）
    {
      const s = Math.min(bw / W, bh / H);
      ctx.save();
      ctx.translate((bw - W * s) / 2, (bh - H * s) / 2);
      ctx.scale(s, s);
      const odx = -pointer.x * W * 0.012 * params.parallax;
      const ody = -pointer.y * H * 0.012 * params.parallax;
      drawConstructivistBackdrop(p, odx, ody);
      drawSwissHUD(p, t, 1 / 60);
      ctx.restore();
    }

    if (IS_WE && panelVisible) drawPanel();
  }

  function renderFrame(t, dt) {
    update(t, dt);
    try {
      draw(t);
      errorStreak = 0;
    } catch (err) {
      errorStreak++;
      if (errorStreak >= 3 && params.quality !== "low") {
        params.quality = "low";
        errorStreak = 0;
        showToast("检测到渲染压力，已自动切换兼容画质");
      }
    }
  }

  /* ---------------- loop ---------------- */
  let manualTime = null;
  let startTs = performance.now();
  let lastTs = startTs;
  let lastDraw = 0;
  function fpsCap() {
    if (fpsCapOverride > 0) return fpsCapOverride;
    if (IS_WE) return params.quality === "low" ? 30 : 60;
    return 60;
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (manualTime !== null) return;
    if (document.hidden) { lastTs = now; return; }
    const cap = fpsCap();
    if (now - lastDraw < 1000 / cap - 1) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    lastDraw = now;
    renderFrame((now - startTs) / 1000, dt);
  }
  requestAnimationFrame(loop);

  /* ---------------- WE canvas console (single raster surface) ---------------- */
  let panelVisible = false, panelScroll = 0, panelHoverSlider = null, panelDrag = null;
  const PUI = { x: 0, w: 0, items: [], contentH: 0 };
  function panelMetrics() {
    const wCss = Math.max(300, Math.min(380, window.innerWidth * 0.16));
    PUI.w = Math.round(wCss * (bw / Math.max(1, window.innerWidth)));
    PUI.x = bw - PUI.w;
  }
  function panelItems() {
    const it = [];
    const g = (label) => it.push({ t: "g", label, h: 34 });
    const sl = (key, label, min, max, step, fmt) => it.push({ t: "sl", key, label, min, max, step, fmt, h: 52 });
    const tg = (key, label) => it.push({ t: "tg", key, label, h: 32 });
    const se = (key, label, options) => it.push({ t: "se", key, label, options, h: 46 });
    const bt = (label, action, primary) => it.push({ t: "bt", label, action, primary, h: 40 });
    const pct = (v) => Math.round(v * 100) + "%";
    g("音频 · AUDIO");
    se("audioSource", "音频源", [["demo", "月夜清音演示"], ["bgm", "内置BGM·若存在"], ["file", "自定义文件"], ["idle", "静音呼吸"]]);
    bt(params.playing ? "⏸ 暂停" : "▶ 播放", "play", true);
    sl("volume", "音量", 0, 1, 0.01, pct);
    sl("sensitivity", "响应灵敏度", 0.25, 3, 0.05, (v) => "×" + v.toFixed(2));
    tg("agc", "自动增益 AGC");
    g("律动 · MOTION");
    sl("intensity", "律动强度", 0, 2, 0.01, pct);
    sl("parallax", "鼠标视差", 0, 2, 0.01, pct);
    sl("breath", "呼吸缩放", 0, 2, 0.01, pct);
    se("loop", "循环周期", [[7.5, "7.5s"], [15, "15s"], [30, "30s"]]);
    g("氛围 · ATMOSPHERE");
    sl("blossoms", "花瓣数量", 0, 120, 1, (v) => String(Math.round(v)));
    sl("bokeh", "光斑数量", 0, 32, 1, (v) => String(Math.round(v)));
    sl("glow", "光晕 / 辉光", 0, 2, 0.01, pct);
    tg("spectrum", "月夜频谱");
    tg("wordmark", "QWEN 字标");
    tg("notes", "漂浮音符");
    g("图层 · LAYERS");
    tg("hud", "遥测 HUD");
    tg("grid", "蓝图网格");
    tg("astrolabe", "机械星环");
    tg("beams", "斜向光束");
    tg("watermark", "水印排版");
    g("色彩 · THEME");
    se("theme", "主题配色", Object.keys(THEMES).map((k) => [k, THEMES[k].label]));
    se("quality", "渲染质量", [["high", "高"], ["medium", "中"], ["low", "低·兼容"]]);
    g("素材 · ASSETS");
    bt("🎵 选择音频文件", "pickaudio", false);
    bt("🖼 选择底图文件", "pickimage", false);
    bt("↺ 恢复默认底图", "resetbg", false);
    PUI.items = it;
    PUI.contentH = it.reduce((s, x) => s + x.h, 0) + 60;
  }
  function drawPanel() {
    panelMetrics();
    panelItems();
    const x = PUI.x, w = PUI.w;
    const cs = bh / Math.max(1, window.innerHeight);
    const uu = Math.max(0.9, Math.min(1.6, Math.min(window.innerWidth / 2560, window.innerHeight / 1440))) * cs;
    const th = theme();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // opaque layered gradient (no backdrop-filter: WE GPU safe)
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, "rgba(8, 12, 34, 0.94)");
    g.addColorStop(1, "rgba(12, 18, 46, 0.97)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w, bh);
    ctx.fillStyle = hexA(th.ui, 0.35);
    ctx.fillRect(x, 0, Math.max(1, 1.5 * cs), bh);
    ctx.beginPath();
    ctx.rect(x, 0, w, bh);
    ctx.clip();
    const pad = 16 * uu;
    let y = 18 * uu - panelScroll;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = th.ink;
    ctx.font = `700 ${17 * uu}px "Quicksand", "PingFang SC", sans-serif`;
    ctx.fillText("QWEN 控制台", x + pad, y + 8 * uu);
    ctx.fillStyle = hexA(th.ui, 0.8);
    ctx.font = `500 ${12 * uu}px "Quicksand", "PingFang SC", sans-serif`;
    ctx.fillText("H 关闭 · 滚轮滚动", x + pad, y + 26 * uu);
    y += 44 * uu;
    for (const item of PUI.items) {
      const iy = y;
      item.rect = { x, y: iy, w, h: item.h * uu };
      if (iy + item.h * uu > 0 && iy < bh) {
        if (item.t === "g") {
          ctx.fillStyle = hexA(th.ui, 0.85);
          ctx.font = `700 ${12 * uu}px "Quicksand", "PingFang SC", sans-serif`;
          ctx.fillText(item.label, x + pad, iy + 16 * uu);
          ctx.fillStyle = hexA(th.ui, 0.22);
          ctx.fillRect(x + pad, iy + 28 * uu, w - pad * 2, 1 * cs);
        } else if (item.t === "sl") {
          ctx.fillStyle = "#dceaff";
          ctx.font = `600 ${13 * uu}px "Quicksand", "PingFang SC", sans-serif`;
          ctx.fillText(item.label, x + pad, iy + 14 * uu);
          ctx.textAlign = "right";
          ctx.fillStyle = hexA(th.ui, 0.95);
          ctx.fillText(item.fmt(params[item.key]), x + w - pad, iy + 14 * uu);
          ctx.textAlign = "left";
          const tx = x + pad, tw = w - pad * 2, ty = iy + 34 * uu;
          ctx.fillStyle = "rgba(140, 180, 255, 0.18)";
          ctx.beginPath(); ctx.roundRect(tx, ty, tw, 5 * uu, 3 * uu); ctx.fill();
          const f = (params[item.key] - item.min) / (item.max - item.min);
          ctx.fillStyle = th.ui;
          ctx.beginPath(); ctx.roundRect(tx, ty, tw * f, 5 * uu, 3 * uu); ctx.fill();
          ctx.beginPath(); ctx.arc(tx + tw * f, ty + 2.5 * uu, 7 * uu, 0, Math.PI * 2); ctx.fill();
          item.track = { x: tx, y: ty - 8 * uu, w: tw, h: 20 * uu };
        } else if (item.t === "tg") {
          ctx.fillStyle = "#dceaff";
          ctx.font = `600 ${13 * uu}px "Quicksand", "PingFang SC", sans-serif`;
          ctx.fillText(item.label, x + pad, iy + 16 * uu);
          const bx = x + w - pad - 38 * uu, by = iy + 7 * uu;
          ctx.fillStyle = params[item.key] ? hexA(th.ui, 0.85) : "rgba(140, 180, 255, 0.2)";
          ctx.beginPath(); ctx.roundRect(bx, by, 38 * uu, 18 * uu, 9 * uu); ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(params[item.key] ? bx + 29 * uu : bx + 9 * uu, by + 9 * uu, 6.5 * uu, 0, Math.PI * 2);
          ctx.fill();
          item.box = { x: bx, y: by, w: 38 * uu, h: 18 * uu };
        } else if (item.t === "se") {
          ctx.fillStyle = "#dceaff";
          ctx.font = `600 ${13 * uu}px "Quicksand", "PingFang SC", sans-serif`;
          ctx.fillText(item.label, x + pad, iy + 12 * uu);
          const n = item.options.length;
          const cw = (w - pad * 2) / n;
          item.cells = [];
          item.options.forEach((op, i2) => {
            const cx = x + pad + i2 * cw, cy = iy + 22 * uu;
            const active = String(params[item.key]) === String(op[0]);
            ctx.fillStyle = active ? hexA(th.ui, 0.3) : "rgba(140, 180, 255, 0.1)";
            ctx.beginPath(); ctx.roundRect(cx + 1 * uu, cy, cw - 2 * uu, 18 * uu, 6 * uu); ctx.fill();
            ctx.fillStyle = active ? th.ink : "#a9c4e8";
            ctx.font = `600 ${11 * uu}px "Quicksand", "PingFang SC", sans-serif`;
            ctx.textAlign = "center";
            ctx.fillText(op[1], cx + cw / 2, cy + 9.5 * uu);
            ctx.textAlign = "left";
            item.cells.push({ x: cx, y: cy, w: cw, h: 18 * uu, value: op[0] });
          });
        } else if (item.t === "bt") {
          ctx.fillStyle = item.primary ? hexA(th.ui2, 0.4) : "rgba(140, 180, 255, 0.12)";
          ctx.beginPath(); ctx.roundRect(x + pad, iy + 4 * uu, w - pad * 2, 30 * uu, 9 * uu); ctx.fill();
          ctx.fillStyle = th.ink;
          ctx.font = `600 ${13 * uu}px "Quicksand", "PingFang SC", sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText(item.label, x + w / 2, iy + 19 * uu);
          ctx.textAlign = "left";
          item.box = { x: x + pad, y: iy + 4 * uu, w: w - pad * 2, h: 30 * uu };
        }
      }
      y += item.h * uu;
    }
    // scrollbar
    const viewH = bh;
    if (PUI.contentH * uu > viewH) {
      const sh = Math.max(40 * cs, viewH * (viewH / (PUI.contentH * uu)));
      const sy = (panelScroll / (PUI.contentH * uu - viewH)) * (viewH - sh);
      ctx.fillStyle = hexA(th.ui, 0.4);
      ctx.beginPath(); ctx.roundRect(x + w - 6 * cs, sy, 4 * cs, sh, 2 * cs); ctx.fill();
    }
    ctx.restore();
  }
  function panelPointer(e, type) {
    if (!IS_WE || !panelVisible) return false;
    panelMetrics();
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) * (bw / rect.width);
    const py = (e.clientY - rect.top) * (bh / rect.height);
    if (px < PUI.x) {
      if (type === "down" && panelDrag) panelDrag = null;
      return false;
    }
    if (type === "wheel") {
      panelScroll = Math.max(0, Math.min(PUI.contentH * (bh / window.innerHeight) - bh, panelScroll + e.deltaY * (bh / window.innerHeight)));
      return true;
    }
    const cs = bh / Math.max(1, window.innerHeight);
    const uu = Math.max(0.9, Math.min(1.6, Math.min(window.innerWidth / 2560, window.innerHeight / 1440))) * cs;
    if (type === "down") {
      for (const item of PUI.items) {
        if (!item.rect || py < item.rect.y || py > item.rect.y + item.rect.h) continue;
        if (item.t === "sl" && item.track && px >= item.track.x - 8 && px <= item.track.x + item.track.w + 8 && py >= item.track.y && py <= item.track.y + item.track.h) {
          panelDrag = item;
          panelSetSlider(item, px);
          return true;
        }
        if (item.t === "tg" && item.box && inBox(px, py, item.box)) {
          params[item.key] = !params[item.key];
          syncUI();
          return true;
        }
        if (item.t === "se" && item.cells) {
          for (const c of item.cells) {
            if (inBox(px, py, c)) {
              setParam(item.key, c.value);
              return true;
            }
          }
        }
        if (item.t === "bt" && item.box && inBox(px, py, item.box)) {
          panelAction(item.action);
          return true;
        }
      }
      return true;
    }
    if (type === "move" && panelDrag) { panelSetSlider(panelDrag, px); return true; }
    if (type === "up") { panelDrag = null; return false; }
    return false;
  }
  function inBox(px, py, b) { return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h; }
  function panelSetSlider(item, px) {
    const f = Math.max(0, Math.min(1, (px - item.track.x) / item.track.w));
    let v = item.min + f * (item.max - item.min);
    v = Math.round(v / item.step) * item.step;
    setParam(item.key, v);
  }
  function panelAction(a) {
    if (a === "play") togglePlay();
    else if (a === "pickaudio") document.getElementById("audio-file-input").click();
    else if (a === "pickimage") document.getElementById("image-file-input").click();
    else if (a === "resetbg") { setBackgroundImageSrc("assets/bg.png"); showToast("已恢复默认底图"); }
  }
  function setParam(k, v) {
    if (k === "theme") {
      if (THEMES[v]) { params.theme = v; applyThemeToCSS(); showToast(`主题：${THEMES[v].label}`); }
    } else if (k === "quality") {
      if (["high", "medium", "low"].includes(v)) params.quality = v;
    } else if (k === "audioSource") {
      params.audioSource = v;
      if (v === "demo") { if (!demoPlaying) startDemoSynth(); }
      else { if (demoPlaying) stopDemoSynth(); if (v === "bgm" || v === "file") playBgm(); }
    } else if (k === "loop") {
      params.loop = +v;
    } else if (typeof v === "boolean") {
      params[k] = v;
    } else if (Number.isFinite(+v)) {
      params[k] = clampParam(k, +v);
      if (k === "volume") applyVolume();
    }
    syncUI();
  }

  /* ---------------- browser DOM dock ---------------- */
  const controlBar = document.getElementById("control-bar");
  const dockPanel = document.getElementById("dock-panel");
  const toastEl = document.getElementById("toast");
  const creditsEl = document.getElementById("credits-card");
  let toastTimer = null;
  let offlineMode = false;
  function showToast(msg) {
    if (!toastEl || offlineMode || manualTime !== null) return; // 离线逐帧模式不弹 toast（墙钟不可复现）
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }
  function setDockVisible(v) {
    if (IS_WE) { panelVisible = !!v; return; }
    if (controlBar) controlBar.classList.toggle("hidden", !v);
    if (!v && dockPanel) dockPanel.classList.remove("open");
  }
  function syncUI() {
    const bp = document.getElementById("btn-play");
    if (bp) bp.textContent = params.playing ? "⏸ 暂停" : "▶ 播放";
    const bd = document.getElementById("btn-demo");
    if (bd) {
      bd.classList.toggle("active", demoPlaying);
      bd.textContent = demoPlaying ? "⏹ 停止演示" : "✨ 演示律动";
    }
    const bt = document.getElementById("btn-theme");
    if (bt) bt.textContent = "🎨 " + theme().label;
    if (dockPanel) {
      dockPanel.querySelectorAll("input[data-param]").forEach((inp) => {
        const k = inp.dataset.param;
        if (inp.type === "checkbox") inp.checked = !!params[k];
        else inp.value = params[k];
        const out = dockPanel.querySelector(`[data-out="${k}"]`);
        if (out) out.textContent = fmtParam(k, params[k]);
      });
      dockPanel.querySelectorAll("select[data-param]").forEach((sel) => { sel.value = String(params[sel.dataset.param]); });
    }
  }
  function fmtParam(k, v) {
    if (k === "blossoms" || k === "bokeh") return String(Math.round(v));
    if (k === "sensitivity") return "×" + (+v).toFixed(2);
    if (k === "loop") return v + "s";
    return Math.round(v * 100) + "%";
  }
  function buildDock() {
    if (!dockPanel) return;
    const rows = [
      ["g", "律动 · MOTION"],
      ["sl", "intensity", "律动强度", 0, 2, 0.01],
      ["sl", "parallax", "鼠标视差", 0, 2, 0.01],
      ["sl", "breath", "呼吸缩放", 0, 2, 0.01],
      ["sl", "sensitivity", "响应灵敏度", 0.25, 3, 0.05],
      ["g", "氛围 · ATMOSPHERE"],
      ["sl", "blossoms", "花瓣数量", 0, 120, 1],
      ["sl", "bokeh", "光斑数量", 0, 32, 1],
      ["sl", "glow", "光晕 / 辉光", 0, 2, 0.01],
      ["tg", "spectrum", "月夜频谱"],
      ["tg", "wordmark", "QWEN 字标"],
      ["tg", "notes", "漂浮音符"],
      ["g", "图层 · LAYERS"],
      ["tg", "hud", "遥测 HUD"],
      ["tg", "grid", "蓝图网格"],
      ["tg", "astrolabe", "机械星环"],
      ["tg", "beams", "斜向光束"],
      ["tg", "watermark", "水印排版"],
      ["g", "色彩 · THEME"],
      ["se", "theme", "主题配色", Object.keys(THEMES).map((k) => [k, THEMES[k].label])],
      ["se", "quality", "渲染质量", [["high", "高"], ["medium", "中"], ["low", "低 · 兼容"]]],
      ["se", "loop", "循环周期", [[7.5, "7.5 秒"], [15, "15 秒"], [30, "30 秒"]]],
      ["g", "音频 · AUDIO"],
      ["sl", "volume", "音量", 0, 1, 0.01],
      ["tg", "agc", "自动增益 AGC（小音量也律动）"],
      ["se", "audioSource", "音频源", [["demo", "月夜清音演示"], ["bgm", "内置BGM"], ["file", "自定义文件"], ["idle", "静音呼吸"]]]
    ];
    dockPanel.innerHTML = rows.map((r) => {
      if (r[0] === "g") return `<div class="dock-g">${r[1]}</div>`;
      if (r[0] === "sl") return `<label class="dock-row"><span>${r[2]}</span><input type="range" data-param="${r[1]}" min="${r[3]}" max="${r[4]}" step="${r[5]}"><em data-out="${r[1]}"></em></label>`;
      if (r[0] === "tg") return `<label class="dock-row"><span>${r[2]}</span><input type="checkbox" data-param="${r[1]}"></label>`;
      if (r[0] === "se") return `<label class="dock-row"><span>${r[2]}</span><select data-param="${r[1]}">${r[3].map((o) => `<option value="${o[0]}">${o[1]}</option>`).join("")}</select></label>`;
      return "";
    }).join("");
    dockPanel.addEventListener("input", (e) => {
      const k = e.target.dataset.param;
      if (!k) return;
      if (e.target.type === "checkbox") setParam(k, e.target.checked);
      else if (e.target.tagName === "SELECT") setParam(k, e.target.value);
      else setParam(k, +e.target.value);
    });
  }

  /* ---------------- events ---------------- */
  function on(id, ev, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener(ev, fn);
  }
  on("btn-play", "click", togglePlay);
  on("btn-demo", "click", () => { if (demoPlaying) { stopDemoSynth(); params.playing = false; syncUI(); } else { params.audioSource = "demo"; startDemoSynth(); } });
  on("btn-audio", "click", () => document.getElementById("audio-file-input").click());
  on("btn-image", "click", () => document.getElementById("image-file-input").click());
  on("btn-theme", "click", () => {
    const keys = Object.keys(THEMES);
    const next = keys[(keys.indexOf(params.theme) + 1) % keys.length];
    setParam("theme", next);
  });
  on("btn-settings", "click", () => { if (dockPanel) dockPanel.classList.toggle("open"); });
  on("btn-credits", "click", () => { if (creditsEl) creditsEl.classList.toggle("show"); });
  on("btn-hide", "click", () => setDockVisible(false));
  on("audio-file-input", "change", (e) => { if (e.target.files[0]) loadLocalAudioFile(e.target.files[0]); e.target.value = ""; });
  on("image-file-input", "change", (e) => { if (e.target.files[0]) loadLocalImageFile(e.target.files[0]); e.target.value = ""; });

  let dragDepth = 0;
  const dropOverlay = document.getElementById("drop-overlay");
  window.addEventListener("dragenter", (e) => { e.preventDefault(); dragDepth++; if (dropOverlay) dropOverlay.classList.add("visible"); });
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("dragleave", (e) => { e.preventDefault(); dragDepth = Math.max(0, dragDepth - 1); if (dragDepth === 0 && dropOverlay) dropOverlay.classList.remove("visible"); });
  window.addEventListener("drop", (e) => {
    e.preventDefault();
    dragDepth = 0;
    if (dropOverlay) dropOverlay.classList.remove("visible");
    const files = e.dataTransfer && e.dataTransfer.files;
    if (!files) return;
    for (const file of files) {
      if (file.type.startsWith("audio/") || /\.(mp3|wav|flac|ogg|m4a)$/i.test(file.name)) loadLocalAudioFile(file);
      else if (file.type.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(file.name)) loadLocalImageFile(file);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === "h" || e.key === "H") {
      if (IS_WE) panelVisible = !panelVisible;
      else setDockVisible(controlBar ? controlBar.classList.contains("hidden") : true);
    }
    if (e.key === " ") { e.preventDefault(); togglePlay(); }
    if ((e.key === "c" || e.key === "C") && creditsEl) creditsEl.classList.toggle("show");
  });
  canvas.addEventListener("pointerdown", (e) => { if (panelPointer(e, "down")) e.preventDefault(); });
  window.addEventListener("pointermove", (e) => { if (panelDrag) panelPointer(e, "move"); });
  window.addEventListener("pointerup", (e) => panelPointer(e, "up"));
  canvas.addEventListener("wheel", (e) => { if (panelPointer(e, "wheel")) e.preventDefault(); }, { passive: false });
  window.addEventListener("resize", () => { resize(); if (!IS_WE) updateStageScale(); });

  function updateStageScale() {
    if (IS_WE) return;
    const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    document.documentElement.style.setProperty("--stage-scale", scale.toFixed(6));
  }

  /* ---------------- WE bridge ---------------- */
  function weAudioToBins(arr) {
    const out = new Uint8Array(1024);
    const half = arr.length >= 128 ? 64 : arr.length;
    for (let i = 0; i < 1024; i++) {
      const f = i / 1023;
      const pos = Math.pow(f, 0.62) * (half - 1);
      const i0 = Math.floor(pos), i1 = Math.min(half - 1, i0 + 1);
      const t = pos - i0;
      const l = arr[i0] || 0, r = arr[i0 + 64] !== undefined ? arr[i0 + 64] : l;
      const v = (l * (1 - t) + (arr[i1] || 0) * t) * 0.5 + (r * (1 - t) + (arr[i1 + 64] !== undefined ? arr[i1 + 64] : r) * t) * 0.5;
      out[i] = Math.max(0, Math.min(255, Math.round(v * 255)));
    }
    return out;
  }
  function installWEBridge() {
    window.wallpaperPropertyListener = {
      applyUserProperties(props) {
        if (!props) return;
        const get = (k) => (props[k] && props[k].value !== undefined ? props[k].value : undefined);
        const bools = {
          showpanel: "showPanel", spectrum: "spectrum", wordmark: "wordmark", notes: "notes", agc: "agc",
          hud: "hud", grid: "grid", astrolabe: "astrolabe", beams: "beams", watermark: "watermark"
        };
        for (const k in bools) {
          const val = get(k);
          if (val === undefined) continue;
          if (k === "showpanel") panelVisible = !!val;
          else params[bools[k]] = !!val;
        }
        const nums = { volume: 0.01, intensity: 0.01, parallax: 0.01, breath: 0.01, blossoms: 1, bokeh: 1, glow: 0.01, sensitivity: 0.01 };
        for (const k in nums) {
          const val = get(k);
          if (val === undefined || !Number.isFinite(+val)) continue;
          params[k] = clampParam(k, +val * nums[k]);
          if (k === "volume") applyVolume();
        }
        const th = get("theme");
        if (typeof th === "string" && THEMES[th]) { params.theme = th; applyThemeToCSS(); }
        const ql = get("quality");
        if (typeof ql === "string" && ["high", "medium", "low"].includes(ql)) params.quality = ql;
        const lp = get("loop");
        if (lp !== undefined && Number.isFinite(+lp)) params.loop = +lp;
        const src = get("audiosource");
        if (typeof src === "string") params.audioSource = src;
        const customImg = get("customimage");
        if (typeof customImg === "string" && customImg) setBackgroundImageSrc(customImg);
        const customAudio = get("customaudio");
        if (typeof customAudio === "string" && customAudio) { bgm.src = customAudio; params.audioSource = "file"; }
        const autoplay = get("autoplay");
        syncUI();
        if (autoplay === true && params.audioSource !== "idle") {
          if (params.audioSource === "demo") startDemoSynth();
          else playBgm();
        }
      },
      applyGeneralProperties(props) {
        if (!props) return;
        if (Number.isFinite(+props.fps) && +props.fps > 0) fpsCapOverride = Math.min(120, +props.fps);
      }
    };
    if (typeof window.wallpaperRegisterAudioListener === "function") {
      window.wallpaperRegisterAudioListener((audioArray) => {
        if (!audioArray || !audioArray.length) { externalAudioData = null; return; }
        let peak = 0;
        for (let i = 0; i < audioArray.length; i++) if (audioArray[i] > peak) peak = audioArray[i];
        externalAudioData = peak < 0.02 ? null : weAudioToBins(audioArray);
      });
    }
  }

  /* ---------------- offline deterministic API (promo video) ---------------- */
  window.WallpaperAPI = {
    /* advance state deterministically from last sim time to t, then draw once */
    renderAt(t, audioBytes) {
      if (audioBytes && typeof audioBytes.length === "number") externalAudioData = audioBytes;
      // 并行渲染可能乱序派帧：时间回退时从头重演，保证逐帧确定
      if (t < simTime - 1e-6) this.reset();
      manualTime = t;
      // 离线模式：DOM UI 状态切换必须逐帧确定（transition 走墙钟会错帧）
      if (!document.documentElement.classList.contains("offline")) {
        document.documentElement.classList.add("offline");
      }
      let guard = 0;
      while (simTime < t - 1e-6 && guard < 40000) {
        const dt = 1 / 60;
        update(Math.min(simTime + dt, t), dt);
        guard++;
      }
      if (simTime < t - 1e-6) simTime = t;
      try { draw(t); } catch (err) { /* keep frame alive */ }
      return true;
    },
    setTime(seconds) {
      if (typeof seconds === "number" && Number.isFinite(seconds)) this.renderAt(seconds);
      else manualTime = null;
    },
    setAudioData(uint8Array) {
      externalAudioData = uint8Array && typeof uint8Array.length === "number" ? uint8Array : null;
    },
    setSpectrum(uint8Array, fps) {
      spectrumBin = uint8Array && typeof uint8Array.length === "number" ? uint8Array : null;
      if (fps > 0) spectrumFps = fps;
    },
    setRenderScale(s) {
      renderScale = Math.max(0, Math.min(3, +s || 0));
      resize();
    },
    setTheme(name) { if (THEMES[name]) { params.theme = name; applyThemeToCSS(); } },
    /* ---- 幂等 UI 状态接口：供离线逐帧渲染声明式设置（禁止用 .click() 驱动，toggle 语义会逐帧翻转） ---- */
    setDockOpen(v) {
      if (IS_WE) { panelVisible = !!v; return; }
      if (dockPanel) dockPanel.classList.toggle("open", !!v);
    },
    setCreditsOpen(v) { if (creditsEl) creditsEl.classList.toggle("show", !!v); },
    setDropOverlay(v) {
      const ov = document.getElementById("drop-overlay");
      if (ov) ov.classList.toggle("visible", !!v);
    },
    setDemoVisual(v) { demoPlaying = !!v; params.playing = !!v; syncUI(); },
    setBackground(src) { setBackgroundImageSrc(src); },
    setPointer(nx, ny) { pointer.tx = Math.max(-1, Math.min(1, +nx || 0)); pointer.ty = Math.max(-1, Math.min(1, +ny || 0)); },
    bgReady() { return bgReady; },
    setOffline(v) { offlineMode = !!v; },
    debugState() { return { bgSrc: bgImage.src, bgLoaded, manualTime, offlineMode, theme: params.theme, lastBgError }; },
    debugAudio() { return { bass: audioState.bass, mid: audioState.mid, high: audioState.high, energy: audioState.energy, gain: audioState.gain, isLiveAudio: audioState.isLiveAudio }; },
    debugBlossoms(n) { return blossoms.slice(0, n || 12).map((b) => [ +b.nx.toFixed(5), +b.ny.toFixed(5), +b.rot.toFixed(3) ]); },
    setParam(k, v) { setParam(k, v); },
    getParams() { return Object.assign({}, params); },
    toggleUI(visible) { setDockVisible(visible); },
    reset() {
      simTime = 0;
      noteCooldown = 0;
      pointer.tx = 0; pointer.ty = 0; pointer.x = 0; pointer.y = 0;
      rand = mulberry32(SEED);
      initPools();
      {
        const f0 = flatTheme(theme());
        for (const k of COLOR_KEYS) liveColors[k] = parseColor(f0[k]);
      }
      notes.length = 0;
      audioState.bass = audioState.mid = audioState.high = audioState.energy = 0;
      audioState.bassBeatImpulse = 0; audioState.prevBass = 0;
      audioState.spectrumBars.fill(0);
    }
  };

  /* ---------------- boot ---------------- */
  resize();
  updateStageScale();
  applyThemeToCSS();
  buildDock();
  syncUI();
  if (IS_WE) {
    installWEBridge();
    document.body.classList.add("we");
    if (controlBar) controlBar.classList.add("hidden");
    if (dockPanel) dockPanel.style.display = "none";
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { if (manualTime !== null) draw(simTime); });
  }
})();