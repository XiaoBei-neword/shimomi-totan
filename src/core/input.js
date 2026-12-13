// ============================================================================
// 《霜见刀谭》横版输入管理（跳跃缓冲、松键变跳、战斗输入缓冲与边沿检测）
// ============================================================================

export class InputManager {
  constructor(audio) {
    this.audio = audio;
    this.held = {};
    this.pressed = {};
    this.released = {};
    this.buffer = {};
    this.upHeld = false;
    this.upChordTimer = 0; // W/↑ 与 J 几乎同时按下时的上斩组合键判定窗
    this.walkHeld = false;
    this.BUFFER_TIME = 0.14;

    this.KEY_MAP = {
      KeyA: 'left', ArrowLeft: 'left',
      KeyD: 'right', ArrowRight: 'right',
      KeyW: 'jump', ArrowUp: 'jump', Space: 'jump',
      KeyS: 'down', ArrowDown: 'down',
      KeyJ: 'attack',
      KeyK: 'heavy',
      KeyL: 'dodge',
      KeyU: 'sheathe',
      KeyI: 'art',
      KeyE: 'interact',
      Enter: 'confirm',
      KeyR: 'medicine',
      Digit1: 'blade1',
      Digit2: 'blade2',
      Digit3: 'blade3',
      Digit4: 'blade4',
      Digit5: 'blade5',
      Digit6: 'blade6',
      Digit7: 'blade7',
      Digit8: 'blade8',
      Digit9: 'blade9',
      Digit0: 'blade10',
      KeyQ: 'cycleBlade',
      KeyM: 'map',
      Escape: 'pause',
      KeyN: 'mute'
    };

    this._onKeyDown = (e) => {
      if (this.audio) this.audio.unlock();
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.walkHeld = true;
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        if (!this.upHeld) this.upChordTimer = 0.12;
        this.upHeld = true;
      }
      const action = this.KEY_MAP[e.code];
      if (!action) return;

      if (e.code === 'Space' || e.code.startsWith('Arrow')) {
        e.preventDefault();
      }
      if (!this.held[action]) {
        this.pressed[action] = true;
        if (action === 'jump' || action === 'attack' || action === 'heavy' || action === 'dodge' || action === 'art' || action === 'sheathe') {
          this.buffer[action] = this.BUFFER_TIME;
        }
      }
      this.held[action] = true;
    };

    this._onKeyUp = (e) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.walkHeld = false;
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        this.upHeld = false;
      }
      const action = this.KEY_MAP[e.code];
      if (!action) return;
      if (this.held[action]) {
        this.released[action] = true;
      }
      this.held[action] = false;
    };

    this._onBlur = () => {
      this.held = {};
      this.pressed = {};
      this.released = {};
      this.buffer = {};
      this.upHeld = false;
      this.upChordTimer = 0;
      this.walkHeld = false;
    };

    this._onPointerDown = () => {
      if (this.audio) this.audio.unlock();
    };
  }

  init() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    window.addEventListener('pointerdown', this._onPointerDown);
  }

  isHeld(action) {
    return !!this.held[action];
  }

  isUpHeld() {
    return this.upHeld || this.upChordTimer > 0;
  }

  isWalkHeld() {
    return this.walkHeld;
  }

  clearJumpBuffer() {
    this.buffer.jump = 0;
    this.pressed.jump = false;
  }

  justPressed(action) {
    return !!this.pressed[action];
  }

  justReleased(action) {
    return !!this.released[action];
  }

  consumeBuffered(action) {
    if (this.pressed[action] || (this.buffer[action] && this.buffer[action] > 0)) {
      this.buffer[action] = 0;
      this.pressed[action] = false;
      return true;
    }
    return false;
  }

  getMoveX() {
    let x = 0;
    if (this.held.left) x -= 1;
    if (this.held.right) x += 1;
    return x;
  }

  endFrame(dt) {
    this.pressed = {};
    this.released = {};
    if (this.upChordTimer > 0) this.upChordTimer = Math.max(0, this.upChordTimer - dt);
    for (const k in this.buffer) {
      if (this.buffer[k] > 0) {
        this.buffer[k] = Math.max(0, this.buffer[k] - dt);
      }
    }
  }

  clearAll() {
    this.pressed = {};
    this.released = {};
    this.buffer = {};
    this.upChordTimer = 0;
  }
}
