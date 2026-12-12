// ============================================================================
// 《霜见刀谭》开篇 MV 原创和风程序化配乐引擎《蚀月序曲》
// 采用日本平调子五声音阶（D-Eb-G-A-Bb）：古筝拨弦 + 尺八吹奏 + 太鼓 + 梵钟
// ============================================================================

export class MvScorePlayer {
  constructor(audioSystem) {
    this.audio = audioSystem;
    this.playing = false;
    this.stepIdx = 0;
    this.stepTimer = 0;
    this.STEP_DUR = 0.25; // 120 BPM 十六分/八分节拍，48秒 ≈ 192 步
  }

  start() {
    this.audio.unlock();
    this.playing = true;
    this.stepIdx = 0;
    this.stepTimer = 0;
    this._playBell(146.83, 0.34, 3.2); // 开篇沉重梵钟（D3）
  }

  stop() {
    this.playing = false;
  }

  update(dt, mvTime) {
    if (!this.playing || !this.audio._ready()) return;
    this.stepTimer += dt;
    while (this.stepTimer >= this.STEP_DUR) {
      this.stepTimer -= this.STEP_DUR;
      this._triggerStep(this.stepIdx, mvTime);
      this.stepIdx++;
    }
  }

  _triggerStep(step, mvTime) {
    // 日本平调子（D Hirajoshi）频率表
    const HIRA = [293.66, 311.13, 392.00, 440.00, 466.16, 587.33, 622.25, 783.99, 880.00];
    const bar = Math.floor(step / 8);
    const beat = step % 8;

    // 1. 古筝轮指琶音（贯串全曲，情绪随幕次推进）
    const kotoPattern = [0, 2, 3, 5, 4, 3, 2, 1];
    const noteIdx = kotoPattern[(step + (bar % 2) * 2) % kotoPattern.length];
    if (mvTime < 42.5) {
      if (mvTime < 16) {
        // 第一、二幕：克制疏朗
        if (beat === 0 || beat === 3 || beat === 6) {
          this._playKoto(HIRA[noteIdx], 0.12);
        }
      } else {
        // 第三幕起加密推进
        if (beat % 2 === 0 || (mvTime >= 24 && beat === 7)) {
          this._playKoto(HIRA[noteIdx] * (mvTime >= 32 ? 1.0 : 0.5 * 2), mvTime >= 32 ? 0.14 : 0.11);
        }
      }
    }

    // 2. 尺八苍凉主旋律（第 1–5 幕）
    const melodyMap = {
      8: 5, 14: 4, 16: 3, 24: 2, 28: 1, 32: 0,
      40: 3, 46: 5, 48: 6, 56: 5, 60: 3,
      72: 5, 78: 7, 80: 6, 86: 5, 88: 3, 94: 2,
      104: 5, 110: 8, 112: 7, 118: 5, 120: 6, 126: 5,
      136: 7, 142: 8, 144: 7, 150: 5, 152: 6, 158: 3, 162: 5
    };
    if (melodyMap[step] !== undefined) {
      this._playShakuhachi(HIRA[melodyMap[step]], 1.35, mvTime >= 32 ? 0.15 : 0.12);
    }

    // 3. 太鼓战鼓（第二幕低沉入场，第四、五幕高燃连击）
    if (mvTime >= 8 && mvTime < 42) {
      if (mvTime < 24) {
        if (beat === 0) this._playTaiko(92, 0.24);
      } else if (mvTime < 32) {
        if (beat === 0 || beat === 4 || beat === 6) this._playTaiko(beat === 0 ? 102 : 76, beat === 0 ? 0.30 : 0.20);
      } else {
        if (beat === 0 || beat === 2 || beat === 3 || beat === 5 || beat === 6) {
          this._playTaiko(beat === 0 ? 114 : 80, beat === 0 ? 0.38 : 0.24);
        }
      }
    }

    // 4. 关键转场梵钟与第 6 幕“拔刀居合”终曲一斩
    if (step === 32 || step === 64 || step === 96 || step === 128) {
      this._playBell(step === 128 ? 110 : 146.83, 0.28, 2.8);
    }
    if (step === 166) {
      // 第 6 幕片名定格：清冽居合出鞘！
      this.audio.playDraw(3, 'cangfeng');
      this._playBell(146.83, 0.38, 3.6);
    }
  }

  _playKoto(freq, vol) {
    const ctx = this.audio.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(freq * 5.2, now);
    flt.frequency.exponentialRampToValueAtTime(freq * 1.1, now + 0.55);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);

    osc.connect(flt);
    osc2.connect(flt);
    flt.connect(g);
    g.connect(this.audio.masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.88);
    osc2.stop(now + 0.88);
  }

  _playShakuhachi(freq, dur, vol) {
    const ctx = this.audio.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const g = ctx.createGain();

    osc.type = 'triangle';
    // 尺八经典“首振”滑音起音
    osc.frequency.setValueAtTime(freq * 0.96, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.14);

    vib.frequency.value = 5.2;
    vibGain.gain.value = freq * 0.012;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 1250;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.22);
    g.gain.setValueAtTime(vol * 0.85, now + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    osc.connect(flt);
    flt.connect(g);
    g.connect(this.audio.masterGain);

    osc.start(now);
    vib.start(now);
    osc.stop(now + dur + 0.05);
    vib.stop(now + dur + 0.05);

    // 尺八气声底噪
    if (this.audio.noiseBuffer) {
      const nsrc = ctx.createBufferSource();
      nsrc.buffer = this.audio.noiseBuffer;
      const nflt = ctx.createBiquadFilter();
      nflt.type = 'bandpass';
      nflt.frequency.value = freq * 2.4;
      nflt.Q.value = 6.0;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(vol * 0.24, now + 0.18);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      nsrc.connect(nflt);
      nflt.connect(ng);
      ng.connect(this.audio.masterGain);
      nsrc.start(now);
      nsrc.stop(now + dur + 0.04);
    }
  }

  _playTaiko(freq, vol) {
    const ctx = this.audio.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.4, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.34);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(g);
    g.connect(this.audio.masterGain);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  _playBell(baseFreq, vol, dur) {
    const ctx = this.audio.ctx;
    const now = ctx.currentTime;
    [1, 1.49, 2.02, 2.98].forEach((mult, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx === 0 ? 'sine' : 'triangle';
      o.frequency.value = baseFreq * mult;
      g.gain.setValueAtTime(vol / (idx + 1.2), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur / (1 + idx * 0.3));
      o.connect(g);
      g.connect(this.audio.masterGain);
      o.start(now);
      o.stop(now + dur + 0.05);
    });
  }
}
