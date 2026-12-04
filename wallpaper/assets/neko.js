/* GEMINI // NEKO — constructivist dreamy audio-reactive wallpaper engine.
   Derivative, non-commercial fan work. See CREDITS.md.
   Layout is resolution-adaptive: design space 2560x1440 mapped by X/Y/S helpers,
   so the wallpaper fills any desktop aspect without letterboxing or distortion. */
(() => {
  "use strict";

  const DESIGN_W = 2560, DESIGN_H = 1440;
  let W = DESIGN_W, H = DESIGN_H, SX = 1, SY = 1, U = 1;
  const X = (x) => x * SX;
  const Y = (y) => y * SY;
  const S = (v) => v * U;

  const THEMES = {
    dream:    { label: "梦幻紫", ind: "#c7b2ff", cyn: "#8ce8ff", mag: "#ff9ed2", mint: "#a8ffea", ink: "#2b1860", ink2: "#483296", glow: "rgba(255,196,244,0.55)", sky: "#170f2e" },
    aurora:   { label: "极光青", ind: "#7cf5d8", cyn: "#59d9ff", mag: "#b8ff6b", mint: "#eaffb0", ink: "#07333a", ink2: "#0d5560", glow: "rgba(150,255,220,0.55)", sky: "#062028" },
    sakura:   { label: "樱粉",   ind: "#ffb3d9", cyn: "#ffd9a8", mag: "#ff7ab8", mint: "#ffe6f2", ink: "#4a1030", ink2: "#7a2050", glow: "rgba(255,170,210,0.55)", sky: "#2a0f1e" },
    midnight: { label: "星夜蓝", ind: "#8ea2ff", cyn: "#64f0ff", mag: "#c77dff", mint: "#9effdc", ink: "#101a4a", ink2: "#2a3a86", glow: "rgba(150,180,255,0.55)", sky: "#0a0f2a" },
    amber:    { label: "琥珀",   ind: "#ffc46b", cyn: "#ffe9a8", mag: "#ff8a5c", mint: "#fff3d0", ink: "#402008", ink2: "#6b3a12", glow: "rgba(255,200,130,0.55)", sky: "#241206" }
  };

  const DEFAULTS = {
    audioSource: "demo",
    playing: false,
    volume: 0.8,
    intensity: 1,
    parallax: 1,
    stardust: 84,
    bubbles: 14,
    glow: 1,
    breath: 1,
    hue: 0,
    saturation: 1,
    theme: "dream",
    loop: 15,
    hud: true,
    grid: true,
    astrolabe: true,
    notes: true,
    grain: true,
    quality: "high",
    sensitivity: 1,
    agc: true
  };
  const params = Object.assign({}, DEFAULTS);
  const panelOpen = () => FILL && !document.body.classList.contains("dock-hidden");
  const SH = () => (params.quality === "low" ? 0.35 : params.quality === "medium" ? 0.7 : 1) * (panelOpen() ? 0.6 : 1);
  const MAX_STARDUST = 220, MAX_BUBBLES = 40;
  const RANGES = {
    volume: [0, 1], intensity: [0, 2], parallax: [0, 2], stardust: [0, MAX_STARDUST],
    bubbles: [0, MAX_BUBBLES], glow: [0, 2], breath: [0, 2], hue: [-180, 180], saturation: [0, 2],
    sensitivity: [0.25, 3]
  };

  // old CEF builds lack roundRect; polyfill so the spectrum never throws per-frame
  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rr = Math.min(typeof r === "number" ? r : (Array.isArray(r) ? r[0] : 0), w / 2, h / 2);
      this.moveTo(x + rr, y);
      this.arcTo(x + w, y, x + w, y + h, rr);
      this.arcTo(x + w, y + h, x, y + h, rr);
      this.arcTo(x, y + h, x, y, rr);
      this.arcTo(x, y, x + w, y, rr);
      this.closePath();
      return this;
    };
  }
  const canvas = document.getElementById("wallpaper-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const bgm = document.getElementById("bgm");
  const dock = document.getElementById("dock");
  const minibar = document.getElementById("minibar");
  const dropOverlay = document.getElementById("drop-overlay");
  const toastEl = document.getElementById("toast");
  const creditsEl = document.getElementById("credits");

  const IS_WE = typeof window.wallpaperRegisterAudioListener === "function" ||
                (typeof window.wallpaperPropertyListener === "object" && window.wallpaperPropertyListener !== null);
  // Wallpaper Engine = fill the whole desktop; browser showcase = contained 16:9 stage
  const FILL = IS_WE;

  /* ---------- resolution / stage ---------- */
  let grainPattern = null, vignette = null;
  const FILTER_OK = typeof document.createElement("canvas").getContext("2d").filter === "string";
  function resizeCanvas() {
    const host = document.getElementById("app-main");
    if (FILL) {
      // CEF headroom: cap DPR and total pixels so the embedded renderer never OOMs
      let rs = Math.min(window.devicePixelRatio || 1, 1.25);
      let w = Math.max(2, Math.round(host.clientWidth * rs));
      let h = Math.max(2, Math.round(host.clientHeight * rs));
      // configuration mode (panel open) halves the pixel budget: the CEF raster
      // now paints a full-height scrollable panel on top of the canvas every frame
      const MAXPIX = panelOpen() ? 2000000 : 4200000, MAXEDGE = 3840;
      if (w * h > MAXPIX) { const k = Math.sqrt(MAXPIX / (w * h)); w = Math.round(w * k); h = Math.round(h * k); }
      if (w > MAXEDGE) { h = Math.round(h * MAXEDGE / w); w = MAXEDGE; }
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        grainPattern = null; vignette = null;
      }
      W = w; H = h;
    } else {
      if (canvas.width !== DESIGN_W || canvas.height !== DESIGN_H) {
        canvas.width = DESIGN_W; canvas.height = DESIGN_H;
        grainPattern = null; vignette = null;
      }
      W = DESIGN_W; H = DESIGN_H;
    }
    SX = W / DESIGN_W; SY = H / DESIGN_H; U = Math.min(SX, SY);
  }
  function updateStageScale() {
    resizeCanvas();
    if (FILL) {
      document.documentElement.style.setProperty("--stage-scale", "1");
      return;
    }
    const host = document.getElementById("app-main");
    const vw = host ? host.clientWidth : window.innerWidth;
    const vh = host ? host.clientHeight : window.innerHeight;
    const scale = Math.min(vw / DESIGN_W, vh / DESIGN_H);
    document.documentElement.style.setProperty("--stage-scale", scale.toFixed(6));
  }
  window.addEventListener("resize", updateStageScale);

  let toastTimer = null;
  function showToast(msg) {
    if (IS_WE) { canvasToast = { msg, until: performance.now() + 2600 }; return; }
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  /* ---------- background image + hue/sat bake ---------- */
  const rawBg = new Image();
  let bgLoaded = false;
  const bakedBg = document.createElement("canvas");
  const bctx = bakedBg.getContext("2d");
  let bakeDirty = true;

  function bakeBackground() {
    if (!bgLoaded) return;
    const w = rawBg.naturalWidth, h = rawBg.naturalHeight;
    if (bakedBg.width !== w || bakedBg.height !== h) { bakedBg.width = w; bakedBg.height = h; }
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, w, h);
    if (FILTER_OK) bctx.filter = `hue-rotate(${params.hue}deg) saturate(${params.saturation})`;
    bctx.drawImage(rawBg, 0, 0);
    if (FILTER_OK) bctx.filter = "none";
    bakeDirty = false;
  }
  rawBg.onload = () => { bgLoaded = true; bakeDirty = true; };
  rawBg.src = "assets/bg.jpg";

  function setBackgroundImageSrc(src) {
    const next = new Image();
    next.onload = () => {
      rawBg.onload = null;
      rawBg.src = src;
      rawBg.onload = () => { bgLoaded = true; bakeDirty = true; };
      if (rawBg.complete && rawBg.naturalWidth) { bgLoaded = true; bakeDirty = true; }
      showToast("已切换底图");
    };
    next.onerror = () => showToast("底图加载失败");
    next.src = src;
  }

  /* ---------- pointer parallax ---------- */
  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    if (FILL && panelVisible && PUI.rect && e.clientX > PUI.rect.left + PUI.rect.width * (PUI.x / W)) {
      pointer.tx = 0; pointer.ty = 0;
      return;
    }
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    pointer.tx = Math.max(-1, Math.min(1, nx));
    pointer.ty = Math.max(-1, Math.min(1, ny));
  });
  window.addEventListener("pointerleave", () => { pointer.tx = 0; pointer.ty = 0; });

  /* ---------- audio graph ---------- */
  let audioCtx = null, analyser = null, mediaSource = null, demoGain = null;
  let freqBuffer = new Uint8Array(1024);
  let externalAudioData = null;
  let demoPlaying = false, demoTimer = null;

  function ensureAudioGraph() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.78;
      freqBuffer = new Uint8Array(analyser.frequencyBinCount);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function connectBgmElement() {
    if (!ensureAudioGraph()) return;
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
    if (!ensureAudioGraph()) { showToast("当前环境不支持 Web Audio"); return; }
    bgm.pause();
    if (!demoGain) {
      demoGain = audioCtx.createGain();
      demoGain.connect(analyser);
    }
    applyVolume();
    demoPlaying = true;
    const scale = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98, 2093.0];
    let step = 0;
    function tickNote() {
      if (!demoPlaying || !audioCtx) return;
      const now = audioCtx.currentTime;
      if (step % 2 === 0) {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(135, now);
        o.frequency.exponentialRampToValueAtTime(44, now + 0.16);
        g.gain.setValueAtTime(0.95, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        o.connect(g); g.connect(demoGain); o.start(now); o.stop(now + 0.28);
      }
      if (step % 4 === 0) {
        const chord = step % 8 === 0 ? [261.63, 329.63, 392.0, 493.88] : [220.0, 261.63, 329.63, 392.0];
        chord.forEach((f) => {
          const o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = "triangle"; o.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.11, now + 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
          o.connect(g); g.connect(demoGain); o.start(now); o.stop(now + 0.9);
        });
      }
      const bf = scale[(step * 3 + (step % 3)) % scale.length];
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(bf, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      o.connect(g); g.connect(demoGain); o.start(now); o.stop(now + 0.45);
      step++;
    }
    tickNote();
    demoTimer = setInterval(tickNote, 240);
    showToast("已开启内置音乐盒演示律动");
  }
  function stopDemoSynth() {
    demoPlaying = false;
    if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
  }

  async function playBgm() {
    stopDemoSynth();
    if (!bgm.getAttribute("src")) bgm.setAttribute("src", "assets/bgm.mp3");
    try {
      connectBgmElement();
      applyVolume();
      await bgm.play();
      params.playing = true;
      showToast("BGM 播放中 ♫");
    } catch (err) {
      params.playing = false;
      showToast("无法播放 assets/bgm.mp3，可拖入音频或开启演示律动");
    }
    syncUI();
  }
  function pauseAll() {
    stopDemoSynth();
    bgm.pause();
    params.playing = false;
    syncUI();
  }
  function togglePlay() {
    if (params.audioSource === "demo") {
      if (demoPlaying) { stopDemoSynth(); params.playing = false; syncUI(); }
      else { startDemoSynth(); params.playing = true; syncUI(); }
      return;
    }
    if (params.audioSource === "idle") { showToast("静音呼吸模式：无音频输入"); return; }
    if (!bgm.paused) { bgm.pause(); params.playing = false; syncUI(); }
    else playBgm();
  }

  function loadLocalAudioFile(file) {
    if (!file) return;
    stopDemoSynth();
    bgm.src = URL.createObjectURL(file);
    params.audioSource = "file";
    connectBgmElement();
    applyVolume();
    bgm.play().then(() => { params.playing = true; showToast("已载入音频：" + file.name); syncUI(); })
      .catch(() => { params.playing = false; showToast("已载入 " + file.name + "，点击播放开始"); syncUI(); });
  }
  function loadLocalImageFile(file) {
    if (!file) return;
    setBackgroundImageSrc(URL.createObjectURL(file));
  }

  /* ---------- drag & drop ---------- */
  let dragDepth = 0;
  window.addEventListener("dragenter", (e) => { e.preventDefault(); dragDepth++; dropOverlay.classList.add("visible"); });
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("dragleave", (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay.classList.remove("visible");
  });
  window.addEventListener("drop", (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.classList.remove("visible");
    const files = e.dataTransfer && e.dataTransfer.files;
    if (!files) return;
    for (const f of files) {
      if (f.type.startsWith("audio/") || /\.(mp3|wav|flac|ogg|m4a)$/i.test(f.name)) loadLocalAudioFile(f);
      else if (f.type.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(f.name)) loadLocalImageFile(f);
    }
  });

  /* ---------- deterministic PRNG ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(20261204);

  /* ---------- particle pools (design-space coords) ---------- */
  const stardustPool = Array.from({ length: MAX_STARDUST }, (_, i) => ({
    x: DESIGN_W * (0.42 + rand() * 0.56),
    y: DESIGN_H * (0.04 + rand() * 0.82),
    r: 2.2 + rand() * 5.8,
    speedX: -12 - rand() * 24,
    speedY: -18 - rand() * 34,
    phase: rand() * Math.PI * 2,
    hue: i % 3 === 0 ? "#ffeaa8" : i % 3 === 1 ? "#ffd1f0" : "#cce8ff",
    isStar: i % 4 === 0
  }));
  const bokehOrbs = Array.from({ length: 18 }, (_, i) => ({
    x: DESIGN_W * (0.48 + rand() * 0.50),
    y: DESIGN_H * (0.06 + rand() * 0.68),
    r: 28 + rand() * 68,
    driftX: (rand() - 0.5) * 12,
    driftY: -8 - rand() * 14,
    phase: rand() * Math.PI * 2,
    warm: i % 2 === 0
  }));
  const bubblePool = Array.from({ length: MAX_BUBBLES }, (_, i) => ({
    baseX: DESIGN_W * (0.08 + rand() * 0.86),
    y: DESIGN_H * rand(),
    r: 20 + rand() * 58,
    riseSpeed: 28 + rand() * 44,
    swayAmp: 16 + rand() * 34,
    swayFreq: 0.4 + rand() * 0.6,
    phase: rand() * Math.PI * 2,
    hueOffset: (i * 47) % 360,
    jelly: 0
  }));
  const notes = [];
  const noteGlyphs = ["♪", "♫", "✧", "✦"];
  let noteCooldown = 0;

  let sweepProgress = -1, lastSweepTrigger = -10;
  const sweepStars = Array.from({ length: 28 }, () => ({
    offset: rand(), spread: (rand() - 0.5) * 260, size: 6 + rand() * 14, phase: rand() * Math.PI * 2
  }));

  /* ---------- cached textures ---------- */
  const grainCanvas = document.createElement("canvas");
  grainCanvas.width = grainCanvas.height = 256;
  (() => {
    const g = grainCanvas.getContext("2d");
    const img = g.createImageData(256, 256);
    const r2 = mulberry32(77);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 118 + Math.floor(r2() * 74);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  })();

  /* ---------- audio band state ---------- */
  const audioState = {
    bass: 0, mid: 0, high: 0, energy: 0, bassBeatImpulse: 0, prevBass: 0,
    spectrumBars: new Float32Array(56), isLiveAudio: false, gain: 1
  };
  // listening-volume-independent response: slow-decaying peak reference + gain
  let agcLevel = 0;

  function updateAudioBands(timeSec, dt) {
    let data = null, usingLive = false;
    if (externalAudioData && externalAudioData.length > 0) { data = externalAudioData; usingLive = true; }
    else if (analyser && ((bgm && !bgm.paused && !bgm.muted) || demoPlaying)) {
      analyser.getByteFrequencyData(freqBuffer);
      data = freqBuffer; usingLive = true;
    }
    audioState.isLiveAudio = usingLive;

    let rawBass = 0, rawMid = 0, rawHigh = 0;
    const period = params.loop;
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
      const gain = params.agc ? Math.min(6, 0.62 / Math.max(0.02, agcLevel)) : 1;
      const g = gain * params.sensitivity;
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
      const t = (((timeSec % period) + period) % period) / period;
      const tau = Math.PI * 2;
      rawBass = 0.14 + 0.10 * (0.5 + 0.5 * Math.sin(tau * 2 * t));
      rawMid = 0.24 + 0.18 * (0.5 + 0.5 * Math.sin(tau * 1 * t - 0.6));
      rawHigh = 0.18 + 0.16 * (0.5 + 0.5 * Math.cos(tau * 3 * t + 0.4));
      const nBars = audioState.spectrumBars.length;
      for (let i = 0; i < nBars; i++) {
        const u = i / (nBars - 1);
        const wave = 0.22 + 0.18 * Math.sin(tau * (2 * t + u * 1.5)) + 0.12 * Math.cos(tau * (3 * t - u * 2.4));
        const target = Math.max(0.06, Math.min(0.75, wave));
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

  /* ---------- shape helpers ---------- */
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

  function drawLensFlare(c, x, y, intensity, timeSec, tint) {
    if (intensity <= 0.02) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    const coreR = S(56 + intensity * 95);
    const grad = c.createRadialGradient(x, y, 0, x, y, coreR);
    grad.addColorStop(0, `rgba(255,255,255,${0.72 * intensity})`);
    grad.addColorStop(0.28, `rgba(255,224,248,${0.42 * intensity})`);
    grad.addColorStop(1, "rgba(255,200,240,0)");
    c.fillStyle = grad;
    c.beginPath(); c.arc(x, y, coreR, 0, Math.PI * 2); c.fill();
    const armLen = S(65 + intensity * 145);
    const rot = Math.sin(timeSec * 1.6) * 0.14;
    drawFourPointStar(c, x, y, armLen, S(4 + intensity * 6), rot, tint, 0.78 * intensity);
    drawFourPointStar(c, x, y, armLen * 0.55, S(2.5), rot + Math.PI / 4, "#ffffff", 0.55 * intensity);
    c.restore();
  }

  /* ---------- layer 1: constructivist backdrop ---------- */
  function drawConstructivistBackdrop(p, offsetX, offsetY, T) {
    const t2pi = p * Math.PI * 2;
    const impact = audioState.bassBeatImpulse * params.intensity;
    const bass = audioState.bass * params.intensity;

    if (params.grid) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,240,255,0.075)";
      ctx.lineWidth = S(1.2);
      const step = S(160);
      ctx.beginPath();
      for (let x = X(80); x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let y = Y(80); y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
      ctx.strokeStyle = "rgba(185,217,255,0.24)";
      ctx.beginPath();
      for (let dx = 240; dx < DESIGN_W - 120; dx += 320) {
        for (let dy = 240; dy < DESIGN_H - 120; dy += 320) {
          const x = X(dx), y = Y(dy);
          ctx.moveTo(x - S(8), y); ctx.lineTo(x + S(8), y);
          ctx.moveTo(x, y - S(8)); ctx.lineTo(x, y + S(8));
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.lineWidth = S(2.2);
    ctx.strokeStyle = `rgba(255,224,248,${0.09 + audioState.mid * 0.08})`;
    ctx.font = `900 ${S(320)}px Nunito, "Arial Black", sans-serif`;
    ctx.textBaseline = "middle";
    const wmX = Math.sin(t2pi) * 34 + offsetX * 0.35;
    ctx.strokeText("NEKO//04", X(110 + wmX), Y(250));
    ctx.strokeText("GEMINI", X(640 - wmX), Y(1210));
    ctx.restore();

    if (params.astrolabe) {
      const ax = W * 0.65 + X(offsetX * 0.45);
      const ay = H * 0.50 + Y(offsetY * 0.45);
      const kickR = impact * 28 + bass * 18;
      ctx.save();
      ctx.translate(ax, ay);

      ctx.save();
      ctx.rotate(t2pi);
      const rOuter = S(540 + kickR);
      ctx.strokeStyle = "rgba(255,240,255,0.16)";
      ctx.lineWidth = S(1.6);
      ctx.beginPath(); ctx.arc(0, 0, rOuter, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const isMajor = i % 6 === 0;
        const len = S(isMajor ? 26 : 11);
        ctx.strokeStyle = isMajor ? (i % 12 === 0 ? T.cyn + "8c" : T.mag + "7a") : "rgba(255,255,255,0.18)";
        ctx.lineWidth = S(isMajor ? 2.6 : 1.2);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (rOuter - len), Math.sin(a) * (rOuter - len));
        ctx.lineTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
        ctx.stroke();
      }
      ctx.strokeStyle = T.cyn + "85";
      ctx.lineWidth = S(6);
      ctx.beginPath(); ctx.arc(0, 0, rOuter + S(18), -0.5, 0.72); ctx.stroke();
      ctx.strokeStyle = T.mag + "85";
      ctx.lineWidth = S(5);
      ctx.beginPath(); ctx.arc(0, 0, rOuter + S(18), 2.3, 3.25); ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(-t2pi * 2);
      const rMid = S(425 + kickR * 0.7);
      ctx.strokeStyle = T.ind + "3d";
      ctx.lineWidth = S(12);
      ctx.setLineDash([S(96), S(52), S(28), S(46)]);
      ctx.beginPath(); ctx.arc(0, 0, rMid, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 4; k++) {
        const a = k * (Math.PI / 2) + 0.4;
        drawFourPointStar(ctx, Math.cos(a) * (rMid + S(48)), Math.sin(a) * (rMid + S(48)), S(13), S(3.8), a, k % 2 === 0 ? T.cyn : T.mag, 0.72);
      }
      ctx.restore();

      ctx.save();
      ctx.rotate(t2pi);
      const rIn = S(300 + kickR * 0.4);
      ctx.strokeStyle = T.mag + "3d";
      ctx.lineWidth = S(2);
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

    const blPush = Math.sin(t2pi) * 28 + impact * 44 + bass * 26;
    const drawBLBeam = (x0, th, len, col, alpha = 1) => {
      const L = S(len), TH = S(th);
      const ux = Math.SQRT1_2, uy = -Math.SQRT1_2, nx = -uy, ny = ux;
      const bx = X(x0);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(bx, H);
      ctx.lineTo(bx + ux * L, H + uy * L);
      ctx.lineTo(bx + ux * L + nx * TH, H + uy * L + ny * TH);
      ctx.lineTo(bx + nx * TH, H + ny * TH);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    drawBLBeam(420, 44, 620 + blPush * 1.2, T.sky, 0.58);
    drawBLBeam(476, 16, 520 + blPush * 1.5, T.cyn, 0.65);
    drawBLBeam(240, 26, 360 + blPush * 1.1, T.ind, 0.45);
    drawBLBeam(278, 8, 560 + blPush * 1.8, T.mag, 0.72);
    drawBLBeam(0, 36, 220 + blPush * 0.8, T.sky, 0.52);
    drawBLBeam(48, 10, 260 + blPush * 1.0, T.cyn, 0.65);

    const floaters = [[940, 210, 20, 1, T.cyn], [1340, 150, 15, -2, T.mag], [980, 460, 13, 2, "#fff2ff"], [2140, 190, 18, -1, T.ind]];
    for (const [fx, fy, sz, dir, col] of floaters) {
      ctx.save();
      ctx.translate(X(fx + Math.sin(t2pi * Math.abs(dir) + fx) * 16), Y(fy + Math.cos(t2pi * Math.abs(dir)) * 12));
      ctx.rotate(t2pi * dir + Math.PI / 4);
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = S(2.4);
      const hs = S(sz) / 2;
      ctx.strokeRect(-hs, -hs, hs * 2, hs * 2);
      ctx.restore();
    }
  }

  /* ---------- layer 2: god rays ---------- */
  function drawGodRays(timeSec, T) {
    const g = params.glow;
    if (g <= 0.02 || params.quality === "low" || panelOpen()) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const ox = W * 0.06, oy = -H * 0.12;
    for (let i = 0; i < 5; i++) {
      const a = 0.62 + i * 0.16 + Math.sin(timeSec * 0.11 + i) * 0.05;
      const len = H * 1.9;
      const w = 0.035 + 0.02 * Math.sin(timeSec * 0.23 + i * 1.7);
      const alpha = (0.035 + 0.02 * Math.sin(timeSec * 0.31 + i * 2.1)) * g;
      if (alpha <= 0.004) continue;
      const grad = ctx.createLinearGradient(ox, oy, ox + Math.cos(a) * len, oy + Math.sin(a) * len);
      grad.addColorStop(0, `rgba(255,244,214,${alpha})`);
      grad.addColorStop(0.55, `rgba(255,220,246,${alpha * 0.45})`);
      grad.addColorStop(1, "rgba(255,220,246,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(a - w) * len, oy + Math.sin(a - w) * len);
      ctx.lineTo(ox + Math.cos(a + w) * len, oy + Math.sin(a + w) * len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- layer 3: chorus stardust sweep ---------- */
  function drawSweep(timeSec, dt, T) {
    if (sweepProgress < 0) {
      if (audioState.bassBeatImpulse > 0.72 && timeSec - lastSweepTrigger > 4.5 && audioState.isLiveAudio) {
        sweepProgress = 0;
        lastSweepTrigger = timeSec;
      } else return;
    }
    sweepProgress += dt / 2.2;
    if (sweepProgress >= 1) { sweepProgress = -1; return; }
    const e = sweepProgress;
    const headX = X(-300 + e * (DESIGN_W + 700));
    const headY = Y(DESIGN_H * 0.86 - e * DESIGN_H * 0.72);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const s of sweepStars) {
      const lag = s.offset * 0.35;
      const q = Math.max(0, Math.min(1, e - lag));
      const x = X(-300 + q * (DESIGN_W + 700) + s.spread * 0.35);
      const y = Y(DESIGN_H * 0.86 - q * DESIGN_H * 0.72 + s.spread);
      const fade = Math.sin(Math.min(1, q / 0.9) * Math.PI);
      drawFourPointStar(ctx, x, y, S(s.size * (0.7 + fade)), S(s.size * 0.24), timeSec * 1.4 + s.phase, s.offset > 0.5 ? T.cyn : "#fff3d6", 0.75 * fade);
    }
    const tail = ctx.createLinearGradient(headX - S(420), headY + S(300), headX, headY);
    tail.addColorStop(0, "rgba(255,220,246,0)");
    tail.addColorStop(1, `rgba(255,240,255,${0.16 * Math.sin(e * Math.PI)})`);
    ctx.strokeStyle = tail;
    ctx.lineWidth = S(3);
    ctx.beginPath();
    ctx.moveTo(headX - S(420), headY + S(300));
    ctx.lineTo(headX, headY);
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- layer 4: HUD ---------- */
  function drawDreamyGeminiLogo(c, x, y, scale, p, surge, T) {
    const t2pi = p * Math.PI * 2;
    c.save();
    c.translate(x, y); c.scale(scale, scale);
    const textStr = "GEMINI";
    c.font = '900 112px Nunito, Quicksand, "PingFang SC", sans-serif';
    c.textAlign = "left"; c.textBaseline = "middle";
    c.save();
    c.shadowColor = `rgba(68,36,132,${0.42 + audioState.bass * 0.25})`;
    c.shadowBlur = (24 + audioState.bass * 14) * params.glow * SH();
    c.shadowOffsetY = 6;
    const fillGrad = c.createLinearGradient(0, -10, 460, 96);
    fillGrad.addColorStop(0.0, "#ffffff");
    fillGrad.addColorStop(0.45, "#f9e4ff");
    fillGrad.addColorStop(0.78, T.ind);
    fillGrad.addColorStop(1.0, T.cyn);
    c.fillStyle = fillGrad;
    c.fillText(textStr, 0, 44);
    c.restore();
    c.lineWidth = 1.6;
    c.strokeStyle = "rgba(86,56,158,0.45)";
    c.strokeText(textStr, 0, 44);
    const textW = c.measureText(textStr).width;
    const starPulse = 1 + Math.sin(t2pi * 2) * 0.06 + surge * 0.16;
    const drawArtSparkle = (sx, sy, rx, ry, rot, cTop, cBot, glowCol) => {
      c.save();
      c.translate(sx, sy); c.rotate(rot); c.scale(starPulse, starPulse);
      c.shadowColor = glowCol;
      c.shadowBlur = (18 + audioState.high * 18) * params.glow * SH();
      c.beginPath();
      c.moveTo(0, -ry);
      c.quadraticCurveTo(rx * 0.2, -ry * 0.2, rx, 0);
      c.quadraticCurveTo(rx * 0.2, ry * 0.2, 0, ry);
      c.quadraticCurveTo(-rx * 0.2, ry * 0.2, -rx, 0);
      c.quadraticCurveTo(-rx * 0.2, -ry * 0.2, 0, -ry);
      c.closePath();
      const sg = c.createLinearGradient(0, -ry, 0, ry);
      sg.addColorStop(0, cTop); sg.addColorStop(1, cBot);
      c.fillStyle = sg; c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = "rgba(96,64,168,0.38)";
      c.stroke();
      c.restore();
    };
    drawArtSparkle(textW + 46, 42, 34, 46, Math.sin(t2pi) * 0.06, "#ffffff", "#ffe6b8", "rgba(255,232,180,0.85)");
    drawArtSparkle(textW + 98, 2, 15, 19, 0.22 + Math.cos(t2pi * 2) * 0.08, "#ffffff", T.mag, "rgba(255,192,240,0.85)");
    c.restore();
  }

  function drawHUD(p, timeSec, dt, T, fps) {
    const t2pi = p * Math.PI * 2;
    const surge = audioState.bassBeatImpulse * params.intensity;
    ctx.save();

    ctx.strokeStyle = "rgba(255,240,255,0.28)";
    ctx.lineWidth = S(1.4);
    ctx.beginPath();
    for (let dx = 260; dx <= 2280; dx += 36) {
      const big = (dx - 260) % 180 === 0;
      const x = X(dx);
      ctx.moveTo(x, 0); ctx.lineTo(x, S(big ? 20 : 10));
      ctx.moveTo(x, H); ctx.lineTo(x, H - S(big ? 20 : 10));
    }
    ctx.stroke();
    const vX = X(260 + ((p * 2) % 1) * 2020);
    ctx.fillStyle = T.cyn;
    ctx.beginPath(); ctx.moveTo(vX, S(24)); ctx.lineTo(vX - S(9), S(8)); ctx.lineTo(vX + S(9), S(8)); ctx.closePath(); ctx.fill();
    const vX2 = X(2280 - ((p * 2) % 1) * 2020);
    ctx.fillStyle = T.mag;
    ctx.beginPath(); ctx.moveTo(vX2, H - S(24)); ctx.lineTo(vX2 - S(9), H - S(8)); ctx.lineTo(vX2 + S(9), H - S(8)); ctx.closePath(); ctx.fill();

    ctx.strokeStyle = "rgba(32,18,72,0.85)";
    ctx.lineWidth = S(2);
    ctx.beginPath();
    ctx.moveTo(X(86), Y(68)); ctx.lineTo(X(86), Y(86));
    ctx.moveTo(X(77), Y(77)); ctx.lineTo(X(95), Y(77));
    ctx.moveTo(X(86), Y(98)); ctx.lineTo(X(86), Y(168));
    ctx.stroke();

    const swatches = [T.ind, "#ffffff", T.cyn, T.mag];
    swatches.forEach((c, idx) => {
      const py = Math.sin(t2pi * 2 - idx * 0.7) * 4.5 - audioState.bass * 6 * params.intensity;
      ctx.fillStyle = c;
      ctx.fillRect(X(122 + idx * 30), Y(140 + py), S(20), S(20));
    });

    const barsCode = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2];
    let bx = 122;
    ctx.fillStyle = "rgba(32,18,72,0.88)";
    for (let i = 0; i < barsCode.length; i++) {
      if (i % 2 === 0) ctx.fillRect(X(bx), Y(96), S(barsCode[i] * 2.5), S(26));
      bx += barsCode[i] * 2.5 + 3;
    }

    const deg = String(Math.floor(p * 360)).padStart(3, "0");
    ctx.font = `700 ${S(17)}px "JetBrains Mono", Consolas, monospace`;
    ctx.fillStyle = T.ink;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255,255,255,0.55)";
    ctx.shadowBlur = S(8) * SH();
    ctx.fillText(`PHASE ${p.toFixed(2)} // ${deg}° // ${fps}FPS`, X(252), Y(109));

    const modeText = audioState.isLiveAudio
      ? "LIVE AUDIO REACTIVE" + (params.agc ? ` // AGC x${audioState.gain.toFixed(1)}` : "")
      : `${params.loop}S IDLE BREATH`;
    ctx.fillStyle = audioState.isLiveAudio ? "#9effdc" : T.mag;
    ctx.beginPath(); ctx.arc(X(260), Y(150), S(6 + surge * 2), 0, Math.PI * 2); ctx.fill();
    ctx.font = `700 ${S(16)}px "JetBrains Mono", Consolas, monospace`;
    ctx.fillStyle = T.ink;
    ctx.fillText(modeText, X(278), Y(150));

    ctx.fillStyle = T.ink;
    ctx.font = `800 ${S(26)}px Quicksand, Nunito, sans-serif`;
    ctx.fillText("P  R  O  J  E  C  T     N  E  K  O", X(112), Y(330));
    ctx.shadowBlur = 0;

    drawDreamyGeminiLogo(ctx, X(112), Y(368), S(1.06 + audioState.bass * 0.02 * params.intensity), p, surge, T);

    ctx.fillStyle = T.ink2;
    ctx.font = `800 ${S(34)}px Quicksand, Nunito, sans-serif`;
    ctx.fillText("N E K O   //   U N I T   0 4", X(112), Y(514));

    ctx.fillStyle = T.cyn;
    ctx.fillRect(X(112), Y(558), S(680), S(5));
    const sigX = X(112 + ((p * 4) % 1) * 570);
    ctx.fillStyle = T.mag;
    ctx.fillRect(sigX, Y(556), S(110), S(9));
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillRect(X(112), Y(570), S(240), S(2));

    ctx.fillStyle = T.ink;
    ctx.font = `800 ${S(21)}px Quicksand, Nunito, sans-serif`;
    ctx.fillText("D R E A M Y   E D I T I O N   ·   K I R A R A   M A G I C", X(112), Y(608));

    const sealX = X(144), sealY = Y(768);
    ctx.save();
    ctx.strokeStyle = T.ind;
    ctx.lineWidth = S(2);
    ctx.beginPath(); ctx.arc(sealX, sealY, S(32), 0, Math.PI * 2); ctx.stroke();
    drawFourPointStar(ctx, sealX, sealY, S(22), S(6), t2pi, "#ffffff", 0.95);
    drawFourPointStar(ctx, sealX, sealY, S(10), S(3), -t2pi * 2, T.cyn, 0.95);
    ctx.restore();

    const specX = X(208), specBaseY = Y(824), specW = S(584), specMaxH = S(146);
    const bars = audioState.spectrumBars;
    const n = bars.length;
    const step = specW / n;
    const barW = Math.max(S(4), step * 0.56);
    const specGrad = ctx.createLinearGradient(specX, 0, specX + specW, 0);
    specGrad.addColorStop(0.0, T.mag);
    specGrad.addColorStop(0.35, "#f9c6ff");
    specGrad.addColorStop(0.68, T.cyn);
    specGrad.addColorStop(1.0, T.mint);

    ctx.save();
    let maxIdx = 0, maxVal = 0;
    ctx.shadowColor = T.glow;
    ctx.shadowBlur = S(12) * params.glow * SH();
    ctx.fillStyle = specGrad;
    for (let i = 0; i < n; i++) {
      const val = bars[i];
      if (val > maxVal) { maxVal = val; maxIdx = i; }
      const bh = Math.max(S(8), val * specMaxH * (0.6 + 0.4 * params.intensity));
      const x = specX + i * step + (step - barW) * 0.5;
      const y = specBaseY - bh;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, bh, barW * 0.5);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < n; i++) {
      const bh = Math.max(S(8), bars[i] * specMaxH * (0.6 + 0.4 * params.intensity));
      const x = specX + i * step + (step - barW) * 0.5;
      ctx.fillRect(x, specBaseY - bh - S(6), barW, S(2.5));
    }
    ctx.fillStyle = "rgba(38,20,82,0.65)";
    ctx.fillRect(specX, specBaseY + S(6), specW, S(2.5));
    ctx.restore();

    if (params.notes) {
      noteCooldown -= dt;
      const spawnThreshold = audioState.isLiveAudio ? 0.40 : 0.46;
      if (noteCooldown <= 0 && (maxVal > spawnThreshold || audioState.high > 0.34)) {
        notes.push({
          x: 208 + maxIdx * (584 / n) + (584 / n) * 0.5,
          y: 824 - maxVal * 146 - 14,
          vx: (rand() - 0.5) * 34,
          vy: -52 - rand() * 42,
          size: 20 + rand() * 12,
          glyph: noteGlyphs[Math.floor(rand() * noteGlyphs.length)],
          life: 0, maxLife: 1.5 + rand() * 0.7
        });
        noteCooldown = audioState.isLiveAudio ? Math.max(0.14, 0.38 - audioState.high * 0.25) : 0.62;
      }
      ctx.save();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (let i = notes.length - 1; i >= 0; i--) {
        const nt = notes[i];
        nt.life += dt;
        if (nt.life >= nt.maxLife) { notes.splice(i, 1); continue; }
        nt.x += nt.vx * dt + Math.sin(timeSec * 4 + i) * 16 * dt;
        nt.y += nt.vy * dt;
        const np = nt.life / nt.maxLife;
        const alpha = np < 0.2 ? np / 0.2 : 1 - (np - 0.2) / 0.8;
        ctx.globalAlpha = Math.max(0, alpha * 0.94);
        ctx.font = `700 ${S(nt.size)}px Quicksand, Nunito, sans-serif`;
        ctx.fillStyle = "#fff5fd";
        ctx.shadowColor = T.glow;
        ctx.shadowBlur = S(10) * params.glow * SH();
        ctx.fillText(nt.glyph, X(nt.x), Y(nt.y));
      }
      ctx.restore();
    }

    const energyPct = (audioState.energy * 100).toFixed(1).padStart(4, "0");
    ctx.font = `700 ${S(17)}px "JetBrains Mono", Consolas, monospace`;
    ctx.fillStyle = T.ink;
    ctx.fillText(`PROJECT NEKO ARCHIVE // ${W}×${H} · WEB CANVAS`, X(112), Y(886));
    ctx.fillText(`ENERGY: ${energyPct}%   //   BASS ${(audioState.bass * 100).toFixed(0)} · MID ${(audioState.mid * 100).toFixed(0)} · HIGH ${(audioState.high * 100).toFixed(0)}`, X(112), Y(914));
    ctx.fillStyle = T.ink2;
    ctx.fillText("PRECISION · KINETIC · DREAMY RESONANCE", X(112), Y(942));

    const stripes = [T.ind, "#ffffff", T.cyn, T.mag, T.ind];
    stripes.forEach((col, i) => {
      const sx = X(112 + i * 32 + Math.sin(t2pi * 2 + i * 0.5) * 6 + audioState.bass * 8 * params.intensity);
      const sy = Y(986);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(sx + S(12), sy); ctx.lineTo(sx + S(30), sy); ctx.lineTo(sx + S(18), sy + S(22)); ctx.lineTo(sx, sy + S(22));
      ctx.closePath(); ctx.fill();
    });

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 6; c++) {
        const a = 0.25 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin(t2pi * 2 - (r + c) * 0.5), 2);
        ctx.globalAlpha = Math.min(1, a + audioState.high * 0.25);
        ctx.fillStyle = (r + c) % 3 === 0 ? T.cyn : (r + c) % 2 === 0 ? T.mag : "#ffffff";
        ctx.beginPath();
        ctx.arc(X(112 + c * 28), Y(1084 + r * 28), S(3.2 + audioState.bass * 1.2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = `700 ${S(28)}px "JetBrains Mono", Consolas, monospace`;
    ctx.textAlign = "right";
    ctx.fillText("04", X(2486), Y(1300));
    ctx.fillStyle = T.cyn;
    ctx.fillRect(X(2422), Y(1326), S(64), S(3));
    ctx.fillStyle = "rgba(255,245,255,0.88)";
    ctx.font = `700 ${S(20)}px Quicksand, Nunito, sans-serif`;
    ctx.fillText("N E K O · G E M I N I", X(2486), Y(1358));
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(X(2306), Y(1384), S(180), S(5));
    ctx.fillStyle = T.cyn;
    ctx.fillRect(X(2306), Y(1384), S(180) * p, S(5));
    ctx.fillStyle = T.mag;
    ctx.fillRect(X(2306) + S(180) * p - S(10), Y(1381), S(10), S(11));
    ctx.restore();
  }

  /* ---------- main frame ---------- */
  let fpsSmooth = 60;
  let renderFps = 60;
  function renderFrame(timeSec, dt) {
    const T = THEMES[params.theme] || THEMES.dream;
    updateAudioBands(timeSec, dt);
    if (bakeDirty) bakeBackground();

    pointer.x += (pointer.tx - pointer.x) * Math.min(1, 0.1 * dt * 60);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, 0.1 * dt * 60);

    const period = params.loop;
    const p = (((timeSec % period) + period) % period) / period;
    const idlePhase = p * Math.PI * 2;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = T.sky;
    ctx.fillRect(0, 0, W, H);

    const breathZoom = Math.sin(idlePhase) * 0.004 * params.breath;
    const kickZoom = audioState.bassBeatImpulse * 0.006 * params.intensity;
    const totalScale = 1.04 + breathZoom + kickZoom;
    const maxShiftX = W * (totalScale - 1) * 0.42 * params.parallax;
    const maxShiftY = H * (totalScale - 1) * 0.42 * params.parallax;
    const offsetX = -pointer.x * maxShiftX / SX + Math.cos(idlePhase) * 8 * params.parallax;
    const offsetY = -pointer.y * maxShiftY / SY + Math.sin(idlePhase * 2) * 5 * params.parallax;

    if (bgLoaded) {
      const src = bakeDirty ? rawBg : bakedBg;
      const imgRatio = src.width / Math.max(1, src.height);
      const canvasRatio = W / H;
      let drawW, drawH;
      if (imgRatio > canvasRatio) { drawH = H * totalScale; drawW = drawH * imgRatio; }
      else { drawW = W * totalScale; drawH = drawW / imgRatio; }
      const dx = (W - drawW) * 0.5 + X(offsetX);
      const dy = (H - drawH) * 0.5 + Y(offsetY);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(src, dx, dy, drawW, drawH);
    }

    drawGodRays(timeSec, T);
    drawConstructivistBackdrop(p, offsetX, offsetY, T);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const orb of bokehOrbs) {
      orb.x += orb.driftX * dt;
      orb.y += (orb.driftY - audioState.high * 22 * params.intensity) * dt;
      if (orb.y < -orb.r) orb.y = DESIGN_H * 0.76 + orb.r;
      if (orb.x < DESIGN_W * 0.35) orb.x = DESIGN_W * 0.96;
      if (orb.x > DESIGN_W + orb.r) orb.x = DESIGN_W * 0.44;
      const pulse = 0.75 + 0.25 * Math.sin(timeSec * 1.4 + orb.phase) + audioState.mid * 0.35;
      const ox = X(orb.x), oy = Y(orb.y), orr = S(orb.r * pulse);
      const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, orr);
      g.addColorStop(0, orb.warm ? "rgba(255,224,178,0.14)" : "rgba(255,194,244,0.14)");
      g.addColorStop(1, "rgba(255,220,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(ox, oy, orr, 0, Math.PI * 2); ctx.fill();
    }

    const highSpeedBoost = 1 + audioState.high * 2.8 * params.intensity;
    const nDust = Math.min(MAX_STARDUST, Math.round(params.stardust));
    for (let i = 0; i < nDust; i++) {
      const st = stardustPool[i];
      st.x += st.speedX * highSpeedBoost * dt;
      st.y += st.speedY * highSpeedBoost * dt;
      if (st.y < -40 || st.x < DESIGN_W * 0.32) {
        st.x = DESIGN_W * (0.48 + rand() * 0.52);
        st.y = DESIGN_H * (0.55 + rand() * 0.42);
      }
      const twinkle = 0.45 + 0.45 * (0.5 + 0.5 * Math.sin(timeSec * 1.8 + st.phase));
      const alpha = Math.min(0.78, twinkle * (0.45 + audioState.high * 0.25));
      const sx = X(st.x), sy = Y(st.y);
      if (st.isStar) {
        drawFourPointStar(ctx, sx, sy, S(st.r * 2.8), S(st.r * 0.65), timeSec * 0.6 + st.phase, st.hue, alpha);
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.hue;
        ctx.beginPath();
        ctx.arc(sx, sy, S(st.r * (0.85 + audioState.high * 0.45)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    const flareIntensity = (0.16 + 0.06 * (0.5 + 0.5 * Math.sin(idlePhase * 2))) * params.glow;
    drawLensFlare(ctx, X(DESIGN_W * 0.692 + offsetX * 0.9), Y(DESIGN_H * 0.145 + offsetY * 0.9), flareIntensity, timeSec, "#fff4cf");
    drawLensFlare(ctx, X(DESIGN_W * 0.485 + offsetX * 0.8), Y(DESIGN_H * 0.082 + offsetY * 0.8), flareIntensity * 0.55, timeSec + 1.2, "#ffd9f7");

    const nBub = Math.min(MAX_BUBBLES, Math.round(params.bubbles));
    for (let i = 0; i < nBub; i++) {
      const b = bubblePool[i];
      b.y -= (b.riseSpeed + audioState.mid * 20 * params.intensity) * dt;
      if (b.y < -b.r * 1.6) b.y = DESIGN_H + b.r * 1.4;
      const bx = X(b.baseX + Math.sin(timeSec * b.swayFreq + b.phase) * b.swayAmp + offsetX * 0.4);
      const by = Y(b.y + offsetY * 0.4);
      const jellyTarget = (audioState.bassBeatImpulse * 0.18 + audioState.bass * 0.08) * params.intensity;
      b.jelly += (jellyTarget - b.jelly) * Math.min(1, 0.35 * dt * 60);
      const scaleX = 1 + b.jelly * Math.cos(timeSec * 12 + b.phase);
      const scaleY = 1 / scaleX;
      const br = S(b.r);
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(scaleX, scaleY);
      const hueA = (b.hueOffset + timeSec * 18) % 360;
      const hueB = (hueA + 95) % 360;
      const rimGrad = ctx.createLinearGradient(-br, -br, br, br);
      rimGrad.addColorStop(0, `hsla(${hueA},95%,84%,${0.46 + audioState.bass * 0.26})`);
      rimGrad.addColorStop(0.5, `hsla(${hueB},90%,88%,0.18)`);
      rimGrad.addColorStop(1, `hsla(${(hueB + 85) % 360},95%,84%,${0.48 + audioState.bass * 0.28})`);
      ctx.fillStyle = "rgba(255,245,255,0.06)";
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = S(2.6 + audioState.bass * 2.2);
      ctx.beginPath(); ctx.arc(0, 0, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(255,255,255,0.36)";
      ctx.beginPath();
      ctx.ellipse(-br * 0.36, -br * 0.36, br * 0.24, br * 0.11, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawSweep(timeSec, dt, T);
    if (params.hud) drawHUD(p, timeSec, dt, T, Math.round(window.__fpsLock || renderFps));

    if (params.grain && params.quality !== "low" && !panelOpen()) {
      if (!grainPattern) grainPattern = ctx.createPattern(grainCanvas, "repeat");
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    if (!vignette) {
      vignette = ctx.createRadialGradient(W * 0.5, H * 0.46, H * 0.34, W * 0.5, H * 0.5, H * 0.95);
      vignette.addColorStop(0, "rgba(10,4,26,0)");
      vignette.addColorStop(1, "rgba(10,4,26,0.34)");
    }
    ctx.save();
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    if (FILL) drawWEOverlays(T);
  }

  /* ---------- loop ---------- */
  let manualTimeSeconds = null;
  let startTs = performance.now();
  let lastTs = startTs;
  let lastRenderTs = startTs;
  let fpsCapOverride = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const elapsed = Math.max(0.001, (now - lastTs) / 1000);
    lastTs = now;
    fpsSmooth += (1 / elapsed - fpsSmooth) * 0.06;
    if (manualTimeSeconds !== null) return;
    if (document.hidden) return;
    // frame-rate governor: keeps the embedded CEF renderer within a safe GPU budget
    const cap = fpsCapOverride || (panelOpen() ? 20 : params.quality === "low" ? 30 : 60);
    const minInt = FILL ? 1000 / cap : 0;
    if (now - lastRenderTs < minInt - 0.6) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastRenderTs) / 1000));
    lastRenderTs = now;
    renderFps += (1 / dt - renderFps) * 0.08;
    renderFrame((now - startTs) / 1000, dt);
  }
  requestAnimationFrame(loop);

  let errCount = 0;
  window.addEventListener("error", () => {
    errCount++;
    if (errCount === 3 && params.quality !== "low") { params.quality = "low"; syncUI(); }
  });

  /* ---------- UI ---------- */
  const $ = (id) => document.getElementById(id);
  function syncUI() {
    const playBtns = [$("btn-play"), $("mini-play")];
    const label = params.playing ? "⏸ 暂停" : "▶ 播放";
    playBtns.forEach((b) => { if (b) b.textContent = label; });
    const src = $("sel-source"); if (src) src.value = params.audioSource;
    const th = $("sel-theme"); if (th) th.value = params.theme;
    const lp = $("sel-loop"); if (lp) lp.value = String(params.loop);
    const ql = $("sel-quality"); if (ql) ql.value = params.quality;
    const map = {
      "rng-volume": params.volume * 100, "rng-intensity": params.intensity * 100,
      "rng-parallax": params.parallax * 100, "rng-stardust": params.stardust,
      "rng-bubbles": params.bubbles, "rng-glow": params.glow * 100,
      "rng-breath": params.breath * 100, "rng-hue": params.hue, "rng-saturation": params.saturation * 100,
      "rng-sensitivity": params.sensitivity * 100
    };
    for (const id in map) {
      const el = $(id);
      if (el && document.activeElement !== el) el.value = map[id];
      const out = $(id + "-val");
      if (out) out.textContent = formatVal(id, map[id]);
    }
    const toggles = { "tgl-hud": params.hud, "tgl-grid": params.grid, "tgl-astrolabe": params.astrolabe, "tgl-notes": params.notes, "tgl-grain": params.grain, "tgl-agc": params.agc };
    for (const id in toggles) { const el = $(id); if (el) el.checked = toggles[id]; }
    document.documentElement.dataset.theme = params.theme;
  }
  function formatVal(id, v) {
    if (id === "rng-hue") return Math.round(v) + "°";
    if (id === "rng-sensitivity") return "×" + (v / 100).toFixed(2);
    if (id === "rng-stardust" || id === "rng-bubbles") return String(Math.round(v));
    return Math.round(v) + "%";
  }

  function clampParam(key, value) {
    const r = RANGES[key];
    if (!r || typeof value !== "number" || !Number.isFinite(value)) return value;
    return Math.max(r[0], Math.min(r[1], value));
  }
  function setParam(key, value) {
    if (!(key in DEFAULTS)) return;
    if (key === "quality" && ["high", "medium", "low"].indexOf(value) < 0) return;
    params[key] = clampParam(key, value);
    if (key === "hue" || key === "saturation") bakeDirty = true;
    if (key === "volume") applyVolume();
    if (key === "audioSource") {
      stopDemoSynth();
      bgm.pause();
      params.playing = false;
      if (value === "demo") { startDemoSynth(); params.playing = true; }
      else if (value === "bgm" || value === "file") { if (value === "bgm") bgm.setAttribute("src", "assets/bgm.mp3"); playBgm(); }
    }
    if (key === "theme") applyThemeToCSS();
    syncUI();
  }
  function applyThemeToCSS() {
    const T = THEMES[params.theme] || THEMES.dream;
    const r = document.documentElement.style;
    r.setProperty("--acc", T.cyn);
    r.setProperty("--acc2", T.mag);
    r.setProperty("--acc3", T.ind);
  }

  function setDockVisible(v) {
    if (FILL) {
      panelVisible = !!v;
      panelScroll = 0;
      panelHover = null;
      panelDrag = null;
      canvas.style.cursor = "default";
      updateStageScale();
      return;
    }
    document.body.classList.toggle("dock-hidden", !v);
    if (minibar) minibar.classList.toggle("show", !v);
    updateStageScale();
  }
  function setCreditsVisible(v) {
    if (FILL) { creditsOpen = !!v; return; }
    if (creditsEl) creditsEl.classList.toggle("show", v);
  }

  function exportPNG() {
    try {
      suppressPanel = true;
      renderFrame(manualTimeSeconds !== null ? manualTimeSeconds : (performance.now() - startTs) / 1000, 1 / 60);
      const url = canvas.toDataURL("image/png");
      suppressPanel = false;
      renderFrame(manualTimeSeconds !== null ? manualTimeSeconds : (performance.now() - startTs) / 1000, 1 / 60);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gemini-neko_${Date.now()}.png`;
      a.click();
      showToast(`已导出当前帧 PNG（${canvas.width}×${canvas.height}）`);
    } catch (e) {
      showToast("导出失败：底图跨域受限");
    }
  }
  function randomize() {
    const keys = Object.keys(THEMES);
    setParam("theme", keys[Math.floor(Math.random() * keys.length)]);
    setParam("hue", Math.round((Math.random() * 2 - 1) * 60));
    setParam("saturation", +(0.7 + Math.random() * 0.8).toFixed(2));
    setParam("intensity", +(0.6 + Math.random() * 1.2).toFixed(2));
    setParam("parallax", +(0.4 + Math.random() * 1.4).toFixed(2));
    setParam("stardust", Math.round(40 + Math.random() * 160));
    setParam("bubbles", Math.round(6 + Math.random() * 28));
    setParam("glow", +(0.5 + Math.random() * 1.3).toFixed(2));
    setParam("breath", +(0.4 + Math.random() * 1.4).toFixed(2));
    showToast("已随机生成一套氛围参数");
  }
  function resetParams() {
    Object.assign(params, DEFAULTS);
    bakeDirty = true;
    applyVolume();
    applyThemeToCSS();
    syncUI();
    showToast("已恢复默认参数");
  }

  function bindUI() {
    const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
    on("btn-play", "click", togglePlay);
    on("mini-play", "click", togglePlay);
    on("sel-source", "change", (e) => setParam("audioSource", e.target.value));
    on("sel-theme", "change", (e) => setParam("theme", e.target.value));
    on("sel-loop", "change", (e) => setParam("loop", +e.target.value));
    on("sel-quality", "change", (e) => setParam("quality", e.target.value));
    const sliders = [
      ["rng-volume", "volume", (v) => v / 100],
      ["rng-intensity", "intensity", (v) => v / 100],
      ["rng-parallax", "parallax", (v) => v / 100],
      ["rng-stardust", "stardust", (v) => Math.round(v)],
      ["rng-bubbles", "bubbles", (v) => Math.round(v)],
      ["rng-glow", "glow", (v) => v / 100],
      ["rng-breath", "breath", (v) => v / 100],
      ["rng-hue", "hue", (v) => Math.round(v)],
      ["rng-saturation", "saturation", (v) => v / 100],
      ["rng-sensitivity", "sensitivity", (v) => v / 100]
    ];
    sliders.forEach(([id, key, conv]) => {
      on(id, "input", (e) => {
        params[key] = clampParam(key, conv(+e.target.value));
        if (key === "hue" || key === "saturation") bakeDirty = true;
        if (key === "volume") applyVolume();
        const out = $(id + "-val");
        if (out) out.textContent = formatVal(id, +e.target.value);
      });
    });
    [["tgl-hud", "hud"], ["tgl-grid", "grid"], ["tgl-astrolabe", "astrolabe"], ["tgl-notes", "notes"], ["tgl-grain", "grain"], ["tgl-agc", "agc"]]
      .forEach(([id, key]) => on(id, "change", (e) => { params[key] = e.target.checked; }));
    on("btn-image", "click", () => $("image-file-input").click());
    on("btn-audio", "click", () => $("audio-file-input").click());
    on("btn-random", "click", randomize);
    on("btn-reset", "click", resetParams);
    on("btn-export", "click", exportPNG);
    on("mini-export", "click", exportPNG);
    on("btn-hide", "click", () => setDockVisible(false));
    on("mini-show", "click", () => setDockVisible(true));
    on("btn-credits", "click", () => setCreditsVisible(true));
    on("credits-close", "click", () => setCreditsVisible(false));
    on("image-file-input", "change", (e) => { if (e.target.files[0]) loadLocalImageFile(e.target.files[0]); e.target.value = ""; });
    on("audio-file-input", "change", (e) => { if (e.target.files[0]) loadLocalAudioFile(e.target.files[0]); e.target.value = ""; });
    window.addEventListener("keydown", (e) => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === "h" || e.key === "H") setDockVisible(FILL ? !panelVisible : document.body.classList.contains("dock-hidden"));
      if (e.key === " ") { e.preventDefault(); togglePlay(); }
      if (e.key === "c" || e.key === "C") setCreditsVisible(!creditsEl.classList.contains("show"));
    });
  }

  /* ---------- Wallpaper Engine bridge ---------- */
  function weAudioToBins(arr) {
    const out = new Uint8Array(1024);
    const half = arr.length >= 128 ? 64 : arr.length;
    for (let i = 0; i < 1024; i++) {
      const f = i / 1023;
      const pos = Math.pow(f, 0.62) * (half - 1);
      const i0 = Math.floor(pos), i1 = Math.min(half - 1, i0 + 1);
      const t = pos - i0;
      const l = arr[i0] || 0, r = arr[i0 + 64] !== undefined ? arr[i0 + 64] : l;
      const v = (l * (1 - t) + (arr[i1] || 0) * t) * 0.5 + (r * (1 - t) + ((arr[i1 + 64] !== undefined ? arr[i1 + 64] : r)) * t) * 0.5;
      out[i] = Math.max(0, Math.min(255, Math.round(v * 255)));
    }
    return out;
  }
  function installWEBridge() {
    window.wallpaperPropertyListener = {
      applyUserProperties(props) {
        if (!props) return;
        const get = (k) => (props[k] && props[k].value !== undefined ? props[k].value : undefined);
        const v = get("schemecolor");
        if (typeof v === "string") {
          const c = v.split(" ").map(Number);
          if (c.length === 3 && c.every(Number.isFinite)) {
            document.documentElement.style.setProperty("--we-scheme", `rgb(${c.map((x) => Math.round(x * 255)).join(",")})`);
          }
        }
        const bools = { showpanel: null, hud: "hud", grid: "grid", astrolabe: "astrolabe", notes: "notes", grain: "grain", agc: "agc" };
        for (const k in bools) {
          const val = get(k);
          if (val === undefined) continue;
          if (k === "showpanel") setDockVisible(!!val);
          else params[bools[k]] = !!val;
        }
        const nums = { volume: ["volume", 0.01], intensity: ["intensity", 0.01], parallax: ["parallax", 0.01], stardust: ["stardust", 1], bubbles: ["bubbles", 1], glow: ["glow", 0.01], breath: ["breath", 0.01], hue: ["hue", 1], saturation: ["saturation", 0.01], sensitivity: ["sensitivity", 0.01] };
        for (const k in nums) {
          const val = get(k);
          if (val === undefined || !Number.isFinite(+val)) continue;
          params[nums[k][0]] = clampParam(nums[k][0], +val * nums[k][1]);
          if (k === "hue" || k === "saturation") bakeDirty = true;
          if (k === "volume") applyVolume();
        }
        const ql = get("quality");
        if (typeof ql === "string" && ["high", "medium", "low"].indexOf(ql) >= 0) params.quality = ql;
        const th = get("theme"); if (typeof th === "string" && THEMES[th]) { params.theme = th; applyThemeToCSS(); }
        const lp = get("loop"); if (lp !== undefined && Number.isFinite(+lp)) params.loop = +lp;
        const src = get("audiosource");
        if (typeof src === "string") params.audioSource = src;
        const autoplay = get("autoplay");
        const customImg = get("customimage");
        if (typeof customImg === "string" && customImg) setBackgroundImageSrc(customImg);
        const customAudio = get("customaudio");
        if (typeof customAudio === "string" && customAudio) { bgm.src = customAudio; params.audioSource = "file"; }
        syncUI();
        if (autoplay === true && params.audioSource !== "idle" && params.audioSource !== "demo") playBgm();
        if (autoplay === true && params.audioSource === "demo") { startDemoSynth(); params.playing = true; syncUI(); }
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
        // system silent -> fall back to idle breath so the desktop keeps living
        externalAudioData = peak < 0.02 ? null : weAudioToBins(audioArray);
      });
    }
  }

  /* ================= WE canvas control panel =================
     Wallpaper Engine's embedded CEF crashes when a second composited DOM layer
     (scrollable panel / overlays) paints over the live canvas. In WE every control
     is therefore drawn into the SAME canvas as the wallpaper: one raster surface,
     pointer hit-testing, canvas scrollbar. Browser keeps the DOM dock.
     Layout is computed in CSS pixels and mapped into canvas pixels (PUI.cs), so the
     deck always fits the real viewport even when the render budget downscales it. */
  let panelVisible = false, panelScroll = 0, panelHover = null, panelDrag = null;
  let canvasToast = null, creditsOpen = false, suppressPanel = false;
  let lastPanelAction = null;
  let creditsJustOpened = false;
  const PUI = { x: 0, w: 0, us: 1, u: 1, cs: 1, items: [], contentH: 0, rect: null };
  const pct = (v) => Math.round(v * 100) + "%";

  function panelMetrics() {
    PUI.rect = canvas.getBoundingClientRect();
    PUI.cs = H / Math.max(1, PUI.rect.height);
    PUI.us = Math.max(0.9, Math.min(1.6, Math.min(PUI.rect.width / 2560, PUI.rect.height / 1440)));
    PUI.u = PUI.us * PUI.cs;
    const wCss = Math.max(300, Math.min(380, PUI.rect.width * 0.15));
    PUI.w = Math.round(wCss * PUI.cs);
    PUI.x = W - PUI.w;
  }
  function panelItems() {
    const it = [];
    const g = (label) => it.push({ t: "g", label, h: 36 });
    const sl = (key, label, min, max, step, fmt) => it.push({ t: "sl", key, label, min, max, step, fmt, h: 56 });
    const tg = (key, label) => it.push({ t: "tg", key, label, h: 34 });
    const se = (key, label, options) => it.push({ t: "se", key, label, options, h: 50 });
    const bt = (label, action, primary) => it.push({ t: "bt", label, action, primary, h: 44 });
    g("AUDIO · 音频");
    se("audioSource", "音频源", [["demo", "音乐盒演示"], ["bgm", "内置BGM·若存在"], ["file", "自定义文件"], ["idle", "静音呼吸"]]);
    bt(params.playing ? "⏸ 暂停" : "▶ 播放", "play", true);
    sl("volume", "音量", 0, 1, 0.01, pct);
    sl("sensitivity", "响应灵敏度", 0.25, 3, 0.05, (v) => "×" + v.toFixed(2));
    tg("agc", "自动增益 AGC");
    g("MOTION · 律动");
    sl("intensity", "律动强度", 0, 2, 0.01, pct);
    sl("parallax", "鼠标视差", 0, 2, 0.01, pct);
    sl("breath", "呼吸缩放", 0, 2, 0.01, pct);
    se("loop", "循环周期", [[7.5, "7.5 秒 · 轻快"], [15, "15 秒 · 标准"], [30, "30 秒 · 舒缓"]]);
    g("ATMOSPHERE · 氛围");
    sl("stardust", "星尘数量", 0, 220, 1, (v) => String(Math.round(v)));
    sl("bubbles", "玻璃气泡", 0, 40, 1, (v) => String(Math.round(v)));
    sl("glow", "光晕 / 辉光", 0, 2, 0.01, pct);
    tg("grain", "胶片颗粒");
    g("COLOR · 色彩");
    se("theme", "主题配色", Object.keys(THEMES).map((k) => [k, THEMES[k].label]));
    sl("hue", "底图色相", -180, 180, 1, (v) => Math.round(v) + "°");
    sl("saturation", "底图饱和", 0, 2, 0.01, pct);
    g("LAYERS · 图层");
    tg("hud", "构成主义 HUD");
    tg("grid", "蓝图网格");
    tg("astrolabe", "机械星环");
    tg("notes", "漂浮音符");
    g("PERFORMANCE · 性能");
    se("quality", "渲染质量", [["high", "高 · 全辉光"], ["medium", "中 · 辉光70%"], ["low", "低 · 兼容"]]);
    g("ACTIONS");
    it.push({ t: "row3", h: 44, buttons: [["🎲 随机", "random"], ["↺ 重置", "reset"], ["⬇ 导出", "export"]] });
    bt("隐藏面板 [H]", "hide");
    bt("✦ 素材来源 / Credits", "credits");
    return it;
  }
  function panelLayout() {
    panelMetrics();
    const u = PUI.u;
    let y = 74 * u - panelScroll;
    const items = panelItems();
    for (const it of items) { it.y = y; it.hc = it.h * u; y += it.hc; }
    PUI.items = items;
    PUI.contentH = y + panelScroll + 26 * u;
    const maxScroll = Math.max(0, PUI.contentH - H);
    panelScroll = Math.max(0, Math.min(maxScroll, panelScroll));
    return items;
  }
  function panelFont(px, weight, mono) {
    return `${weight || 700} ${Math.max(8, Math.round(px * PUI.u))}px ${mono ? '"JetBrains Mono", Consolas, monospace' : 'Quicksand, Nunito, "Microsoft YaHei", sans-serif'}`;
  }
  function drawPanelItem(it, T, hoverFlag, hoverZone, itemIndex) {
    const u = PUI.u, x = PUI.x, w = PUI.w, pad = 16 * u;
    const iw = w - pad * 2;
    const y = it.y, h = it.hc;
    if (it.t !== "g" && hoverFlag) {
      ctx.fillStyle = "rgba(140,232,255,0.07)";
      ctx.fillRect(x + 4, y, w - 8, h);
    }
    ctx.textBaseline = "middle";
    if (it.t === "g") {
      ctx.font = panelFont(10, 700, true);
      ctx.fillStyle = T.cyn;
      ctx.textAlign = "left";
      ctx.fillText(it.label, x + pad, y + h * 0.62);
      ctx.fillStyle = "#3a2c6e";
      const tw = ctx.measureText(it.label).width;
      ctx.fillRect(x + pad + tw + 10 * u, y + h * 0.62, Math.max(0, iw - tw - 10 * u), 1);
      return;
    }
    if (it.t === "sl") {
      ctx.font = panelFont(12.5, 700);
      ctx.fillStyle = "#b9a8e0";
      ctx.textAlign = "left";
      ctx.fillText(it.label, x + pad, y + 14 * u);
      ctx.font = panelFont(11, 700, true);
      ctx.fillStyle = T.cyn;
      ctx.textAlign = "right";
      ctx.fillText(it.fmt(params[it.key]), x + w - pad, y + 14 * u);
      const ty = y + 34 * u, th = 5 * u;
      ctx.fillStyle = "#3a2c6e";
      ctx.fillRect(x + pad, ty, iw, th);
      const f = (params[it.key] - it.min) / (it.max - it.min);
      ctx.fillStyle = T.mag;
      ctx.fillRect(x + pad, ty, iw * f, th);
      const tx = x + pad + iw * f;
      ctx.beginPath();
      ctx.arc(tx, ty + th / 2, (panelDrag && panelDrag.index === itemIndex ? 9 : 7) * u, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 2 * u;
      ctx.strokeStyle = T.cyn;
      ctx.stroke();
      return;
    }
    if (it.t === "tg") {
      ctx.font = panelFont(12.5, 700);
      ctx.fillStyle = "#b9a8e0";
      ctx.textAlign = "left";
      ctx.fillText(it.label, x + pad, y + h / 2);
      const tw = 36 * u, th = 19 * u, tx = x + w - pad - tw, ty = y + (h - th) / 2;
      const on = !!params[it.key];
      ctx.fillStyle = on ? T.cyn : "#3a2c6e";
      ctx.beginPath(); ctx.roundRect(tx, ty, tw, th, th / 2); ctx.fill();
      ctx.beginPath();
      ctx.arc(on ? tx + tw - th / 2 : tx + th / 2, ty + th / 2, th / 2 - 3 * u, 0, Math.PI * 2);
      ctx.fillStyle = on ? "#160e33" : "#8d7cb8";
      ctx.fill();
      return;
    }
    if (it.t === "se") {
      ctx.font = panelFont(12.5, 700);
      ctx.fillStyle = "#b9a8e0";
      ctx.textAlign = "left";
      ctx.fillText(it.label, x + pad, y + 13 * u);
      const by = y + 22 * u, bh = 24 * u;
      ctx.fillStyle = hoverFlag ? "#33265c" : "#241a4d";
      ctx.beginPath(); ctx.roundRect(x + pad, by, iw, bh, 7 * u); ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#3a2c6e";
      ctx.stroke();
      const cur = it.options.find((o) => String(o[0]) === String(params[it.key]));
      ctx.font = panelFont(12, 700);
      ctx.fillStyle = "#f4eeff";
      ctx.textAlign = "left";
      ctx.fillText(cur ? cur[1] : String(params[it.key]), x + pad + 26 * u, by + bh / 2);
      ctx.fillStyle = T.cyn;
      ctx.textAlign = "center";
      ctx.fillText("◂", x + pad + 12 * u, by + bh / 2);
      ctx.fillText("▸", x + w - pad - 12 * u, by + bh / 2);
      return;
    }
    if (it.t === "bt") {
      const by = y + 4 * u, bh = h - 8 * u;
      ctx.fillStyle = it.primary ? "#5b3f8f" : (hoverFlag ? "#33265c" : "#241a4d");
      ctx.beginPath(); ctx.roundRect(x + pad, by, iw, bh, 9 * u); ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = it.primary ? T.ind : "#3a2c6e";
      ctx.stroke();
      ctx.font = panelFont(12.5, 700);
      ctx.fillStyle = "#f4eeff";
      ctx.textAlign = "center";
      ctx.fillText(it.label, x + w / 2, by + bh / 2);
      return;
    }
    if (it.t === "row3") {
      const by = y + 4 * u, bh = h - 8 * u, gap = 8 * u;
      const bw = (iw - gap * 2) / 3;
      it.buttons.forEach(([label, action], i) => {
        const bx = x + pad + i * (bw + gap);
        const hv = hoverFlag && hoverZone === i;
        ctx.fillStyle = hv ? "#33265c" : "#241a4d";
        ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 9 * u); ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = "#3a2c6e"; ctx.stroke();
        ctx.font = panelFont(12, 700);
        ctx.fillStyle = "#f4eeff";
        ctx.textAlign = "center";
        ctx.fillText(label, bx + bw / 2, by + bh / 2);
      });
    }
  }
  function drawPanel(T) {
    const items = panelLayout();
    const u = PUI.u, x = PUI.x, w = PUI.w, pad = 16 * u;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, 0, w, H); ctx.clip();
    ctx.fillStyle = "#171034";
    ctx.fillRect(x, 0, w, H);
    ctx.fillStyle = T.cyn;
    ctx.fillRect(x, 0, Math.max(1, 2 * u), H);
    drawFourPointStar(ctx, x + pad + 10 * u, 30 * u, 11 * u, 3 * u, performance.now() / 900, T.mag, 1);
    ctx.font = panelFont(17, 900);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("GEMINI // NEKO", x + pad + 28 * u, 26 * u);
    ctx.font = panelFont(9.5, 700, true);
    ctx.fillStyle = "#8d7cb8";
    ctx.fillText("UNIT 04 · CANVAS CONTROL DECK", x + pad + 28 * u, 44 * u);
    ctx.fillStyle = "#3a2c6e";
    ctx.fillRect(x + pad, 60 * u, w - pad * 2, 1);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, 64 * u, w, H - 64 * u); ctx.clip();
    items.forEach((it, i) => {
      if (it.y + it.hc < 64 * u || it.y > H) return;
      drawPanelItem(it, T, !!panelHover && panelHover.index === i, panelHover && panelHover.zone, i);
    });
    ctx.restore();
    ctx.font = panelFont(10, 700, true);
    ctx.fillStyle = "#8d7cb8";
    ctx.textAlign = "left";
    ctx.fillText("H 面板 · SPACE 播放 · C 来源", x + pad, H - 14 * u);
    const maxScroll = Math.max(0, PUI.contentH - H);
    if (maxScroll > 0) {
      const trackH = H - 20 * u;
      const thumbH = Math.max(36 * u, trackH * (H / PUI.contentH));
      const ty = 10 * u + (trackH - thumbH) * (panelScroll / maxScroll);
      ctx.fillStyle = "#241a4d";
      ctx.fillRect(x + w - 8 * u, 10 * u, 6 * u, trackH);
      ctx.fillStyle = panelDrag && panelDrag.scroll ? T.mag : T.ind;
      ctx.beginPath(); ctx.roundRect(x + w - 8 * u, ty, 6 * u, thumbH, 3 * u); ctx.fill();
    }
    ctx.restore();
  }
  function panelHit(mx, my) {
    if (mx < PUI.x) return null;
    const u = PUI.u, x = PUI.x, w = PUI.w, pad = 16 * u;
    const maxScroll = Math.max(0, PUI.contentH - H);
    if (maxScroll > 0 && mx > x + w - 12 * u) return { scroll: true };
    for (let i = 0; i < PUI.items.length; i++) {
      const it = PUI.items[i];
      if (my < it.y || my > it.y + it.hc) continue;
      if (it.t === "sl") return { index: i, zone: "track" };
      if (it.t === "tg") return { index: i, zone: "sw" };
      if (it.t === "bt") return { index: i, zone: "btn" };
      if (it.t === "se") {
        if (mx < x + pad + 22 * u) return { index: i, zone: "prev" };
        return { index: i, zone: "next" };
      }
      if (it.t === "row3") {
        const iw = w - pad * 2, gap = 8 * u, bw = (iw - gap * 2) / 3;
        const z = Math.floor((mx - x - pad) / (bw + gap));
        if (z >= 0 && z < 3) return { index: i, zone: z };
      }
      return null;
    }
    return null;
  }
  function sliderSet(it, mx) {
    const u = PUI.u, pad = 16 * u;
    const iw = PUI.w - pad * 2;
    let f = (mx - PUI.x - pad) / iw;
    f = Math.max(0, Math.min(1, f));
    let v = it.min + f * (it.max - it.min);
    v = Math.round(v / it.step) * it.step;
    setParam(it.key, +v.toFixed(4));
  }
  function cycleOption(it, dir) {
    const idx = it.options.findIndex((o) => String(o[0]) === String(params[it.key]));
    const n = it.options.length;
    const next = it.options[(idx + dir + n) % n];
    setParam(it.key, next[0]);
  }
  function panelAction(action) {
    lastPanelAction = action;
    if (action === "play") togglePlay();
    else if (action === "random") randomize();
    else if (action === "reset") resetParams();
    else if (action === "export") exportPNG();
    else if (action === "hide") setDockVisible(false);
    else if (action === "credits") { creditsJustOpened = true; setCreditsVisible(true); }
  }
  function toCanvasXY(e) {
    const r = PUI.rect || canvas.getBoundingClientRect();
    return [ (e.clientX - r.left) * (W / Math.max(1, r.width)), (e.clientY - r.top) * (H / Math.max(1, r.height)) ];
  }
  function installCanvasUI() {
    canvas.addEventListener("pointerdown", (e) => {
      if (!FILL || !panelVisible || creditsOpen) return;
      const [mx, my] = toCanvasXY(e);
      const hit = panelHit(mx, my);
      if (!hit) return;
      e.preventDefault();
      if (hit.scroll) { panelDrag = { scroll: true, startY: my, startScroll: panelScroll }; return; }
      const it = PUI.items[hit.index];
      if (it.t === "sl") { panelDrag = { index: hit.index }; sliderSet(it, mx); }
      else if (it.t === "tg") setParam(it.key, !params[it.key]);
      else if (it.t === "se") cycleOption(it, hit.zone === "prev" ? -1 : 1);
      else if (it.t === "bt") panelAction(it.action);
      else if (it.t === "row3") panelAction(it.buttons[hit.zone][1]);
    });
    window.addEventListener("pointermove", (e) => {
      if (!FILL || !panelVisible) return;
      const [mx, my] = toCanvasXY(e);
      if (panelDrag) {
        if (panelDrag.scroll) {
          const maxScroll = Math.max(0, PUI.contentH - H);
          const trackH = H - 20 * PUI.u;
          const thumbH = Math.max(36 * PUI.u, trackH * (H / PUI.contentH));
          panelScroll = panelDrag.startScroll + (my - panelDrag.startY) * (maxScroll / Math.max(1, trackH - thumbH));
          panelScroll = Math.max(0, Math.min(maxScroll, panelScroll));
        } else if (panelDrag.index !== undefined) sliderSet(PUI.items[panelDrag.index], mx);
        return;
      }
      panelHover = creditsOpen ? null : panelHit(mx, my);
      canvas.style.cursor = panelHover ? (panelHover.scroll ? "ns-resize" : panelHover.zone === "track" ? "ew-resize" : "pointer") : "default";
    });
    window.addEventListener("pointerup", () => { panelDrag = null; });
    canvas.addEventListener("wheel", (e) => {
      if (!FILL || !panelVisible) return;
      const [mx] = toCanvasXY(e);
      if (mx < PUI.x) return;
      e.preventDefault();
      const maxScroll = Math.max(0, PUI.contentH - H);
      panelScroll = Math.max(0, Math.min(maxScroll, panelScroll + e.deltaY * PUI.cs));
    }, { passive: false });
    canvas.addEventListener("pointerleave", () => { panelHover = null; panelDrag = null; canvas.style.cursor = "default"; });
    canvas.addEventListener("pointerdown", (e) => {
      if (!FILL || !creditsOpen) return;
      if (creditsJustOpened) { creditsJustOpened = false; return; }
      const [mx, my] = toCanvasXY(e);
      const u = PUI.u;
      const cw = Math.min(760 * u, W - 80), ch = Math.min(560 * u, H - 80);
      const cx = (W - cw) / 2, cy = (H - ch) / 2;
      const closeY = cy + ch - 46 * u;
      if (mx < cx || mx > cx + cw || my < cy || my > cy + ch || (my > closeY && my < closeY + 34 * u)) creditsOpen = false;
    });
  }
  function drawCredits(T) {
    const u = PUI.u;
    const cw = Math.min(760 * u, W - 80), ch = Math.min(560 * u, H - 80);
    const cx = (W - cw) / 2, cy = (H - ch) / 2;
    ctx.save();
    ctx.fillStyle = "rgba(9,5,24,0.9)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#171034";
    ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 18 * u); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = "#3a2c6e"; ctx.stroke();
    ctx.textBaseline = "middle";
    drawFourPointStar(ctx, cx + 34 * u, cy + 40 * u, 13 * u, 4 * u, performance.now() / 900, T.mag, 1);
    ctx.font = `900 ${Math.round(26 * u)}px Nunito, Quicksand, sans-serif`;
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "left";
    ctx.fillText("GEMINI // NEKO", cx + 58 * u, cy + 40 * u);
    ctx.font = `700 ${Math.max(8, Math.round(10 * u))}px "JetBrains Mono", monospace`;
    ctx.fillStyle = T.cyn;
    ctx.fillText("PROJECT ARGON STYLE · FAN-MADE · NON-COMMERCIAL", cx + 58 * u, cy + 64 * u);
    ctx.fillStyle = "#3a2c6e"; ctx.fillRect(cx + 28 * u, cy + 84 * u, cw - 56 * u, 1);
    const rows = [
      ["网页 / 代码", "网页端 Gemini（hydrogen）生成原始 HTML，本仓库重构为 WE 工程"],
      ["背景图像", "GPT 绘制的梦幻星空猫耳少女宽幅底图 2752×1536"],
      ["角色立绘", "哔哩哔哩 @zipzipipipe · 底图据其二次创作"],
      ["音乐", "Yunomi — 恋の星占い、海をさして · 仅宣传视频使用，壁纸不附带"],
      ["风格参考", "B站 高锰酸猫 ·【PROJECT ARGON】GEMINI 动态壁纸 BV1NhkzzCECh"],
      ["字体", "Nunito / Quicksand / JetBrains Mono · SIL OFL"]
    ];
    rows.forEach(([k, v], i) => {
      const y = cy + 116 * u + i * 40 * u;
      ctx.font = `700 ${Math.round(13 * u)}px Quicksand, Nunito, "Microsoft YaHei", sans-serif`;
      ctx.fillStyle = T.cyn; ctx.textAlign = "left";
      ctx.fillText(k, cx + 32 * u, y);
      ctx.fillStyle = "#e6ddf7";
      ctx.fillText(v, cx + 150 * u, y);
    });
    const by = cy + ch - 92 * u;
    ctx.fillStyle = "#2b1a44";
    ctx.beginPath(); ctx.roundRect(cx + 28 * u, by, cw - 56 * u, 34 * u, 8 * u); ctx.fill();
    ctx.font = `700 ${Math.round(12.5 * u)}px Quicksand, Nunito, "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = "#ffd9ee"; ctx.textAlign = "center";
    ctx.fillText("爱好者二次创作 · 仅供个人学习与桌面美化 · 禁止商用 · 素材版权归原作者所有", cx + cw / 2, by + 17 * u);
    const closeY = cy + ch - 46 * u;
    ctx.fillStyle = "#5b3f8f";
    ctx.beginPath(); ctx.roundRect(cx + 28 * u, closeY, cw - 56 * u, 30 * u, 8 * u); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText("关闭（点击卡片外亦可）", cx + cw / 2, closeY + 15 * u);
    ctx.restore();
  }
  function drawWEOverlays(T) {
    panelMetrics();
    if (panelVisible && !suppressPanel) drawPanel(T);
    if (creditsOpen) drawCredits(T);
    if (canvasToast && performance.now() < canvasToast.until) {
      const u = PUI.u;
      ctx.save();
      ctx.font = `700 ${Math.round(13 * u)}px Quicksand, Nunito, "Microsoft YaHei", sans-serif`;
      const tw = ctx.measureText(canvasToast.msg).width + 40 * u;
      const tx = (W - tw) / 2, ty = H - 56 * u;
      ctx.fillStyle = "#241a4d";
      ctx.beginPath(); ctx.roundRect(tx, ty, tw, 34 * u, 17 * u); ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = T.ind; ctx.stroke();
      ctx.fillStyle = "#fff6ff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(canvasToast.msg, W / 2, ty + 17 * u);
      ctx.restore();
    } else canvasToast = null;
    if (dragDepth > 0) {
      const u = PUI.u;
      ctx.save();
      ctx.fillStyle = "rgba(22,12,46,0.86)";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#ffd9f7"; ctx.lineWidth = 2; ctx.setLineDash([12, 8]);
      const cw = Math.min(680 * u, W - 100), ch = 120 * u;
      ctx.strokeRect((W - cw) / 2, (H - ch) / 2, cw, ch);
      ctx.setLineDash([]);
      ctx.font = `700 ${Math.round(20 * u)}px Quicksand, Nunito, "Microsoft YaHei", sans-serif`;
      ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("✦ 松开即可加载音频或壁纸底图 ✦", W / 2, H / 2);
      ctx.restore();
    }
  }
  /* ---------- public API ---------- */
  window.Neko = {
    params, THEMES, DEFAULTS, canvas, ctx, audioState,
    setParam, setParams(obj) { for (const k in obj) setParam(k, obj[k]); },
    setTime(seconds) {
      if (typeof seconds === "number" && Number.isFinite(seconds)) {
        manualTimeSeconds = seconds;
        renderFrame(seconds, 1 / 60);
      } else {
        manualTimeSeconds = null;
        startTs = performance.now();
        lastTs = startTs;
      }
    },
    step(t, dt) { manualTimeSeconds = t; renderFrame(t, dt); },
    setAudioData(arr) { externalAudioData = arr && arr.length ? arr : null; },
    setDockVisible, setCreditsVisible, showToast,
    exportPNG, randomize, reset: resetParams,
    play: playBgm, pause: pauseAll, togglePlay,
    setBackgroundImageSrc, loadLocalAudioFile,
    get isWE() { return IS_WE; },
    get panelVisible() { return panelVisible; },
    get creditsOpen() { return creditsOpen; },
    __panelHit(mx, my) { const h = panelHit(mx, my); return h ? { index: h.index, zone: h.zone, scroll: !!h.scroll, t: h.index !== undefined ? PUI.items[h.index].t : null } : null; },
    get lastPanelAction() { return lastPanelAction; },
    __panelLayout() {
      const items = panelLayout();
      return { x: PUI.x, w: PUI.w, us: PUI.us, u: PUI.u, cs: PUI.cs, contentH: PUI.contentH,
        items: items.map((it) => ({ t: it.t, key: it.key, label: it.label, y: it.y, h: it.hc, buttons: it.buttons || null })) };
    },
    get panelScroll() { return panelScroll; },
    get size() { return { w: W, h: H }; },
    updateStageScale
  };
  window.WallpaperAPI = {
    setTime: (s) => window.Neko.setTime(s),
    setAudioData: (a) => window.Neko.setAudioData(a),
    toggleUI: (v) => setDockVisible(v)
  };

  /* ---------- boot ---------- */
  function boot() {
    updateStageScale();
    applyThemeToCSS();
    bindUI();
    syncUI();
    applyVolume();
    if (IS_WE) {
      document.body.classList.add("we-mode");
      installWEBridge();
      installCanvasUI();
      setDockVisible(false);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { bakeDirty = true; });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();