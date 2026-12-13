// ============================================================================
// 《霜见刀谭》WebAudio 程序化音效与环境雨声/风铃系统
// ============================================================================

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.rainGain = null;
    this.rainFilter = null;
    this.noiseBuffer = null;
    this.unlocked = false;
    this.muted = false;
    this.chimeTimer = 5.0;
  }

  _createNoiseBuffer(audioCtx) {
    const length = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 2.6 + white * 0.25;
    }
    return buf;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this._createNoiseBuffer(this.ctx);
      this._startRainBed();
      this.unlocked = true;
    } catch {
      // 忽略自动播放受限
    }
  }

  _startRainBed() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 1400;
    this.rainFilter.Q.value = 0.65;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;

    src.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    src.start();
  }

  setMuted(val) {
    this.muted = !!val;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _ready() {
    return this.unlocked && this.ctx && !this.muted;
  }

  updateAmbience(dt, stageId, isSetsuna, nearShrine) {
    if (!this.unlocked || !this.ctx || !this.rainGain || !this.rainFilter) return;
    const now = this.ctx.currentTime;
    let rainTarget = 0.055;
    if (stageId === 'ukoku_ridge') rainTarget = 0.14;
    else if (stageId === 'waterfall_cave') rainTarget = 0.10;
    else if (stageId === 'rust_bell_hall') rainTarget = 0.07;
    else if (stageId === 'fenglan_bamboo_ridge' || stageId === 'duanfeng_pavilion') rainTarget = 0.018; // 晴天竹林仅留微风拂叶声，无雨声

    const targetFreq = isSetsuna ? 390
      : (stageId === 'waterfall_cave' ? 720 : ((stageId === 'fenglan_bamboo_ridge' || stageId === 'duanfeng_pavilion') ? 680 : 1480));
    const targetGain = isSetsuna ? rainTarget * 1.25 : rainTarget;
    this.rainFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.rainGain.gain.setTargetAtTime(targetGain, now, 0.12);

    if (nearShrine && !isSetsuna) {
      this.chimeTimer -= dt;
      if (this.chimeTimer <= 0) {
        this.chimeTimer = 5.5 + Math.random() * 6.0;
        this.playWindChime();
      }
    }
  }

  playJump() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(190, now);
    o.frequency.exponentialRampToValueAtTime(340, now + 0.09);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
    o.connect(g);
    g.connect(this.masterGain);
    o.start(now);
    o.stop(now + 0.11);
  }

  playLand() {
    if (!this._ready()) return;
    this._playNoiseBurst(0.05, 500, 0.10);
  }

  playSheathe() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.06);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playDraw(stacks, bladeId) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const baseMap = {
      moran: 1320, sakura: 1560, yoruha: 1480, dansui: 860,
      chanshiyu: 1920, shanlan: 520
    };
    const base = baseMap[bladeId] || 1120;
    osc.frequency.setValueAtTime(base * 0.7, now);
    osc.frequency.exponentialRampToValueAtTime(base * (1.25 + stacks * 0.14), now + 0.14);

    const flt = this.ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.value = 600;

    g.gain.setValueAtTime(0.16 + stacks * 0.04, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24 + stacks * 0.05);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);

    this._playNoiseBurst(0.14 + stacks * 0.04, bladeId === 'dansui' ? 880 : 1850, 0.26 + stacks * 0.05);

    if (stacks >= 3) {
      const sub = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(160, now);
      sub.frequency.exponentialRampToValueAtTime(44, now + 0.48);
      sg.gain.setValueAtTime(0.45, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      sub.connect(sg);
      sg.connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 0.58);

      const bell = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      bell.type = 'triangle';
      bell.frequency.setValueAtTime(1760, now);
      bell.frequency.exponentialRampToValueAtTime(880, now + 0.40);
      bg.gain.setValueAtTime(0.16, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      bell.connect(bg);
      bg.connect(this.masterGain);
      bell.start(now);
      bell.stop(now + 0.45);
    }
  }

  playSlash(bladeId, isHeavy) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    if (bladeId === 'moran') {
      // 墨染：轻盈丝带拂纸 + 湿墨清响（绝无厚重砸地感）
      this._playNoiseBurst(isHeavy ? 0.14 : 0.08, 2400, isHeavy ? 0.14 : 0.09);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(isHeavy ? 920 : 1180, now);
      o.frequency.exponentialRampToValueAtTime(520, now + 0.10);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.12);
      return;
    }
    if (bladeId === 'sakura') {
      // 樱花斩：花风清啸 + 晶樱轻鸣
      this._playNoiseBurst(isHeavy ? 0.16 : 0.10, 2100, isHeavy ? 0.18 : 0.12);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(isHeavy ? 1318 : 1568, now);
      o.frequency.exponentialRampToValueAtTime(1046, now + 0.14);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.16);
      return;
    }
    if (bladeId === 'chanshiyu') {
      this.playChanshiyuSlash(isHeavy ? 3 : 0);
      return;
    }
    if (bladeId === 'shanlan') {
      this.playShanlanWave(isHeavy ? 0.85 : 0.45);
      return;
    }
    const dur = isHeavy ? 0.20 : 0.11;
    let freq = 1650;
    if (bladeId === 'dansui') freq = isHeavy ? 620 : 940;
    else if (bladeId === 'yoruha') freq = isHeavy ? 2100 : 2800;
    else freq = isHeavy ? 1100 : 1650;
    this._playNoiseBurst(dur, freq, isHeavy ? 0.28 : 0.18);

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = bladeId === 'yoruha' ? 'sine' : 'triangle';
    const f0 = bladeId === 'dansui' ? 270 : (bladeId === 'yoruha' ? 1220 : 480);
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.42, now + dur);
    g.gain.setValueAtTime(isHeavy ? 0.18 : 0.10, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // ================= 蝉时雨专属音律音效（清越雨滴金属颤鸣 + 五声音阶蝉响） =================
  playChanshiyuSlash(step = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const notes = [1174.66, 1318.51, 1567.98, 1760.0]; // D6 E6 G6 A6 清脆五声竹雨音
    const f = notes[step % notes.length];
    this._playNoiseBurst(0.075, 3200, 0.14);
    [1, 2.01].forEach((mult, idx) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = idx === 0 ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(f * mult, now);
      o.frequency.exponentialRampToValueAtTime(f * mult * 0.96, now + 0.18);
      g.gain.setValueAtTime(idx === 0 ? 0.11 : 0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.21);
    });
  }

  playChanshiyuEcho(idx = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const scale = [1174.66, 1318.51, 1567.98, 1760.0, 1975.53, 2349.32, 2637.02];
    const f = scale[idx % scale.length];
    this._playNoiseBurst(0.055, 3800, 0.12);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, now);
    o.frequency.exponentialRampToValueAtTime(f * 1.03, now + 0.15);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    o.connect(g);
    g.connect(this.masterGain);
    o.start(now);
    o.stop(now + 0.23);
  }

  playChanshiyuPulse() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._playNoiseBurst(0.28, 2800, 0.24);
    // 古寺铜铃泛音 + 蝉翼高频颤振（骤雨震散弹道！）
    [880, 1318.5, 1760, 2637].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoG = this.ctx.createGain();
      const g = this.ctx.createGain();
      o.type = i < 2 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f, now);
      lfo.frequency.value = 18;
      lfoG.gain.value = f * 0.015;
      lfo.connect(lfoG);
      lfoG.connect(o.frequency);
      g.gain.setValueAtTime(0.11 / (i * 0.5 + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      lfo.start(now);
      o.stop(now + 0.68);
      lfo.stop(now + 0.68);
    });
  }

  // ================= 山岚野太刀专属风暴音效（蓄风 / 裂风波 / 龙卷聚怪 / 耗气重斩） =================
  playShanlanGather(tier = 1) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = 2.6;
    flt.frequency.setValueAtTime(240 + tier * 90, now);
    flt.frequency.exponentialRampToValueAtTime(720 + tier * 220, now + 0.24);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18 + tier * 0.04, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.30);

    const hum = this.ctx.createOscillator();
    const hg = this.ctx.createGain();
    hum.type = 'triangle';
    hum.frequency.setValueAtTime(140 + tier * 42, now);
    hum.frequency.exponentialRampToValueAtTime(260 + tier * 65, now + 0.22);
    hg.gain.setValueAtTime(0.11, now);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    hum.connect(hg);
    hg.connect(this.masterGain);
    hum.start(now);
    hum.stop(now + 0.25);
  }

  playShanlanWave(power = 0.6) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const dur = 0.22 + power * 0.14;
    this._playNoiseBurst(dur, 620 + power * 500, 0.24 + power * 0.12);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(240 + power * 120, now);
    o.frequency.exponentialRampToValueAtTime(76, now + dur);
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 900;
    g.gain.setValueAtTime(0.16 + power * 0.10, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  playShanlanVortex() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = 3.2;
    flt.frequency.setValueAtTime(280, now);
    flt.frequency.exponentialRampToValueAtTime(1150, now + 0.35);
    flt.frequency.exponentialRampToValueAtTime(420, now + 0.72);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.78);
  }

  playShanlanCleave(power = 0.5) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this.playShanlanWave(Math.min(1, 0.4 + power * 0.6));
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(150 + power * 40, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.34 + power * 0.18);
    sg.gain.setValueAtTime(0.28 + power * 0.22, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.38 + power * 0.20);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.60);
  }

  // 墨染专属击杀音效（落墨破纸 + 清冷空灵圆相钟铃，依 1/2/3 阶递进）
  playMoranKill(tier = 1) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._playNoiseBurst(0.11, 2600, 0.15);
    const notes = tier >= 3 ? [880, 1318.5, 1760] : (tier === 2 ? [784, 1174.6] : [659.25, 987.7]);
    notes.forEach((freq, idx) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      const t0 = now + idx * 0.045;
      o.frequency.setValueAtTime(freq, t0);
      o.frequency.exponentialRampToValueAtTime(freq * 0.985, t0 + 0.36);
      g.gain.setValueAtTime(0.13, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(t0);
      o.stop(t0 + 0.40);
    });
  }

  // 樱花斩“双樱铭”盛放 / 樱花刃涡绽放和弦
  playSakuraBloom() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [1046.5, 1318.5, 1568, 2093].forEach((freq, idx) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      const t0 = now + idx * 0.032;
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(t0);
      o.stop(t0 + 0.30);
    });
  }

  playHit(kind) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    if (kind === 'block') {
      const o1 = this.ctx.createOscillator();
      const g1 = this.ctx.createGain();
      o1.type = 'square';
      o1.frequency.setValueAtTime(1440, now);
      o1.frequency.exponentialRampToValueAtTime(740, now + 0.14);
      g1.gain.setValueAtTime(0.16, now);
      g1.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      o1.connect(g1);
      g1.connect(this.masterGain);
      o1.start(now);
      o1.stop(now + 0.17);
      return;
    }
    if (kind === 'guardBreak') {
      this._playNoiseBurst(0.22, 850, 0.32);
      const ob = this.ctx.createOscillator();
      const gb = this.ctx.createGain();
      ob.type = 'sawtooth';
      ob.frequency.setValueAtTime(360, now);
      ob.frequency.exponentialRampToValueAtTime(88, now + 0.28);
      gb.gain.setValueAtTime(0.30, now);
      gb.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
      ob.connect(gb);
      gb.connect(this.masterGain);
      ob.start(now);
      ob.stop(now + 0.31);
      return;
    }
    const isBig = kind === 'heavy' || kind === 'iai' || kind === 'crit';
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isBig ? 210 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + (isBig ? 0.15 : 0.09));
    g.gain.setValueAtTime(isBig ? 0.34 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isBig ? 0.17 : 0.11));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
    this._playNoiseBurst(isBig ? 0.10 : 0.06, isBig ? 2200 : 1600, isBig ? 0.24 : 0.15);
  }

  playPerfectDodge() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const freqs = [587.33, 880, 1174.66];
    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.02);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + 0.56);
      g.gain.setValueAtTime(0.15 / (i + 1), now + i * 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.60);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.02);
      osc.stop(now + 0.62);
    });
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(185, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.44);
    sg.gain.setValueAtTime(0.32, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.48);
  }

  playHurt() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.22);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
    this._playNoiseBurst(0.12, 650, 0.22);
  }

  playBossPhase() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const drum = this.ctx.createOscillator();
    const dg = this.ctx.createGain();
    drum.type = 'sine';
    drum.frequency.setValueAtTime(115, now);
    drum.frequency.exponentialRampToValueAtTime(38, now + 0.65);
    dg.gain.setValueAtTime(0.50, now);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    drum.connect(dg);
    dg.connect(this.masterGain);
    drum.start(now);
    drum.stop(now + 0.74);

    [220, 311, 466, 622].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now + 0.04);
      g.gain.setValueAtTime(0.15 / (i + 1), now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.40);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now + 0.04);
      o.stop(now + 1.44);
    });
  }

  playWindChime() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const notes = [1567.98, 2093.0, 2349.32, 2637.02];
    const f = notes[Math.floor(Math.random() * notes.length)];
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o1.type = 'sine';
    o2.type = 'sine';
    o1.frequency.value = f;
    o2.frequency.value = f * 2.02;
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.9);
    o1.connect(g);
    o2.connect(g);
    g.connect(this.masterGain);
    o1.start(now);
    o2.start(now);
    o1.stop(now + 0.92);
    o2.stop(now + 0.92);
  }

  playFengyiTick(stack) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(stack >= 3 ? 1174 : (stack === 2 ? 880 : 659), now);
    g.gain.setValueAtTime(stack >= 3 ? 0.14 : 0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (stack >= 3 ? 0.26 : 0.12));
    o.connect(g);
    g.connect(this.masterGain);
    o.start(now);
    o.stop(now + 0.28);
  }

  playMedicine() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(340, now);
    o.frequency.exponentialRampToValueAtTime(640, now + 0.22);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    o.connect(g);
    g.connect(this.masterGain);
    o.start(now);
    o.stop(now + 0.28);
  }

  playTelegraph() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(1040, now);
    o.frequency.exponentialRampToValueAtTime(1580, now + 0.09);
    g.gain.setValueAtTime(0.10, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    o.connect(g);
    g.connect(this.masterGain);
    o.start(now);
    o.stop(now + 0.12);
  }

  playUiClick() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(520, now);
    o.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    g.gain.setValueAtTime(0.10, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    o.connect(g);
    g.connect(this.masterGain);
    o.start(now);
    o.stop(now + 0.055);
  }

  _playNoiseBurst(dur, freq, vol) {
    if (!this._ready() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = freq;
    flt.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + dur + 0.02);
  }
}
