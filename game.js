(() => {
  // ---------- Constants ----------
  const C = 60, COLS = 16, ROWS = 10, W = C * COLS, H = C * ROWS;
  const STAGES = 5, PER_STAGE = 5, TOTAL_WAVES = STAGES * PER_STAGE, TURNS = [2, 4, 6, 8, 10];
  const P = {
    tissue: '#2a1c20', tissueDot: '#33232a', wall: '#4e1d23', lumen: '#b8434a', lumenEdge: '#8f3037',
    grid: 'rgba(243,233,229,0.07)', ok: 'rgba(124,198,164,0.35)', no: 'rgba(226,96,79,0.35)',
    fg: '#f3e9e5', ink: '#1d1517', good: '#7cc6a4', warn: '#e9c46a', bad: '#e2604f'
  };

  const TOWERS = {
    diet: { name: 'Healthy diet', cost: 70, range: 2.6, dmg: 36, rate: 0.7, color: '#8fd16a', role: 'Fast, single target',
      fact: 'A balanced diet with less salt and sugar eases the load on blood pressure, blood sugar and the kidneys.' },
    flush: { name: 'Hydration', cost: 130, range: 4.5, dmg: 60, rate: 2.4, splash: 1.1, color: '#6fb6e8', role: 'Mortar · splash damage',
      fact: 'Drinking water protects against dehydration, a common cause of sudden kidney injury. Works like a mortar: it lobs water that splashes every enemy near where it lands.' },
    reg: { name: 'BP control', cost: 90, range: 3.0, dmg: 15, rate: 0.7, slow: 0.5, slowDur: 2.5, color: '#c79be6', role: 'Slows what it hits',
      fact: 'Keeping blood pressure in range protects the kidney’s small arteries. Regular measurement catches a rise early.' }
  };
  Object.assign(TOWERS, {
    ex: { name: 'Exercise', cost: 130, range: 3.0, dmg: 9, rate: 0.1, color: '#ff9f43', role: 'Rapid fire', premium: true, unlock: 2,
      fact: 'Regular activity, at least 150 minutes of moderate exercise a week, helps lower blood pressure, blood sugar and weight.' },
    quit: { name: 'Quit smoking', cost: 130, range: 3.0, dmg: 28, rate: 0.8, color: '#e85d75', role: 'Clears smoke · destroys Smoking', premium: true, unlock: 3,
      fact: 'Stopping smoking protects blood vessels and slows kidney decline. This tower clears smoke clouds in its range and destroys a Smoking enemy with a single hit.' },
    screen: { name: 'Health screening', cost: 130, range: 3.5, dmg: 0, rate: 0, mark: 0.35, color: '#4fd1c5', role: 'Reveals · +35% damage taken', premium: true, unlock: 3, support: true,
      fact: 'A blood test (eGFR) and a urine test (ACR) together catch kidney damage that causes no symptoms. Enemies in range are revealed through smoke and take extra damage.' },
    med: { name: 'Prescribed Medication', cost: 320, range: 5.5, dmg: 360, rate: 3.0, color: '#f7d774', role: 'Sniper · ignores armour', premium: true, unlock: 4,
      fact: 'Prescribed treatment for blood pressure, diabetes and kidney disease lowers the risk of kidney failure and heart disease. Always taken under a doctor’s care.' }
  });
  const ORDER = ['diet', 'flush', 'reg', 'ex', 'quit', 'screen', 'med'];
  const unlocked = k => (TOWERS[k].unlock || 1) <= S.stage;

  const ENEMIES = {
    salt: { name: 'Salt', short: 'Swarm', hp: 20, speed: 62, reward: 3, leak: 1, armor: 0, r: 9, pts: 1,
      fact: 'Too much sodium can raise blood pressure and increase the risk of kidney damage. Aim for less than 5 g of salt (2,000 mg sodium) daily, including hidden sodium in processed foods.' },
    sugar: { name: 'Sugar', short: 'Sturdier swarm', hp: 32, speed: 52, reward: 4, leak: 1, armor: 0, r: 10, pts: 1,
      fact: 'Persistently high blood sugar, especially in uncontrolled diabetes, can damage the kidneys’ tiny filtering blood vessels. Cut back on sugary drinks and maintain healthy blood glucose levels.' },
    pain: { name: 'Painkiller', short: 'Fast', hp: 18, speed: 108, reward: 4, leak: 2, armor: 0, r: 9, pts: 2,
      fact: 'NSAIDs such as ibuprofen can reduce blood flow to the kidneys. Repeated or high-dose use increases kidney injury risk. Ask a healthcare professional before using them if you have CKD.' },
    hyp: { name: 'Hypertension', short: 'Boss · armoured', hp: 300, speed: 34, reward: 25, leak: 8, armor: 3, r: 17, pts: 3,
      fact: 'Persistent high blood pressure damages the kidneys’ small blood vessels and filtering structures. Kidney damage can then worsen blood pressure. Monitor your readings and follow prescribed treatment.' },
    dia: { name: 'Diabetes', short: 'Boss · heavily armoured', hp: 420, speed: 26, reward: 30, leak: 10, armor: 5, r: 19, pts: 3,
      fact: 'Diabetes is Singapore’s leading cause of kidney failure, accounting for approximately two in three new cases. Persistently high blood glucose damages the kidney filters over time. Regular blood and urine tests help detect damage early.' },
    dehyd: { name: 'Dehydration', short: 'Very fast · fragile', hp: 12, speed: 140, reward: 3, leak: 2, armor: 0, r: 9, pts: 1,
      fact: 'Severe dehydration reduces blood flow to the kidneys and may cause acute kidney injury. Replace lost fluids appropriately, especially during illness or hot weather. Follow prescribed fluid limits if you have kidney failure.' },
    smoke: { name: 'Smoking', short: 'Weakens towers · hides others', hp: 70, speed: 46, reward: 8, leak: 2, armor: 0, r: 12, pts: 2,
      fact: 'Smoking damages blood vessels, raises blood pressure and reduces kidney blood flow. It increases the risk of CKD and may accelerate kidney damage. Quitting smoking helps protect kidney and cardiovascular health.' },
    obese: { name: 'Obesity', short: 'Mini-boss · splits', hp: 180, speed: 30, reward: 14, leak: 5, armor: 2, r: 16, pts: 3,
      fact: 'Excess body fat increases the risk of diabetes, hypertension and kidney disease. It can also place extra strain on the kidneys. A healthy diet, physical activity and sustainable weight management help reduce the risk.' }
  };
  const ETYPES = ['salt', 'sugar', 'dehyd', 'pain', 'smoke', 'obese', 'hyp', 'dia'];
  const SMOKE_R = 1.5 * C, SMOKE_SLOW = 1.7, HYDRATION_BONUS = 3;

  // ---------- Sound ----------
  // Everything is synthesised with Web Audio. Music: a calm A-minor loop (Am–F–C–G) at 76 bpm over a soft
  // "lub-dub" heartbeat; a light hi-hat layer joins while a wave is running.
  const SFX = (() => {
    let ac = null, master, musicOut, musicBus, sfxBus, noiseBuf, timer = null, nextT = 0, stepN = 0;
    let musicOn = true, sfxOn = true, intensity = 0, playing = false;
    const last = {};
    try { const p = JSON.parse(localStorage.getItem('rtd-sound') || '{}'); if (p.m === false) musicOn = false; if (p.s === false) sfxOn = false; } catch (e) {}
    const save = () => { try { localStorage.setItem('rtd-sound', JSON.stringify({ m: musicOn, s: sfxOn })); } catch (e) {} };
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

    function init() {
      if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { ac = new AC(); } catch (e) { ac = null; return; }
      master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
      musicOut = ac.createGain(); musicOut.gain.value = musicOn ? 0.55 : 0; musicOut.connect(master);   // music volume
      musicBus = ac.createGain(); musicBus.connect(musicOut);   // the current track; swapped when the track changes
      sfxBus = ac.createGain(); sfxBus.gain.value = sfxOn ? 0.6 : 0; sfxBus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    function env(g, t, a, peak, dur) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    }
    function tone(type, f0, f1, dur, vol, t, dest, a = 0.005) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      env(g, t, a, vol, dur); o.connect(g); g.connect(dest || sfxBus);
      o.start(t); o.stop(t + a + dur + 0.05);
    }
    function noise(dur, vol, ftype, freq, t, dest, q = 1, a = 0.003) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseBuf; f.type = ftype; f.frequency.value = freq; f.Q.value = q;
      env(g, t, a, vol, dur); s.connect(f); f.connect(g); g.connect(dest || sfxBus);
      s.start(t, Math.random() * 0.5); s.stop(t + a + dur + 0.05);
    }
    // ---- music ----
    const BPM = 76, E = 60 / BPM / 2;
    // Boss loop: D minor at 100 bpm. Dm, Bb, Gm, then A major for tension; a driving bass,
    // a heartbeat on every half bar, a dark ostinato and an alarm figure in the last bar.
    const EB = 60 / 100 / 2, BPROG = [[50, 53, 57, 38], [46, 50, 53, 34], [43, 46, 50, 31], [45, 49, 52, 33]];
    let boss = 0, track = 'game';
    // Home menu theme: a gentle music-box tune in C major at 84 bpm (F, G, Em, Am / F, G, C, C)
    // over a warm pad, a soft harp and a quiet heartbeat. Hopeful where the game loop is watchful.
    const EM = 60 / 84 / 2;
    const MPROG = [[53, 57, 60, 41], [55, 59, 62, 43], [52, 55, 59, 40], [57, 60, 64, 45], [53, 57, 60, 41], [55, 59, 62, 43], [55, 60, 64, 48], [55, 60, 64, 48]];
    const MMEL = [[69, 0, 72, 0, 76, 0, 72, 0], [74, 0, 71, 0, 67, 0, 71, 74], [76, 0, 0, 71, 79, 0, 76, 0], [72, 0, 69, 0, 0, 0, 64, 67],
      [69, 0, 72, 0, 77, 0, 76, 72], [74, 0, 79, 0, 74, 0, 71, 0], [72, 0, 0, 67, 76, 0, 72, 0], [79, 0, 0, 0, 72, 0, 64, 67]];
    function bell(m, t, vol) {
      tone('sine', mtof(m), 0, 0.75, vol, t, musicBus, 0.004);
      tone('sine', mtof(m + 12), 0, 0.28, vol * 0.32, t, musicBus, 0.003);
      tone('triangle', mtof(m + 19), 0, 0.07, vol * 0.12, t, musicBus, 0.002);
    }
    function menuBeat(s, t) {
      const bar = Math.floor(s / 8) % 8, pos = s % 8, ch = MPROG[bar];
      if (pos === 0) { pad(ch.slice(0, 3), t, EM * 8); tone('sine', mtof(ch[3]), 0, EM * 6, 0.08, t, musicBus, 0.03); }
      if (pos === 4) tone('sine', mtof(ch[3] + 12), 0, EM * 3, 0.04, t, musicBus, 0.02);
      if (pos % 2 === 1) tone('triangle', mtof(ch[(pos >> 1) % 3] + 12), 0, EM * 0.8, 0.016, t, musicBus, 0.01);
      if (pos === 0 && bar % 2 === 0) { tone('sine', 62, 44, 0.16, 0.1, t, musicBus, 0.004); tone('sine', 58, 40, 0.13, 0.07, t + 0.2, musicBus, 0.004); }
      const m = MMEL[bar][pos]; if (m) bell(m, t, 0.05);
    }
    const PROG = [[57, 60, 64, 45], [53, 57, 60, 41], [55, 60, 64, 48], [55, 59, 62, 43]];
    const ARP = [0, 1, 2, 1, 0, 2, 1, 2];
    function pad(notes, t, dur) {
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100; f.connect(musicBus);
      for (const m of notes) for (const det of [-5, 5]) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = mtof(m); o.detune.value = det;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.03, t + 0.9);
        g.gain.setValueAtTime(0.03, t + dur - 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.4);
        o.connect(g); g.connect(f); o.start(t); o.stop(t + dur + 0.5);
      }
    }
    function beat(s, t) {
      const bar = Math.floor(s / 8) % 4, pos = s % 8, ch = PROG[bar];
      if (pos === 0) {
        pad(ch.slice(0, 3), t, E * 8);
        tone('sine', mtof(ch[3]), 0, E * 7, 0.09, t, musicBus, 0.04);
      }
      if (pos === 0 || (intensity && pos === 4)) {   // heartbeat: lub-dub
        tone('sine', 62, 44, 0.16, 0.22, t, musicBus, 0.004);
        tone('sine', 58, 40, 0.13, 0.15, t + 0.2, musicBus, 0.004);
      }
      const m = ch[ARP[pos]] + 12;
      tone('triangle', mtof(m), 0, E * 0.9, intensity ? 0.035 : 0.025, t, musicBus, 0.01);
      if (intensity && pos % 2 === 1) noise(0.04, 0.025, 'highpass', 7000, t, musicBus);
    }
    function bass(m, t, dur, vol) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = mtof(m); f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 4;
      env(g, t, 0.005, vol, dur); o.connect(f); f.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
    }
    function bossBeat(s, t) {
      const bar = Math.floor(s / 8) % 4, pos = s % 8, ch = BPROG[bar];
      if (pos === 0) pad(ch.slice(0, 3), t, EB * 8);
      bass(ch[3] + (pos % 2 ? 12 : 0), t, EB * 0.8, 0.075);
      if (pos === 0 || pos === 4) {   // a faster, heavier heartbeat
        tone('sine', 66, 42, 0.15, 0.3, t, musicBus, 0.003);
        tone('sine', 60, 38, 0.12, 0.2, t + 0.15, musicBus, 0.003);
      }
      const OST = [0, 2, 1, 2, 0, 2, 1, 2];
      tone('triangle', mtof(ch[OST[pos]] + 12), 0, EB * 0.85, 0.032, t, musicBus, 0.006);
      if (bar === 3 && pos % 2 === 0) tone('square', mtof(pos % 4 ? 81 : 85), 0, EB * 0.7, 0.012, t, musicBus, 0.01);
      if (bar === 3 && pos >= 6) tone('sine', 150 - (pos - 6) * 30, 60, 0.18, 0.16, t, musicBus, 0.003);   // tom fill
      noise(0.03, pos % 2 ? 0.03 : 0.018, 'highpass', 7500, t, musicBus);
    }
    function startMusic() {
      if (!ac || playing) return;
      playing = true; nextT = ac.currentTime + 0.1; stepN = 0;
      timer = setInterval(() => {
        if (!ac) return;
        while (nextT < ac.currentTime + 0.35) { const menu = track === 'menu'; (menu ? menuBeat : boss ? bossBeat : beat)(stepN, nextT); nextT += menu ? EM : boss ? EB : E; stepN++; }
      }, 90);
    }
    function stopMusic() { playing = false; if (timer) clearInterval(timer); timer = null; }
    // ---- effects ----
    const GAP = { bossSpawn: 0.3, kill: 0.05, shot_diet: 0.06, shot_flush: 0.08, shot_reg: 0.08, shot_ex: 0.07, shot_quit: 0.1, shot_med: 0.15, splash: 0.07, leak: 0.12, place: 0.05 };
    const FX = {
      shot_diet: t => { noise(0.035, 0.12, 'highpass', 2600, t); tone('square', 700, 380, 0.03, 0.025, t); },        // crunchy bite
      shot_flush: t => tone('sine', 620, 170, 0.2, 0.16, t, null, 0.01),                                                // water bloop
      splash: t => { noise(0.28, 0.14, 'bandpass', 900, t, null, 0.8, 0.01); tone('sine', 300, 110, 0.18, 0.06, t); },  // splash
      shot_reg: t => tone('sine', 988, 0, 0.07, 0.07, t, null, 0.004),                                                  // monitor beep
      shot_ex: t => noise(0.02, 0.06, 'highpass', 4200, t),                                                              // quick tick
      shot_quit: t => noise(0.12, 0.08, 'bandpass', 2800, t, null, 1.5, 0.01),                                           // hiss of a stubbed-out cigarette
      shot_med: t => { tone('sine', 240, 70, 0.22, 0.16, t, null, 0.003); noise(0.03, 0.1, 'highpass', 3000, t); },     // heavy thunk
      kill: t => { const n = [84, 86, 88, 91, 93][Math.floor(Math.random() * 5)]; tone('triangle', mtof(n), 0, 0.12, 0.05, t, null, 0.003); },
      killBig: t => { tone('triangle', mtof(76), 0, 0.25, 0.08, t); tone('triangle', mtof(83), 0, 0.35, 0.07, t + 0.09); tone('sine', 110, 70, 0.3, 0.12, t); },
      split: t => { tone('sine', 300, 600, 0.08, 0.1, t); noise(0.06, 0.06, 'bandpass', 1500, t); },
      // the kidney takes a hit: a soft thump with a small falling "oh". The mid tones carry on phone speakers.
      leak: t => { tone('sine', 90, 45, 0.3, 0.24, t, null, 0.004); tone('sine', 200, 96, 0.2, 0.15, t, null, 0.004);
        noise(0.09, 0.045, 'lowpass', 700, t); tone('triangle', mtof(64), mtof(61), 0.16, 0.05, t + 0.03, null, 0.012); },
      leakBig: t => { tone('sine', 80, 38, 0.5, 0.32, t, null, 0.004); tone('sine', 180, 80, 0.32, 0.18, t, null, 0.004);
        noise(0.16, 0.07, 'lowpass', 600, t); tone('triangle', mtof(62), mtof(57), 0.3, 0.07, t + 0.04, null, 0.015); },
      place: t => { tone('triangle', 520, 0, 0.06, 0.08, t); tone('triangle', 780, 0, 0.08, 0.06, t + 0.05); },
      upgrade: t => [60, 64, 67, 72].forEach((m, i) => tone('triangle', mtof(m + 12), 0, 0.1, 0.07, t + i * 0.05)),
      sell: t => { tone('triangle', 660, 0, 0.06, 0.07, t); tone('triangle', 440, 0, 0.09, 0.06, t + 0.06); },
      wave: t => { noise(0.6, 0.05, 'bandpass', 600, t, null, 0.6, 0.45); tone('sine', 220, 440, 0.6, 0.06, t, null, 0.3); },
      stage: t => [69, 72, 76, 81, 84].forEach((m, i) => tone('triangle', mtof(m), 0, 0.22, 0.08, t + i * 0.09)),
      win: t => [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone('triangle', mtof(m), 0, 0.3, 0.09, t + i * 0.1)),
      lose: t => [64, 60, 57, 52].forEach((m, i) => tone('sine', mtof(m), 0, 0.4, 0.1, t + i * 0.22)),
      boss: t => {   // two drum hits, then a low brass-like chord with a rising alarm
        for (const d of [0, 0.3]) { tone('sine', 72, 36, 0.5, 0.38, t + d, null, 0.003); noise(0.25, 0.12, 'lowpass', 320, t + d); }
        [38, 50, 53, 57].forEach(m => tone('sawtooth', mtof(m), 0, 1.0, 0.03, t + 0.6, null, 0.06));
        tone('square', mtof(74), mtof(81), 0.7, 0.025, t + 0.6, null, 0.05);
      },
      bossSpawn: t => { tone('sine', 95, 40, 0.45, 0.32, t, null, 0.003); noise(0.3, 0.1, 'bandpass', 480, t, null, 0.7); }
    };
    return {
      init, startMusic, stopMusic,
      play(name) {
        if (!ac || !sfxOn || !FX[name]) return;
        const t = ac.currentTime, g = GAP[name] || 0;
        if (last[name] && t - last[name] < g) return;
        last[name] = t; FX[name](t + 0.005);
      },
      setIntensity(v) { intensity = v ? 1 : 0; },
      // 'menu' plays the home theme, 'game' the in-game loops; each starts from the top of its loop.
      setTrack(v) {
        if (v === track) return; track = v; stepN = 0;
        if (!ac) return;
        // fade the old track out on its own bus so its long notes do not ring over the new tune
        const t = ac.currentTime, old = musicBus;
        old.gain.setTargetAtTime(0.0001, t, 0.09); setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 1500);
        musicBus = ac.createGain(); musicBus.connect(musicOut); nextT = t + 0.3;
      },
      // Boss music starts at the top of its own loop; calm music returns when the boss wave ends.
      setBoss(v) { const b = v ? 1 : 0; if (b === boss) return; boss = b; stepN = 0; },
      // Boss entrance: sting, music dips for the banner, then the boss loop.
      bossIntro() {
        boss = 1; stepN = 0;
        if (!ac) return;
        const t = ac.currentTime;
        if (musicOut && musicOn) { const g = musicOut.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.12, t, 0.08); g.setTargetAtTime(0.55, t + 1.9, 0.3); }
        this.play('boss');
      },
      duck(on) { if (musicOut && musicOn) { musicOut.gain.cancelScheduledValues(ac.currentTime); musicOut.gain.setTargetAtTime(on ? 0.12 : 0.55, ac.currentTime, 0.15); } },
      toggleMusic() { musicOn = !musicOn; save(); if (musicOut) musicOut.gain.setTargetAtTime(musicOn ? 0.55 : 0, ac.currentTime, 0.1); return musicOn; },
      toggleSfx() { sfxOn = !sfxOn; save(); if (sfxBus) sfxBus.gain.setTargetAtTime(sfxOn ? 0.6 : 0, ac.currentTime, 0.05); return sfxOn; },
      get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; }
    };
  })();

  // ---------- Mascots (2.0) ----------
  // The shared kidney-bean rig and the seven tower characters, kept in their own scope.
  const Mascot = (() => {
    const INK = '#4a171c', GOLD = '#f2c94c', PI2 = Math.PI * 2;
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let LEVEL = 1;
  // ---------- drawing helpers ----------
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  function bean(c, w, h, cy) {
    c.beginPath();
    c.moveTo(0, cy - h / 2);
    c.bezierCurveTo(w * 0.55, cy - h / 2, w * 0.6, cy + h / 2, 0, cy + h / 2);
    c.bezierCurveTo(-w * 0.5, cy + h / 2, -w * 0.56, cy + h * 0.14, -w * 0.3, cy + h * 0.06);
    c.bezierCurveTo(-w * 0.2, cy + h * 0.02, -w * 0.2, cy - h * 0.1, -w * 0.32, cy - h * 0.14);
    c.bezierCurveTo(-w * 0.6, cy - h * 0.26, -w * 0.5, cy - h / 2, 0, cy - h / 2);
    c.closePath();
  }
  function star(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath();
  }
  function hexPath(c, r, rot = 0) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = rot + i / 6 * PI2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }
  function hand(c, x, y, lw, color) {
    c.fillStyle = '#c94b4f'; c.strokeStyle = INK; c.lineWidth = lw;
    c.beginPath(); c.arc(x, y, 5.5, 0, PI2); c.fill(); c.stroke();
    if (LEVEL >= 2) { c.fillStyle = color; c.fillRect(x - 5, y + 3.5, 10, 3.2); }
  }
  function apple(c, x, y, r) {
    c.fillStyle = '#d94b3d'; c.strokeStyle = INK; c.lineWidth = 1.2;
    c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); c.stroke();
    c.fillStyle = '#5fae3e'; c.beginPath(); c.ellipse(x + r * 0.5, y - r * 0.95, r * 0.55, r * 0.28, -0.5, 0, PI2); c.fill();
  }
  // stroke the same path twice: dark outline, then colour
  function tube(c, path, outer, inner, color) { path(); c.strokeStyle = INK; c.lineWidth = outer; c.stroke(); path(); c.strokeStyle = color; c.lineWidth = inner; c.stroke(); }

  // ---------- shared rig ----------
  const newState = () => ({ fireT: -1, fired: false, celT: -1, pend: false, blink: 0, nextBlink: 1 + Math.random() * 3,
    aim: -0.1, look: { x: 1, y: 0 }, cd: 0.4 + Math.random() * 0.8, tank: 1, alt: 0, spray: 0, sprayT: 0, ph: Math.random() * 6, p: null });

  function pose(st, cfg, t) {
    const b = Math.sin(t * 2.4 + st.ph) * (reduce ? 0.5 : 1);
    let sx = 1 - 0.02 * b, sy = 1 + 0.028 * b, ox = 0, oy = 0, lean = 0;
    if (cfg.jog) oy -= Math.abs(Math.sin(t * 10 + st.ph)) * 3.5 * (reduce ? 0.3 : 1);
    const f = st.fireT, w = cfg.wind, q = cfg.squash;
    if (f >= 0) {
      if (f < w) { const k = f / w; sy -= q * k; sx += q * 0.8 * k; lean = -cfg.lean * k; }
      else { const r = f - w, d = Math.exp(-r * 8), wv = Math.cos(r * 28); sy += q * 0.8 * d * wv; sx -= q * 0.6 * d * wv; ox = -cfg.kick * Math.exp(-r * 12); lean = -cfg.lean * Math.exp(-r * 10); }
    }
    if (st.celT >= 0) {
      const c = st.celT;
      if (c < 0.45) { oy = -24 * Math.sin(Math.PI * c / 0.45); if (c < 0.07) { sy -= 0.08; sx += 0.06; } else { sy += 0.05; sx -= 0.04; } }
      else { const r = c - 0.45, d = Math.exp(-r * 9) * Math.cos(r * 30); sy -= 0.09 * d; sx += 0.07 * d; }
    }
    return { sx, sy, ox, oy, lean };
  }
  function toWorld(X, Y, S, p, ux, uy) {
    const x = ux * p.sx, y = uy * p.sy, cl = Math.cos(p.lean), sl = Math.sin(p.lean);
    return { x: X + (p.ox + x * cl - y * sl) * S, y: Y + (p.oy + x * sl + y * cl) * S };
  }
  function eyes(k) {
    const { c, st, lw, detail, cfg } = k, es = detail ? 1 : 1.3;
    const blink = st.blink > 0 ? Math.max(0.08, Math.abs(Math.cos(st.blink / 0.14 * Math.PI))) : 1;
    const happy = st.celT >= 0 && st.celT < 0.75;
    const squint = cfg.squint && st.fireT >= 0 && st.fireT < cfg.wind + 0.12;
    c.strokeStyle = INK;
    [6, 22].forEach((ex, i) => {
      const ey = -60;
      if (happy) { c.lineWidth = lw; c.beginPath(); c.arc(ex, ey + 3, 5 * es, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); return; }
      if (squint && i === 0) { c.lineWidth = lw; c.beginPath(); c.moveTo(ex - 5 * es, ey + 1); c.lineTo(ex + 5 * es, ey - 1); c.stroke(); return; }
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex, ey, 6.5 * es, 8.5 * es * blink, 0, 0, PI2); c.fill();
      c.lineWidth = lw * 0.7; c.stroke();
      if (blink > 0.3) {
        const px = ex + st.look.x * 2.6 * es, py = ey + st.look.y * 2.6 * es;
        c.fillStyle = '#1d1517'; c.beginPath(); c.arc(px, py, 3.6 * es, 0, PI2); c.fill();
        if (detail) { c.fillStyle = '#fff'; c.beginPath(); c.arc(px + 1.3, py - 1.6, 1.2, 0, PI2); c.fill(); }
      }
    });
  }
  function mouth(k) {
    const { c, st, lw, cfg } = k;
    c.lineWidth = lw * 0.8; c.strokeStyle = INK;
    const happy = st.celT >= 0 && st.celT < 0.75;
    const firing = st.fireT >= Math.min(0.04, cfg.wind * 0.5) && st.fireT < cfg.wind + 0.3;
    if (happy) { c.fillStyle = '#5a1a20'; c.beginPath(); c.moveTo(8, -47); c.quadraticCurveTo(15, -35, 22, -47); c.closePath(); c.fill(); c.stroke(); }
    else if (cfg.squint && st.fireT >= 0 && st.fireT < cfg.wind) { c.beginPath(); c.moveTo(11, -45); c.lineTo(20, -46); c.stroke(); }
    else if (firing) { c.fillStyle = '#5a1a20'; c.beginPath(); c.ellipse(15, -45, 3.2, 4, 0, 0, PI2); c.fill(); c.stroke(); }
    else { c.beginPath(); c.moveTo(10, -46); c.quadraticCurveTo(15, -42, 20, -46); c.stroke(); }
  }
  function drawRig(c, X, Y, S, st, cfg, t, detail) {
    const p = st.p || pose(st, cfg, t), lw = Math.max(3, 1.4 / S);
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.beginPath(); c.ellipse(X + (p.ox + 2) * S, Y + 1.5 * S, Math.max(6, 36 * (1 + p.oy / 90)) * S, 7 * S, 0, 0, PI2); c.fill();
    c.translate(X + p.ox * S, Y + p.oy * S); c.scale(S, S); c.rotate(p.lean); c.scale(p.sx, p.sy);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const k = { c, st, t, L: LEVEL, lw, detail, cfg };
    if (cfg.back) cfg.back(k);
    const j = cfg.jog ? Math.sin(t * 10 + st.ph) : 0;
    c.fillStyle = '#8e2c33';
    for (const [fx, lift] of [[-12, Math.max(0, j)], [12, Math.max(0, -j)]]) {
      c.beginPath(); c.ellipse(fx, -4 - lift * 5, 10, 5.5, 0, 0, PI2); c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
    }
    bean(c, 72, 88, -50);
    const gr = c.createLinearGradient(0, -94, 0, -6); gr.addColorStop(0, '#e2625b'); gr.addColorStop(1, '#a8343b');
    c.fillStyle = gr; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
    if (cfg.outfit) cfg.outfit(k);
    if (detail) { c.fillStyle = 'rgba(255,255,255,0.28)'; c.beginPath(); c.ellipse(14, -80, 9, 4.5, -0.35, 0, PI2); c.fill(); }
    if (cfg.head) cfg.head(k);
    eyes(k);
    if (cfg.face) cfg.face(k);
    if (detail) { c.fillStyle = 'rgba(255,140,150,0.55)'; for (const cx of [-1, 28]) { c.beginPath(); c.ellipse(cx, -47, 4, 2.5, 0, 0, PI2); c.fill(); } }
    mouth(k);
    if (LEVEL >= 3 && cfg.badge) { c.fillStyle = GOLD; star(c, cfg.badge[0], cfg.badge[1], 6); c.fill(); c.lineWidth = lw * 0.6; c.strokeStyle = INK; c.stroke(); }
    cfg.front(k);
    c.restore();
  }

  // ---------- the seven towers ----------
  const CFG = {
    diet: {
      name: 'Healthy diet', color: '#8fd16a', pivot: [24, -30], reach: 18, wind: 0.1, rate: 0.55, anim: 0.3,
      squash: 0.06, lean: 0.04, kick: 4, aimBias: 0, aimSpeed: 9, badge: [0, -94.5],
      dummies: { types: ['salt', 'sugar'], max: 2, gap: 1.3 },
      head({ c, lw, L }) {
        const puffs = [[-14, -105, 10], [0, -112, 12], [15, -105, 10]];
        c.fillStyle = '#fbf8f4'; c.strokeStyle = INK; c.lineWidth = lw;
        for (const [x, y, r] of puffs) { c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); c.stroke(); }
        for (const [x, y, r] of puffs) { c.beginPath(); c.arc(x, y, r - lw * 0.6, 0, PI2); c.fill(); }
        rr(c, -21, -101, 42, 13, 3); c.fill(); c.stroke();
        if (L >= 2) { c.fillStyle = '#4f9e3a'; c.beginPath(); c.ellipse(-12, -95, 6, 2.6, -0.4, 0, PI2); c.fill(); c.lineWidth = lw * 0.6; c.stroke(); }
      },
      outfit({ c, lw }) {
        c.fillStyle = '#6bbf4a'; c.strokeStyle = INK; c.lineWidth = lw * 0.8;
        c.beginPath(); c.moveTo(3, -37); c.lineTo(27, -37); c.lineTo(15, -26); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.arc(15, -37, 3.2, 0, PI2); c.fill(); c.stroke();
      },
      front({ c, st, lw, L, cfg }) {
        const f = st.fireT, w = cfg.wind;
        let pull = 0;
        if (f >= 0 && f < w) pull = 9 * f / w; else if (f >= w) pull = -6 * Math.exp(-(f - w) * 16) * Math.cos((f - w) * 40);
        const loaded = !(f >= w && f < w + 0.18);
        c.save(); c.translate(24, -30); c.rotate(st.aim);
        const fork = () => { c.beginPath(); c.moveTo(-3, 0); c.lineTo(10, 0); c.moveTo(10, 0); c.lineTo(18, -8); c.moveTo(10, 0); c.lineTo(18, 8); };
        tube(c, fork, lw + 3.5, lw + 0.5, L >= 3 ? GOLD : '#9a6a3e');
        c.strokeStyle = '#e8c9a0'; c.lineWidth = 2; c.beginPath(); c.moveTo(18, -8); c.lineTo(8 - pull, 0); c.lineTo(18, 8); c.stroke();
        if (loaded) apple(c, 8 - pull, 0, 3.6);
        hand(c, 0, 2, lw, cfg.color);
        c.restore();
      },
      shoot(card) { card.fireStraight('apple', 560, 1, { r: 4 }); }
    },

    hydration: {
      name: 'Hydration', color: '#6fb6e8', pivot: [26, -36], reach: 25, wind: 0.12, rate: 1.8, anim: 0.45,
      squash: 0.1, lean: 0.07, kick: 8, aimBias: -0.35, aimSpeed: 6, badge: [6, -80.5], tank: true,
      dummies: { types: ['salt'], max: 3, gap: 1.1 },
      back({ c, st, t, L, lw, detail }) {
        const tw = L >= 2 ? 30 : 26, th = L >= 2 ? 54 : 48, tx = -52, ty = -84;
        rr(c, tx, ty, tw, th, 8); c.fillStyle = 'rgba(190,225,248,0.32)'; c.fill();
        c.save(); rr(c, tx, ty, tw, th, 8); c.clip();
        const lvl = ty + th - th * st.tank, wv = Math.sin(t * 5) * (detail ? 2 : 1);
        c.fillStyle = '#4aa3e6';
        c.beginPath(); c.moveTo(tx, lvl + wv); c.quadraticCurveTo(tx + tw / 2, lvl - wv * 1.5, tx + tw, lvl - wv); c.lineTo(tx + tw, ty + th); c.lineTo(tx, ty + th); c.closePath(); c.fill();
        if (detail) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(tx + 4, ty + 7, 4, th - 14); }
        c.restore();
        c.strokeStyle = INK; c.lineWidth = lw; rr(c, tx, ty, tw, th, 8); c.stroke();
        c.fillStyle = L >= 3 ? GOLD : '#2f6fa8'; rr(c, tx + tw / 2 - 7, ty - 7, 14, 8, 3); c.fill(); c.stroke();
      },
      head({ c, t, lw, detail }) {
        c.save(); bean(c, 72, 88, -50); c.clip();
        c.fillStyle = '#3d8fd6'; c.fillRect(-40, -85, 80, 9);
        if (detail) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-40, -85, 80, 2); }
        c.restore();
        const fl = Math.sin(t * 7) * 3;
        c.fillStyle = '#3d8fd6'; c.strokeStyle = INK; c.lineWidth = lw * 0.8;
        c.beginPath(); c.moveTo(-25, -81); c.lineTo(-44, -90 + fl); c.lineTo(-39, -79 + fl * 0.5); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-25, -79); c.lineTo(-42, -72 - fl); c.lineTo(-35, -69 - fl * 0.5); c.closePath(); c.fill(); c.stroke();
      },
      face({ c, st, t, lw }) {
        if (st.tank >= 0.3) return;
        const sl = (t * 18) % 16;
        c.globalAlpha = 1 - sl / 16; c.fillStyle = '#9fd3f5'; c.strokeStyle = INK; c.lineWidth = lw * 0.6;
        c.beginPath(); c.moveTo(-10, -92 + sl); c.bezierCurveTo(-5, -86 + sl, -5, -81 + sl, -10, -81 + sl); c.bezierCurveTo(-15, -81 + sl, -15, -86 + sl, -10, -92 + sl); c.fill(); c.stroke();
        c.globalAlpha = 1;
      },
      front({ c, st, lw, L, detail, cfg }) {
        const ca = Math.cos(st.aim), sa = Math.sin(st.aim);
        const hose = () => { c.beginPath(); c.moveTo(-38, -34); c.quadraticCurveTo(-6, -6, 26 - ca * 2, -36 - sa * 2); };
        tube(c, hose, detail ? 7 : 8, detail ? 4 : 5, '#2f6fa8');
        c.save(); c.translate(26, -36); c.rotate(st.aim);
        const kick = st.fireT >= 0.12 ? -4 * Math.exp(-(st.fireT - 0.12) * 14) : 0;
        c.translate(kick, 0); c.lineWidth = lw; c.strokeStyle = INK;
        c.fillStyle = L >= 3 ? GOLD : '#9fb3c8'; rr(c, -4, -4.5, 26, 9, 3); c.fill(); c.stroke();
        c.fillStyle = L >= 3 ? '#e0a52a' : '#2f6fa8'; rr(c, 18, -6, 7, 12, 2); c.fill(); c.stroke();
        hand(c, 2, 3, lw, cfg.color);
        if (st.fireT >= 0.12 && st.fireT < 0.22) {
          const q = (st.fireT - 0.12) / 0.1; c.globalAlpha = 1 - q; c.fillStyle = '#bfe4fb';
          for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(28 + q * 10 + i * 4, (i - 1) * 4 * q, 4 - i, 0, PI2); c.fill(); }
          c.globalAlpha = 1;
        }
        c.restore();
      },
      shoot(card) {
        const m = card.muzzle(), tg = card.target, T = 0.7;
        const x1 = tg ? Math.max(card.escapeX + 10, tg.x - tg.spd * T) : 290, y1 = tg ? tg.y : card.laneY;
        card.proj.push({ kind: 'blob', x0: m.x, y0: m.y, x1, y1, t: 0, T, h: 40 + Math.abs(x1 - m.x) * 0.12, x: m.x, y: m.y, r: 7 });
        card.st.tank = Math.max(0, card.st.tank - 0.22);
      }
    },

    bp: {
      name: 'BP control', color: '#c79be6', pivot: [26, -36], reach: 25, wind: 0.2, rate: 1.25, anim: 0.5,
      squash: 0.08, lean: 0.05, kick: 5, aimBias: 0, aimSpeed: 7, badge: [-14, -83],
      dummies: { types: ['salt'], max: 2, gap: 1.5, hp: 4 },
      head({ c, lw, detail, t }) {
        c.save(); bean(c, 72, 88, -50); c.clip(); c.fillStyle = '#c79be6'; c.fillRect(-40, -87, 80, 6); c.restore();
        c.fillStyle = '#dfe6ee'; c.strokeStyle = INK; c.lineWidth = lw;
        c.beginPath(); c.arc(14, -84, 8.5, 0, PI2); c.fill(); c.stroke();
        c.fillStyle = '#9aa7b4'; c.beginPath(); c.arc(14, -84, 2.5, 0, PI2); c.fill();
        if (detail) { const g = (t * 0.5) % 1; if (g < 0.15) { const q = g / 0.15; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(9 + q * 8, -89); c.lineTo(11 + q * 8, -79); c.stroke(); } }
      },
      outfit({ c, st, t, lw, detail, cfg }) {
        const f = st.fireT, w = cfg.wind;
        const pr = f >= 0 && f < w ? 0.35 + 0.6 * f / w : f >= w ? 0.2 + 0.75 * Math.exp(-(f - w) * 5) : 0.25 + 0.05 * Math.sin(t * 3);
        c.fillStyle = '#fbf8f4'; c.strokeStyle = INK; c.lineWidth = lw * 0.8;
        c.beginPath(); c.arc(0, -25, 8.5, 0, PI2); c.fill(); c.stroke();
        if (detail) {
          c.lineWidth = 2; c.lineCap = 'butt';
          for (const [col, a, b] of [['#7cc6a4', 1, 1.4], ['#e9c46a', 1.4, 1.7], ['#e2604f', 1.7, 2]]) { c.strokeStyle = col; c.beginPath(); c.arc(0, -25, 6, Math.PI * a, Math.PI * b); c.stroke(); }
          c.lineCap = 'round';
        }
        const a = Math.PI + Math.PI * pr;
        c.strokeStyle = '#c0392b'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, -25); c.lineTo(Math.cos(a) * 6, -25 + Math.sin(a) * 6); c.stroke();
      },
      front({ c, st, lw, L, cfg }) {
        const f = st.fireT, w = cfg.wind;
        const sq = f >= 0 && f < w ? f / w : f >= w ? Math.exp(-(f - w) * 10) : 0;
        c.save(); c.translate(26, -36); c.rotate(st.aim);
        tube(c, () => { c.beginPath(); c.moveTo(-2, 9); c.quadraticCurveTo(4, 9, 8, 2); }, 5, 2.5, '#6b4a8a');
        c.fillStyle = '#c79be6'; c.strokeStyle = INK; c.lineWidth = lw;
        c.beginPath(); c.moveTo(6, -4); c.lineTo(24, -11); c.lineTo(24, 11); c.lineTo(6, 4); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = L >= 3 ? GOLD : '#ead9f7'; c.beginPath(); c.ellipse(24, 0, 3.5, 11, 0, 0, PI2); c.fill(); c.stroke();
        c.fillStyle = '#6b4a8a'; c.beginPath(); c.ellipse(-3, 10, 6 * (1 - 0.3 * sq), 5 * (1 + 0.2 * sq), 0, 0, PI2); c.fill(); c.stroke();
        hand(c, -7, 8, lw, cfg.color);
        if (f >= w && f < w + 0.15) { const q = (f - w) / 0.15; c.globalAlpha = 1 - q; c.strokeStyle = '#ead9f7'; c.lineWidth = 2.5; c.beginPath(); c.arc(26, 0, 6 + q * 10, -1, 1); c.stroke(); c.globalAlpha = 1; }
        c.restore();
      },
      shoot(card) { card.fireStraight('wave', 230, 1, { r: 6 }); }
    },

    ex: {
      name: 'Exercise', color: '#ff9f43', pivot: [22, -38], reach: 25, wind: 0.03, rate: 0.2, anim: 0.17,
      squash: 0.03, lean: 0.02, kick: 2, aimBias: 0, aimSpeed: 9, jog: true, badge: [4, -93],
      dummies: { types: ['salt'], max: 3, gap: 0.9, hp: 3 },
      onStart(st) { st.alt ^= 1; },
      head({ c, lw, L }) {
        c.fillStyle = '#ff9f43'; c.strokeStyle = INK; c.lineWidth = lw;
        rr(c, -50, -86, 30, 7, 3.5); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-26, -82); c.bezierCurveTo(-26, -110, 30, -110, 30, -82); c.closePath(); c.fill(); c.stroke();
        if (L >= 2) { c.strokeStyle = '#fbf8f4'; c.lineWidth = 3; c.beginPath(); c.moveTo(2, -101); c.lineTo(2, -84); c.stroke(); }
        c.fillStyle = '#e07b22'; c.strokeStyle = INK; c.lineWidth = lw * 0.6; c.beginPath(); c.arc(2, -103, 3, 0, PI2); c.fill(); c.stroke();
      },
      front({ c, st, lw, L }) {
        const f = st.fireT, e = f >= 0 ? Math.sin(Math.PI * Math.min(1, f / 0.16)) : 0, ext = 16 * e;
        c.save(); c.translate(22, -38); c.rotate(st.aim);
        const glove = (x, y) => {
          c.fillStyle = '#fbf8f4'; c.strokeStyle = INK; c.lineWidth = lw * 0.8; rr(c, x - 13, y - 4, 7, 8, 2); c.fill(); c.stroke();
          c.fillStyle = L >= 3 ? GOLD : '#ff9f43'; c.lineWidth = lw;
          c.beginPath(); c.arc(x, y, 8.5, 0, PI2); c.fill(); c.stroke();
          c.beginPath(); c.arc(x - 2, y + 5, 3.5, 0, PI2); c.fill(); c.stroke();
        };
        glove(2 + (st.alt === 1 ? ext : 0), 10);
        glove(6 + (st.alt === 0 ? ext : 0), -6);
        c.restore();
      },
      muzzle(st) {
        const lx = (st.alt === 0 ? 6 : 2) + 25, ly = st.alt === 0 ? -6 : 10, ca = Math.cos(st.aim), sa = Math.sin(st.aim);
        return { x: 22 + lx * ca - ly * sa, y: -38 + lx * sa + ly * ca };
      },
      shoot(card) { card.fireStraight('punch', 520, 0.5, { r: 6 }); }
    },

    quit: {
      name: 'Quit smoking', color: '#e85d75', pivot: [30, -44], reach: 15, wind: 0.08, rate: 1.5, anim: 0.5,
      squash: 0.06, lean: 0.04, kick: 4, aimBias: 0, aimSpeed: 7, badge: [-8, -99],
      dummies: { types: ['smoker'], max: 1, gap: 1.6 },
      head({ c, lw, detail }) {
        c.fillStyle = '#b8435a'; c.strokeStyle = INK; c.lineWidth = lw;
        c.beginPath(); c.ellipse(-8, -80, 42, 7, 0, 0, PI2); c.fill(); c.stroke();
        c.fillStyle = '#e85d75';
        c.beginPath(); c.moveTo(-24, -81); c.bezierCurveTo(-24, -112, 28, -112, 28, -81); c.closePath(); c.fill(); c.stroke();
        if (detail) { c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-14, -100); c.quadraticCurveTo(2, -108, 16, -100); c.stroke(); }
        // shield badge with a no-smoking mark
        c.fillStyle = GOLD; c.strokeStyle = INK; c.lineWidth = lw * 0.7;
        c.beginPath(); c.moveTo(14, -99); c.lineTo(26, -99); c.lineTo(26, -91); c.quadraticCurveTo(20, -84, 14, -91); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = '#b8435a'; c.lineWidth = 1.5; c.beginPath(); c.arc(20, -93, 3.2, 0, PI2); c.stroke();
        c.beginPath(); c.moveTo(17.8, -95.2); c.lineTo(22.2, -90.8); c.stroke();
      },
      front({ c, st, t, lw, L, cfg }) {
        c.fillStyle = '#e85d75'; c.strokeStyle = INK; c.lineWidth = lw; rr(c, 14, -40, 16, 32, 6); c.fill(); c.stroke();
        c.fillStyle = '#fbf8f4'; c.fillRect(14, -30, 16, 7); c.lineWidth = lw * 0.7; c.strokeRect(14, -30, 16, 7);
        c.fillStyle = L >= 3 ? GOLD : '#3a2f33'; c.lineWidth = lw; rr(c, 18, -47, 8, 8, 2); c.fill(); c.stroke();
        tube(c, () => { c.beginPath(); c.moveTo(22, -46); c.quadraticCurveTo(26, -53, 30, -44); }, 4.5, 2.4, '#3a2f33');
        hand(c, 13, -16, lw, cfg.color);
        c.save(); c.translate(30, -44); c.rotate(st.aim);
        c.fillStyle = '#2a2326'; c.strokeStyle = INK; c.lineWidth = lw * 0.8;
        c.beginPath(); c.moveTo(0, -3); c.lineTo(15, -6.5); c.lineTo(15, 6.5); c.lineTo(0, 3); c.closePath(); c.fill(); c.stroke();
        hand(c, 3, 3, lw, cfg.color);
        if (st.spray > 0) for (let i = 0; i < 3; i++) { const ph = (t * 20 + i * 2) % 3; c.fillStyle = 'rgba(245,245,245,0.9)'; c.beginPath(); c.arc(18 + ph * 4, (i - 1) * 3, 3 + ph, 0, PI2); c.fill(); }
        c.restore();
      },
      shoot(card) { card.st.spray = 0.4; }
    },

    screen: {
      name: 'Health screening', color: '#4fd1c5', pivot: [26, -36], reach: 19, wind: 0.15, rate: 1.6, anim: 0.55,
      squash: 0.05, lean: 0.03, kick: 2, aimBias: 0, aimSpeed: 6, badge: [-6, -88], support: true,
      dummies: { types: ['salt'], max: 2, gap: 1.4, hp: 999, hidden: true },
      outfit({ c, lw }) {
        c.save(); bean(c, 72, 88, -50); c.clip();
        c.fillStyle = '#f3eee9';
        c.beginPath(); c.moveTo(-45, -27); c.lineTo(4, -27); c.lineTo(12, -13); c.lineTo(20, -27); c.lineTo(45, -27); c.lineTo(45, 0); c.lineTo(-45, 0); c.closePath(); c.fill();
        c.strokeStyle = INK; c.lineWidth = lw * 0.7;
        c.beginPath(); c.moveTo(-45, -27); c.lineTo(4, -27); c.lineTo(12, -13); c.lineTo(20, -27); c.lineTo(45, -27); c.stroke();
        c.beginPath(); c.moveTo(12, -13); c.lineTo(12, -4); c.stroke();
        c.fillStyle = '#4fd1c5'; rr(c, 20, -21, 8, 10, 1.5); c.fill(); c.stroke();
        c.restore();
      },
      face({ c, lw, detail }) {
        const r = detail ? 8.6 : 10.5;
        c.strokeStyle = INK; c.lineWidth = (detail ? 2.4 : 3) + 2;
        for (const ex of [6, 22]) { c.beginPath(); c.arc(ex, -60, r, 0, PI2); c.stroke(); }
        c.strokeStyle = '#4fd1c5'; c.lineWidth = detail ? 2.4 : 3;
        for (const ex of [6, 22]) { c.beginPath(); c.arc(ex, -60, r, 0, PI2); c.stroke(); }
        c.beginPath(); c.moveTo(6 - r, -61); c.lineTo(-16, -64); c.stroke();
      },
      front({ c, st, lw, L, cfg }) {
        const f = st.fireT, w = cfg.wind, raise = f >= 0 ? (f < w ? f / w : Math.exp(-(f - w) * 4)) : 0;
        c.save(); c.translate(26, -36); c.rotate(st.aim - 0.5 * raise);
        tube(c, () => { c.beginPath(); c.moveTo(-2, 2); c.lineTo(9, 0); }, lw + 3.5, lw + 0.5, L >= 3 ? GOLD : '#7a5a3e');
        c.fillStyle = `rgba(79,209,197,${0.22 + 0.4 * raise})`; c.beginPath(); c.arc(19, 0, 10, 0, PI2); c.fill();
        c.strokeStyle = INK; c.lineWidth = lw + 3; c.stroke();
        c.strokeStyle = L >= 3 ? GOLD : '#4fd1c5'; c.lineWidth = lw; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.6; c.beginPath(); c.arc(19, 0, 6, Math.PI * 1.15, Math.PI * 1.5); c.stroke();
        hand(c, -1, 2, lw, cfg.color);
        c.restore();
      },
      shoot(card) { const m = card.muzzle(); card.rings.push({ kind: 'ping', x: m.x, y: m.y, t: 0, T: 0.9, R: 260, id: Math.random() }); }
    },

    med: {
      name: 'Prescribed Medication', color: '#f7d774', pivot: [20, -34], reach: 43, wind: 0.55, rate: 2.6, anim: 0.95,
      squash: 0.05, lean: -0.04, kick: 12, aimBias: 0, aimSpeed: 3, squint: true, badge: [-16, -98],
      dummies: { types: ['boss'], max: 1, gap: 1.4 },
      head({ c, lw, L }) {
        c.fillStyle = '#2f7a5f'; c.strokeStyle = INK; c.lineWidth = lw;
        c.beginPath(); c.ellipse(-2, -91, 31, 9, -0.12, 0, PI2); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(-6, -98, 25, 9, -0.12, 0, PI2); c.fill(); c.stroke();
        c.beginPath(); c.arc(-9, -107, 2.6, 0, PI2); c.fill(); c.stroke();
        c.fillStyle = '#fbf8f4'; c.lineWidth = lw * 0.7; c.beginPath(); c.arc(16, -93, 6.5, 0, PI2); c.fill(); c.stroke();
        if (L >= 3) { c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); c.arc(16, -93, 8, 0, PI2); c.stroke(); }
        c.fillStyle = '#2fa36b'; c.fillRect(14.6, -97.4, 2.8, 8.8); c.fillRect(11.6, -94.4, 8.8, 2.8);
      },
      front({ c, st, lw, L, cfg }) {
        const f = st.fireT, w = cfg.wind, ch = f >= 0 && f < w ? f / w : 0, kick = f >= w ? -6 * Math.exp(-(f - w) * 10) : 0;
        c.save(); c.translate(20, -34); c.rotate(st.aim); c.translate(kick, 0);
        c.strokeStyle = INK; c.lineWidth = lw;
        c.fillStyle = L >= 3 ? GOLD : '#c9a24a';
        c.beginPath(); c.moveTo(-14, -2); c.lineTo(-2, -4); c.lineTo(-2, 5); c.lineTo(-12, 7); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#f7d774'; rr(c, -4, -5, 24, 10, 3); c.fill(); c.stroke();
        c.fillStyle = '#fbf8f4'; rr(c, 18, -3, 22, 6, 2); c.fill(); c.stroke();
        c.fillStyle = '#3a2f33'; rr(c, 38, -4, 5, 8, 1.5); c.fill(); c.stroke();
        c.fillStyle = '#2a2326'; rr(c, 2, -13, 15, 6, 3); c.fill(); c.stroke();
        c.fillStyle = '#4fd1c5'; c.fillRect(15, -12, 1.6, 4);
        c.save(); rr(c, 3, -2.5, 10, 5, 2.5); c.clip(); c.fillStyle = '#fbf8f4'; c.fillRect(3, -2.5, 5, 5); c.fillStyle = '#e0a52a'; c.fillRect(8, -2.5, 5, 5); c.restore();
        hand(c, 0, 5, lw, cfg.color); hand(c, 23, 5, lw, cfg.color);
        if (ch > 0) {
          const g = c.createRadialGradient(45, 0, 0, 45, 0, 8 + 12 * ch);
          g.addColorStop(0, `rgba(255,236,170,${0.95 * ch})`); g.addColorStop(1, 'rgba(247,215,116,0)');
          c.fillStyle = g; c.beginPath(); c.arc(45, 0, 8 + 12 * ch, 0, PI2); c.fill();
        }
        c.restore();
      },
      shoot(card) { card.fireStraight('capsule', 950, 1, { r: 5 }); }
    }
  };
  for (const k in CFG) CFG[k].key = k;

    function tick(st, cfg, dt) {
      st.nextBlink -= dt;
      if (st.nextBlink <= 0) { st.blink = 0.0001; st.nextBlink = 2 + Math.random() * 2.5; }
      if (st.blink > 0) { st.blink += dt; if (st.blink > 0.14) st.blink = 0; }
      if (st.fireT >= 0) { st.fireT += dt; if (st.fireT > cfg.wind + cfg.anim) st.fireT = -1; }
      if (st.pend && st.fireT < 0 && st.celT < 0) { st.pend = false; st.celT = 0; }
      if (st.celT >= 0) { st.celT += dt; if (st.celT > 0.8) st.celT = -1; }
      if (cfg.tank) st.tank = Math.min(1, st.tank + dt * 0.1);
      if (st.spray > 0) st.spray -= dt;
    }
    return { CFG, newState, pose, drawRig, toWorld, tick, setLevel: v => { LEVEL = v; } };
  })();
  const REDUCE_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const MK = { diet: 'diet', flush: 'hydration', reg: 'bp', ex: 'ex', quit: 'quit', screen: 'screen', med: 'med' };
  const MS = 0.8, FEET = 46;   // mascot scale and feet offset inside a 2×2 tower block
  const ghostStates = {};
  const ghostState = type => ghostStates[type] || (ghostStates[type] = Mascot.newState());

  // ---------- Map generation ----------
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  let MAP;
  function genMap(turns) {
    const k = turns / 2;
    for (let attempt = 0; attempt < 500; attempt++) {
      // vertical runs sit in columns 0..12, at least 3 apart so a 2×2 tower fits between them
      const extra = 12 - 3 * (k - 1), parts = new Array(k + 1).fill(0);
      for (let i = 0; i < extra; i++) parts[rint(0, k)]++;
      const cols = []; let c = parts[0];
      cols.push(c);
      for (let i = 1; i < k; i++) { c += 3 + parts[i]; cols.push(c); }
      const rows = [rint(0, ROWS - 1)];
      let ok = true;
      for (let i = 1; i <= k; i++) {
        const opts = [];
        const lo = i === k ? 3 : 0, hi = i === k ? 6 : ROWS - 1;
        for (let r = lo; r <= hi; r++) if (Math.abs(r - rows[i - 1]) >= 2) opts.push(r);
        if (!opts.length) { ok = false; break; }
        rows.push(opts[rint(0, opts.length - 1)]);
      }
      if (!ok) continue;
      const cells = [[-1, rows[0]]];
      for (let i = 0; i < k; i++) { cells.push([cols[i], rows[i]]); cells.push([cols[i], rows[i + 1]]); }
      cells.push([13, rows[k]]);
      return buildMap(cells, rows[k], turns);
    }
    return buildMap([[-1, 5], [6, 5], [6, 2], [9, 2], [9, 5], [13, 5]], 5, 4);
  }
  function buildMap(cells, endRow, turns) {
    const kid = { x: 14.35 * C, y: (endRow + 0.5) * C, w: 150, h: 236, row: endRow };
    const wp = cells.map(([c, r]) => ({ x: (c + .5) * C, y: (r + .5) * C }));
    wp[wp.length - 1].x = kid.x - kid.w * 0.14;
    const segs = []; let total = 0;
    for (let i = 0; i < wp.length - 1; i++) {
      const a = wp[i], b = wp[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
      segs.push({ a, b, len, start: total }); total += len;
    }
    const path = new Set();
    for (let i = 0; i < cells.length - 1; i++) {
      let [c, r] = cells[i]; const [c2, r2] = cells[i + 1];
      const dc = Math.sign(c2 - c), dr = Math.sign(r2 - r);
      for (;;) {
        if (c >= 0 && c < COLS && r >= 0 && r < ROWS) path.add(c + ',' + r);
        if (c === c2 && r === r2) break;
        c += dc; r += dr;
      }
    }
    const m = { wp, segs, total, path, kid, turns, bg: document.createElement('canvas') };
    m.blocked = (c, r) => path.has(c + ',' + r) || (c >= 13 && r >= endRow - 2 && r <= endRow + 2);
    paintBg(m);
    return m;
  }
  function posAt(d) {
    for (const s of MAP.segs) if (d <= s.start + s.len) {
      const t = (d - s.start) / s.len;
      return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t };
    }
    const l = MAP.wp[MAP.wp.length - 1]; return { x: l.x, y: l.y };
  }
  function paintBg(m) {
    m.bg.width = W; m.bg.height = H;
    const g = m.bg.getContext('2d');
    g.fillStyle = P.tissue; g.fillRect(0, 0, W, H);
    let seed = 11 + m.turns;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const vg = g.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, W * 0.62); vg.addColorStop(0, '#5a2c38'); vg.addColorStop(1, '#351921');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {   // rounded tissue cells, kept faint so towers and threats stand out
      const x = rnd() * W, y = rnd() * H, r = 14 + rnd() * 26, a = rnd() * 3;
      g.fillStyle = 'rgba(255,170,160,0.045)'; g.beginPath(); g.ellipse(x, y, r, r * 0.78, a, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(30,8,14,0.16)'; g.beginPath(); g.arc(x + r * 0.1, y, r * 0.24, 0, Math.PI * 2); g.fill();
    }
    g.lineJoin = 'round'; g.lineCap = 'round';
    const trace = () => { g.beginPath(); g.moveTo(m.wp[0].x, m.wp[0].y); for (let i = 1; i < m.wp.length; i++) g.lineTo(m.wp[i].x, m.wp[i].y); };
    trace(); g.strokeStyle = '#16080c'; g.lineWidth = C * 0.86; g.stroke();
    trace(); g.strokeStyle = '#7d2630'; g.lineWidth = C * 0.76; g.stroke();
    trace(); g.strokeStyle = P.lumenEdge; g.lineWidth = C * 0.62; g.stroke();
    trace(); g.strokeStyle = P.lumen; g.lineWidth = C * 0.5; g.stroke();
    g.save(); g.translate(0, -C * 0.15); trace(); g.strokeStyle = 'rgba(255,225,215,0.13)'; g.lineWidth = C * 0.09; g.stroke(); g.restore();
    g.strokeStyle = 'rgba(255,214,204,0.28)'; g.lineWidth = 2;
    const keep = MAP; MAP = m;
    for (let d = 30; d < m.total - 40; d += 70) {
      const p = posAt(d), q = posAt(d + 6), ang = Math.atan2(q.y - p.y, q.x - p.x);
      g.save(); g.translate(p.x, p.y); g.rotate(ang);
      g.beginPath(); g.moveTo(-4, -6); g.lineTo(3, 0); g.lineTo(-4, 6); g.stroke(); g.restore();
    }
    MAP = keep;
  }

  // ---------- Icons ----------
  function iconDiet(g, s) {
    g.lineJoin = 'round';
    g.fillStyle = '#8fd16a'; g.strokeStyle = P.ink; g.lineWidth = Math.max(1.5, s * 0.08);
    g.beginPath(); g.moveTo(0, -s * 0.3);
    g.bezierCurveTo(s * 0.5, -s * 0.62, s * 0.92, -s * 0.05, s * 0.45, s * 0.5);
    g.bezierCurveTo(s * 0.25, s * 0.68, s * 0.08, s * 0.56, 0, s * 0.52);
    g.bezierCurveTo(-s * 0.08, s * 0.56, -s * 0.25, s * 0.68, -s * 0.45, s * 0.5);
    g.bezierCurveTo(-s * 0.92, -s * 0.05, -s * 0.5, -s * 0.62, 0, -s * 0.3);
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#7a5434'; g.lineWidth = s * 0.1; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, -s * 0.3); g.quadraticCurveTo(s * 0.04, -s * 0.55, s * 0.14, -s * 0.68); g.stroke();
    g.fillStyle = '#4f9e3a'; g.beginPath(); g.ellipse(s * 0.34, -s * 0.56, s * 0.24, s * 0.1, -0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(-s * 0.27, -s * 0.02, s * 0.08, s * 0.18, 0.3, 0, Math.PI * 2); g.fill();
  }
  function iconWater(g, s) {
    const top = -s * 0.62, bot = s * 0.62, tw = s * 0.48, bw = s * 0.33, wy = -s * 0.08;
    const wAt = y => tw + (bw - tw) * ((y - top) / (bot - top));
    g.fillStyle = '#6fb6e8';
    g.beginPath(); g.moveTo(-wAt(wy), wy);
    g.quadraticCurveTo(-wAt(wy) / 2, wy - s * 0.1, 0, wy); g.quadraticCurveTo(wAt(wy) / 2, wy + s * 0.1, wAt(wy), wy);
    g.lineTo(bw, bot); g.lineTo(-bw, bot); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.beginPath(); g.arc(-s * 0.1, s * 0.25, s * 0.05, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(s * 0.12, s * 0.1, s * 0.035, 0, Math.PI * 2); g.fill();
    g.lineJoin = 'round';
    g.strokeStyle = P.ink; g.lineWidth = Math.max(2.5, s * 0.16);
    g.beginPath(); g.moveTo(-tw, top); g.lineTo(-bw, bot); g.lineTo(bw, bot); g.lineTo(tw, top); g.stroke();
    g.strokeStyle = '#dff0fb'; g.lineWidth = Math.max(1.5, s * 0.08);
    g.beginPath(); g.moveTo(-tw, top); g.lineTo(-bw, bot); g.lineTo(bw, bot); g.lineTo(tw, top); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = Math.max(1, s * 0.06);
    g.beginPath(); g.moveTo(-tw * 0.62, top + s * 0.14); g.lineTo(-bw * 0.6, bot - s * 0.2); g.stroke();
  }
  function iconGauge(g, s, needle) {
    const R = s * 0.66;
    g.fillStyle = '#f3e9e5'; g.strokeStyle = P.ink; g.lineWidth = Math.max(1.5, s * 0.08);
    g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill(); g.stroke();
    const band = [['#7cc6a4', 1.1, 1.4], ['#e9c46a', 1.4, 1.65], ['#e2604f', 1.65, 1.9]];
    g.lineWidth = s * 0.16; g.lineCap = 'butt';
    for (const [col, a, b] of band) { g.strokeStyle = col; g.beginPath(); g.arc(0, 0, R * 0.7, Math.PI * a, Math.PI * b); g.stroke(); }
    g.strokeStyle = P.ink; g.lineWidth = Math.max(1, s * 0.05);
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * (1.1 + i * 0.8 / 6), c = Math.cos(a), sn = Math.sin(a);
      g.beginPath(); g.moveTo(c * R * 0.88, sn * R * 0.88); g.lineTo(c * R * 0.98, sn * R * 0.98); g.stroke();
    }
    const a = Math.PI * (1.1 + 0.8 * (needle == null ? 0.3 : needle));
    g.strokeStyle = '#c0392b'; g.lineWidth = Math.max(1.5, s * 0.09); g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62); g.stroke();
    g.fillStyle = P.ink; g.beginPath(); g.arc(0, 0, s * 0.09, 0, Math.PI * 2); g.fill();
    // little heart under the needle
    const hy = R * 0.42, hs = s * 0.13;
    g.fillStyle = '#c0392b'; g.beginPath();
    g.moveTo(0, hy + hs); g.bezierCurveTo(-hs * 2, hy - hs * 0.2, -hs * 0.6, hy - hs * 1.6, 0, hy - hs * 0.5);
    g.bezierCurveTo(hs * 0.6, hy - hs * 1.6, hs * 2, hy - hs * 0.2, 0, hy + hs); g.fill();
  }
  function iconDumbbell(g, s) {
    g.strokeStyle = P.ink; g.lineWidth = Math.max(1.5, s * 0.08); g.lineJoin = 'round';
    g.fillStyle = '#cfc8c1'; g.fillRect(-s * 0.5, -s * 0.07, s, s * 0.14); g.strokeRect(-s * 0.5, -s * 0.07, s, s * 0.14);
    g.fillStyle = '#ff9f43';
    for (const sx of [-1, 1]) {
      g.beginPath(); g.roundRect(sx * s * 0.5 - (sx > 0 ? 0 : s * 0.2), -s * 0.42, s * 0.2, s * 0.84, s * 0.06); g.fill(); g.stroke();
      g.beginPath(); g.roundRect(sx * s * 0.72 - (sx > 0 ? 0 : s * 0.14), -s * 0.28, s * 0.14, s * 0.56, s * 0.05); g.fill(); g.stroke();
    }
  }
  function iconNoSmoke(g, s) {
    g.save(); g.rotate(-0.6);
    g.strokeStyle = P.ink; g.lineWidth = Math.max(1.2, s * 0.06);
    g.fillStyle = '#f4f1ec'; g.fillRect(-s * 0.55, -s * 0.11, s * 1.1, s * 0.22); g.strokeRect(-s * 0.55, -s * 0.11, s * 1.1, s * 0.22);
    g.fillStyle = '#d98b3a'; g.fillRect(-s * 0.55, -s * 0.11, s * 0.32, s * 0.22);
    g.fillStyle = '#ff6b3d'; g.fillRect(s * 0.45, -s * 0.11, s * 0.1, s * 0.22);
    g.restore();
    g.strokeStyle = '#e85d75'; g.lineWidth = Math.max(2.5, s * 0.15);
    g.beginPath(); g.arc(0, 0, s * 0.68, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(-s * 0.48, -s * 0.48); g.lineTo(s * 0.48, s * 0.48); g.stroke();
  }
  function iconMagnifier(g, s) {
    g.lineCap = 'round';
    g.strokeStyle = P.ink; g.lineWidth = Math.max(4, s * 0.28);
    g.beginPath(); g.moveTo(s * 0.22, s * 0.22); g.lineTo(s * 0.62, s * 0.62); g.stroke();
    g.strokeStyle = '#8a6a4a'; g.lineWidth = Math.max(2.5, s * 0.18);
    g.beginPath(); g.moveTo(s * 0.24, s * 0.24); g.lineTo(s * 0.6, s * 0.6); g.stroke();
    g.fillStyle = 'rgba(79,209,197,0.35)'; g.strokeStyle = '#4fd1c5'; g.lineWidth = Math.max(2, s * 0.12);
    g.beginPath(); g.arc(-s * 0.12, -s * 0.12, s * 0.42, 0, Math.PI * 2); g.fill(); g.stroke();
    // tiny kidney under the lens
    g.fillStyle = '#c4585a'; g.beginPath(); g.ellipse(-s * 0.1, -s * 0.12, s * 0.15, s * 0.21, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(79,209,197,0.6)'; g.beginPath(); g.ellipse(-s * 0.24, -s * 0.12, s * 0.06, s * 0.08, 0, 0, Math.PI * 2); g.fill();
  }
  function iconBottle(g, s) {
    g.strokeStyle = P.ink; g.lineWidth = Math.max(1.5, s * 0.08); g.lineJoin = 'round';
    g.fillStyle = '#f3e9e5'; g.beginPath(); g.roundRect(-s * 0.36, -s * 0.66, s * 0.72, s * 0.24, s * 0.05); g.fill(); g.stroke();
    g.fillStyle = '#d98b3a'; g.beginPath(); g.roundRect(-s * 0.42, -s * 0.42, s * 0.84, s * 1.08, s * 0.12); g.fill(); g.stroke();
    g.fillStyle = '#f3e9e5'; g.fillRect(-s * 0.42, -s * 0.12, s * 0.84, s * 0.48);
    g.strokeRect(-s * 0.42, -s * 0.12, s * 0.84, s * 0.48);
    g.fillStyle = '#c0392b'; g.fillRect(-s * 0.05, -s * 0.05, s * 0.1, s * 0.34); g.fillRect(-s * 0.17, s * 0.07, s * 0.34, s * 0.1);
  }
  function towerIcon(g, type, s, needle) {
    if (type === 'diet') iconDiet(g, s); else if (type === 'flush') iconWater(g, s);
    else if (type === 'reg') iconGauge(g, s, needle); else if (type === 'ex') iconDumbbell(g, s);
    else if (type === 'quit') iconNoSmoke(g, s); else if (type === 'screen') iconMagnifier(g, s); else iconBottle(g, s);
  }
  function hexPath(g, r, rot = 0) {
    g.beginPath();
    for (let i = 0; i < 6; i++) { const a = rot + i / 6 * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath();
  }
  // Enemies, drawn in the mascot style: wine ink outline, glossy gradient, soft shadow and a villain face.
  // Eyes follow the direction of travel; a hit makes them squeeze shut for a moment.
  const EK = '#4a171c', TAU = Math.PI * 2;
  function eEyes(g, x, y, s, gap, lx, ly, mood, lw, lid) {
    for (const side of [-1, 1]) {
      const ex = x + side * gap, ey = y;
      g.strokeStyle = EK;
      if (mood === 'hurt') {
        const d = -side;
        g.lineWidth = lw * 0.8; g.beginPath();
        g.moveTo(ex - d * s * 0.8, ey - s); g.lineTo(ex + d * s * 0.8, ey); g.lineTo(ex - d * s * 0.8, ey + s); g.stroke();
        continue;
      }
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, ey, s, s * 1.2, 0, 0, TAU); g.fill();
      const px = ex + lx * s * 0.38, py = ey + ly * s * 0.38;
      g.fillStyle = '#1d1517'; g.beginPath(); g.arc(px, py, s * 0.56, 0, TAU); g.fill();
      if (s >= 2.4) { g.fillStyle = '#fff'; g.beginPath(); g.arc(px + s * 0.18, py - s * 0.24, s * 0.18, 0, TAU); g.fill(); }
      if (mood === 'tired' || mood === 'sly') {          // heavy lid
        const cut = mood === 'tired' ? ey + s * 0.05 : ey - s * 0.4;
        g.save(); g.beginPath(); g.ellipse(ex, ey, s, s * 1.2, 0, 0, TAU); g.clip();
        g.fillStyle = lid; g.fillRect(ex - s * 1.2, ey - s * 1.4, s * 2.4, cut - (ey - s * 1.4)); g.restore();
        g.lineWidth = lw * 0.6; g.beginPath(); g.moveTo(ex - s * 0.95, cut); g.lineTo(ex + s * 0.95, cut); g.stroke();
      }
      g.lineWidth = lw * 0.55; g.beginPath(); g.ellipse(ex, ey, s, s * 1.2, 0, 0, TAU); g.stroke();
      if (mood === 'angry') {                             // brows slant down toward the middle
        g.lineWidth = lw * 0.9; g.beginPath();
        g.moveTo(ex + side * s * 1.15, ey - s * 1.85); g.lineTo(ex - side * s * 0.85, ey - s * 1.2); g.stroke();
      }
    }
  }
  function eMouth(g, x, y, w, type, lw) {
    g.strokeStyle = EK; g.lineWidth = lw * 0.75;
    if (type === 'grin') {
      g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + w * 1.2, x + w, y); g.closePath();
      g.fillStyle = '#5a1a20'; g.fill();
      g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(x - w, y - 1, w * 2, w * 0.38 + 1); g.restore();
      g.stroke();
    } else if (type === 'smirk') {
      g.beginPath(); g.moveTo(x - w, y + w * 0.05); g.quadraticCurveTo(x + w * 0.15, y + w * 0.6, x + w, y - w * 0.4); g.stroke();
    } else if (type === 'frown') {
      g.beginPath(); g.moveTo(x - w, y + w * 0.35); g.quadraticCurveTo(x, y - w * 0.35, x + w, y + w * 0.35); g.stroke();
    } else if (type === 'pant') {
      g.beginPath(); g.ellipse(x, y, w * 0.62, w * 0.78, 0, 0, TAU); g.fillStyle = '#5a1a20'; g.fill();
      g.save(); g.clip(); g.fillStyle = '#e8737f'; g.beginPath(); g.ellipse(x, y + w * 0.6, w * 0.5, w * 0.4, 0, 0, TAU); g.fill(); g.restore();
      g.beginPath(); g.ellipse(x, y, w * 0.62, w * 0.78, 0, 0, TAU); g.stroke();
    } else {                                              // 'growl': gritted teeth
      g.beginPath(); g.roundRect(x - w, y - w * 0.36, w * 2, w * 0.72, w * 0.25);
      g.fillStyle = '#fff'; g.fill(); g.stroke();
      g.lineWidth = lw * 0.5; g.beginPath(); g.moveTo(x - w, y);
      for (let i = 1; i <= 4; i++) g.lineTo(x - w + i * w / 2, y + (i % 2 ? -w * 0.2 : w * 0.2) * 0.9);
      g.stroke();
    }
  }
  function enemyShape(g, type, r, spin, t, e) {
    const lw = 1.6 + r * 0.05, ph = e ? (e.ph || 0) : 0, hurt = !!(e && e.hurtT > 0), live = !!e;
    let lx = 0.85, ly = 0.1;
    if (e && e.lx != null) { lx = ROT ? -e.ly : e.lx; ly = ROT ? e.lx : e.ly; }
    const dir = lx < -0.25 ? -1 : 1;
    g.lineJoin = 'round'; g.lineCap = 'round';
    const mood = m => hurt ? 'hurt' : m;
    const grad = (y0, y1, c0, c1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; };
    const ink = w => { g.strokeStyle = EK; g.lineWidth = w || lw; g.stroke(); };
    const body = fill => { g.fillStyle = fill; g.fill(); if (hurt) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fill(); } ink(); };
    const shadow = (w, y) => { g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(0, y, w, w * 0.3, 0, 0, TAU); g.fill(); };
    const gloss = (x, y, rx, ry, rot) => { g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
    const blush = (x, y, gap, s) => { g.fillStyle = 'rgba(255,120,135,0.45)'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(x + sd * gap, y, s, s * 0.6, 0, 0, TAU); g.fill(); } };
    const feet = (y, gap, col) => {
      const j = live ? Math.sin(t * 7 + ph) : 0;
      for (const [fx, lift] of [[-gap, Math.max(0, j)], [gap, Math.max(0, -j)]]) {
        g.beginPath(); g.ellipse(fx, y - lift * r * 0.12, r * 0.3, r * 0.17, 0, 0, TAU); g.fillStyle = col; g.fill(); ink(lw * 0.85);
      }
    };
    const speedLines = len => {
      if (!live) return;
      g.strokeStyle = 'rgba(243,233,229,0.5)'; g.lineWidth = lw * 0.7;
      [-0.4, 0, 0.4].forEach((yy, i) => {
        const k = 0.6 + 0.4 * Math.sin(t * 14 + ph + i * 2);
        g.beginPath(); g.moveTo(-len - r * 0.25, yy * r); g.lineTo(-len - r * (0.25 + 0.75 * k), yy * r); g.stroke();
      });
    };
    const ring = (col, k) => {
      const p = 1 + Math.sin(t * k) * 0.08;
      g.strokeStyle = col; g.lineWidth = 2; g.globalAlpha = 0.5;
      g.beginPath(); g.arc(0, -r * 0.05, r * 1.38 * p, 0, TAU); g.stroke(); g.globalAlpha = 1;
    };

    if (type === 'salt') {
      // a grumpy salt crystal that hops along
      const hop = live ? Math.abs(Math.sin(t * 9 + ph)) : 0.4, a = r * 0.92;
      shadow(r * 0.8 * (1 - hop * 0.2), r * 1.0);
      g.save(); g.translate(0, -hop * r * 0.3); g.rotate(live ? Math.sin(t * 9 + ph) * 0.08 : 0);
      g.beginPath(); g.roundRect(-a, -a, a * 2, a * 2, a * 0.34); body(grad(-a, a, '#ffffff', '#cfc6be'));
      g.strokeStyle = 'rgba(74,23,28,0.22)'; g.lineWidth = lw * 0.5;
      g.beginPath(); g.moveTo(a * 0.42, -a * 0.98); g.lineTo(a * 0.98, -a * 0.42); g.stroke();
      gloss(-a * 0.5, -a * 0.58, a * 0.3, a * 0.14, -0.4);
      blush(0, a * 0.36, r * 0.62, r * 0.14);
      eEyes(g, 0, -a * 0.1, r * 0.25, r * 0.4, lx, ly, mood('angry'), lw, '#e8e2dc');
      eMouth(g, 0, a * 0.4, r * 0.27, 'grin', lw);
      g.restore();
    } else if (type === 'sugar') {
      // a sly sugar crystal with a sparkle
      const wob = live ? Math.sin(t * 5 + ph) * 0.08 : 0;
      shadow(r * 0.85, r * 0.98);
      g.save(); g.rotate(wob);
      hexPath(g, r); body(grad(-r, r, '#fcd6e7', '#d6649a'));
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = lw * 0.6;
      g.beginPath(); g.moveTo(-r * 0.62, -r * 0.6); g.lineTo(-r * 0.3, -r * 0.6); g.stroke();
      gloss(-r * 0.3, -r * 0.48, r * 0.24, r * 0.1, 0);
      if (live && Math.sin(t * 3 + ph) > 0.6) { g.fillStyle = '#fff'; g.beginPath(); g.arc(r * 0.72, -r * 0.62, r * 0.12, 0, TAU); g.fill(); }
      blush(0, r * 0.3, r * 0.6, r * 0.14);
      eEyes(g, 0, -r * 0.12, r * 0.24, r * 0.38, lx, ly, mood('sly'), lw, '#ef9cc1');
      eMouth(g, 0, r * 0.4, r * 0.3, 'smirk', lw);
      g.restore();
    } else if (type === 'pain') {
      // a manic capsule that dashes nose-first
      g.save(); g.scale(dir, 1);
      const hw = r * 1.4, hh = r * 0.76, bob = live ? Math.sin(t * 16 + ph) * r * 0.06 : 0;
      speedLines(hw);
      shadow(r * 1.15, r * 1.0);
      g.translate(0, bob); g.rotate(-0.1);
      const cap = () => { g.beginPath(); g.roundRect(-hw, -hh, hw * 2, hh * 2, hh); };
      cap(); g.fillStyle = grad(-hh, hh, '#86e3d6', '#2c9488'); g.fill();
      g.save(); cap(); g.clip(); g.fillStyle = grad(-hh, hh, '#ffffff', '#d6cfc8'); g.fillRect(0, -hh, hw, hh * 2); g.restore();
      if (hurt) { cap(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fill(); }
      cap(); ink();
      g.beginPath(); g.moveTo(0, -hh); g.lineTo(0, hh); ink(lw * 0.7);
      gloss(-hw * 0.45, -hh * 0.55, hw * 0.28, hh * 0.18, 0);
      eEyes(g, r * 0.32, -r * 0.14, r * 0.24, r * 0.42, lx * dir, ly, mood('angry'), lw);
      eMouth(g, r * 0.32, r * 0.3, r * 0.3, 'grin', lw);
      g.restore();
    } else if (type === 'hyp') {
      // boss: a furious red blob squeezed by a blood-pressure cuff, steaming at the top
      ring('#ff6b5e', 6);
      const p = 1 + Math.sin(t * 6) * 0.07;
      shadow(r * 0.95, r * 1.02);
      feet(r * 0.92, r * 0.45, '#8e2c33');
      g.save(); g.scale(p, p);
      if (live) for (let i = 0; i < 2; i++) {
        const k = (t * 1.1 + i * 0.5 + ph * 0.1) % 1;
        g.globalAlpha = (1 - k) * 0.75; g.fillStyle = '#f3e9e5';
        g.beginPath(); g.arc((i ? 1 : -1) * r * 0.42, -r * 1.02 - k * r * 0.55, r * 0.17 * (1 - k * 0.3), 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
      const circ = () => { g.beginPath(); g.arc(0, 0, r, 0, TAU); };
      // cuff tube and pump bulb, behind the body edge
      g.beginPath(); g.moveTo(r * 0.8, r * 0.5); g.quadraticCurveTo(r * 1.3, r * 0.55, r * 1.22, r * 0.98); ink(lw + 1.6);
      g.strokeStyle = '#3b3f47'; g.lineWidth = lw * 0.7; g.stroke();
      g.beginPath(); g.ellipse(r * 1.22, r * 1.02, r * 0.17, r * 0.22, 0, 0, TAU); g.fillStyle = '#3b3f47'; g.fill(); ink(lw * 0.8);
      circ(); g.fillStyle = grad(-r, r, '#ff9a8a', '#c3303a'); g.fill(); if (hurt) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fill(); }
      g.save(); circ(); g.clip();
      g.fillStyle = grad(r * 0.2, r * 0.75, '#7c8492', '#4a515c'); g.fillRect(-r, r * 0.2, r * 2, r * 0.55);
      g.fillStyle = '#f3e9e5'; g.font = `800 ${Math.round(r * 0.36)}px "JetBrains Mono", monospace`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BP', 0, r * 0.49);
      g.restore();
      for (const yy of [r * 0.2, r * 0.75]) { const xx = Math.sqrt(r * r - yy * yy); g.beginPath(); g.moveTo(-xx, yy); g.lineTo(xx, yy); ink(lw * 0.8); }
      circ(); ink();
      gloss(-r * 0.42, -r * 0.55, r * 0.26, r * 0.13, -0.5);
      // anger mark
      g.strokeStyle = '#7a1520'; g.lineWidth = lw * 0.75;
      const vx = r * 0.58, vy = -r * 0.6, vs = r * 0.13;
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.arc(vx + Math.cos(a) * vs * 1.4, vy + Math.sin(a) * vs * 1.4, vs, a + Math.PI * 0.7, a + Math.PI * 1.3); g.stroke(); }
      eEyes(g, -r * 0.05, -r * 0.3, r * 0.17, r * 0.32, lx, ly, mood('angry'), lw);
      eMouth(g, -r * 0.05, -r * 0.0, r * 0.24, 'growl', lw);
      g.restore();
    } else if (type === 'dehyd') {
      // a parched, cracked droplet, panting as it rushes ahead
      g.save(); g.scale(dir, 1);
      speedLines(r * 0.8);
      shadow(r * 0.75, r * 1.02);
      const hop = live ? Math.abs(Math.sin(t * 12 + ph)) * r * 0.14 : 0;
      g.translate(0, -hop); g.rotate(0.12);
      g.beginPath(); g.moveTo(0, -r * 1.3);
      g.bezierCurveTo(r * 1.0, -r * 0.1, r * 1.0, r * 0.95, 0, r * 0.95);
      g.bezierCurveTo(-r * 1.0, r * 0.95, -r * 1.0, -r * 0.1, 0, -r * 1.3);
      g.closePath(); body(grad(-r * 1.3, r * 0.95, '#f7cf93', '#c7743a'));
      g.strokeStyle = '#7a4318'; g.lineWidth = lw * 0.5;
      g.beginPath(); g.moveTo(-r * 0.1, -r * 1.05); g.lineTo(r * 0.06, -r * 0.8); g.lineTo(-r * 0.08, -r * 0.6); g.stroke();
      g.beginPath(); g.moveTo(-r * 0.75, r * 0.3); g.lineTo(-r * 0.5, r * 0.42); g.lineTo(-r * 0.58, r * 0.62); g.stroke();
      gloss(-r * 0.35, -r * 0.3, r * 0.14, r * 0.26, 0.4);
      blush(r * 0.1, r * 0.3, r * 0.55, r * 0.13);
      eEyes(g, r * 0.1, -r * 0.05, r * 0.23, r * 0.37, lx * dir, ly, mood('tired'), lw, '#e4a160');
      eMouth(g, r * 0.1, r * 0.5, r * 0.28, 'pant', lw);
      g.restore();
    } else if (type === 'smoke') {
      // a smug cigarette standing on its filter, ember glowing on top
      const sway = live ? Math.sin(t * 2.2 + ph) * 0.1 : 0.06;
      shadow(r * 0.62, r * 1.18);
      g.save(); g.rotate(sway);
      const w = r * 1.3, y0 = -r * 1.3, h = r * 2.4, glow = 0.6 + 0.4 * Math.sin(t * 5 + ph);
      const stick = () => { g.beginPath(); g.roundRect(-w / 2, y0, w, h, w * 0.28); };
      stick(); g.fillStyle = grad(y0, y0 + h, '#fdfaf6', '#d4cbc2'); g.fill();
      g.save(); stick(); g.clip();
      g.fillStyle = grad(y0 + h * 0.68, y0 + h, '#eaa45c', '#c0723a'); g.fillRect(-w / 2, y0 + h * 0.68, w, h * 0.32);
      g.fillStyle = 'rgba(122,60,20,0.45)';
      for (const [sx, sy] of [[-0.22, 0.76], [0.18, 0.82], [-0.05, 0.9], [0.26, 0.94], [-0.28, 0.96]]) { g.beginPath(); g.arc(sx * w, y0 + sy * h, r * 0.06, 0, TAU); g.fill(); }
      g.fillStyle = '#8d8389'; g.fillRect(-w / 2, y0, w, h * 0.12);
      g.fillStyle = `rgba(255,${100 + 40 * glow},50,1)`; g.fillRect(-w / 2, y0, w, h * 0.06);
      if (hurt) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(-w / 2, y0, w, h); }
      g.restore();
      g.beginPath(); g.moveTo(-w / 2, y0 + h * 0.68); g.lineTo(w / 2, y0 + h * 0.68); ink(lw * 0.7);
      g.beginPath(); g.moveTo(-w / 2, y0 + h * 0.12); g.lineTo(w / 2, y0 + h * 0.12); ink(lw * 0.6);
      stick(); ink();
      g.fillStyle = `rgba(255,130,60,${0.25 * glow})`; g.beginPath(); g.arc(0, y0, r * 0.62, 0, TAU); g.fill();
      gloss(-w * 0.22, y0 + h * 0.3, w * 0.1, h * 0.12, 0);
      if (live) {
        g.strokeStyle = 'rgba(214,205,210,0.85)'; g.lineWidth = 1.6;
        const d = Math.sin(t * 2 + ph) * r * 0.2;
        g.beginPath(); g.moveTo(0, y0 - 2); g.bezierCurveTo(r * 0.5 + d, y0 - r * 0.35, -r * 0.3 + d, y0 - r * 0.65, r * 0.35, y0 - r * 0.95); g.stroke();
      }
      blush(0, -r * 0.08, r * 0.46, r * 0.11);
      eEyes(g, 0, -r * 0.42, r * 0.22, r * 0.31, lx, ly, mood('sly'), lw, '#e3dbd2');
      eMouth(g, 0, -r * 0.04, r * 0.24, 'smirk', lw);
      g.restore();
    } else if (type === 'obese') {
      // a heavy, grumpy body cinched by a measuring tape, waddling
      const p = 1 + Math.sin(t * 3 + ph) * 0.04;
      shadow(r * 0.95, r * 1.02);
      feet(r * 0.92, r * 0.45, '#a8714a');
      g.save(); g.scale(p, 1 / p);
      const circ = () => { g.beginPath(); g.arc(0, 0, r, 0, TAU); };
      circ(); g.fillStyle = grad(-r, r, '#f6d3ad', '#c3875a'); g.fill(); if (hurt) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fill(); }
      g.save(); circ(); g.clip();
      const b0 = r * 0.22, b1 = r * 0.52;
      g.fillStyle = '#f2c94c'; g.fillRect(-r, b0, r * 2, b1 - b0);
      g.strokeStyle = EK; g.lineWidth = 1;
      for (let i = -r + 3, n = 0; i < r; i += 4, n++) { g.beginPath(); g.moveTo(i, b0); g.lineTo(i, b0 + (n % 2 ? 3 : 5.5)); g.stroke(); }
      g.restore();
      for (const yy of [b0, b1]) { const xx = Math.sqrt(r * r - yy * yy); g.beginPath(); g.moveTo(-xx, yy); g.lineTo(xx, yy); ink(lw * 0.8); }
      g.beginPath(); g.roundRect(r * 0.5, b0 - r * 0.04, r * 0.22, b1 - b0 + r * 0.08, 2); g.fillStyle = '#e0a83a'; g.fill(); ink(lw * 0.7);
      circ(); ink();
      gloss(-r * 0.45, -r * 0.55, r * 0.26, r * 0.12, -0.5);
      blush(0, -r * 0.08, r * 0.5, r * 0.13);
      eEyes(g, 0, -r * 0.36, r * 0.17, r * 0.3, lx, ly, mood('angry'), lw);
      eMouth(g, 0, -r * 0.02, r * 0.2, 'frown', lw);
      g.restore();
    } else {
      // boss: a crystal king of sugar, crowned with smaller crystals
      ring('#d96aa0', 4);
      const p = 1 + Math.sin(t * 4) * 0.04;
      shadow(r * 0.95, r * 0.98);
      feet(r * 0.86, r * 0.45, '#6e2450');
      g.save(); g.scale(p, p);
      for (const [cx, cy, sw, sh, rot] of [[-r * 0.52, -r * 0.82, r * 0.2, r * 0.42, -0.4], [r * 0.52, -r * 0.82, r * 0.2, r * 0.42, 0.4], [0, -r * 0.98, r * 0.24, r * 0.52, 0]]) {
        g.save(); g.translate(cx, cy); g.rotate(rot);
        g.beginPath(); g.moveTo(0, -sh); g.lineTo(sw, -sh * 0.45); g.lineTo(sw, sh * 0.5); g.lineTo(0, sh * 0.75); g.lineTo(-sw, sh * 0.5); g.lineTo(-sw, -sh * 0.45); g.closePath();
        body(grad(-sh, sh, '#fde6f0', '#e07aad'));
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = lw * 0.5; g.beginPath(); g.moveTo(-sw * 0.4, -sh * 0.4); g.lineTo(-sw * 0.4, sh * 0.35); g.stroke();
        g.restore();
      }
      hexPath(g, r); body(grad(-r, r, '#d978b4', '#77275a'));
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = lw * 0.6;
      g.beginPath(); g.moveTo(-r * 0.78, -r * 0.3); g.lineTo(-r * 0.55, -r * 0.68); g.stroke();
      gloss(-r * 0.3, -r * 0.55, r * 0.22, r * 0.09, 0);
      eEyes(g, 0, -r * 0.18, r * 0.17, r * 0.32, lx, ly, mood('angry'), lw);
      eMouth(g, 0, r * 0.3, r * 0.26, 'growl', lw);
      g.restore();
    }
  }
  function iconCanvas(size, draw) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), cv = document.createElement('canvas');
    cv.width = size * dpr; cv.height = size * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, size / 2 * dpr, size / 2 * dpr); draw(g);
    return cv;
  }

  // ---------- Rules ----------
  function stats(t) {
    const d = TOWERS[t.type], l = t.level - 1;
    return { dmg: d.dmg * (1 + 0.5 * l), range: (d.range + 0.3 * l) * C, rate: d.rate * (1 - 0.08 * l),
      splash: d.splash ? d.splash * C : 0, slow: d.slow || 0, slowDur: d.slowDur || 0,
      mark: d.support ? (d.mark || 0.25) + 0.1 * l : 0 };
  }
  const upCost = t => Math.round(TOWERS[t.type].cost * (t.level === 1 ? 0.75 : 1.25));
  const refund = t => Math.round(t.spent * 0.6);
  const waveNo = () => (S.stage - 1) * PER_STAGE + S.waveInStage + 1;

  function buildWave(n, stage, w) {
    const groups = [];
    const grp = (type, count, gap) => { const a = []; for (let i = 0; i < count; i++) a.push({ type, gap }); groups.push(a); };
    grp('salt', 5 + n, 0.7);
    if (n >= 2) grp('sugar', 2 + Math.floor(n * 0.6), 0.85);
    if (n >= 3) grp('pain', 1 + Math.floor(n * 0.55), 0.45);
    // one new threat per stage from stage 2: dehydration, then smoking, then obesity
    if (n >= 6) grp('dehyd', 2 + Math.floor((n - 6) * 0.5), 0.35);
    if (n >= 11) grp('smoke', 1 + Math.floor((n - 11) / 3), 1.6);
    if (n >= 16) grp('obese', 1 + Math.floor((n - 16) / 4), 2.2);
    const q = [];
    while (groups.some(g => g.length)) for (const g of groups) if (g.length) q.push(g.shift());
    if (w === PER_STAGE) for (let i = 0; i < stage; i++) q.push({ type: (stage + i) % 2 === 1 ? 'hyp' : 'dia', gap: 2.4 });
    return { q, mult: Math.pow(1 + MODES[mode].growth, n - 1) };
  }
  function stageOf(g) {
    if (g >= 90) return ['G1', 'var(--good)'];
    if (g >= 60) return ['G2', 'var(--good)'];
    if (g >= 45) return ['G3a', 'var(--warn)'];
    if (g >= 30) return ['G3b', 'var(--orange)'];
    if (g >= 15) return ['G4', 'var(--bad)'];
    return ['G5', 'var(--bad)'];
  }

  // ---------- State ----------
  // Enemy health compounds each wave by the mode's growth rate; tuned with a simulated player.
  const MODES = {
    easy:   { name: 'Easy',   growth: 0.05, coins: 240, blurb: 'Enemies toughen slowly. Best for a first game.', who: 'Best for a first game' },
    medium: { name: 'Medium', growth: 0.105, coins: 200, blurb: 'A steady challenge. Plan your towers and upgrades.', who: 'A steady challenge' },
    hard:   { name: 'Hard',   growth: 0.115, coins: 180, blurb: 'Enemies toughen fast. Every placement counts.', who: 'For practised players' }
  };
  let mode = 'medium';
  try { const m = localStorage.getItem('rtd-mode'); if (MODES[m]) mode = m; } catch (e) {}
  // Waves start on their own after a short countdown unless the player turns it off (remembered per browser).
  const FIRST_GAP = 10, WAVE_GAP = 8, STAGE_GAP = 10, ENEMY_HP = 3.5;   // enemy health multiplier, tuned with the simulator
  let S, autoPref = true, speedPref = 1;
  try { if (localStorage.getItem('rtd-auto') === '0') autoPref = false; } catch (e) {}
  function reset() {
    S = {
      coins: MODES[mode].coins, egfr: 100, stage: 1, waveInStage: 0, inWave: false, queue: [], mult: 1, spawnT: 0,
      enemies: [], towers: [], shots: [], rings: [], drops: [], time: 0, paused: false, over: false, started: false,
      build: null, sel: null, hover: null, seen: new Set(), fact: null, kills: {}, score: 0, autoT: -1,
      banner: null, kHit: 0, kCheer: 0, kWorry: 0, kSay: null, leaked: 0, spentTotal: 0, leakBy: {}
    };
    SFX.setBoss(false);
    ETYPES.forEach(t => { S.kills[t] = 0; S.leakBy[t] = 0; });
    MAP = genMap(TURNS[0]);
    panelKey = '';
    snapStage();
  }
  // what the player had when the current stage began, so the stage can be replayed from wave 1
  function snapStage() { S.snap = { coins: S.coins, egfr: S.egfr, score: S.score, leaked: S.leaked, spentTotal: S.spentTotal, kills: { ...S.kills }, leakBy: { ...S.leakBy } }; }
  function restartStage() {
    const sn = S.snap;
    Object.assign(S, { coins: sn.coins, egfr: sn.egfr, score: sn.score, leaked: sn.leaked, kills: { ...sn.kills }, leakBy: { ...sn.leakBy },
      towers: [], enemies: [], shots: [], rings: [], drops: [], queue: [], inWave: false, waveInStage: 0,
      sel: null, build: null, pending: null, paused: false, over: false, kHit: 0, kCheer: 0, kWorry: 0, kSay: null, spentTotal: sn.spentTotal, autoT: autoPref ? FIRST_GAP : -1 });
    S.banner = { title: `Stage ${S.stage} restarted`, sub: 'Back to wave 1 with the energy and kidney function you started the stage with', t: 2.6 };
    SFX.setIntensity(false); SFX.setBoss(false); panelKey = ''; popKey = '';
  }
  function showRestart() {
    if (!S.started || S.over) return;
    const wasPaused = S.paused; S.paused = true;
    const later = S.stage > 1;
    ov.className = 'box'; overlay.classList.remove('full');
    ov.innerHTML = `
      <p class="eyebrow">Restart</p>
      <h2>Try again?</h2>
      <p>${later ? `Restart stage ${S.stage} from wave 1 with the energy and kidney function you had when the stage began, or start the whole game again.` : 'Go back to wave 1 of stage 1 with full energy and kidney function.'}</p>
      <div class="row" style="justify-content:center">
        <button class="btn primary" id="rs-stage" type="button">${later ? `Restart stage ${S.stage}` : 'Restart from wave 1'}</button>
        ${later ? '<button class="btn" id="rs-all" type="button">Start over from stage 1</button>' : ''}
        <button class="btn" id="rs-home" type="button">Home menu</button>
        <button class="btn" id="rs-cancel" type="button">Cancel</button>
      </div>`;
    overlay.hidden = false;
    $('rs-stage').addEventListener('click', () => { overlay.hidden = true; restartStage(); });
    if (later) $('rs-all').addEventListener('click', () => beginGame());
    $('rs-home').addEventListener('click', goHome);
    $('rs-cancel').addEventListener('click', () => { overlay.hidden = true; S.paused = wasPaused; });
    $('rs-stage').focus();
  }

  // Leaving a game in progress asks first, because the run is not saved.
  function askHome() {
    if (!S.started || S.over) { goHome(); return; }
    const wasPaused = S.paused; S.paused = true;
    ov.className = 'box'; overlay.classList.remove('full');
    ov.innerHTML = `
      <p class="eyebrow">Home menu</p>
      <h2>Leave this game?</h2>
      <p>This run will end and its progress will not be saved. Your best scores are kept.</p>
      <div class="row" style="justify-content:center">
        <button class="btn primary" id="hm-stay" type="button">Keep playing</button>
        <button class="btn" id="hm-go" type="button">Go to home menu</button>
      </div>`;
    overlay.hidden = false;
    $('hm-go').addEventListener('click', goHome);
    $('hm-stay').addEventListener('click', () => { overlay.hidden = true; S.paused = wasPaused; });
    $('hm-stay').focus();
  }

  // ---------- Zoom lock ----------
  // During play a stray pinch or double tap would zoom the page and throw the board off screen, so zoom is switched off
  // while the game screen is showing (Android reads the viewport tag; iOS Safari needs the gesture events blocked).
  const vpMeta = document.querySelector('meta[name="viewport"]'), VP_BASE = vpMeta ? vpMeta.content : '';
  let zoomLocked = false;
  function zoomLock(on) {
    zoomLocked = on;
    if (vpMeta) vpMeta.content = on ? VP_BASE + ', maximum-scale=1, user-scalable=no' : VP_BASE;
  }
  for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => { if (zoomLocked) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', e => { if (zoomLocked) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', e => { if (zoomLocked && e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });

  // ---------- DOM ----------
  const $ = id => document.getElementById(id);
  const ICON = n => `<svg class="ic i-${n}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const cv = $('cv'), ctx = cv.getContext('2d'), mainCtx = ctx, overlay = $('overlay'), ov = $('ov');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // ROT: on phones and portrait tablets the 16×10 board is drawn rotated 90°, so blood flows from top to bottom.
  // The vertical board is switched off: every device plays the same horizontal map. It is not ready to ship:
  // towers draw lying on their side and taps do not line up with the drawn board. Fix both before turning it on.
  const ALLOW_VERTICAL = false;
  let ROT = false, popKey = '', ctxKey = '';
  const portraitQ = window.matchMedia('(max-width: 920px) and (orientation: portrait)');
  // On a phone or tablet held upright, use the upright board only when it gives clearly bigger cells than the wide one
  // (on short screens, such as an iPhone SE with the browser bars showing, the wide board is bigger).
  function wantUpright() {
    if (!ALLOW_VERTICAL || !portraitQ.matches) return false;
    const st = $('stagebox'), w = st.parentElement.clientWidth, rsv = parseFloat(st.style.getPropertyValue('--reserve')) || 330;
    const h = (window.visualViewport ? window.visualViewport.height : window.innerHeight) - rsv;
    const wideW = window.innerWidth <= 520 ? window.innerWidth - 18 : w;   // on phones the wide board runs nearly edge to edge
    const wide = Math.min(wideW / 16, h / 10), tall = Math.min(w / 10, h / 16);
    return tall > wide * 1.08;
  }
  function layout() {
    const want = wantUpright();
    if (want === ROT && cv.width) return;
    ROT = want;
    cv.width = (ROT ? H : W) * dpr; cv.height = (ROT ? W : H) * dpr;
    $('stagebox').classList.toggle('portrait', ROT);
    if (typeof S !== 'undefined' && S) S.hover = null;
    popKey = '';
  }
  cv.width = 0; layout();
  if (portraitQ.addEventListener) portraitQ.addEventListener('change', layout); else if (portraitQ.addListener) portraitQ.addListener(layout);
  window.addEventListener('resize', () => { layout(); popKey = ''; });

  // Drag a tower button onto the board to build in one motion; a plain tap still selects it for tap-to-place.
  let drag = null, dragDone = false;
  function startDrag() {
    drag.active = true; S.build = drag.k; S.sel = null; S.pending = null; panelKey = '';
    const g = document.createElement('div'); g.className = 'dragghost';
    const d = TOWERS[drag.k];
    g.appendChild(iconCanvas(60, c => { c.fillStyle = 'rgba(29,21,23,0.85)'; c.strokeStyle = d.color; c.lineWidth = 2.5; c.beginPath(); c.roundRect(-27, -27, 54, 54, 12); c.fill(); c.stroke();
      Mascot.setLevel(1); Mascot.drawRig(c, 0, 20, 0.36, Mascot.newState(), Mascot.CFG[MK[drag.k]], 0, true); }));
    document.body.appendChild(g); drag.ghost = g;
    hint('Drop it on the board');
  }
  function dropPoint(e) { return { clientX: e.clientX, clientY: e.clientY - drag.lift }; }
  function moveDrag(e) {
    const p = dropPoint(e);
    drag.ghost.style.left = p.clientX + 'px'; drag.ghost.style.top = p.clientY + 'px';
    const a = anchorFromEvent(p);
    S.pending = a;
    drag.ghost.classList.toggle('bad', !!a && !canPlace(a.c, a.r));
  }
  function endDrag(e) {
    const dg = drag; drag = null;
    if (!dg || !dg.active) return;
    dragDone = true; setTimeout(() => { dragDone = false; }, 400);   // swallow the click the browser sends after a drag
    if (dg.ghost) dg.ghost.remove();
    const a = e ? anchorFromEvent({ clientX: e.clientX, clientY: e.clientY - dg.lift }) : null;
    const d = TOWERS[dg.k];
    if (a && canPlace(a.c, a.r) && S.coins >= d.cost && !S.over) { placeTower(dg.k, a.c, a.r); SFX.play('place'); hint(''); }
    else if (a) hint(S.coins < d.cost ? 'Not enough energy' : whyBlocked(a.c, a.r));
    else hint('');
    S.build = null; S.pending = null; panelKey = '';
  }

  ORDER.forEach((k, i) => {
    const d = TOWERS[k], b = document.createElement('button');
    b.type = 'button'; b.className = 'tbtn'; b.id = 'tb-' + k; b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', `${d.name}, ${d.cost} energy`); b.title = d.name;
    b.style.setProperty('--tc', d.color);
    b.appendChild(iconCanvas(96, g => { Mascot.setLevel(1); Mascot.drawRig(g, 0, 40, 0.68, Mascot.newState(), Mascot.CFG[MK[k]], 0, true); }));
    const nm = document.createElement('span'); nm.className = 'nm';
    nm.innerHTML = `<span>${d.name} <kbd>${i + 1}</kbd></span><span class="cost">${ICON('bolt')}${ICON('lock')}<span class="n">${d.cost}</span></span>`;
    const rl = document.createElement('span'); rl.className = 'rl';
    rl.innerHTML = (d.premium ? '<span class="prem">Premium</span> ' : '') + `<span class="role">${d.role}</span>`;
    if (d.premium) b.classList.add('premium');
    b.append(nm, rl);
    b.addEventListener('click', e => { if (dragDone) { dragDone = false; return; } pickBuild(k); });
    b.addEventListener('pointerdown', e => {
      if (b.disabled || S.over || !S.started || !unlocked(k)) return;
      drag = { k, b, id: e.pointerId, x0: e.clientX, y0: e.clientY, lift: e.pointerType === 'mouse' ? 0 : 52, active: false, ghost: null };
      try { b.setPointerCapture(e.pointerId); } catch (_) {}
    });
    b.addEventListener('pointermove', e => {
      if (!drag || drag.b !== b || e.pointerId !== drag.id) return;
      if (!drag.active && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 10) startDrag();
      if (drag.active) moveDrag(e);
    });
    b.addEventListener('pointerup', e => { if (drag && drag.b === b) endDrag(e); });
    b.addEventListener('pointercancel', () => { if (drag && drag.b === b) endDrag(null); });
    $('build').appendChild(b);
  });

  const erows = {};
  ETYPES.forEach(k => {
    const d = ENEMIES[k], li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.className = 'erow idle';
    b.title = `${d.name} · ${d.short} · ${d.pts} pt${d.pts > 1 ? 's' : ''}`;
    b.appendChild(iconCanvas(48, g => { const sc = Math.min(1.6, 17 / d.r) * (k === 'smoke' || k === 'dia' ? 0.85 : 1); g.scale(sc, sc); enemyShape(g, k, d.r, 0.3, 0); }));
    const tx = document.createElement('span'); tx.className = 'en'; tx.textContent = d.name;
    const cnt = document.createElement('span'); cnt.className = 'ec';
    b.append(tx, cnt);
    b.addEventListener('click', () => { S.fact = { kind: 'enemy', key: k }; S.sel = null; panelKey = ''; });
    li.appendChild(b); $('elist').appendChild(li);
    const chip = document.createElement('button'); chip.type = 'button'; chip.className = 'echip'; chip.hidden = true;
    chip.appendChild(iconCanvas(32, g => { const sc = Math.min(1.2, 12 / d.r) * (k === 'smoke' || k === 'dia' ? 0.85 : 1); g.scale(sc, sc); enemyShape(g, k, d.r, 0.3, 0); }));
    const cc = document.createElement('span'); cc.textContent = '0'; chip.appendChild(cc);
    chip.setAttribute('aria-label', d.name);
    chip.addEventListener('click', () => { S.fact = { kind: 'enemy', key: k }; S.sel = null; panelKey = ''; if (!ctxOn) hint(`${d.name} · ${d.short}`); });
    $('echips').appendChild(chip);
    erows[k] = { row: b, cnt, last: '', chip, cc };
  });

  const speedBtns = [];
  for (let i = 1; i <= 5; i++) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '×' + i; b.setAttribute('aria-pressed', String(i === 1));
    b.addEventListener('click', () => { speedPref = i; });
    speedBtns.push(b); $('speed').appendChild(b);
  }
  const pauseBtn = document.createElement('button'); pauseBtn.type = 'button'; pauseBtn.className = 'pause'; pauseBtn.textContent = 'Pause';
  pauseBtn.addEventListener('click', () => { if (S.started && !S.over) { S.paused = !S.paused; SFX.duck(S.paused); } });
  const dock = $('dock'), dockQ = window.matchMedia('(max-width: 920px), (max-width: 1100px) and (max-height: 520px) and (orientation: landscape)');
  const landQ = window.matchMedia('(max-width: 1100px) and (max-height: 520px) and (orientation: landscape)');
  // Fit to screen: reserve the space above the board and the space the tower buttons need, and give the board the rest.
  // Desktop: tower row under the board. Portrait phone or tablet: dock pinned to the bottom. Phone sideways: dock at the side.
  // On upright phones and tablets a strip under the board (#ctx) shows tower actions and facts, so nothing covers the board.
  // Very short screens have no room for it and keep the small popover on the board.
  const ctxMin = () => window.innerHeight < 740 ? 134 : 146;
  let ctxOn = false;
  function fitBoard() {
    const st = $('stagebox'), bottomDock = dockQ.matches && !landQ.matches;
    ctxOn = bottomDock && window.innerHeight >= 600;
    $('ctx').hidden = !ctxOn; document.body.classList.toggle('ctx-on', ctxOn);
    $('app').style.paddingBottom = bottomDock ? (dock.offsetHeight + 8) + 'px' : '';
    const above = $('gfr').getBoundingClientRect(), stats = document.querySelector('.stats').getBoundingClientRect();
    const top = bottomDock ? Math.max(above.bottom, stats.bottom) + 8 : st.getBoundingClientRect().top + window.scrollY;
    const padB = parseFloat(getComputedStyle($('app')).paddingBottom) || 16;
    const below = landQ.matches ? 8 : bottomDock ? dock.offsetHeight + 46 + (ctxOn ? ctxMin() + 8 : 0) + 12 : dock.offsetHeight + 20 + padB;
    st.style.setProperty('--reserve', Math.round(top + below) + 'px');
    layout();
    const side = document.querySelector('aside');
    if (dockQ.matches) side.style.removeProperty('--aside-h');
    else side.style.setProperty('--aside-h', Math.max(260, window.innerHeight - (side.getBoundingClientRect().top + window.scrollY) - padB - 2) + 'px');
    popKey = ''; ctxKey = '';
  }
  const fitDock = fitBoard;
  if (window.ResizeObserver) { const ro = new ResizeObserver(fitBoard); ro.observe(dock); ro.observe(document.querySelector('.stats')); ro.observe($('gfr')); }
  window.addEventListener('resize', fitBoard); window.addEventListener('orientationchange', () => setTimeout(fitBoard, 250));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBoard);
  fitBoard();
  // Phone menu sheet. Opening it pauses a running wave; closing it resumes, unless the player picked an action that has its own dialog.
  let menuPaused = false;
  const sheetBg = $('sheetbg');
  function openMenu() {
    if (S.started && !S.over && !S.paused) { pauseBtn.click(); menuPaused = true; }
    document.body.classList.add('menu-open'); sheetBg.hidden = false; $('mmore').setAttribute('aria-expanded', 'true'); $('mclose').focus({ preventScroll: true });
  }
  function closeMenu(resume = true) {
    if (!document.body.classList.contains('menu-open')) return;
    document.body.classList.remove('menu-open'); sheetBg.hidden = true; $('mmore').setAttribute('aria-expanded', 'false');
    if (resume && menuPaused && S.paused) pauseBtn.click();
    menuPaused = false;
  }
  $('mmore').addEventListener('click', openMenu);
  $('mclose').addEventListener('click', () => closeMenu());
  sheetBg.addEventListener('click', () => closeMenu());
  for (const id of ['restart', 'tohome', 'guide']) $(id).addEventListener('click', () => closeMenu(false), { capture: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) closeMenu(); });
  dockQ.addEventListener && dockQ.addEventListener('change', () => { if (!dockQ.matches) closeMenu(); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fitBoard);
  const startOrResume = () => { if (S.paused && S.started && !S.over) pauseBtn.click(); else startWave(); };
  $('mstart').addEventListener('click', startOrResume);
  $('mrestart').addEventListener('click', showRestart);
  $('mguide').addEventListener('click', () => showGuide());
  $('guide').addEventListener('click', () => showGuide());
  $('restart').addEventListener('click', showRestart);
  $('tohome').addEventListener('click', askHome);
  $('mhome').addEventListener('click', askHome);
  $('mspeed').addEventListener('click', () => { speedPref = speedPref % 5 + 1; });
  $('mpause').addEventListener('click', () => pauseBtn.click());
  const noChips = document.createElement('span'); noChips.className = 'none'; noChips.textContent = 'Next wave';
  const pv = { key: '', n: {} };
  $('echips').prepend(noChips);
  const musicBtn = $('musicBtn'), sfxBtn = $('sfxBtn');
  const soundLabels = () => {
    for (const [b, on, nm] of [[musicBtn, SFX.musicOn, 'Music'], [sfxBtn, SFX.sfxOn, 'Effects']]) {
      b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', nm); b.title = nm + (on ? ' on' : ' off');
    }
  };
  musicBtn.addEventListener('click', () => { SFX.init(); SFX.toggleMusic(); if (S.started) SFX.startMusic(); soundLabels(); });
  sfxBtn.addEventListener('click', () => { SFX.init(); SFX.toggleSfx(); soundLabels(); SFX.play('place'); });
  soundLabels();
  // Browsers only allow audio after the player interacts, so wake it on the first tap or key.
  window.addEventListener('pointerdown', () => SFX.init(), { passive: true });
  window.addEventListener('keydown', () => SFX.init());
  $('speed').appendChild(pauseBtn);

  $('auto').checked = autoPref;
  $('auto').addEventListener('change', e => {
    autoPref = e.target.checked;
    try { localStorage.setItem('rtd-auto', autoPref ? '1' : '0'); } catch (err) {}
    if (autoPref && S.started && !S.inWave && !S.over && S.autoT < 0 && !(TUT && TUT.step <= 2)) S.autoT = WAVE_GAP;
    if (!autoPref) S.autoT = -1;
  });
  $('start').addEventListener('click', startOrResume);

  function pickBuild(k) {
    if (S.over || !S.started || !unlocked(k)) return;
    S.build = S.build === k ? null : k; S.sel = null; S.pending = null;
    if (S.build && !ctxOn && window.matchMedia('(pointer: coarse)').matches) hint(`Tap the board twice to place ${TOWERS[k].name}, or drag it`);
    if (S.build) S.fact = { kind: 'tower', key: k };
    panelKey = '';
  }

  // ---------- Overlays ----------
  function setOv(html, wide) { ov.className = wide ? 'box wide' : 'box'; ov.innerHTML = html; overlay.classList.toggle('full', !S.started); overlay.hidden = false; overlay.scrollTop = 0; }
  function showTitle() { showHome(); }

  // ---------- Guided first game ----------
  // Runs on the first play (and from "How to play"): goal, build, start, watch, upgrade or clear.
  let TUT = null;
  const tutDone = () => { try { return localStorage.getItem('rtd-tut') === 'done'; } catch (e) { return false; } };
  function clearPulse() { document.querySelectorAll('.pulse').forEach(x => x.classList.remove('pulse')); }
  function suggestSpot(type) {
    const R = stats({ type, level: 1 }).range, pts = [];
    for (let d = 0; d < MAP.total; d += 15) pts.push(posAt(d));
    let best = null;
    for (let c = 0; c < COLS - 1; c++) for (let r = 0; r < ROWS - 1; r++) if (canPlace(c, r)) {
      const x = (c + 1) * C, y = (r + 1) * C; let v = 0;
      for (const q of pts) if (Math.hypot(q.x - x, q.y - y) <= R) v++;
      if (!best || v > best.v) best = { c, r, v };
    }
    return best;
  }
  function startTutorial() {
    TUT = { step: 0, t: 0, spot: suggestSpot('diet') };
    S.autoT = -1; S.banner = null;
    setOv(`
      <p class="eyebrow">How to play · 1 of 5</p>
      <h2>Protect the kidney</h2>
      <p>Threats travel along the blood vessel toward the kidney. Build towers beside the vessel to stop them.</p>
      <p>Each threat that gets through lowers the kidney’s function, shown as <b>eGFR</b> in the bar at the top. Lost function does not come back.</p>
      <p class="note">Spend wisely: a healthy kidney and unspent energy both add to your final score.</p>
      <div class="row" style="justify-content:center">
        <button class="btn primary" id="tut-next" type="button">Next</button>
        <button class="btn" id="tut-skip" type="button">Skip tutorial</button>
      </div>`);
    $('gfr').classList.add('pulse');
    $('tut-next').addEventListener('click', () => { overlay.hidden = true; tutStep(1); });
    $('tut-skip').addEventListener('click', () => { overlay.hidden = true; endTutorial(); });
    $('tut-next').focus();
  }
  function tutStep(n) {
    TUT.step = n; TUT.t = 0; clearPulse();
    const msg = {
      1: ['2 of 5 · Build', 'Drag <b>Healthy diet</b> onto the glowing spot. Or tap it, then tap the spot twice.'],
      2: ['3 of 5 · Start', 'Press <b>Start wave</b>. You can keep adding towers while the wave runs.'],
      3: ['4 of 5 · Watch', 'Anything that gets past your towers hits the kidney and lowers eGFR in the top bar.'],
      4: ['5 of 5 · Upgrade or clear', 'Tap your glowing tower to <b>Upgrade</b> it (up to level 3) or <b>Clear</b> it to get 60% of its energy back.'],
      5: ['You’re ready', 'Tap any mascot to hear what it knows. The <b>Field guide</b> shows which tower beats which threat.']
    }[n];
    const coach = $('coach');
    coach.innerHTML = `<span class="cm"><span class="ct">${msg[0]}</span>${msg[1]}</span><button type="button" class="cx">${n === 5 ? 'Got it' : 'Skip'}</button>`;
    coach.hidden = false;
    coach.querySelector('.cx').addEventListener('click', endTutorial);
    if (n === 1) $('tb-diet').classList.add('pulse');
    if (n === 2) { $('start').classList.add('pulse'); $('mstart').classList.add('pulse'); }
    if (n === 3) $('gfr').classList.add('pulse');
    if (n === 4) { TUT.tower = S.towers[0] || null; TUT.lv = TUT.tower ? TUT.tower.level : 0; S.sel = null; S.build = null; panelKey = ''; }
    placeCoach();
  }
  // Put the coach box on whichever edge (top or bottom) hides less of the vessel,
  // and never over the glowing build spot or the tower being taught.
  function placeCoach() {
    const coach = $('coach'); if (!TUT || coach.hidden) return;
    coach.classList.remove('low');
    const cr = cv.getBoundingClientRect(), bx = coach.getBoundingClientRect();
    if (!cr.height || !bx.height) return;
    const cw = cr.width / COLS, chh = cr.height / ROWS;
    const rows = Math.min(ROWS, Math.ceil((bx.height + 10) / chh));
    const c0 = Math.max(0, Math.floor((bx.left - cr.left) / cw)), c1 = Math.min(COLS - 1, Math.ceil((bx.right - cr.left) / cw) - 1);
    const on = (c, r) => MAP.path.has(c + ',' + r);
    const near = (c, r) => on(c - 1, r) || on(c + 1, r) || on(c, r - 1) || on(c, r + 1);
    const a = TUT.step === 1 ? TUT.spot : TUT.step === 4 ? TUT.tower : null;
    const k = MAP.kid, kid = (c, r) => k && (c + 1) * C > k.x - k.w / 2 && c * C < k.x + k.w / 2 && (r + 1) * C > k.y - k.h / 2 && r * C < k.y + k.h / 2;
    const keep = (c, r) => a && c >= a.c && c <= a.c + 1 && r >= a.r && r <= a.r + 1;
    const cost = r0 => {
      let v = 0;
      for (let r = r0; r < r0 + rows; r++) for (let c = c0; c <= c1; c++) v += keep(c, r) ? 100 : on(c, r) ? 3 : kid(c, r) ? 2 : near(c, r) ? 1 : 0;
      return v;
    };
    if (cost(ROWS - rows) < cost(0)) coach.classList.add('low');
  }
  window.addEventListener('resize', placeCoach);
  function endTutorial() {
    if (!TUT) return;
    TUT = null; $('coach').hidden = true; clearPulse();
    try { localStorage.setItem('rtd-tut', 'done'); } catch (e) {}
    if (autoPref && S.started && !S.inWave && !S.over && S.autoT < 0) S.autoT = WAVE_GAP;
  }
  function tutTick(dt) {
    if (!TUT) return;
    TUT.t += dt;
    if (TUT.step <= 2) S.autoT = -1;
    if (TUT.step === 1 && S.towers.length) tutStep(2);
    else if (TUT.step === 2 && S.inWave) tutStep(3);
    else if (TUT.step === 3 && TUT.t > 6) tutStep(S.towers.length ? 4 : 5);
    else if (TUT.step === 4) {
      const tw = TUT.tower, done = !tw || tw.level > TUT.lv || !S.towers.includes(tw);
      if (done || TUT.t > 25) tutStep(5);
    }
    else if (TUT.step === 5 && TUT.t > 10) endTutorial();
  }

  // ---------- Field guide ----------
  const BEST = {
    diet: 'Salt and Sugar swarms. A cheap, reliable all-rounder.',
    flush: 'Groups of threats, with splash damage. Triple damage to Dehydration.',
    reg: 'Fast threats. Slows everything it hits.',
    ex: 'Large swarms, with very rapid fire.',
    quit: 'Smoking: destroys it in one hit and clears its smoke.',
    screen: 'Hidden threats: reveals them and makes them take 35% more damage.',
    med: 'Armoured bosses: Hypertension, Diabetes and Obesity.'
  };
  const BEATEN = {
    salt: 'Healthy diet or Exercise.',
    sugar: 'Healthy diet, or Hydration splash.',
    dehyd: 'Hydration deals triple damage; BP control slows it.',
    pain: 'Slow it with BP control, then finish it with Exercise.',
    smoke: 'Slows nearby towers and hides others. Quit smoking destroys it in one hit.',
    obese: 'Splits into Salt and Sugar. Hydration splash catches the pieces.',
    hyp: 'Armoured boss. Prescribed Medication ignores armour.',
    dia: 'Heavily armoured boss. Prescribed Medication, helped by Health screening.'
  };
  function showGuide() {
    const fromTitle = !S.started, wasPaused = S.paused;
    if (S.started && !S.over) S.paused = true;
    setOv(`
      <p class="eyebrow">Field guide</p>
      <h2>Towers and threats</h2>
      <div class="guide-sec"><h3>Towers</h3>
        <table class="guide"><thead><tr><th></th><th>Tower</th><th>Cost</th><th>Best against</th></tr></thead><tbody>
        ${ORDER.map(k => { const d = TOWERS[k]; return `<tr><td class="ic" data-t="${k}"></td><td><b>${d.name}</b>${d.premium ? `<small>Unlocks at stage ${d.unlock}</small>` : ''}</td><td class="num">${d.cost}</td><td>${BEST[k]}</td></tr>`; }).join('')}
        </tbody></table></div>
      <div class="guide-sec"><h3>Threats</h3>
        <table class="guide"><thead><tr><th></th><th>Threat</th><th>How to beat it</th></tr></thead><tbody>
        ${ETYPES.map(k => { const d = ENEMIES[k]; return `<tr><td class="ic" data-e="${k}"></td><td><b>${d.name}</b><small>${d.short}</small></td><td>${BEATEN[k]}</td></tr>`; }).join('')}
        </tbody></table></div>
      <div class="guide-sec"><h3>Difficulty</h3>
        <table class="guide"><tbody>
        ${Object.values(MODES).map(m => `<tr><td><b>${m.name}</b><small>${m.who}</small></td><td>${m.coins} starting energy. Enemies get ${Math.round(m.growth * 100)}% tougher each wave.</td></tr>`).join('')}
        </tbody></table></div>
      <p class="note">Your score: points for every threat stopped, plus a bonus for kidney function left and for energy you didn’t spend.</p>
      <div class="row" style="justify-content:center"><button class="btn primary" id="gclose" type="button">${fromTitle ? 'Back' : 'Back to game'}</button></div>`, true);
    ov.querySelectorAll('[data-t]').forEach(td => { const k = td.dataset.t; td.appendChild(iconCanvas(36, g => {
      g.fillStyle = '#1d1517'; g.strokeStyle = TOWERS[k].color; g.lineWidth = 2; g.beginPath(); g.roundRect(-16, -16, 32, 32, 7); g.fill(); g.stroke();
      Mascot.setLevel(1); Mascot.drawRig(g, 0, 12, 0.22, Mascot.newState(), Mascot.CFG[MK[k]], 0, false); })); });
    ov.querySelectorAll('[data-e]').forEach(td => { const k = td.dataset.e, d = ENEMIES[k]; td.appendChild(iconCanvas(36, g => { const sc = Math.min(1, 13 / d.r) * (k === 'smoke' || k === 'dia' ? 0.85 : 1); g.scale(sc, sc); enemyShape(g, k, d.r, 0.3, 0); })); });
    $('gclose').addEventListener('click', () => { if (fromTitle) showTitle(); else { overlay.hidden = true; S.paused = wasPaused; } });
    $('gclose').focus({ preventScroll: true });
  }
  function beginGame(opts = {}) {
    hideHome();
    reset(); overlay.hidden = true; overlay.classList.remove('full'); S.started = true;
    SFX.init(); SFX.setTrack('game'); SFX.startMusic();
    TUT = null; $('coach').hidden = true; clearPulse();
    if (opts.tutorial) { startTutorial(); return; }
    S.banner = { title: 'Stage 1 of 5', sub: `${MODES[mode].name} · wave 1 of 25 · ${MAP.turns}-turn vessel`, t: 2.6 };
    if (autoPref) S.autoT = FIRST_GAP;
  }
  const LIFE_TIP = {
    salt: 'In real life, most salt hides in sauces, soups and processed food.',
    sugar: 'In real life, sweet drinks are one of the easiest sources of sugar to cut.',
    dehyd: 'In real life, drink to thirst, and more in hot weather or when you are unwell.',
    pain: 'In real life, ask a doctor or pharmacist before taking painkillers such as ibuprofen often.',
    smoke: 'In real life, quitting helps at any age, and support makes it more likely to stick.',
    obese: 'In real life, regular activity and a balanced plate ease the load on the kidneys.',
    hyp: 'In real life, high blood pressure usually has no symptoms, so measure it regularly.',
    dia: 'In real life, yearly blood and urine checks catch kidney damage from diabetes early.'
  };
  const STAGE_DESC = { G1: 'normal', G2: 'mildly decreased', G3a: 'mildly to moderately decreased', G3b: 'moderately to severely decreased', G4: 'severely decreased', G5: 'kidney failure' };
  function showScore(won) {
    if (TUT) endTutorial();
    const g = Math.round(S.egfr), [st] = stageOf(g);
    const reached = Math.min(TOTAL_WAVES, (S.stage - 1) * PER_STAGE + S.waveInStage + (won ? 0 : 1));
    const stars = !won ? 0 : g >= 90 ? 3 : g >= 60 ? 2 : 1;
    const verdict = !won ? 'Kidney function fell below 15. In real life this is when dialysis or a transplant takes over, and people go on living with treatment.'
      : stars === 3 ? `Final eGFR ${g}: kidney function stayed ${STAGE_DESC[st]} (G1). A near-perfect defence.`
      : stars === 2 ? `Final eGFR ${g}: ${STAGE_DESC[st]} (G2). A strong result; the kidney took a little damage.`
      : `Final eGFR ${g}: ${STAGE_DESC[st]} (${st}). The kidney survived, but took real damage.`;
    const kidneyBonus = won ? g * 2 : 0, saveBonus = won ? Math.floor(S.coins / 10) : 0, total = S.score + kidneyBonus + saveBonus;
    // personal best per difficulty, kept on this device
    const pb = loadBest(), old = pb[mode] || { score: 0, stars: 0 }, isBest = total > (old.score || 0);
    pb[mode] = { score: Math.max(total, old.score || 0), stars: Math.max(stars, old.stars || 0) };
    saveBest(pb);
    // run report: which threats cost the most kidney function, and one tip for the worst
    const lost = ETYPES.map(k => [k, S.leakBy[k] || 0]).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
    const lostAll = lost.reduce((n, [, v]) => n + v, 0), pctOf = v => Math.round(v / lostAll * 100);
    const report = !lostAll ? `<div class="report"><h3>What got through</h3><p class="rep-tip" style="border:0;padding:0"><b>Nothing reached the kidney.</b> A perfect defence.</p></div>`
      : `<div class="report"><h3>What got through</h3>
        ${lost.slice(0, 3).map(([k, v]) => `<div class="rep-row"><span class="rep-ic" data-e="${k}"></span><span class="rep-nm">${ENEMIES[k].name}</span><span class="rep-bar"><i style="width:${Math.max(4, pctOf(v))}%"></i></span><span class="rep-n">${pctOf(v)}% · −${v} eGFR</span></div>`).join('')}
        <p class="rep-tip"><b>${ENEMIES[lost[0][0]].name} did ${pctOf(lost[0][1])}% of the damage.</b> In the game: ${BEATEN[lost[0][0]]} ${LIFE_TIP[lost[0][0]]}</p></div>`;
    const rows = ETYPES.map(k => {
      const d = ENEMIES[k], n = S.kills[k];
      return `<tr><td>${d.name}</td><td>${n}</td><td>${d.pts}</td><td>${n * d.pts}</td></tr>`;
    }).join('');
    setOv(`
      <p class="eyebrow">${won ? 'All 25 waves cleared' : `Ended on stage ${S.stage}, wave ${S.waveInStage + 1}`}</p>
      <h2>${won ? 'Kidney protected' : 'Kidney failure (G5)'}</h2>
      <div class="stars" role="img" aria-label="${stars} of 3 stars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}">★</span>`).join('')}</div>
      <p>${verdict}</p>
      ${report}
      <table class="score">
        <thead><tr><th>Threat</th><th>Stopped</th><th>Pts each</th><th>Points</th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr class="sub"><td>Threats stopped</td><td></td><td></td><td>${S.score}</td></tr>
          <tr class="sub"><td>Kidney bonus (eGFR × 2)</td><td></td><td></td><td>${kidneyBonus}</td></tr>
          <tr class="sub"><td>Saved energy (1 per 10 unspent)</td><td></td><td></td><td>${saveBonus}</td></tr>
          <tr><td>Total score</td><td></td><td></td><td>${total}</td></tr>
        </tfoot>
      </table>
      <p class="pbest${isBest ? ' new' : ''}">${isBest ? `New personal best on ${MODES[mode].name}` : `Personal best on ${MODES[mode].name}: ${(old.score || 0).toLocaleString('en')}`}</p>
      <p class="note">${MODES[mode].name} mode · wave ${reached} of 25 · ${S.leaked} threat${S.leaked === 1 ? '' : 's'} reached the kidney · ${Math.max(0, S.spentTotal)} energy spent on towers</p>
      <p class="note">Stars: ★★★ eGFR 90 or more (G1, normal) · ★★ 60–89 (G2, mildly decreased) · ★ survived with less.</p>
      <div class="row" style="justify-content:center">
        <button class="btn primary" id="again" type="button">Play again (${MODES[mode].name})</button>
        <button class="btn" id="change" type="button">Home menu</button>
      </div>`);
    ov.querySelectorAll('.rep-ic').forEach(el => { const k = el.dataset.e, d = ENEMIES[k]; el.appendChild(iconCanvas(26, g => { const sc = Math.min(1, 10 / d.r) * (k === 'smoke' || k === 'dia' ? 0.85 : 1); g.scale(sc, sc); enemyShape(g, k, d.r, 0.3, 0); })); });
    $('again').addEventListener('click', () => beginGame());
    $('change').addEventListener('click', goHome);
    $('again').focus({ preventScroll: true });
  }

  // ---------- Input ----------
  function cellFromEvent(e) {
    const r = cv.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    const lx = ROT ? fy * W : fx * W, ly = ROT ? (1 - fx) * H : fy * H;
    const c = Math.floor(lx / C), rr = Math.floor(ly / C);
    return c < 0 || c >= COLS || rr < 0 || rr >= ROWS ? null : { c, r: rr };
  }
  // where a board point sits on screen, as fractions of the canvas
  const toScreen = (x, y) => ROT ? { fx: (H - y) / H, fy: x / W } : { fx: x / W, fy: y / H };
  let hintT = null;
  function hint(msg) {
    const h = $('hint'); h.textContent = msg; h.hidden = !msg;
    clearTimeout(hintT); if (msg) hintT = setTimeout(() => { h.hidden = true; }, 2200);
  }
  // Towers occupy a 2×2 block; (c, r) is its top-left square.
  const towerAt = (c, r) => S.towers.find(t => c >= t.c && c <= t.c + 1 && r >= t.r && r <= t.r + 1);
  const cellFree = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS && !MAP.blocked(c, r) && !towerAt(c, r);
  const canPlace = (c, r) => cellFree(c, r) && cellFree(c + 1, r) && cellFree(c, r + 1) && cellFree(c + 1, r + 1);
  function anchorFromEvent(e) {
    const r = cv.getBoundingClientRect();
    const lx = (e.clientX - r.left) / r.width * W, ly = (e.clientY - r.top) / r.height * H;
    if (lx < 0 || ly < 0 || lx > W || ly > H) return null;
    return { c: Math.max(0, Math.min(COLS - 2, Math.round(lx / C) - 1)), r: Math.max(0, Math.min(ROWS - 2, Math.round(ly / C) - 1)) };
  }
  function whyBlocked(c, r) {
    const cells = [[c, r], [c + 1, r], [c, r + 1], [c + 1, r + 1]];
    if (cells.some(([a, b]) => MAP.path.has(a + ',' + b))) return 'Build beside the vessel, not on it';
    if (cells.some(([a, b]) => towerAt(a, b))) return 'Another tower is already there';
    return 'Can’t build there';
  }
  function placeTower(type, c, r) {
    const d = TOWERS[type];
    S.coins -= d.cost; S.spentTotal += d.cost;
    const t = { type, c, r, x: (c + 1) * C, y: (r + 1) * C, level: 1, cd: 0, spent: d.cost, kick: 0, face: 1, charging: false, st: Mascot.newState() };
    S.towers.push(t);
    return t;
  }

  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') S.hover = anchorFromEvent(e); });
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') S.hover = null; });
  cv.addEventListener('pointerdown', e => {
    if (S.over || !S.started) return;
    const tapCell = cellFromEvent(e); if (!tapCell) return;
    const ex = towerAt(tapCell.c, tapCell.r);
    const cell = anchorFromEvent(e); if (!cell) return;
    S.hover = cell;
    if (ex) {
      S.sel = S.sel === ex ? null : ex; S.build = null; S.pending = null; panelKey = '';
      S.fact = null;
      if (S.sel) { ex.quote = pickQuote(ex); if (ex.st.fireT < 0) ex.st.celT = 0; }
      return;
    }
    if (S.build) {
      const d = TOWERS[S.build];
      // Touch: the first tap previews the tower and its range, a second tap on the same square builds it.
      if (e.pointerType !== 'mouse') {
        const same = S.pending && S.pending.c === cell.c && S.pending.r === cell.r;
        if (!same) {
          S.pending = cell;
          hint(canPlace(cell.c, cell.r) ? (S.coins >= d.cost ? 'Tap again to build' : 'Not enough energy') : whyBlocked(cell.c, cell.r));
          return;
        }
      }
      if (canPlace(cell.c, cell.r) && S.coins >= d.cost) {
        S.pending = null; hint('');
        placeTower(S.build, cell.c, cell.r);
        if (S.coins < d.cost) S.build = null;
        SFX.play('place');
        panelKey = '';
      } else hint(canPlace(cell.c, cell.r) ? 'Not enough energy' : whyBlocked(cell.c, cell.r));
      return;
    }
    S.sel = null; S.pending = null; panelKey = '';
  });
  window.addEventListener('keydown', e => {
    if (!S.started || S.over) return;
    if (e.key >= '1' && e.key <= '7') { const k = ORDER[+e.key - 1]; if (S.coins >= TOWERS[k].cost) pickBuild(k); }
    else if (e.key === 'Escape') { S.build = null; S.sel = null; panelKey = ''; }
    else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); startWave(); }
  });

  function startWave() {
    if (!S.started || S.inWave || S.over) return;
    const n = waveNo(), w = buildWave(n, S.stage, S.waveInStage + 1);
    S.queue = w.q; S.mult = w.mult; S.spawnT = 0.6; S.inWave = true; S.autoT = -1;
    SFX.setIntensity(true); SFX.play('wave');
    S.banner = { title: `Wave ${S.waveInStage + 1} of 5`, sub: `Stage ${S.stage} · wave ${n} of 25`, t: 1.8 };
    const bosses = ['hyp', 'dia'].map(k => [k, S.queue.filter(q => q.type === k).length]).filter(([, c]) => c);
    if (bosses.length) bossEntrance(bosses);
  }
  // Boss wave: a red banner naming the bosses, a sting and boss music, a worried kidney,
  // and the first time each boss is met, the kidney says what it does.
  const BOSS_LINES = {
    hyp: 'High blood pressure scars my small arteries, and that pushes the pressure up even more.',
    dia: 'Diabetes is the leading cause of kidney failure, behind about 2 in 3 new cases in Singapore.'
  };
  function bossEntrance(bosses) {
    const names = bosses.map(([k, c]) => ENEMIES[k].name + (c > 1 ? ` ×${c}` : '')).join(' · ');
    S.banner = { title: bosses.reduce((a, [, c]) => a + c, 0) > 1 ? 'Bosses incoming' : 'Boss incoming', sub: names, t: 2.8, boss: true };
    S.kWorry = 2.8;
    SFX.bossIntro();
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem('rtd-boss-seen') || '[]'); } catch (e) {}
    const first = bosses.map(([k]) => k).find(k => !seen.includes(k));
    if (first) {
      S.kSay = { who: ENEMIES[first].name, text: BOSS_LINES[first], d: 2.8, t: 7 };   // speaks once the banner has gone
      try { localStorage.setItem('rtd-boss-seen', JSON.stringify(seen.concat(first))); } catch (e) {}
    }
  }

  // ---------- Simulation ----------
  function spawn(type, dist = 0, into = S.enemies) {
    const d = ENEMIES[type], hp = Math.round(d.hp * S.mult * ENEMY_HP), p = posAt(Math.max(0, dist));
    into.push({ type, d, hp, max: hp, dist: Math.max(0, dist), slowUntil: 0, slowMul: 1, x: p.x, y: p.y, spin: Math.random() * 6, ph: Math.random() * 6, lx: 1, ly: 0, hurtT: 0 });
    if (!S.seen.has(type)) { S.seen.add(type); if (!S.sel) { S.fact = { kind: 'enemy', key: type }; panelKey = ''; } }
    if ((type === 'hyp' || type === 'dia') && into === S.enemies) {
      SFX.play('bossSpawn');
      if (!S.banner) S.banner = { title: `${d.name} has arrived`, sub: d.short, t: 1.8, boss: true };
      if (!REDUCE_MOTION) S.rings.push({ x: p.x, y: p.y, r: d.r * 4, t: 0.7, boss: true });
    }
  }
  const hurt = (e, dmg, src) => {
    e.hurtT = 0.15;
    let bonus = 1;
    if (src === 'flush' && e.type === 'dehyd') bonus = HYDRATION_BONUS;
    if (src === 'quit' && e.type === 'smoke') { e.hp = 0; return; }   // Quit smoking destroys a Smoking enemy outright
    const armour = src === 'med' ? 0 : e.d.armor;
    e.hp -= Math.max(1, dmg * bonus * (1 + (e.mark || 0)) - armour);
  };
  const smokedAt = (x, y) => S.enemies.some(e => e.type === 'smoke' && !e.dead && !e.cleared && Math.hypot(e.x - x, e.y - y) <= SMOKE_R);
  // Screening marks enemies in range; Quit smoking and Screening both clear a smoker's cloud.
  function applySupport() {
    const sup = S.towers.filter(t => t.type === 'screen' || t.type === 'quit');
    for (const e of S.enemies) {
      e.mark = 0; e.cleared = false;
      for (const t of sup) {
        const st = stats(t), inR = Math.hypot(e.x - t.x, e.y - t.y) <= st.range;
        if (!inR) continue;
        if (t.type === 'screen') e.mark = Math.max(e.mark, st.mark);
        if (e.type === 'smoke') e.cleared = true;
      }
    }
  }

  function step(dt) {
    S.time += dt;
    if (S.banner) { S.banner.t -= dt; if (S.banner.t <= 0) S.banner = null; }
    S.kHit = Math.max(0, S.kHit - dt); S.kCheer = Math.max(0, S.kCheer - dt); S.kWorry = Math.max(0, (S.kWorry || 0) - dt);
    if (S.kSay) { if (S.kSay.d > 0) S.kSay.d -= dt; else { S.kSay.t -= dt; if (S.kSay.t <= 0) S.kSay = null; } }
    if (!S.inWave && S.autoT >= 0) { S.autoT -= dt; if (S.autoT < 0) startWave(); }
    if (S.inWave && S.queue.length) {
      S.spawnT -= dt;
      if (S.spawnT <= 0) { const n = S.queue.shift(); spawn(n.type); S.spawnT = S.queue.length ? S.queue[0].gap : 0; }
    }
    for (const e of S.enemies) {
      const m = S.time < e.slowUntil ? e.slowMul : 1;
      e.dist += e.d.speed * m * dt;
      e.spin += dt * (e.type === 'salt' ? 2.5 : 1);
      const p = posAt(e.dist), vx = p.x - e.x, vy = p.y - e.y, vl = Math.hypot(vx, vy);
      if (vl > 0.01) { const k = Math.min(1, dt * 10); e.lx += (vx / vl - e.lx) * k; e.ly += (vy / vl - e.ly) * k; }
      if (e.hurtT > 0) e.hurtT = Math.max(0, e.hurtT - dt);
      e.x = p.x; e.y = p.y;
      if (e.dist >= MAP.total) {
        e.dead = true; S.leaked++; S.leakBy[e.type] = (S.leakBy[e.type] || 0) + e.d.leak;
        S.egfr = Math.max(0, S.egfr - e.d.leak); S.kHit = 0.4; SFX.play(e.d.leak >= 5 ? 'leakBig' : 'leak');
        if (S.egfr < 15) { end(false); return; }
      }
    }
    applySupport();
    for (const t of S.towers) {
      const mc = Mascot.CFG[MK[t.type]], ms = t.st, td = TOWERS[t.type];
      t.cd -= dt; t.kick = Math.max(0, t.kick - dt);
      t.smoked = smokedAt(t.x, t.y);
      const st = stats(t);
      let best = null;
      for (const e of S.enemies) if (!e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= st.range && (!best || e.dist > best.dist)) best = e;
      // the mascot turns to face its target, then aims its prop and eyes at it
      if (best) { if (best.x < t.x - 10) t.face = -1; else if (best.x > t.x + 10) t.face = 1; }
      const px = t.x + t.face * mc.pivot[0] * MS, py = t.y + FEET + mc.pivot[1] * MS;
      let want = -0.12, lx = 1, ly = 0.05;
      if (best) {
        const dx = (best.x - px) * t.face, dy = best.y - py, dd = Math.hypot(dx, dy) || 1;
        want = Math.max(-1.2, Math.min(0.9, Math.atan2(dy, dx) + mc.aimBias)); lx = dx / dd; ly = dy / dd;
      }
      ms.aim += (want - ms.aim) * Math.min(1, dt * mc.aimSpeed);
      ms.look.x += (lx - ms.look.x) * Math.min(1, dt * 8); ms.look.y += (ly - ms.look.y) * Math.min(1, dt * 8);
      Mascot.tick(ms, mc, dt);
      ms.p = Mascot.pose(ms, mc, S.time);
      if (td.support) { if (best && t.cd <= 0 && ms.fireT < 0) { ms.fireT = 0; t.cd = 1.6; } continue; }
      if (!t.charging && t.cd <= 0 && best) {
        t.charging = true; ms.fireT = 0; ms.fired = false; if (mc.onStart) mc.onStart(ms);
        t.cd = st.rate * (t.smoked ? SMOKE_SLOW : 1);
      }
      if (!t.charging || ms.fireT < mc.wind) continue;
      t.charging = false;
      if (!best) continue;
      const u = mc.muzzle ? mc.muzzle(ms) : { x: mc.pivot[0] + Math.cos(ms.aim) * mc.reach, y: mc.pivot[1] + Math.sin(ms.aim) * mc.reach };
      const mw = Mascot.toWorld(t.x, t.y + FEET, MS, ms.p, u.x, u.y);
      t.kick = 0.15;
      if (t.type === 'flush') ms.tank = Math.max(0, ms.tank - 0.22);
      if (t.type === 'quit') ms.spray = 0.4;
      SFX.play('shot_' + t.type);
      if (t.type === 'flush') {
        const x0 = t.x + (mw.x - t.x) * t.face, y0 = mw.y;
        const T = Math.max(0.55, Math.min(1.0, Math.hypot(best.x - x0, best.y - y0) / 320));
        const pace = best.d.speed * (S.time < best.slowUntil ? best.slowMul : 1);
        const land = posAt(Math.min(MAP.total, best.dist + pace * T));
        S.shots.push({ mortar: true, x: x0, y: y0, x0, y0, x1: land.x, y1: land.y, t: 0, T, h: 70 + Math.hypot(land.x - x0, land.y - y0) * 0.18,
          from: t, tg: best, dmg: st.dmg, splash: st.splash, type: t.type, color: TOWERS[t.type].color });
        continue;
      }
      S.shots.push({ x: t.x + (mw.x - t.x) * t.face, y: mw.y, from: t, tg: best, dmg: st.dmg, splash: st.splash, slow: st.slow, slowDur: st.slowDur, type: t.type, color: TOWERS[t.type].color, spd: t.type === 'flush' ? 340 : t.type === 'med' ? 950 : t.type === 'ex' ? 620 : 480 });
    }
    for (const s of S.shots) {
      if (s.mortar) {
        s.t += dt; const k = Math.min(1, s.t / s.T);
        s.x = s.x0 + (s.x1 - s.x0) * k; s.y = s.y0 + (s.y1 - s.y0) * k - s.h * 4 * k * (1 - k);
        if (Math.random() < 0.35) S.drops.push({ x: s.x, y: s.y, vx: (Math.random() - 0.5) * 16, vy: 8, life: 0.25, max: 0.25, r: 1.4 });
        if (k >= 1) {
          s.done = true;
          let killed = false;
          for (const e of S.enemies) if (!e.dead && Math.hypot(e.x - s.x1, e.y - s.y1) <= s.splash) { hurt(e, s.dmg, s.type); if (e.hp <= 0) killed = true; }
          S.rings.push({ x: s.x1, y: s.y1, r: s.splash, t: 0.3, color: s.color, splash: true });
          for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * Math.random()), v = 50 + Math.random() * 80; S.drops.push({ x: s.x1, y: s.y1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, max: 0.45, r: 1.6 + Math.random() * 1.6 }); }
          SFX.play('splash');
          if (killed && s.from) s.from.st.pend = true;
        }
        continue;
      }
      if (s.tg.dead) { s.done = true; continue; }
      const dx = s.tg.x - s.x, dy = s.tg.y - s.y, dist = Math.hypot(dx, dy), mv = s.spd * dt;
      if (dist <= mv + s.tg.d.r * 0.5) {
        s.done = true;
        if (s.splash) {
          for (const e of S.enemies) if (!e.dead && Math.hypot(e.x - s.tg.x, e.y - s.tg.y) <= s.splash) hurt(e, s.dmg, s.type);
          S.rings.push({ x: s.tg.x, y: s.tg.y, r: s.splash, t: 0.3, color: s.color });
          SFX.play('splash');
        } else hurt(s.tg, s.dmg, s.type);
        if (s.from && s.tg.hp <= 0) s.from.st.pend = true;
        if (s.slow) { s.tg.slowUntil = S.time + s.slowDur; s.tg.slowMul = 1 - s.slow; }
      } else { s.x += dx / dist * mv; s.y += dy / dist * mv; }
    }
    const born = [];
    for (const e of S.enemies) if (!e.dead && e.hp <= 0) {
      e.dead = true; S.coins += e.d.reward; S.kills[e.type]++; S.score += e.d.pts;
      SFX.play(e.d.r >= 16 ? 'killBig' : 'kill');
      if (e.type === 'obese') { SFX.play('split'); ['salt', 'sugar', 'salt', 'sugar'].forEach((k, i) => spawn(k, e.dist - i * 14, born)); }
    }
    S.enemies = S.enemies.filter(e => !e.dead).concat(born);
    S.shots = S.shots.filter(s => !s.done);
    for (const r of S.rings) r.t -= dt;
    S.rings = S.rings.filter(r => r.t > 0);
    for (const q of S.drops) { q.life -= dt; q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
    S.drops = S.drops.filter(q => q.life > 0);

    if (S.inWave && !S.queue.length && !S.enemies.length) waveCleared();
  }

  function waveCleared() {
    const n = waveNo();
    S.inWave = false; S.waveInStage++; S.coins += 10 + n * 2; SFX.setIntensity(false); SFX.setBoss(false); S.kCheer = 0.9;
    if (S.waveInStage >= PER_STAGE) {
      if (S.stage >= STAGES) { end(true); return; }
      const back = S.towers.reduce((a, t) => a + t.spent, 0);
      S.coins += back; S.towers = []; S.sel = null; S.build = null; S.shots = [];
      S.stage++; S.waveInStage = 0;
      MAP = genMap(TURNS[S.stage - 1]);
      snapStage();
      SFX.play('stage');
      const fresh = ORDER.filter(k => TOWERS[k].unlock === S.stage).map(k => TOWERS[k].name);
      S.banner = { title: `Stage ${S.stage - 1} cleared`, sub: fresh.length ? `Unlocked: ${fresh.join(' and ')} · new ${MAP.turns}-turn vessel` : `New ${MAP.turns}-turn vessel · ${back} energy refunded`, t: 3.4 };
      panelKey = '';
      if (autoPref) S.autoT = STAGE_GAP;
    } else if (autoPref) S.autoT = WAVE_GAP;
  }

  function end(won) {
    if (S.over) return;
    S.over = true; S.inWave = false; S.build = null; S.sel = null; S.autoT = -1;
    SFX.setIntensity(false); SFX.setBoss(false); SFX.play(won ? 'win' : 'lose');
    showScore(won);
  }

  // ---------- Drawing ----------
  function beanPath(g, x, y, w, h) {
    g.beginPath();
    g.moveTo(x - w * 0.02, y - h * 0.5);
    g.bezierCurveTo(x + w * 0.42, y - h * 0.52, x + w * 0.56, y - h * 0.15, x + w * 0.5, y + h * 0.04);
    g.bezierCurveTo(x + w * 0.46, y + h * 0.38, x + w * 0.16, y + h * 0.52, x - w * 0.1, y + h * 0.48);
    g.bezierCurveTo(x - w * 0.46, y + h * 0.44, x - w * 0.56, y + h * 0.16, x - w * 0.24, y + h * 0.08);
    g.bezierCurveTo(x - w * 0.12, y + h * 0.04, x - w * 0.12, y - h * 0.05, x - w * 0.24, y - h * 0.09);
    g.bezierCurveTo(x - w * 0.56, y - h * 0.17, x - w * 0.46, y - h * 0.48, x - w * 0.02, y - h * 0.5);
    g.closePath();
  }
  const SCARS = [-2.4, -1.9, -1.35, -0.8, -0.25, 0.3, 0.85, 1.4, 1.95, 2.45, -2.15, 2.2];
  // The kidney base, drawn in the mascot style: ink outline, glossy gradient and a face that reacts to the game.
  const PLASTERS = [[-0.27, -0.3, 0.5], [0.06, 0.36, -0.4], [-0.3, 0.27, -0.6], [0.33, 0.22, 0.6], [-0.04, -0.4, -0.3], [0.3, -0.36, 0.45]];
  function drawKidney(ctx = mainCtx, kid = MAP.kid, tt = S.time) {
    const { x, y, w, h } = kid, t = tt, g = S.egfr, K = '#4a171c';
    const hit = S.kHit > 0 ? S.kHit / 0.4 : 0, cheer = S.kCheer > 0 ? S.kCheer / 0.9 : 0;
    const mood = S.over && g < 15 ? 'ko' : hit > 0.25 ? 'hit' : S.kWorry > 0 && g >= 30 ? 'worried' : cheer > 0 ? 'cheer' : g >= 60 ? 'happy' : g >= 30 ? 'worried' : 'sad';
    const tube = (draw, outer, inner, col) => { draw(); ctx.strokeStyle = K; ctx.lineWidth = outer; ctx.stroke(); draw(); ctx.strokeStyle = col; ctx.lineWidth = inner; ctx.stroke(); };
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // ureter leaving the hilum, behind the body
    tube(() => { ctx.beginPath(); ctx.moveTo(x - w * 0.14, y + h * 0.05); ctx.bezierCurveTo(x - w * 0.27, y + h * 0.3, x - w * 0.1, y + h * 0.5, x - w * 0.18, y + h * 0.62); }, 14, 8, '#e8c9a0');
    // breathing, a flinch when hit and a hop when a wave is cleared
    const br = Math.sin(t * 2) * 0.014 * (REDUCE_MOTION ? 0.4 : 1);
    const hop = cheer > 0 ? -16 * Math.sin(Math.PI * Math.min(1, (1 - cheer) / 0.5)) : 0;
    const shake = hit > 0 ? Math.sin(t * 70) * 3 * hit : 0;
    const bx = x, by = y + h * 0.48;
    ctx.translate(bx + shake, by + hop); ctx.scale(1 + br + hit * 0.05, 1 - br - hit * 0.07); ctx.translate(-bx, -by);
    // body
    beanPath(ctx, x, y, w, h);
    const gr = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2); gr.addColorStop(0, '#e2625b'); gr.addColorStop(1, '#a8343b');
    ctx.fillStyle = gr; ctx.fill();
    if (hit > 0) { ctx.fillStyle = `rgba(255,235,230,${0.4 * hit})`; ctx.fill(); }
    ctx.lineWidth = 5; ctx.strokeStyle = K; ctx.stroke();
    // shine
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.ellipse(x + w * 0.2, y - h * 0.33, w * 0.13, h * 0.035, -0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.arc(x + w * 0.34, y - h * 0.25, w * 0.025, 0, Math.PI * 2); ctx.fill();
    // hilum, where the vessel enters and the ureter leaves
    ctx.fillStyle = '#e7c9a8'; ctx.strokeStyle = K; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x - w * 0.12, y, w * 0.09, h * 0.08, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // plasters appear as kidney function is lost
    const nP = Math.min(PLASTERS.length, Math.floor((100 - g) / 14));
    for (let i = 0; i < nP; i++) {
      const [fx, fy, ang] = PLASTERS[i];
      ctx.save(); ctx.translate(x + fx * w, y + fy * h); ctx.rotate(ang);
      ctx.fillStyle = '#e8c39a'; ctx.strokeStyle = K; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-15, -5, 30, 10, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f6dfc4'; ctx.fillRect(-5, -3.5, 10, 7);
      ctx.fillStyle = 'rgba(74,23,28,0.35)';
      for (const [dx, dy] of [[-11, -1.5], [-9, 1.5], [9, -1.5], [11, 1.5]]) { ctx.beginPath(); ctx.arc(dx, dy, 0.9, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    // face: eyes follow the threat closest to reaching the kidney
    const ex1 = x + w * 0.11, ex2 = x + w * 0.31, ey = y - h * 0.1, mx = x + w * 0.21, my = y + h * 0.04;
    let lx = -1, ly = 0;
    const lead = S.enemies.reduce((a, e) => !a || e.dist > a.dist ? e : a, null);
    if (lead) { const dx = lead.x - (ex1 + ex2) / 2, dy = lead.y - ey, d = Math.hypot(dx, dy) || 1; lx = dx / d; ly = dy / d; }
    const blinking = (t % 4.3) < 0.12;
    ctx.strokeStyle = K; ctx.lineWidth = 3;
    for (const ex of [ex1, ex2]) {
      if (mood === 'ko') {
        ctx.beginPath(); ctx.moveTo(ex - 6, ey - 6); ctx.lineTo(ex + 6, ey + 6); ctx.moveTo(ex + 6, ey - 6); ctx.lineTo(ex - 6, ey + 6); ctx.stroke(); continue;
      }
      if (mood === 'hit') {
        const s = ex === ex1 ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(ex - 6 * s, ey - 6); ctx.lineTo(ex + 5 * s, ey); ctx.lineTo(ex - 6 * s, ey + 6); ctx.stroke(); continue;
      }
      if (mood === 'cheer') { ctx.beginPath(); ctx.arc(ex, ey + 4, 7, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); continue; }
      const open = blinking ? 0.12 : mood === 'sad' ? 0.75 : 1;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, 9, 12 * open, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      if (open > 0.3) {
        const px = ex + lx * 3.6, py = ey + ly * 3.6;
        ctx.fillStyle = '#1d1517'; ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px + 1.8, py - 2.2, 1.7, 0, Math.PI * 2); ctx.fill();
      }
      if (mood === 'sad') { ctx.strokeStyle = K; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ex - 9, ey - 12 * open + 2); ctx.lineTo(ex + 9, ey - 12 * open + 2); ctx.stroke(); }
    }
    // eyebrows when worried or sad: raised in the middle
    if (mood === 'worried' || mood === 'sad') {
      ctx.strokeStyle = K; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ex1 - 9, ey - 15); ctx.lineTo(ex1 + 7, ey - 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex2 + 9, ey - 15); ctx.lineTo(ex2 - 7, ey - 20); ctx.stroke();
    }
    // cheeks
    if (mood === 'happy' || mood === 'cheer') { ctx.fillStyle = 'rgba(255,140,150,0.55)'; for (const cx of [ex1 - 6, ex2 + 7]) { ctx.beginPath(); ctx.ellipse(cx, my - 3, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill(); } }
    // mouth
    ctx.strokeStyle = K; ctx.lineWidth = 3;
    if (mood === 'cheer') { ctx.fillStyle = '#5a1a20'; ctx.beginPath(); ctx.moveTo(mx - 10, my - 3); ctx.quadraticCurveTo(mx, my + 14, mx + 10, my - 3); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (mood === 'happy') { ctx.beginPath(); ctx.moveTo(mx - 8, my - 1); ctx.quadraticCurveTo(mx, my + 7, mx + 8, my - 1); ctx.stroke(); }
    else if (mood === 'worried') { ctx.beginPath(); ctx.moveTo(mx - 7, my + 2); ctx.quadraticCurveTo(mx - 3.5, my - 2, mx, my + 2); ctx.quadraticCurveTo(mx + 3.5, my + 6, mx + 7, my + 2); ctx.stroke(); }
    else if (mood === 'sad') { ctx.beginPath(); ctx.moveTo(mx - 8, my + 5); ctx.quadraticCurveTo(mx, my - 3, mx + 8, my + 5); ctx.stroke(); }
    else if (mood === 'hit') { ctx.beginPath(); ctx.moveTo(mx - 8, my + 2); for (let i = 1; i <= 4; i++) ctx.lineTo(mx - 8 + i * 4, my + (i % 2 ? -2 : 2)); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(mx - 8, my + 2); ctx.bezierCurveTo(mx - 4, my - 4, mx + 4, my + 8, mx + 8, my + 2); ctx.stroke(); }
    // sweat drop when struggling
    if (mood === 'sad' || mood === 'worried') {
      const sl = (t * 14) % 18;
      ctx.globalAlpha = 1 - sl / 18; ctx.fillStyle = '#9fd3f5'; ctx.strokeStyle = K; ctx.lineWidth = 2;
      const sx0 = x + w * 0.42, sy0 = y - h * 0.24 + sl;
      ctx.beginPath(); ctx.moveTo(sx0, sy0 - 8); ctx.bezierCurveTo(sx0 + 6, sy0, sx0 + 5, sy0 + 6, sx0, sy0 + 6); ctx.bezierCurveTo(sx0 - 5, sy0 + 6, sx0 - 6, sy0, sx0, sy0 - 8); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function ring(x, y, r, color) {
    ctx.fillStyle = color + '1f'; ctx.strokeStyle = color + 'aa'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  const INK_DK = '#16080c';
  function drawTower(t, ghost) {
    const d = TOWERS[t.type], half = C * 0.9;
    ctx.save();
    if (ghost) ctx.globalAlpha = 0.6;
    // a glossy pad in the tower's colour, inked like the mascots
    const pad = (dy) => { ctx.beginPath(); ctx.roundRect(t.x - half + 2, t.y - half + 2 + dy, half * 2 - 4, half * 2 - 6, 20); };
    ctx.lineWidth = 4; ctx.strokeStyle = INK_DK; ctx.fillStyle = INK_DK; pad(1.5); ctx.fill(); pad(0); ctx.stroke();
    ctx.fillStyle = '#3a1f28'; ctx.fill(); ctx.fillStyle = d.color + (S.sel === t ? '80' : '4d'); ctx.fill();
    ctx.strokeStyle = S.sel === t ? '#fff3e6' : d.color; ctx.lineWidth = S.sel === t ? 3 : 2; ctx.beginPath(); ctx.roundRect(t.x - half + 5, t.y - half + 5, half * 2 - 10, half * 2 - 12, 16); ctx.stroke();
    const st = t.st || ghostState(t.type);
    Mascot.setLevel(t.level || 1);
    ctx.translate(t.x, 0); ctx.scale(t.face || 1, 1); ctx.translate(-t.x, 0);
    Mascot.drawRig(ctx, t.x, t.y + FEET, MS, st, Mascot.CFG[MK[t.type]], S.time, true);
    ctx.restore();
    if (!ghost && t.smoked) {
      ctx.fillStyle = 'rgba(150,140,145,0.45)';
      ctx.beginPath(); ctx.roundRect(t.x - half, t.y - half, half * 2, half * 2, 18); ctx.fill();
    }
    if (!ghost) for (let i = 0; i < t.level; i++) {
      ctx.fillStyle = d.color; ctx.strokeStyle = '#1d1517'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(t.x + half - 10 - i * 11, t.y - half + 10, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  function upright(x, y) { ctx.save(); ctx.translate(x, y); if (ROT) ctx.rotate(-Math.PI / 2); }
  function hpBar(e) {
    if (e.hp >= e.max) return;
    const w = Math.max(20, e.d.r * 2.2), f = Math.max(0, e.hp / e.max), top = -e.d.r * (e.type === 'dia' ? 1.55 : 1) - 11;
    upright(e.x, e.y);
    ctx.fillStyle = INK_DK; ctx.beginPath(); ctx.roundRect(-w / 2 - 2, top - 2, w + 4, 9, 4.5); ctx.fill();
    ctx.fillStyle = f > 0.5 ? P.good : f > 0.25 ? P.warn : P.bad; ctx.beginPath(); ctx.roundRect(-w / 2, top, Math.max(3, w * f), 5, 2.5); ctx.fill();
    ctx.restore();
  }
  function drawEnemy(e) {
    upright(e.x, e.y);
    if (S.time < e.slowUntil) { ctx.strokeStyle = '#c79be6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, e.d.r + 5, 0, Math.PI * 2); ctx.stroke(); }
    enemyShape(ctx, e.type, e.d.r, e.spin, S.time, e);
    ctx.restore();
    hpBar(e);
  }
  // A drifting cloud drawn over the enemies, so whatever travels inside it is hard to see.
  function drawSmoke(e) {
    const t = S.time, seed = e.spin;
    ctx.save();
    if (e.cleared) ctx.globalAlpha = 0.18;
    ctx.fillStyle = 'rgba(128,120,126,0.10)';
    ctx.beginPath(); ctx.arc(e.x, e.y, SMOKE_R, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + t * 0.35 + seed, rr = SMOKE_R * (0.25 + 0.4 * ((i * 37) % 10) / 10);
      const px = e.x + Math.cos(a) * rr, py = e.y + Math.sin(a) * rr * 0.85;
      const size = 18 + ((i * 53) % 7) * 3 + Math.sin(t * 1.5 + i) * 3;
      ctx.fillStyle = `rgba(${150 + (i % 3) * 12},${142 + (i % 3) * 12},${148 + (i % 3) * 12},0.62)`;
      ctx.beginPath(); ctx.arc(px, py, size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(160,152,158,0.7)';
    ctx.beginPath(); ctx.arc(e.x, e.y, 22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // keep the smoker itself readable on top of its own cloud
    upright(e.x, e.y); enemyShape(ctx, 'smoke', e.d.r, e.spin, S.time, e); ctx.restore();
    hpBar(e);
  }
  function drawShot(s) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.fillStyle = s.color;
    if (s.type === 'flush' && s.mortar) { ctx.strokeStyle = '#1d4f7a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-2, -2, 2.2, 0, Math.PI * 2); ctx.fill(); }
    else if (s.type === 'flush') { ctx.beginPath(); ctx.moveTo(0, -7); ctx.bezierCurveTo(5, -1, 5, 5, 0, 5); ctx.bezierCurveTo(-5, 5, -5, -1, 0, -7); ctx.fill(); }
    else if (s.type === 'reg') { ctx.strokeStyle = s.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.stroke(); }
    else if (s.type === 'ex') { ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, Math.PI * 2); ctx.fill(); }
    else if (s.type === 'med') { const a = Math.atan2(s.tg.y - s.y, s.tg.x - s.x); ctx.rotate(a); ctx.fillRect(-14, -1.8, 18, 3.6); ctx.fillStyle = '#fff'; ctx.fillRect(0, -1.8, 4, 3.6); }
    else if (s.type === 'quit') { ctx.strokeStyle = s.color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(4, 4); ctx.moveTo(4, -4); ctx.lineTo(-4, 4); ctx.stroke(); }
    else { ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 3, S.time * 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (ROT) { ctx.translate(H, 0); ctx.rotate(Math.PI / 2); }
    ctx.drawImage(MAP.bg, 0, 0, W, H);
    if (S.build) {
      // while building: free ground glows green, the vessel is marked off-limits
      ctx.fillStyle = 'rgba(124,198,164,0.11)'; ctx.strokeStyle = 'rgba(124,198,164,0.22)'; ctx.lineWidth = 1;
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (cellFree(c, r)) { ctx.fillRect(c * C + 1, r * C + 1, C - 2, C - 2); ctx.strokeRect(c * C + 1.5, r * C + 1.5, C - 3, C - 3); }
      ctx.fillStyle = 'rgba(226,96,79,0.3)';
      for (const key of MAP.path) { const [pc, pr] = key.split(',').map(Number); ctx.fillRect(pc * C, pr * C, C, C); }
    }
    if (TUT && TUT.step === 1 && TUT.spot) {
      const k = 0.5 + 0.5 * Math.sin(performance.now() / 220), { c, r } = TUT.spot;
      ctx.fillStyle = `rgba(124,198,164,${0.2 + 0.25 * k})`; ctx.fillRect(c * C, r * C, C * 2, C * 2);
      ctx.strokeStyle = '#7cc6a4'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.strokeRect(c * C + 2, r * C + 2, C * 2 - 4, C * 2 - 4); ctx.setLineDash([]);
    }
    if (TUT && TUT.step === 4 && TUT.tower && S.sel !== TUT.tower) {
      const k = 0.5 + 0.5 * Math.sin(performance.now() / 220), tw = TUT.tower;
      ctx.strokeStyle = `rgba(124,198,164,${0.5 + 0.5 * k})`; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(tw.x, tw.y, C * (0.95 + 0.08 * k), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    if (S.sel) ring(S.sel.x, S.sel.y, stats(S.sel).range, TOWERS[S.sel.type].color);
    for (const t of S.towers) if (t.type === 'screen') {
      const r = stats(t).range, ph = (S.time * 0.6 + t.x * 0.01) % 1;
      ctx.strokeStyle = `rgba(79,209,197,${0.45 * (1 - ph)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(t.x, t.y, r * ph, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(79,209,197,0.18)'; ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const t of S.towers) drawTower(t);
    const aim = S.pending || S.hover;
    if (S.build && aim && !S.over) {
      const { c, r } = aim, ok = canPlace(c, r) && S.coins >= TOWERS[S.build].cost;
      ctx.fillStyle = ok ? P.ok : P.no; ctx.fillRect(c * C, r * C, C * 2, C * 2);
      if (ok) {
        const gh = { type: S.build, x: (c + 1) * C, y: (r + 1) * C, level: 1, face: 1 };
        ring(gh.x, gh.y, stats(gh).range, TOWERS[S.build].color); drawTower(gh, true);
      }
    }
    for (const e of S.enemies) drawEnemy(e);
    for (const e of S.enemies) if (e.type === 'smoke') drawSmoke(e);
    for (const e of S.enemies) if (e.mark) {      // screening target brackets, drawn above smoke
      const r = e.d.r + 6, k = 5;
      ctx.strokeStyle = '#4fd1c5'; ctx.lineWidth = 2;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx.beginPath(); ctx.moveTo(e.x + sx * r, e.y + sy * (r - k)); ctx.lineTo(e.x + sx * r, e.y + sy * r); ctx.lineTo(e.x + sx * (r - k), e.y + sy * r); ctx.stroke();
      }
      if (e.type !== 'smoke' && S.enemies.some(o => o.type === 'smoke' && !o.cleared && Math.hypot(o.x - e.x, o.y - e.y) <= SMOKE_R)) {
        upright(e.x, e.y); enemyShape(ctx, e.type, e.d.r, e.spin, S.time, e); ctx.restore();
      }
    }
    drawKidney();
    for (const s of S.shots) if (s.mortar) {   // faint landing marker under an incoming mortar shot
      const k = Math.min(1, s.t / s.T);
      ctx.fillStyle = `rgba(111,182,232,${0.1 + 0.25 * k})`; ctx.beginPath(); ctx.ellipse(s.x1, s.y1, 6 + 8 * k, 3 + 4 * k, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (const s of S.shots) drawShot(s);
    for (const r of S.rings) {
      if (r.boss) {   // boss spawn: a white flash and an expanding red ring
        const q = 1 - r.t / 0.7;
        ctx.fillStyle = `rgba(255,240,235,${0.55 * Math.max(0, 1 - q * 2.5)})`;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(226,96,79,${0.9 * (1 - q)})`; ctx.lineWidth = 5 * (1 - q) + 1;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.3 + 0.7 * q), 0, Math.PI * 2); ctx.stroke();
        continue;
      }
      if (r.splash) {
        const q = 1 - r.t / 0.3;
        ctx.strokeStyle = `rgba(143,204,242,${0.8 * (1 - q)})`; ctx.lineWidth = 3 * (1 - q) + 1;
        ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * (0.35 + 0.65 * q), r.r * 0.5 * (0.35 + 0.65 * q), 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(111,182,232,${0.12 * (1 - q)})`; ctx.fill();
        continue;
      }
      ctx.globalAlpha = r.t / 0.3; ring(r.x, r.y, r.r, r.color); ctx.globalAlpha = 1;
    }
    for (const q of S.drops) { ctx.globalAlpha = Math.max(0, q.life / q.max); ctx.fillStyle = '#8ccaf2'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    // screen-space layer: text stays upright whatever the board orientation
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const SW = ROT ? H : W, SH = ROT ? W : H, big = ROT ? 1.25 : 1;
    if (S.banner && !S.over) {
      const a = Math.min(1, S.banner.t / 0.4), bw = Math.min(520, SW - 40);
      ctx.globalAlpha = a;
      const bb = S.banner.boss;
      ctx.fillStyle = INK_DK; ctx.beginPath(); ctx.roundRect(SW / 2 - bw / 2 - 3, 19, bw + 6, 92 * big + 8, 25); ctx.fill();
      const bg = ctx.createLinearGradient(0, 22, 0, 22 + 92 * big);
      bg.addColorStop(0, bb ? '#c23a42' : '#f7c869'); bg.addColorStop(1, bb ? '#7d1c26' : '#e39a35');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(SW / 2 - bw / 2, 22, bw, 92 * big, 22); ctx.fill();
      if (bb) {
        const pulse = REDUCE_MOTION ? 1 : 0.6 + 0.4 * Math.abs(Math.sin(S.time * 5));
        ctx.strokeStyle = `rgba(226,96,79,${pulse})`; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = bb ? '#fff0ea' : '#3a1409'; ctx.font = `800 ${Math.round(32 * big)}px "Bricolage Grotesque", system-ui, sans-serif`;
      ctx.fillText(S.banner.title, SW / 2, 22 + 32 * big, bw - 24);
      ctx.fillStyle = bb ? '#ffd0c6' : '#5e2a12'; ctx.font = `${bb ? 700 : 600} ${Math.round((bb ? 20 : 16) * big)}px "Atkinson Hyperlegible", system-ui, sans-serif`;
      ctx.fillText(S.banner.sub, SW / 2, 22 + 68 * big, bw - 24);
      ctx.globalAlpha = 1;
    }
    if (S.paused && !S.over) {
      ctx.fillStyle = 'rgba(23,17,19,0.55)'; ctx.fillRect(0, 0, SW, SH);
      ctx.fillStyle = P.fg; ctx.font = `800 ${Math.round(44 * big)}px "Bricolage Grotesque", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Paused', SW / 2, SH / 2);
    }
  }

  // ---------- Mascot chat lines ----------
  // One line per tap: usually about the kidney's current eGFR stage, sometimes about the mascot's own role.
  const QUOTES = {
    G1: ['Your kidneys filter about 180 litres of fluid from your blood every day.',
         'Kidney function is normal, so keep it that way with water, less salt and regular check-ups.',
         'Healthy kidneys also make hormones for red blood cells, blood pressure and strong bones.'],
    G2: ['Function is mildly decreased, which usually causes no symptoms at all.',
         'A mild dip is a good reason to keep blood pressure and blood sugar in check.',
         'At this stage, a urine test helps show whether there is any kidney damage.'],
    G3a: ['Function is mildly to moderately decreased, and waste is starting to build up slowly.',
          'This is often when kidney disease first shows up on a blood test.',
          'Doctors may adjust some medicine doses as kidney function falls.'],
    G3b: ['Function is moderately to severely decreased, so tiredness and swelling become more common.',
          'Anaemia and weaker bones can appear as the kidneys’ hormone work slows.',
          'Less salt and the right amount of protein help protect the function that remains.'],
    G4: ['Function is severely decreased, so it is time to plan for dialysis or a transplant.',
         'Dialysis cleans the blood when the kidneys cannot, but it cannot replace their hormones.',
         'Planning for dialysis early makes the start safer and smoother.']
  };
  const ROLE_QUOTES = {
    diet: ['Less salt and sugar on the plate means less work for your kidneys.',
           'Most of the salt we eat hides in processed and restaurant food, so fresh is best.',
           'Diabetes is a leading cause of kidney failure, and a balanced plate helps prevent it.',
           'Vegetables, whole grains and lean protein make a plate your kidneys will thank you for.'],
    flush: ['Sip water through the day, and more when it is hot, because dehydration can hurt kidneys fast.',
            'Pale yellow urine is a simple sign that you are drinking enough.',
            'Drinking enough water helps prevent kidney stones.',
            'If your doctor limits fluids because of kidney disease, follow their advice over mine.'],
    reg: ['High blood pressure scars kidney vessels, so I keep it in check.',
          'High blood pressure usually has no symptoms, so measure it regularly.',
          'It works both ways: high blood pressure harms kidneys, and damaged kidneys raise blood pressure.',
          'Less salt, regular exercise and prescribed medicine all help bring blood pressure down.'],
    ex: ['Moving 150 minutes a week helps your blood pressure, blood sugar and weight.',
         'A brisk walk counts, and short bursts of activity add up through the week.',
         'Strength exercises twice a week keep your muscles and bones strong.',
         'A healthy weight lowers the risk of diabetes and high blood pressure, the two biggest threats to kidneys.'],
    quit: ['Smoking damages blood vessels, including the ones that feed your kidneys.',
           'Smoking makes existing kidney disease get worse faster.',
           'Smoking is a major risk factor for kidney cancer.',
           'Quitting helps at any age, and support like counselling or nicotine replacement makes it more likely to stick.'],
    screen: ['A blood test and a urine test together catch kidney damage early.',
             'Early kidney disease usually has no symptoms, so testing is the only way to know.',
             'If you have diabetes or high blood pressure, get your kidneys checked at least once a year.',
             'Kidney disease in the family is a good reason to get checked too.'],
    med: ['Take medicines as prescribed, and check with a pharmacist before using painkillers often.',
          'Some blood pressure medicines also protect the kidneys from further damage.',
          'Bring a list of all your medicines, supplements and herbal remedies to every check-up.',
          'Never stop or change a medicine without talking to your doctor first.']
  };
  function pickQuote(t) {
    const [st] = stageOf(Math.round(S.egfr)), pool = QUOTES[st] || QUOTES.G4, roles = ROLE_QUOTES[t.type] || pool;
    const role = Math.random() < 0.35, src = role ? roles : pool;
    let line = src[Math.floor(Math.random() * src.length)];
    if (t.quote && line === t.quote.text) line = src[(src.indexOf(line) + 1) % src.length];
    return { text: line, stage: st, role };
  }

  // ---------- Tower popover ----------
  function doUpgrade(t) { const c = upCost(t); if (t.level < 3 && S.coins >= c) { S.coins -= c; S.spentTotal += c; t.spent += c; t.level++; panelKey = ''; popKey = ''; SFX.play('upgrade'); } }
  function doSell(t) { S.coins += refund(t); S.spentTotal -= refund(t); S.towers = S.towers.filter(x => x !== t); S.sel = null; panelKey = ''; popKey = ''; SFX.play('sell'); }
  // The selected tower's name, chat line and actions; used by the popover on the board and by the strip under it.
  function fillTowerCard(el, t) {
    const d = TOWERS[t.type], q = t.quote, cost = upCost(t), max = t.level >= 3;
    el.innerHTML = (q ? `<div class="say"><b>${q.role ? 'My job' : `Kidney at ${q.stage}`}</b>${q.text}</div>` : '') + `<div class="ph"><span>${d.name} <small>level ${t.level} of 3</small></span><button class="x" type="button" aria-label="Close">×</button></div>
      <div class="pb"><button class="btn primary" type="button" data-a="up" ${max || S.coins < cost ? 'disabled' : ''}>${max ? 'Max level' : `Upgrade ${ICON('bolt')}${cost}`}</button>
      <button class="btn" type="button" data-a="sell" aria-label="Clear this tower and get ${refund(t)} energy back">Clear +${refund(t)}</button></div>`;
    el.querySelector('.x').addEventListener('click', () => { S.sel = null; panelKey = ''; });
    el.querySelector('[data-a="up"]').addEventListener('click', () => doUpgrade(t));
    el.querySelector('[data-a="sell"]').addEventListener('click', () => doSell(t));
  }
  // The strip under the board on upright phones and tablets: selected tower, picked tower, tapped threat, or a tip.
  function renderCtx() {
    if (!ctxOn) return;
    const el = $('ctx'), t = S.sel && S.towers.includes(S.sel) && !S.over ? S.sel : null;
    const key = t ? `t${S.towers.indexOf(t)}-${t.level}-${S.coins >= upCost(t)}-${t.quote ? t.quote.text : ''}` : S.build ? 'b' + S.build : S.fact && S.fact.kind === 'enemy' ? 'e' + S.fact.key : 'tip';
    if (key === ctxKey) return;
    ctxKey = key; el.className = 'ctx' + (t ? ' tower' : key === 'tip' ? ' tip' : ''); el.scrollTop = 0;
    if (t) { fillTowerCard(el, t); return; }
    if (S.build) { const d = TOWERS[S.build]; el.innerHTML = `<div class="ph"><span>${d.name} <small>${d.role}</small></span><button class="x" type="button" aria-label="Cancel">×</button></div><p>${BEST[S.build]}</p><p class="do">Drag it onto the board, or tap a spot twice.</p>`; }
    else if (key !== 'tip') { const d = ENEMIES[S.fact.key]; el.innerHTML = `<div class="ph"><span>${d.name} <small>${d.short}</small></span><button class="x" type="button" aria-label="Close">×</button></div><p class="do">${BEATEN[S.fact.key]}</p><p>${d.fact}</p>`; }
    else { el.innerHTML = `<p><b>Pick a defender below</b> and drag it beside the vessel. Tap a threat above to see how to beat it.</p>${window.innerWidth <= 520 ? '<p class="turn">Turn your phone sideways for a bigger board</p>' : ''}`; return; }
    el.querySelector('.x').addEventListener('click', () => { S.build = null; S.pending = null; S.fact = null; panelKey = ''; });
  }
  function renderPop() {
    const pop = $('pop'), t = S.sel;
    if (ctxOn || !t || S.over || !S.towers.includes(t)) { if (!pop.hidden) { pop.hidden = true; popKey = ''; } return; }
    const cost = upCost(t), key = `${S.towers.indexOf(t)}-${t.level}-${S.coins >= cost}-${ROT}-${t.quote ? t.quote.text : ''}`;
    if (key === popKey) return;
    popKey = key;
    fillTowerCard(pop, t);
    pop.hidden = false;
    const box = $('stagebox').getBoundingClientRect(), { fx, fy } = toScreen(t.x, t.y);
    const cell = box.width / (ROT ? ROWS : COLS) * 1.6, pw = pop.offsetWidth || 188, ph = pop.offsetHeight || 96;
    const x = Math.min(Math.max(fx * box.width, pw / 2 + 6), box.width - pw / 2 - 6), y = fy * box.height;
    // above the tower if it fits, else below; if neither fits, the roomier side, kept inside the board
    const above = y - cell * 0.6 - 8 - ph, below = y + cell * 0.6 + 8;
    let top = above >= 4 ? above : below + ph <= box.height - 4 ? below : (y > box.height / 2 ? above : below);
    top = Math.max(4, Math.min(box.height - ph - 4, top));
    pop.style.left = x + 'px';
    pop.style.top = top + 'px';
    pop.style.transform = 'translateX(-50%)';
  }

  // ---------- Side panel ----------
  let panelKey = '';
  const panel = $('panel');
  function renderPanel() {
    const t = S.sel;
    const key = t ? `t${S.towers.indexOf(t)}-${t.level}-${S.coins >= upCost(t)}` : S.fact ? `f${S.fact.kind}${S.fact.key}` : 'intro';
    if (key === panelKey) return;
    panelKey = key;
    if (t) {
      const d = TOWERS[t.type], st = stats(t), cost = upCost(t), max = t.level >= 3;
      panel.innerHTML = `<p class="eyebrow">Selected tower</p>
        <h2>${d.name} · level ${t.level}</h2>
        <dl class="kv">
          ${d.support ? `<dt>Extra damage taken</dt><dd>+${Math.round(st.mark * 100)}%</dd>` : `<dt>Damage</dt><dd>${st.dmg.toFixed(1)}${st.splash ? ' splash' : ''}${t.type === 'med' ? ', no armour' : ''}</dd>`}
          <dt>Range</dt><dd>${(st.range / C).toFixed(2)} cells</dd>
          ${d.support ? '' : `<dt>Fires every</dt><dd>${st.rate.toFixed(2)} s</dd>`}
          ${st.slow ? `<dt>Slow</dt><dd>${Math.round(st.slow * 100)}% for ${st.slowDur} s</dd>` : ''}
        </dl>
        <div class="row">
          <button class="btn" style="flex:1" id="up" type="button" ${max || S.coins < cost ? 'disabled' : ''}>${max ? 'Max level' : `Upgrade · ${cost}`}</button>
          <button class="btn" style="flex:1" id="sell" type="button" aria-label="Clear this tower and get ${refund(t)} energy back">Clear · +${refund(t)}</button>
        </div>`;
      $('up').addEventListener('click', () => doUpgrade(t));
      $('sell').addEventListener('click', () => doSell(t));
      return;
    }
    if (S.fact) {
      const isE = S.fact.kind === 'enemy', d = isE ? ENEMIES[S.fact.key] : TOWERS[S.fact.key];
      panel.innerHTML = `<p class="eyebrow">${isE ? 'Enemy' : 'Tower'}</p><h2>${d.name}</h2><p>${d.fact}</p>
        ${isE ? `<p class="note"><b>How to stop it.</b> ${BEATEN[S.fact.key]}</p><dl class="kv"><dt>Base health</dt><dd>${d.hp}</dd><dt>Armour</dt><dd>${d.armor}</dd><dt>eGFR lost if it gets through</dt><dd>−${d.leak}</dd><dt>Score if stopped</dt><dd>${d.pts}</dd></dl>`
              : `<p class="note">Tap a free tissue square to build. Tap a built tower to upgrade or clear it.</p>`}`;
      return;
    }
    panel.innerHTML = `<p class="eyebrow">How to play</p><h2>Defend the kidney</h2>
      <ol>
        <li>Drag a tower onto the board beside the vessel, or pick it and click where it should go.</li>
        <li>Click a placed mascot to hear what it has to say, or to upgrade or clear it.</li>
        <li>Open the Field guide to see which tower beats which threat.</li>
        <li>Start the wave. Each threat that reaches the kidney lowers eGFR for good.</li>
        <li>Clear 5 stages of 5 waves without falling to G5.</li>
      </ol>`;
  }

  const last = {};
  const setText = (id, v, html) => { if (last[id] !== v) { last[id] = v; html ? ($(id).innerHTML = v) : ($(id).textContent = v); } };
  function refreshUI() {
    const g = Math.round(S.egfr), [st, col] = stageOf(g);
    if (last.g !== g) {
      last.g = g;
      $('egfr').textContent = g; $('pill').textContent = st; $('pill').style.background = col;
      $('fill').style.width = Math.max(0, Math.min(100, S.egfr)) + '%'; $('fill').style.backgroundColor = col;
      $('track').setAttribute('aria-valuenow', g); $('gfr').classList.toggle('worried', g < 60);
    }
    $('gfr').classList.toggle('hit', S.kHit > 0.2);
    const ks = $('ksay'), say = S.kSay && !S.over && !(S.kSay.d > 0) ? S.kSay : null;
    if (!say) { if (!ks.hidden) { ks.hidden = true; ks.dataset.k = ''; } }
    else if (ks.dataset.k !== say.text) {
      ks.dataset.k = say.text; ks.innerHTML = `<b>Kidney · about ${say.who}</b>${say.text}`; ks.hidden = false;
      // above the kidney when it fits, otherwise below it, always inside the board and clear of the vessel's entry
      const k = MAP.kid, bh = cv.getBoundingClientRect().height, sc = bh / H, h = ks.offsetHeight;
      const top = (k.y - k.h * 0.42) * sc, bot = (k.y + k.h * 0.42) * sc;
      const below = h + 10 > top && bh - bot >= top;
      ks.classList.toggle('below', below);
      ks.style.right = Math.max(1, (1 - (k.x + k.w * 0.4) / W) * 100) + '%';
      ks.style.bottom = '';
      ks.style.top = Math.max(4, Math.min(bh - h - 4, below ? bot + 8 : top - h - 8)) + 'px';
    }
    setText('score', String(S.score));
    setText('mode', MODES[mode].name);
    setText('coins', String(S.coins));
    setText('stage', `${S.stage} <small>/ 5</small>`, true);
    setText('wave', `${Math.min(PER_STAGE, S.waveInStage + 1)} <small>/ 5 · #${Math.min(TOTAL_WAVES, waveNo())}</small>`, true);
    const sb = $('start');
    const label = !S.started ? 'Start wave 1' : S.over ? 'Game over' : S.paused ? 'Resume' : S.inWave ? `Wave ${S.waveInStage + 1} in progress` :
      S.autoT >= 0 ? `Start now · next wave in ${Math.ceil(S.autoT)}` : `Start wave ${S.waveInStage + 1} of stage ${S.stage}`;
    if (sb.textContent !== label) sb.textContent = label;
    sb.disabled = !S.started || S.over || (S.inWave && !S.paused);
    speedBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(speedPref === i + 1)));
    if (pauseBtn.textContent !== 'Pause') pauseBtn.textContent = 'Pause';
    pauseBtn.setAttribute('aria-pressed', String(!!S.paused));
    for (const k of ORDER) {
      const b = $('tb-' + k), open = unlocked(k);
      b.disabled = !open || S.coins < TOWERS[k].cost || S.over || !S.started;
      b.setAttribute('aria-pressed', String(S.build === k));
      if (b.dataset.lock !== String(open)) {
        b.dataset.lock = String(open);
        b.classList.toggle('locked', !open);
        b.querySelector('.role').textContent = open ? TOWERS[k].role : `Unlocks at stage ${TOWERS[k].unlock}`;
        b.querySelector('.cost .n').textContent = open ? TOWERS[k].cost : `Stage ${TOWERS[k].unlock}`;
        b.setAttribute('aria-label', open ? `${TOWERS[k].name}, ${TOWERS[k].cost} energy` : `${TOWERS[k].name}, unlocks at stage ${TOWERS[k].unlock}`);
      }
    }
    const field = {}, next = {};
    ETYPES.forEach(k => { field[k] = 0; next[k] = 0; });
    for (const e of S.enemies) field[e.type]++;
    for (const q of S.queue) next[q.type]++;
    // between waves, show what the next wave will bring so the player can plan
    const preview = S.started && !S.over && !S.inWave && waveNo() <= TOTAL_WAVES;
    if (preview) {
      const key = waveNo() + mode;
      if (pv.key !== key) { pv.key = key; pv.n = {}; for (const q of buildWave(waveNo(), S.stage, S.waveInStage + 1).q) pv.n[q.type] = (pv.n[q.type] || 0) + 1; }
      for (const k of ETYPES) next[k] = pv.n[k] || 0;
    }
    for (const k of ETYPES) {
      const r = erows[k], sig = field[k] + '/' + next[k] + (preview ? 'p' : '');
      if (r.last === sig) continue;
      r.last = sig;
      r.chip.hidden = !field[k] && !next[k]; r.cc.textContent = preview ? `×${next[k]}` : next[k] ? `${field[k]} +${next[k]}` : String(field[k]);
      r.cnt.textContent = r.chip.hidden ? '' : r.cc.textContent;
      const say = `${ENEMIES[k].name}: ${preview ? `${next[k]} in the next wave` : `${field[k]} on the board, ${next[k]} to come`}`;
      r.chip.setAttribute('aria-label', say); r.row.setAttribute('aria-label', say);
      r.chip.style.opacity = field[k] || preview ? '1' : '.55';
      r.row.classList.toggle('idle', !field[k] && !next[k]);
      r.row.classList.toggle('live', field[k] > 0);
    }
    setText('ehead', preview ? 'Next wave' : 'Threats on the board');
    renderPanel();
    renderPop();
    renderCtx();
    const anyChip = ETYPES.some(k => !erows[k].chip.hidden);
    const chipSig = anyChip + '/' + preview;
    if (last.noChips !== chipSig) { last.noChips = chipSig; noChips.hidden = !(preview && anyChip); $('echips').hidden = !anyChip; }
    // 2. short labels so the phone's Start button never wraps; while paused it is the one way to resume
    const ms = $('mstart'), ml = !S.started ? 'Start' : S.over ? 'Game over' : S.paused ? 'Resume' : S.inWave ? `Wave ${S.waveInStage + 1}/5` :
      S.autoT >= 0 ? `Start now · ${Math.ceil(S.autoT)}` : `Start wave ${S.waveInStage + 1}`;
    if (ms.textContent !== ml) ms.textContent = ml;
    ms.disabled = !S.started || S.over || (S.inWave && !S.paused);
    setText('mspeed', '×' + speedPref);
    const mp = $('mpause'); mp.setAttribute('aria-pressed', String(!!S.paused)); mp.setAttribute('aria-label', S.paused ? 'Paused' : 'Pause');
  }

  // ---------- Home menu, About and Privacy (2.3) ----------
  const BEST_KEY = 'rtd-best', SAVE_KEYS = ['rtd-auto', 'rtd-boss-seen', 'rtd-mode', 'rtd-sound', 'rtd-tut', 'rtd-best'];
  function loadBest() { try { const b = JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); return b && typeof b === 'object' ? b : {}; } catch (e) { return {}; } }
  function saveBest(b) { try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) {} }
  const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const home = $('home'), HW = 720, HH = 380, IG = 'https://www.instagram.com/dialysisandbeyond/';
  const HOME = { open: false, t: 0, foes: [], pops: [], beams: [], spawnT: 0.6, side: 0, n: 0, kills: 0, lastFocus: null };
  // the seven defenders stand guard around the kidney: back row first, then the front row
  const CAST = [['ex', 112, 296, 0.7, -1], ['quit', 232, 286, 0.74, -1], ['screen', 488, 286, 0.74, 1], ['med', 606, 296, 0.7, 1],
    ['flush', 172, 358, 0.9, -1], ['reg', 548, 358, 0.9, 1], ['diet', 360, 368, 0.94, 1]]
    .map(([k, x, y, s, dir]) => ({ k, x, y, s, dir, st: Mascot.newState(), cfg: Mascot.CFG[MK[k]], target: null }));
  home.innerHTML = `
    <div class="home-in" id="home-main">
      <button class="hsound" id="h-music" type="button" aria-pressed="true"></button>
      <p class="eyebrow">A kidney health game</p>
      <h1 class="logo">Renal <span>Defense</span></h1>
      <p class="home-tag">Stop threats in the bloodstream before they reach the kidney.</p>
      <canvas class="hero" id="hero" role="img" aria-label="The seven defenders standing guard around a smiling kidney"></canvas>
      <div class="hmodes" id="hmodes" role="radiogroup" aria-label="Difficulty"></div>
      <p class="home-blurb" id="hblurb"></p>
      <button class="btn primary hstart" id="go" type="button">Start game</button>
      <nav class="hmenu" aria-label="Menu">
        <button class="btn" id="howto" type="button">Tutorial<small id="howto-new"></small></button>
        <button class="btn" id="h-about" type="button">About the game<small>Team · facts · donate</small></button>
        <button class="btn" id="h-privacy" type="button">Privacy policy<small>No data collected</small></button>
        <a class="btn" id="h-ig" href="${IG}" target="_blank" rel="noopener">Instagram ↗<small>@dialysisandbeyond</small></a>
      </nav>
      <p class="home-foot">An educational game, not medical advice. Ask your doctor about your own health.<br><span>Version 2.6 · © 2026 Dialysis and Beyond. All rights reserved.</span></p>
    </div>
    <div class="hsheet" id="hsheet" hidden role="dialog" aria-modal="true" aria-labelledby="hs-title">
      <div class="hs-in">
        <div class="hs-head"><button class="btn" id="hs-back" type="button">← Back</button><h2 id="hs-title"></h2></div>
        <div class="hs-tabs" id="hs-tabs" role="tablist" hidden></div>
        <div id="hs-body" role="tabpanel"></div>
      </div>
    </div>`;
  const hero = $('hero'), hg = hero.getContext('2d');
  // Menu music can only begin after the first tap or key press (a browser rule), so it wakes on either.
  function homeSound() { const b = $('h-music'); b.textContent = SFX.musicOn ? '♪ On' : '♪ Off'; b.setAttribute('aria-label', SFX.musicOn ? 'Music on' : 'Music off'); b.setAttribute('aria-pressed', String(SFX.musicOn)); }
  const wakeHomeMusic = () => { if (HOME.open) { SFX.init(); SFX.startMusic(); } };
  home.addEventListener('pointerdown', wakeHomeMusic, { passive: true });
  home.addEventListener('keydown', wakeHomeMusic);
  $('h-music').addEventListener('click', () => { SFX.init(); SFX.toggleMusic(); SFX.startMusic(); homeSound(); soundLabels(); });

  function renderModes() {
    const best = loadBest(), box = $('hmodes');
    box.innerHTML = Object.entries(MODES).map(([k, m]) => {
      const b = best[k], has = b && b.score > 0;
      return `<button type="button" class="hmode" role="radio" data-mode="${k}" aria-checked="${k === mode}" tabindex="${k === mode ? 0 : -1}"
        aria-label="${m.name}. ${has ? `Best score ${b.score}, ${b.stars || 0} of 3 stars` : 'No best score yet'}"><b>${m.name}</b>
        <small>${has ? `<span class="st">${starStr(b.stars || 0)}</span> ${b.score.toLocaleString('en')}` : 'No best yet'}</small></button>`;
    }).join('');
    $('hblurb').textContent = `${MODES[mode].blurb} ${MODES[mode].coins} starting energy.`;
    const pick = (k, sound) => {
      mode = k; try { localStorage.setItem('rtd-mode', mode); } catch (e) {}
      S.coins = MODES[mode].coins;
      if (sound) { SFX.init(); SFX.play('place'); }
      renderModes(); box.querySelector(`[data-mode="${k}"]`).focus({ preventScroll: true });
    };
    box.querySelectorAll('.hmode').forEach(b => {
      b.addEventListener('click', () => pick(b.dataset.mode, true));
      b.addEventListener('keydown', e => {
        const keys = Object.keys(MODES), i = keys.indexOf(b.dataset.mode);
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); pick(keys[(i + 1) % keys.length], true); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); pick(keys[(i + keys.length - 1) % keys.length], true); }
      });
    });
  }
  function showHome() {
    overlay.hidden = true; HOME.open = true; home.hidden = false; document.body.classList.add('at-home'); zoomLock(false); closeMenu(false);
    $('hsheet').hidden = true; $('home-main').hidden = false; home.scrollTop = 0;
    renderModes();
    const fresh = !tutDone();
    $('howto').classList.toggle('nudge', fresh); $('howto-new').textContent = fresh ? 'New? Start here' : 'Learn in 5 steps';
    SFX.setTrack('menu'); SFX.startMusic(); homeSound();
    $('go').focus({ preventScroll: true });
  }
  function hideHome() { HOME.open = false; home.hidden = true; document.body.classList.remove('at-home'); zoomLock(true); }
  function goHome() { TUT = null; $('coach').hidden = true; clearPulse(); reset(); showHome(); }

  // The hero scene: threats drift in along the vessel from both sides and the defenders stop them.
  const FOE_TYPES = ['salt', 'sugar', 'pain', 'salt', 'dehyd', 'sugar', 'smoke'];
  function drawHome(dt) {
    const cw = hero.clientWidth; if (!cw) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), bw = Math.round(cw * dpr), bh = Math.round(cw * HH / HW * dpr);
    if (hero.width !== bw || hero.height !== bh) { hero.width = bw; hero.height = bh; }
    const g = hg, sc = bw / HW, VY = 168;
    g.setTransform(sc, 0, 0, sc, 0, 0); g.clearRect(0, 0, HW, HH);
    HOME.t += dt; const t = HOME.t;
    S.kCheer = Math.max(0, S.kCheer - dt);
    // vessel
    g.lineJoin = 'round'; g.lineCap = 'butt';
    for (const [col, lw] of [[P.wall, 56], [P.lumenEdge, 44], [P.lumen, 38]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(-10, VY); g.lineTo(HW + 10, VY); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const o = (i * 44 + (REDUCE_MOTION ? 0 : t * 22)) % 308;
      for (const dir of [1, -1]) { const x = dir > 0 ? o : HW - o; g.beginPath(); g.moveTo(x - 5 * dir, VY - 7); g.lineTo(x + 3 * dir, VY); g.lineTo(x - 5 * dir, VY + 7); g.stroke(); }
    }
    // threats
    if (REDUCE_MOTION) { if (!HOME.foes.length) HOME.foes = [{ k: 'salt', side: 0, x: 70, ph: 0 }, { k: 'sugar', side: 1, x: HW - 70, ph: 2 }]; }
    else {
      HOME.spawnT -= dt;
      if (HOME.spawnT <= 0) {
        HOME.spawnT = 1.5 + Math.random() * 1.3; HOME.side = 1 - HOME.side;
        HOME.foes.push({ k: FOE_TYPES[HOME.n++ % FOE_TYPES.length], side: HOME.side, x: HOME.side ? HW + 24 : -24, ph: Math.random() * 6, aimed: false, hitT: 0, by: null });
      }
      for (const f of HOME.foes) {
        f.x += (f.side ? -1 : 1) * 36 * dt;
        if (!f.aimed && Math.abs(f.x - HW / 2) < 262) {
          f.aimed = true;
          const free = CAST.filter(c => (c.x > HW / 2) === !!f.side && c.k !== 'screen' && c.st.fireT < 0 && c.st.celT < 0);
          const c = free[Math.floor(Math.random() * free.length)];
          if (c) { c.st.fireT = 0; c.target = f; f.by = c; f.hitT = c.cfg.wind + 0.1; } else f.hitT = 0.35;
        }
        if (f.aimed && (f.hitT -= dt) <= 0) {
          f.dead = true;
          const col = f.by ? TOWERS[f.by.k].color : '#f3e9e5';
          HOME.pops.push({ x: f.x, y: VY, t: 0, col });
          if (f.by) { HOME.beams.push({ x1: f.by.x + f.by.dir * 26 * f.by.s, y1: f.by.y - 46 * f.by.s, x2: f.x, y2: VY, t: 0, col }); f.by.target = null; }
          if (++HOME.kills % 5 === 0) S.kCheer = 0.9;
        }
      }
      HOME.foes = HOME.foes.filter(f => !f.dead);
    }
    for (const f of HOME.foes) {
      const d = ENEMIES[f.k];
      g.save(); g.translate(f.x, VY + (REDUCE_MOTION ? 0 : Math.sin(t * 5 + f.ph) * 2)); g.scale(1.2, 1.2);
      enemyShape(g, f.k, d.r, f.ph, t, { lx: f.side ? -1 : 1, ly: 0, ph: f.ph, hurtT: 0 });
      g.restore();
    }
    // kidney
    g.save(); g.translate(HW / 2, 140); g.scale(0.92, 0.92); drawKidney(g, { x: 0, y: 0, w: 150, h: 236 }, t); g.restore();
    // ground shadow, then the defenders
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(HW / 2, 362, 310, 17, 0, 0, Math.PI * 2); g.fill();
    for (const c of CAST) {
      Mascot.tick(c.st, c.cfg, dt);
      const tg = c.target && !c.target.dead ? c.target : null;
      const want = tg ? Math.max(-1.2, Math.min(0.9, Math.atan2(VY - (c.y - 46 * c.s), Math.abs(tg.x - c.x)) + (c.cfg.aimBias || 0))) : -0.12 + Math.sin(t * 0.8 + c.x) * 0.08;
      c.st.aim += (want - c.st.aim) * Math.min(1, dt * 8);
      c.st.look = tg ? { x: 0.8, y: -0.5 } : { x: Math.cos(t * 0.5 + c.x) * 0.6, y: -0.1 };
      c.st.p = Mascot.pose(c.st, c.cfg, t);
      Mascot.setLevel(3);
      g.save();
      if (c.dir < 0) { g.translate(c.x, 0); g.scale(-1, 1); g.translate(-c.x, 0); }
      Mascot.drawRig(g, c.x, c.y, c.s, c.st, c.cfg, t, true);
      g.restore();
    }
    Mascot.setLevel(1);
    // shots landing
    g.lineCap = 'round';
    for (const b of HOME.beams) { b.t += dt; const a = 1 - b.t / 0.16; if (a > 0) { g.globalAlpha = a; g.strokeStyle = b.col; g.lineWidth = 3; g.beginPath(); g.moveTo(b.x1, b.y1); g.lineTo(b.x2, b.y2); g.stroke(); } }
    for (const p of HOME.pops) {
      p.t += dt; const q = p.t / 0.45; if (q >= 1) continue;
      g.globalAlpha = 1 - q; g.strokeStyle = p.col; g.lineWidth = 4 * (1 - q) + 1;
      g.beginPath(); g.arc(p.x, p.y, 8 + 22 * q, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#fff';
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + p.x; g.beginPath(); g.arc(p.x + Math.cos(a) * (10 + 26 * q), p.y + Math.sin(a) * (10 + 26 * q), 2.2 * (1 - q), 0, Math.PI * 2); g.fill(); }
    }
    g.globalAlpha = 1;
    HOME.beams = HOME.beams.filter(b => b.t < 0.16); HOME.pops = HOME.pops.filter(p => p.t < 0.45);
    // soft fade at both edges, so threats drift in from off-screen
    g.globalCompositeOperation = 'destination-out';
    for (const [x0, x1] of [[0, 84], [HW, HW - 84]]) {
      const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(Math.min(x0, x1), 0, 84, HH);
    }
    g.globalCompositeOperation = 'source-over';
  }
  // tap a defender for a little hop, or the kidney for a cheer
  hero.addEventListener('pointerdown', e => {
    const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) * HW / r.width, y = (e.clientY - r.top) * HH / r.height;
    let hit = null;
    for (const c of CAST) if (Math.abs(x - c.x) < 48 * c.s && y > c.y - 125 * c.s && y < c.y + 8) hit = c;
    SFX.init();
    if (hit) { hit.st.pend = true; SFX.play('place'); }
    else if (Math.abs(x - HW / 2) < 72 && y < 250) { S.kCheer = 0.9; SFX.play('upgrade'); }
  });

  // ----- About and Privacy pages -----
  const ABOUT_TABS = [['director', 'Game Director'], ['towers', 'Towers'], ['threats', 'Threats'], ['kidney', 'Kidney'], ['donate', 'Donate']];
  const BMC = 'https://buymeacoffee.com/natcoffee';
  function openSheet(title, tabs, render) {
    HOME.lastFocus = document.activeElement;
    $('home-main').hidden = true; $('hsheet').hidden = false; $('hs-title').textContent = title;
    const tb = $('hs-tabs'), body = $('hs-body');
    const show = key => {
      tb.querySelectorAll('.hs-tab').forEach(b => { const on = b.dataset.k === key; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      body.innerHTML = ''; render(key, body); home.scrollTop = 0;
    };
    tb.hidden = !tabs; tb.innerHTML = '';
    if (tabs) {
      tb.innerHTML = tabs.map(([k, n]) => `<button type="button" class="hs-tab" role="tab" data-k="${k}" aria-selected="false">${n}</button>`).join('');
      tb.querySelectorAll('.hs-tab').forEach((b, i, all) => {
        b.addEventListener('click', () => { SFX.play('place'); show(b.dataset.k); });
        b.addEventListener('keydown', e => {
          const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
          e.preventDefault(); const n = all[(i + d + all.length) % all.length]; n.focus(); show(n.dataset.k);
        });
      });
    }
    show(tabs ? tabs[0][0] : null);
    $('hs-back').focus({ preventScroll: true });
  }
  function closeSheet() {
    if ($('hsheet').hidden) return;
    $('hsheet').hidden = true; $('home-main').hidden = false; home.scrollTop = 0;
    if (HOME.lastFocus && HOME.lastFocus.focus) HOME.lastFocus.focus({ preventScroll: true });
  }
  const SV = (d, f) => `<svg viewBox="0 0 24 24" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    bolt: SV('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', true),
    lock: SV('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    check: SV('<path d="m5 12 5 5 9-10"/>'),
    drop: SV('<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>'),
    aim: SV('<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>'),
    warn: SV('<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>'),
    target: SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>'),
    info: SV('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>'),
    file: SV('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 12v6M9 15l3 3 3-3"/>')
  };
  const NOT_ADVICE = 'Renal Defense is an educational game and is not medical advice. It cannot diagnose, monitor or treat any condition. If you have questions about your own health, talk to your doctor.';
  const GBANDS = [['G1', '90 +', 'Normal', 'var(--good)'], ['G2', '60–89', 'Mildly decreased', 'var(--good)'], ['G3a', '45–59', 'Mildly to moderately decreased', 'var(--warn)'],
    ['G3b', '30–44', 'Moderately to severely decreased', 'var(--orange)'], ['G4', '15–29', 'Severely decreased', 'var(--bad)'], ['G5', 'Under 15', 'Kidney failure', 'var(--bad)']];
  function renderAbout(key, body) {
    if (key === 'director') {
      body.innerHTML = `<div class="cards">
        <div class="fcard hl"><span class="ek">Game Director</span><div class="big">Nat</div>
          <p>Created and designed by Nat.</p>
          <p>Follow the game and share your feedback on Instagram: <a href="${IG}" target="_blank" rel="noopener">@dialysisandbeyond</a>.</p></div>
        <div class="fcard"><span class="ek">Why this game</span><h3>Protect Your Kidneys</h3>
          <p>Kidney disease often has no early symptoms.</p>
          <p>Renal Defense makes learning about kidney health fun through a tower defense game. Build your defenses, fight threats and learn healthy habits along the way!</p></div>
        <div class="fcard"><span class="ek">How it was made</span><h3>Human Creativity + AI</h3>
          <p>Renal Defense was created using human ideas and AI tools.</p>
          <p>The code, artwork, animations, sounds and music were made with the help of Claude AI by Anthropic.</p></div>
        <div class="fcard"><span class="ek">Health content</span><h3>Where We Get Our Facts</h3>
          <p>The health information in this game is based on trusted public sources, including:</p>
          <ul><li>World Health Organization (WHO)</li><li>National Kidney Foundation (US)</li><li>National Kidney Foundation (Singapore)</li><li>Ministry of Health Singapore and HealthHub</li></ul></div>
        <div class="fcard hl"><span class="ek">Important</span><h3>For Education, Not Medical Advice</h3>
          <p>Renal Defense is a personal, independent project. It is not sponsored or endorsed by any organisation.</p>
          <p>This game is for learning and entertainment only. It does not replace professional medical advice.</p>
          <p>If you have health concerns, please speak to your doctor.</p></div>
      </div><p class="hs-note hs-copy">© 2026 Dialysis and Beyond. All rights reserved.</p>`;
    } else if (key === 'donate') {
      body.innerHTML = `<div class="cards">
        <div class="fcard hl wide"><span class="ek">Support the project</span><h3>Buy Nat a coffee</h3>
          <p>Renal Defense is free to play and has no adverts. It took time, effort and a paid AI subscription to make. If you enjoyed it, you can support this project and Nat’s health expenses by contributing.</p>
          <p><a class="btn primary donate" href="${BMC}" target="_blank" rel="noopener">☕ Buy me a coffee ↗</a></p>
          <p class="sm">buymeacoffee.com/natcoffee</p></div>
        <div class="fcard"><span class="ek">Good to know</span><h3>Completely optional</h3>
          <p>Nothing in the game is locked. Every tower, stage and difficulty stays free whether or not you contribute.</p></div>
        <div class="fcard"><span class="ek">Your payment</span><h3>Handled by Buy Me a Coffee</h3>
          <p>The link opens Buy Me a Coffee in a new tab. Payment is handled entirely on their site, and the game never sees your payment details. This is personal support for the creator, not a donation to a registered charity.</p></div>
        <div class="fcard"><span class="ek">Other ways to help</span><h3>Share the game</h3>
          <p>Send Renal Defense to someone who might enjoy it, or follow <a href="${IG}" target="_blank" rel="noopener">@dialysisandbeyond</a> on Instagram.</p></div>
      </div>`;
    } else if (key === 'towers') {
      body.innerHTML = `<p class="hs-note">Seven defenders, one for each habit that protects the kidneys. Place them beside the vessel; each can be upgraded twice.</p><div class="cards tcards">${ORDER.map(k => { const d = TOWERS[k];
        return `<article class="tcard" style="--tc:${d.color}">
          <div class="tc-head"><div class="tc-ic" data-t="${k}"></div><div><h3>${d.name}</h3>
            <div class="tc-pills"><span class="tc-pill cost">${IC.bolt}${d.cost} energy</span>${d.unlock ? `<span class="tc-pill">${IC.lock}Stage ${d.unlock}+</span>` : `<span class="tc-pill ok">${IC.check}From the start</span>`}</div></div></div>
          <div class="tc-fx">${IC.aim}<span>${d.role}</span></div>
          <div class="tc-box tc-best">${IC.target}<p><b>Best against:</b> ${BEST[k]}</p></div>
          <div class="tc-box tc-how"><h4>${IC.info}How it works</h4><p>${d.fact}</p></div>
        </article>`; }).join('')}</div>`;
      body.querySelectorAll('[data-t]').forEach(el => { const k = el.dataset.t; el.appendChild(iconCanvas(72, g => {
        Mascot.setLevel(1); Mascot.drawRig(g, 0, 26, 0.46, Mascot.newState(), Mascot.CFG[MK[k]], 0, true); })); });
    } else if (key === 'threats') {
      body.innerHTML = `<p class="hs-note">Eight threats travel the bloodstream toward the kidney. Each one that gets through lowers kidney function (eGFR).</p><div class="cards tcards">${ETYPES.map(k => { const d = ENEMIES[k];
        return `<article class="tcard threat" style="--tc:var(--bad)">
          <div class="tc-head"><div class="tc-ic" data-e="${k}"></div><div><h3>${d.name}</h3>
            <div class="tc-pills"><span class="tc-pill harm">${IC.drop}−${d.leak} eGFR if it gets through</span><span class="tc-pill cost">${IC.bolt}+${d.reward} energy</span></div></div></div>
          <div class="tc-fx">${IC.warn}<span>${d.short}</span></div>
          <div class="tc-box tc-best">${IC.target}<p><b>How to stop it:</b> ${BEATEN[k]}</p></div>
          <div class="tc-box tc-how"><h4>${IC.info}In real life</h4><p>${d.fact}</p></div>
        </article>`; }).join('')}</div>`;
      body.querySelectorAll('[data-e]').forEach(el => { const k = el.dataset.e, d = ENEMIES[k]; el.appendChild(iconCanvas(72, g => {
        const sc = Math.min(2.4, 23 / d.r) * (k === 'smoke' || k === 'dia' ? 0.8 : 1); g.translate(0, k === 'dia' ? 5 : 2); g.scale(sc, sc); enemyShape(g, k, d.r, 0.3, 0); })); });
    } else {
      body.innerHTML = `<p class="hs-note">Kidney health in ten cards.</p><div class="cards">
        <div class="fcard"><span class="ek">The basics</span><h3>What do kidneys do?</h3>
          <p>Your kidneys work around the clock, filtering about 180 litres of fluid daily. They remove waste, balance fluids and minerals, help control blood pressure, and support healthy blood and bones.</p></div>
        <div class="fcard"><span class="ek">The number that matters</span><h3>What is eGFR?</h3>
          <p>eGFR is a number that estimates how well your kidneys filter waste from your blood. It’s calculated using a blood test and factors such as your age and sex.</p></div>
        <div class="fcard"><span class="ek">On your lab report</span><h3>A healthy number</h3>
          <p>A healthy young adult’s eGFR is roughly 90 or higher, and it falls slowly with age. One low result does not mean kidney disease: doctors look at results over at least three months.</p></div>
        <div class="fcard"><span class="ek">Reading the number</span><h3>Kidney stages: G1–G5</h3>
          <div class="gbands">${GBANDS.map(([s2, r, n, c]) => `<div class="gband"><b style="background:${c}">${s2}</b><span>${r}</span>${n}</div>`).join('')}</div></div>
        <div class="fcard"><span class="ek">Why testing matters</span><h3>A silent disease</h3>
          <p>Kidney disease often has no symptoms in its early stages. You may feel completely fine even when your kidneys are damaged. Testing can help detect problems early.</p></div>
        <div class="fcard"><span class="ek">Getting checked</span><h3>Two simple tests</h3>
          <p><b>Blood test (eGFR):</b> Checks how well your kidneys filter waste.</p>
          <p><b>Urine test (ACR):</b> Checks for protein leakage, which can be a sign of kidney damage.</p>
          <p>Ask your doctor if you should be tested.</p></div>
        <div class="fcard"><span class="ek">Know the risks</span><h3>What damages kidneys?</h3>
          <p>Diabetes and high blood pressure are two leading causes of kidney failure. Managing your blood sugar and blood pressure can help protect your kidneys.</p></div>
        <div class="fcard"><span class="ek">What you can do</span><h3>Small habits matter</h3>
          <ul><li>Eat less salt.</li><li>Stay active.</li><li>Don’t smoke.</li><li>Follow your doctor’s fluid advice.</li><li>Check before taking painkillers.</li><li>Take medicines as prescribed.</li></ul></div>
        <div class="fcard"><span class="ek">If kidneys fail</span><h3>Life after kidney failure</h3>
          <p>At advanced stages, the kidneys may no longer work well enough to keep you healthy. Dialysis or a kidney transplant may be needed. Early treatment can help slow kidney damage.</p></div>
        <div class="fcard hl"><span class="ek">In this game</span><h3>eGFR is a score here</h3>
          <p>The eGFR bar in the game is a score, not a medical reading. ${NOT_ADVICE}</p></div>
      </div><p class="hs-note">Sources include the World Health Organization, the National Kidney Foundation (US), the National Kidney Foundation (Singapore), the Ministry of Health Singapore and HealthHub.</p>`;
    }
  }
  // The full Privacy Policy (v1.1), shown in the game. Keep it in step with any change to what the game stores or loads.
  const POLICY_DATE = '18 November 2026';
  function renderPrivacy(key, body) {
    const sec = (n, t, html) => `<section aria-labelledby="pol-${n}"><h4 id="pol-${n}"><span>${n}.</span>${t}</h4>${html}</section>`;
    body.innerHTML = `<div class="pol">
      <div class="pol-head"><h3>Privacy Policy</h3><p>Renal Defense: an educational kidney health game</p>
        <dl class="pol-meta"><dt>Website</dt><dd><a href="https://renal-tower-defense.vercel.app" target="_blank" rel="noopener">https://renal-tower-defense.vercel.app</a></dd>
          <dt>Effective</dt><dd>${POLICY_DATE}</dd><dt>Version</dt><dd>1.1</dd></dl></div>
      ${sec(1, 'About us', `<p>Renal Defense (“the Game”, “we”, “us” or “our”) is a free browser game made and run by Nathaniel Alejandrino, an individual in Singapore who also runs the Instagram account @dialysisandbeyond.</p>
        <p>The Game is a personal, non-commercial project. It is not run to make a profit, and it is not linked to or endorsed by any organisation. By using the Game, you agree that you have read this policy.</p>`)}
      ${sec(2, 'Singapore law', `<p>We handle personal data in line with Singapore’s Personal Data Protection Act 2012 (PDPA). This policy is governed by Singapore law, and any dispute about it will be handled by the courts of Singapore.</p>`)}
      ${sec(3, 'What the Game saves on your device', `<p>The Game has no accounts, ads, analytics or tracking. It doesn’t ask for personal or health information.</p>
        <p>It saves only these items in your browser, on your device:</p>
        <ul><li>your difficulty</li><li>your music and sound settings</li><li>your auto-start setting</li><li>whether you’ve finished the tutorial</li><li>which bosses you’ve met</li><li>your best score and stars for each difficulty</li></ul>
        <p>This information stays on your device. We never receive it and can’t access it. You can delete it at any time with <b>Clear saved data</b> below, or in your browser settings.</p>
        <div class="pv-act"><button class="btn danger" id="pv-clear" type="button">Clear saved data</button><p class="sm" id="pv-msg" role="status"></p></div>`)}
      ${sec(4, 'Services we use', `<ul><li><b>Vercel</b> hosts the website and processes technical details such as your IP address and browser type to run it securely. (<a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener">Privacy policy</a>)</li>
          <li><b>Google Fonts</b> supplies the lettering and receives your IP address when the page loads. (<a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Privacy policy</a>)</li></ul>
        <p>These services may process data outside Singapore, under their own policies.</p>
        <p>The Game also links to Instagram and Buy Me a Coffee. The Game sends them nothing, and we aren’t responsible for those sites.</p>`)}
      ${sec(5, 'Optional support', `<p>The Game is free, and nothing in it requires payment. If you support the project through Buy Me a Coffee, they handle the payment, and we never see your card or bank details. This is personal support for the creator, not a charity donation.</p>`)}
      ${sec(6, 'If you contact us', `<ul><li><b>What we collect.</b> If you contact us, we may collect what you share, such as your name, email, phone number, social media username and your message.</li>
          <li><b>How we use it.</b> By sending it, you agree that we may use it to reply to you, fix problems, improve the Game, manage our communications, and meet legal requirements.</li>
          <li><b>Sharing.</b> We don’t sell or share it, unless the law requires us to.</li>
          <li><b>Protection.</b> We take reasonable steps to keep it safe.</li>
          <li><b>Retention.</b> We delete it once we no longer need it.</li>
          <li><b>Breaches.</b> If a data breach affects your personal data, we will let you know.</li></ul>`)}
      ${sec(7, 'Your rights', `<p>You can ask us to:</p><ul><li>show you the personal data we hold about you</li><li>correct it</li><li>stop using it, or delete it</li><li>stop contacting you.</li></ul>
        <p>Contact us using the details in section 10. We will reply as soon as we reasonably can, and within the time the PDPA allows.</p>`)}
      ${sec(8, 'Children', `<p>The Game is suitable for younger players and never asks them for personal information. A parent or guardian can contact us to have a child’s information deleted.</p>`)}
      ${sec(9, 'Not medical advice', `<p>Renal Defense is an educational game, not a medical tool. Its eGFR bar and other health values are game scores, not real readings. Please talk to a doctor about your own health.</p>`)}
      ${sec(10, 'Contact', `<p><b>Nathaniel Alejandrino, Game DPO</b></p>
        <p>Email: <a href="mailto:dialysisandbeyond@gmail.com">dialysisandbeyond@gmail.com</a><br>Instagram: <a href="${IG}" target="_blank" rel="noopener">@dialysisandbeyond</a></p>`)}
      ${sec(11, 'Changes', `<p>We may update this policy from time to time, and will always do so before changing how the Game handles information. The updated policy applies from the date shown at the top.</p>`)}
    </div>`;
    let armed = false;
    $('pv-clear').addEventListener('click', e => {
      if (!armed) { armed = true; e.target.textContent = 'Tap again to confirm'; $('pv-msg').textContent = 'This resets your settings, tutorial progress and best scores on this device.'; return; }
      try { SAVE_KEYS.forEach(k => localStorage.removeItem(k)); } catch (err) {}
      armed = false; e.target.textContent = 'Clear saved data'; $('pv-msg').textContent = 'Saved data cleared on this device.';
    });
  }
  $('go').addEventListener('click', () => beginGame());
  $('howto').addEventListener('click', () => beginGame({ tutorial: true }));
  $('h-about').addEventListener('click', () => { SFX.play('place'); openSheet('About Renal Defense', ABOUT_TABS, renderAbout); });
  $('h-privacy').addEventListener('click', () => { SFX.play('place'); openSheet('Privacy policy', null, renderPrivacy); });
  $('hs-back').addEventListener('click', () => { SFX.play('sell'); closeSheet(); });
  window.addEventListener('keydown', e => { if (HOME.open && e.key === 'Escape') closeSheet(); });


  // ---------- Loop ----------
  let prev = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (S.started && !S.paused && !S.over) for (let i = 0; i < speedPref && !S.over; i++) step(dt);
    if (HOME.open) { drawHome(dt); requestAnimationFrame(frame); return; }
    tutTick(dt);
    draw(); refreshUI();
    requestAnimationFrame(frame);
  }
  reset();
  showHome();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { last.g = undefined; }).catch(() => {});
  requestAnimationFrame(frame);
})();
