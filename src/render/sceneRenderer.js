// ============================================================================
// 《霜见刀谭》PixiJS v8 WebGL 全屏横版视差渲染器（含开篇 MV 导演镜头与水墨特效）
// ============================================================================
import * as PIXI from 'pixi.js';
import { CONFIG } from '../data/config.js';
import {
  drawStyledSlash,
  drawImpactStar,
  drawWaterWaveProjectile,
  drawInkRibbonProjectile,
  drawInkCircleEmblem,
  drawSakuraMoon,
  drawSakuraVortexProjectile,
  drawLavaPillarProjectile,
  drawFireRingProjectile,
  drawFrostFeatherProjectile,
  drawFrostMirrorProjectile,
  drawSonicPulseProjectile,
  drawFlowingScarf,
  drawPuddleRipples,
  drawAdvancedParticle
} from './vfxRenderer.js';

const CHAR_SCALE = 1.0; // 全角色统一《武士零》1:1 原生像素栅格（nearest 点对点清晰，彻底消除画风反差）

export class SceneRenderer {
  constructor(assets) {
    this.assets = assets;
    this.app = null;
    this.worldScale = 1;
    this.viewW = 640;
    this.viewH = CONFIG.VIRTUAL_H;

    this.bgContainer = null;
    this.bgSprite = null;
    this.bgPrevSprite = null; // MV 画面淡入淡出转场用
    this.bgOverlayGfx = null;

    this.worldContainer = null;
    this.mistSprite = null;
    this.backPropsLayer = null;
    this.groundGfx = null;
    this.rippleGfx = null;
    this.reflectionLayer = null;
    this.entityLayer = null;
    this.scarfGfx = null;
    this.frontPropsLayer = null;
    this.lightLayer = null;
    this.lightSprites = [];

    this.fxContainer = null;
    this.fxGfx = null;
    this.weatherGfx = null;

    this.setsunaFilter = null;
    this.setsunaActive = false;

    this.propSprites = [];
    this.entitySprites = [];
    this.reflectionSprites = [];
    this.afterimageSprites = [];
    this.vfxBackSprites = [];
    this.vfxFrontSprites = [];
    this.playerSmearSprite = null;
    this.sheatheGlintSprite = null;
    this.currentStageId = null;

    // 玩家围巾物理节点链（6 节柔顺飘摆）
    this.scarfTrail = [];
  }

  async init(mountEl) {
    this.app = new PIXI.Application();
    await this.app.init({
      resizeTo: window,
      backgroundColor: 0x0d0d12,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2)
    });

    this.app.canvas.style.display = 'block';
    this.app.canvas.style.width = '100vw';
    this.app.canvas.style.height = '100vh';
    mountEl.appendChild(this.app.canvas);

    this.bgContainer = new PIXI.Container();
    this.bgPrevSprite = new PIXI.Sprite();
    this.bgPrevSprite.visible = false;
    this.bgSprite = new PIXI.Sprite();
    this.bgOverlayGfx = new PIXI.Graphics();
    this.bgContainer.addChild(this.bgPrevSprite, this.bgSprite, this.bgOverlayGfx);

    this.worldContainer = new PIXI.Container();
    this.mistSprite = new PIXI.Sprite(this.assets.horizonMistTex);
    this.backPropsLayer = new PIXI.Container();
    this.groundGfx = new PIXI.Graphics();
    this.rippleGfx = new PIXI.Graphics();
    this.reflectionLayer = new PIXI.Container();
    this.scarfGfx = new PIXI.Graphics();
    this.entityLayer = new PIXI.Container();
    this.frontPropsLayer = new PIXI.Container();
    this.lightLayer = new PIXI.Container();

    this.worldContainer.addChild(
      this.mistSprite,
      this.backPropsLayer,
      this.groundGfx,
      this.rippleGfx,
      this.reflectionLayer,
      this.scarfGfx,
      this.entityLayer,
      this.frontPropsLayer,
      this.lightLayer
    );

    this.fxContainer = new PIXI.Container();
    this.vfxBackLayer = new PIXI.Container();
    this.fxGfx = new PIXI.Graphics();
    this.vfxFrontLayer = new PIXI.Container();
    this.playerSmearSprite = new PIXI.Sprite();
    this.playerSmearSprite.visible = false;
    this.sheatheGlintSprite = new PIXI.Sprite();
    this.sheatheGlintSprite.anchor.set(0.5);
    this.sheatheGlintSprite.visible = false;
    this.vfxFrontLayer.addChild(this.playerSmearSprite, this.sheatheGlintSprite);
    this.fxContainer.addChild(this.vfxBackLayer, this.fxGfx, this.vfxFrontLayer);

    this.weatherGfx = new PIXI.Graphics();

    this.app.stage.addChild(this.bgContainer, this.worldContainer, this.fxContainer, this.weatherGfx);

    this.setsunaFilter = new PIXI.ColorMatrixFilter();
    this.setsunaFilter.desaturate();
    this.setsunaFilter.brightness(0.64, true);

    this.updateViewportMetrics();
    window.addEventListener('resize', () => this.updateViewportMetrics());
  }

  updateViewportMetrics() {
    const sw = window.innerWidth;
    const sh = window.innerHeight;
    this.worldScale = Math.max(1, sh / CONFIG.VIRTUAL_H);
    this.viewH = CONFIG.VIRTUAL_H;
    this.viewW = sw / this.worldScale;
  }

  worldToScreen(wx, wy, camX, shakeX = 0, shakeY = 0) {
    return {
      x: (wx - camX + shakeX) * this.worldScale,
      y: (wy + shakeY) * this.worldScale
    };
  }

  resetScarf(x, y) {
    this.scarfTrail = [];
    for (let i = 0; i < 7; i++) {
      this.scarfTrail.push({ x: x - i * 4, y: y - 42 });
    }
  }

  _updateScarf(p, time) {
    const anchorX = p.x - p.facing * 5;
    const anchorY = p.y - (p.sheathed ? 38 : 44);
    if (this.scarfTrail.length === 0 || Math.hypot(this.scarfTrail[0].x - anchorX, this.scarfTrail[0].y - anchorY) > 120) {
      this.resetScarf(p.x, p.y);
    }
    this.scarfTrail[0].x = anchorX;
    this.scarfTrail[0].y = anchorY;

    const windX = -p.facing * (Math.abs(p.vx) > 20 ? 5.2 : 2.2) - p.vx * 0.015;
    for (let i = 1; i < this.scarfTrail.length; i++) {
      const prev = this.scarfTrail[i - 1];
      const cur = this.scarfTrail[i];
      const tx = prev.x + windX;
      const ty = prev.y + 0.8 + Math.sin(time * 9 + i * 0.9) * 1.6;
      cur.x += (tx - cur.x) * 0.42;
      cur.y += (ty - cur.y) * 0.42;
    }
  }

  _syncStageAssets(stage) {
    if (this.currentStageId === stage.id) return;
    this.currentStageId = stage.id;

    const bgTex = this.assets.backgrounds[stage.bgKey];
    if (bgTex) {
      this.bgSprite.texture = bgTex;
      this.bgSprite.visible = true;
      this.bgSprite.alpha = 1;
    } else {
      this.bgSprite.visible = false;
    }
    this.bgPrevSprite.visible = false;

    this.backPropsLayer.removeChildren();
    this.frontPropsLayer.removeChildren();
    this.propSprites = [];

    for (const pr of stage.props) {
      const texOrArr = this.assets.sprites.props[pr.type];
      if (!texOrArr) continue;
      const tex = Array.isArray(texOrArr) ? texOrArr[0] : texOrArr;
      const sp = new PIXI.Sprite(tex);
      sp.anchor.set(0.5, 1);
      sp.x = pr.x;
      sp.y = pr.y;
      if (pr.layer === 'front') {
        sp.alpha = 0.85;
        this.frontPropsLayer.addChild(sp);
      } else {
        this.backPropsLayer.addChild(sp);
      }
      this.propSprites.push({ sp, data: pr, frames: Array.isArray(texOrArr) ? texOrArr : null });
    }

    this.mistSprite.x = 0;
    this.mistSprite.y = CONFIG.GROUND_Y - 88;
    this.mistSprite.width = stage.width;
    this.mistSprite.height = 96;

    this.lightLayer.removeChildren();
    this.lightSprites = [];
    for (let i = 0; i < stage.props.length; i++) {
      const pr = stage.props[i];
      if (!pr.glow) continue;
      const lsp = new PIXI.Sprite(this.assets.softGlowTex);
      lsp.anchor.set(0.5);
      lsp.blendMode = 'add';
      let ly = pr.y - 34;
      let tint = 0xe8c474;
      let size = 128;
      let baseAlpha = 0.42;
      if (pr.type === 'house') { ly = pr.y - 24; tint = 0xe05b38; size = 166; baseAlpha = 0.46; }
      else if (pr.type === 'bladeRack') { ly = pr.y - 16; tint = 0x9b5bc2; size = 104; baseAlpha = 0.44; }
      else if (pr.type === 'altar') {
        ly = pr.y - 24;
        tint = pr.glowTint ?? (stage.id === 'waterfall_cave' ? 0x9b5bc2 : (stage.id === 'akaro_forge_city' ? 0xf28238 : (stage.id === 'shirasagi_ferry' ? 0xc2ecff : 0x69b0c9)));
        size = 124;
        baseAlpha = 0.45;
      }
      lsp.x = pr.x;
      lsp.y = ly;
      lsp.width = size;
      lsp.height = size;
      lsp.tint = tint;
      lsp.alpha = baseAlpha;
      this.lightLayer.addChild(lsp);
      this.lightSprites.push({ sp: lsp, baseSize: size, baseAlpha, phase: i * 1.9 });
    }

    this._drawStaticGround(stage);
  }

  _drawStaticGround(stage) {
    const g = this.groundGfx;
    g.clear();
    const gy = CONFIG.GROUND_Y;
    const w = stage.width;
    const h = CONFIG.VIRTUAL_H - gy + 44;

    let topCol = 0x3b4252;
    let bodyCol = 0x161922;
    if (stage.groundStyle === 'ridge') { topCol = 0x364a38; bodyCol = 0x1a1715; }
    else if (stage.groundStyle === 'cave') { topCol = 0x2d243b; bodyCol = 0x100d18; }
    else if (stage.groundStyle === 'temple') { topCol = 0x453e42; bodyCol = 0x191518; }
    else if (stage.groundStyle === 'bamboo' || stage.groundStyle === 'pavilion') { topCol = 0x8ea67c; bodyCol = 0x3b473b; }

    g.rect(0, gy, w, h).fill({ color: bodyCol });
    g.rect(0, gy, w, 6).fill({ color: topCol });
    g.rect(0, gy, w, 1.5).fill({ color: 0xa3a8b0, alpha: 0.35 });

    for (let x = 0; x < w; x += 28) {
      g.rect(x, gy + 6, 26, 9).fill({ color: 0x232834, alpha: 0.65 });
      g.rect(x + 26, gy, 2, 16).fill({ color: 0x0d0d12, alpha: 0.72 });
      g.rect(x + 12, gy + 16, 26, 12).fill({ color: 0x1b1e28, alpha: 0.5 });
    }

    for (const pd of stage.puddles || []) {
      g.rect(pd.x, gy + 1, pd.w, 17).fill({ color: 0x142034, alpha: 0.85 });
      g.rect(pd.x + 2, gy + 2, pd.w - 4, 2).fill({ color: 0x699bb0, alpha: 0.38 });
      g.rect(pd.x + 8, gy + 9, pd.w - 16, 1).fill({ color: 0xd6b667, alpha: 0.22 });
    }

    for (const pf of stage.platforms || []) {
      const isStone = pf.style === 'stone';
      const fillC = isStone ? 0x3a404f : 0x543120;
      const topC = isStone ? 0x707888 : 0x9e6742;
      g.rect(pf.x + 6, pf.y + 8, 4, Math.min(90, gy - pf.y - 8)).fill({ color: 0x151720, alpha: 0.65 });
      g.rect(pf.x + pf.w - 10, pf.y + 8, 4, Math.min(90, gy - pf.y - 8)).fill({ color: 0x151720, alpha: 0.65 });
      g.rect(pf.x - 1, pf.y - 1, pf.w + 2, 10).fill({ color: 0x0d0d12 });
      g.rect(pf.x, pf.y, pf.w, 8).fill({ color: fillC });
      g.rect(pf.x, pf.y, pf.w, 2.5).fill({ color: topC });
      for (let px = pf.x + 16; px < pf.x + pf.w - 6; px += 18) {
        g.rect(px, pf.y + 2, 1.5, 6).fill({ color: 0x0d0d12, alpha: 0.7 });
      }
    }
  }

  // 渲染标题全屏画面
  renderBackdropScreen(bgKey, time, weatherParticles) {
    const sw = window.innerWidth;
    const sh = window.innerHeight;
    this.worldContainer.visible = false;
    this.fxContainer.visible = false;
    this.bgPrevSprite.visible = false;
    this._setSetsunaFilter(false);

    const tex = this.assets.backgrounds[bgKey] || this.assets.backgrounds.title_eclipse;
    if (tex) {
      this.bgSprite.texture = tex;
      this.bgSprite.visible = true;
      this.bgSprite.alpha = 1;
      const scale = Math.max(sw / tex.width, sh / tex.height) * 1.04;
      this.bgSprite.scale.set(scale);
      this.bgSprite.x = (sw - tex.width * scale) * 0.5 + Math.sin(time * 0.35) * 9;
      this.bgSprite.y = (sh - tex.height * scale) * 0.5 + Math.cos(time * 0.25) * 4;
    }

    this.bgOverlayGfx.clear();
    this.bgOverlayGfx.rect(0, 0, sw, sh).fill({ color: 0x0d0d12, alpha: 0.18 });
    this._drawWeather(weatherParticles, sw, sh, false, false);
  }

  // ================= 渲染开篇视听 MV（运镜 / 叠化 / 居合一闪转场 / 动态粒子） =================
  renderMvScene(mv, time, weatherParticles) {
    const sw = window.innerWidth;
    const sh = window.innerHeight;
    this.worldContainer.visible = false;
    this.fxContainer.visible = false;
    this._setSetsunaFilter(false);

    const act = mv.currentAct;
    const prevAct = mv.prevAct;
    const u = Math.max(0, Math.min(1, mv.actProgress)); // 0..1 当前幕进度
    const transAlpha = Math.min(1, mv.actElapsed / 0.85); // 0.85s 柔和叠化

    // 前一幕残留（平滑淡出）
    if (prevAct && transAlpha < 1 && this.assets.backgrounds[prevAct.bgKey]) {
      const pTex = this.assets.backgrounds[prevAct.bgKey];
      this.bgPrevSprite.texture = pTex;
      this.bgPrevSprite.visible = true;
      this.bgPrevSprite.alpha = 1;
      const pScale = Math.max(sw / pTex.width, sh / pTex.height) * 1.10;
      this.bgPrevSprite.scale.set(pScale);
      this.bgPrevSprite.x = (sw - pTex.width * pScale) * 0.5;
      this.bgPrevSprite.y = (sh - pTex.height * pScale) * 0.5;
    } else {
      this.bgPrevSprite.visible = false;
    }

    // 当前幕 Ken Burns 电影感推进/横摇运镜
    const tex = this.assets.backgrounds[act.bgKey] || this.assets.backgrounds.title_eclipse;
    if (tex) {
      this.bgSprite.texture = tex;
      this.bgSprite.visible = true;
      this.bgSprite.alpha = transAlpha;
      const z0 = act.zoomFrom || 1.03;
      const z1 = act.zoomTo || 1.14;
      const zoom = z0 + (z1 - z0) * u;
      const baseScale = Math.max(sw / tex.width, sh / tex.height) * zoom;
      this.bgSprite.scale.set(baseScale);

      const panX = ((act.panXFrom || 0) + ((act.panXTo || 0) - (act.panXFrom || 0)) * u) * sw * 0.06;
      const panY = ((act.panYFrom || 0) + ((act.panYTo || 0) - (act.panYFrom || 0)) * u) * sh * 0.04;
      this.bgSprite.x = (sw - tex.width * baseScale) * 0.5 + panX;
      this.bgSprite.y = (sh - tex.height * baseScale) * 0.5 + panY;
    }

    // MV 电影氛围叠层：底部字幕暗影 + 第 5 幕三刀光闪 + 第 6 幕“居合斩”撕裂闪光
    const ov = this.bgOverlayGfx;
    ov.clear();
    // 轻柔红/暗压边
    ov.rect(0, 0, sw, sh).fill({ color: act.tint || 0x0d0d12, alpha: act.tintAlpha ?? 0.24 });

    // 第 5 幕三把刀高燃节奏斜斩光闪（随节拍轮番划破屏幕：墨红 / 水青 / 夜紫）
    if (act.id === 'three_blades') {
      const beatPhase = (mv.actElapsed * 1.25) % 3;
      const idx = Math.floor(beatPhase);
      const local = beatPhase - idx;
      if (local < 0.32) {
        const a = (1 - local / 0.32) * 0.85;
        const cols = [0xe0533c, 0x9ec9d6, 0xa67db8];
        const c = cols[idx];
        const yMid = sh * (0.38 + idx * 0.12);
        ov.poly([0, yMid + 70, sw, yMid - 70, sw, yMid - 56, 0, yMid + 84]).fill({ color: c, alpha: a * 0.55 });
        ov.poly([0, yMid + 75, sw, yMid - 65, sw, yMid - 60, 0, yMid + 80]).fill({ color: 0xf7f2e8, alpha: a });
      }
    }

    // 第 6 幕片名定格：居合白红闪光划破屏幕
    if (act.id === 'title_card' && mv.actElapsed < 0.65) {
      const f = 1 - mv.actElapsed / 0.65;
      ov.rect(0, 0, sw, sh).fill({ color: 0xebe5d5, alpha: f * 0.45 });
      ov.poly([0, sh * 0.58, sw, sh * 0.40, sw, sh * 0.42, 0, sh * 0.60]).fill({ color: 0xe0533c, alpha: f });
    }

    // 淡出进游戏（最后 1.2s）
    if (mv.totalDuration - mv.elapsed < 1.2) {
      const outA = 1 - Math.max(0, (mv.totalDuration - mv.elapsed) / 1.2);
      ov.rect(0, 0, sw, sh).fill({ color: 0x0d0d12, alpha: outA });
    }

    this._drawWeather(weatherParticles, sw, sh, false, false);
  }

  _setSetsunaFilter(enabled) {
    if (this.setsunaActive === enabled) return;
    this.setsunaActive = enabled;
    const flt = enabled ? [this.setsunaFilter] : null;
    this.bgContainer.filters = flt;
    this.worldContainer.filters = flt;
  }

  // 主游戏实时渲染
  renderWorld(game) {
    const sw = window.innerWidth;
    const sh = window.innerHeight;
    const stage = game.stage;
    this._syncStageAssets(stage);

    this.worldContainer.visible = true;
    this.fxContainer.visible = true;

    const isSetsuna = game.setsunaTimer > 0;
    const isIaiFreeze = game.iaiFreezeTimer > 0;
    this._setSetsunaFilter(isSetsuna);

    const shakeX = game.shakeMag > 0 ? (Math.random() - 0.5) * 2 * game.shakeMag : 0;
    const shakeY = game.shakeMag > 0 ? (Math.random() - 0.5) * 2 * game.shakeMag : 0;

    if (this.bgSprite.visible && this.bgSprite.texture) {
      const tex = this.bgSprite.texture;
      const scale = Math.max((sw * 1.24) / tex.width, sh / tex.height);
      this.bgSprite.scale.set(scale);
      const maxScrollBg = Math.max(0, tex.width * scale - sw);
      const maxCam = Math.max(1, stage.width - this.viewW);
      const ratio = Math.max(0, Math.min(1, game.camX / maxCam));
      this.bgSprite.x = -ratio * maxScrollBg + shakeX * 0.3;
      this.bgSprite.y = (sh - tex.height * scale) * 0.42 + shakeY * 0.3;
    }

    this.bgOverlayGfx.clear();
    this.bgOverlayGfx.rect(0, 0, sw, sh).fill({ color: stage.ambientTint || 0x0d0d12, alpha: stage.ambientAlpha ?? 0.28 });

    this.worldContainer.scale.set(this.worldScale);
    this.worldContainer.x = (-game.camX + shakeX) * this.worldScale;
    this.worldContainer.y = shakeY * this.worldScale;

    this.fxContainer.scale.set(this.worldScale);
    this.fxContainer.x = this.worldContainer.x;
    this.fxContainer.y = this.worldContainer.y;

    const wfIdx = Math.floor(game.time * 8) % 3;
    for (const item of this.propSprites) {
      if (item.frames) item.sp.texture = item.frames[wfIdx % item.frames.length];
    }

    // 地面水洼雨滴涟漪
    this.rippleGfx.clear();
    if (stage.weather === 'rain' || stage.weather === 'drizzle') {
      drawPuddleRipples(this.rippleGfx, stage.puddles || [], CONFIG.GROUND_Y, game.time);
    }

    // 《武士零》全套主角姿态精灵均已内置 1:1 原生像素头带/飘带，不再叠加矢量丝带以免破坏像素统一性
    this.scarfGfx.clear();

    this._renderEntitiesAndReflections(game);
    this._renderLights(stage, game.time);
    this._renderCombatFx(game);
    this._drawWeather(game.weatherParticles, sw, sh, isSetsuna, isIaiFreeze);
  }

  _getPooledSprite(pool, parent, idx, tex) {
    let sp = pool[idx];
    if (!sp) {
      sp = new PIXI.Sprite(tex);
      parent.addChild(sp);
      pool[idx] = sp;
    } else {
      sp.texture = tex;
      sp.visible = true;
    }
    sp.tint = 0xffffff;
    sp.alpha = 1;
    sp.rotation = 0;
    return sp;
  }

  _hidePoolFrom(pool, startIdx) {
    for (let i = startIdx; i < pool.length; i++) pool[i].visible = false;
  }

  _isOverPuddle(stage, x) {
    for (const pd of stage.puddles || []) {
      if (x >= pd.x - 10 && x <= pd.x + pd.w + 10) return true;
    }
    return false;
  }

  _sampleSheetFrame(sheetKey, animName, elapsedOrProgress, byProgress = false) {
    const clip = this.assets.getSheetClip(sheetKey, animName);
    if (!clip || clip.frames.length === 0) return null;
    const count = clip.frames.length;
    let idx = 0;
    if (byProgress) {
      const p = Math.max(0, Math.min(0.9999, elapsedOrProgress));
      idx = Math.floor(p * count);
    } else if (clip.loop) {
      idx = Math.floor(Math.max(0, elapsedOrProgress) * clip.fps) % count;
    } else {
      idx = Math.min(count - 1, Math.floor(Math.max(0, elapsedOrProgress) * clip.fps));
    }
    return clip.frames[idx];
  }

  _renderEntitiesAndReflections(game) {
    const stage = game.stage;
    let eIdx = 0;
    let rIdx = 0;
    let aIdx = 0;

    // 残影（翻滚 / 上斩突进 / 夜刃紫影 / Boss 居合残影）
    for (const af of game.fx.afterimages) {
      if (!af.tex) continue;
      const sp = this._getPooledSprite(this.afterimageSprites, this.entityLayer, aIdx++, af.tex);
      sp.anchor.set(0.5, af.anchorY ?? 0.90625);
      sp.x = af.x;
      sp.y = af.y;
      sp.scale.set(af.facing * CHAR_SCALE, CHAR_SCALE);
      sp.rotation = af.rotation || 0;
      sp.alpha = Math.max(0, (af.life / af.maxLife) * 0.56);
      sp.tint = af.tint || 0x8d5fa3;
    }
    this._hidePoolFrom(this.afterimageSprites, aIdx);

    // NPC（千代 / 小铃 / 藤九郎 / 阿辰：统一紧凑《Inari》比例 + 6 帧呼吸待机循环）
    for (const npc of stage.npcs) {
      if (npc.hideWhenFlag && game.flags[npc.hideWhenFlag]) continue;
      const sheetKey = `npc_${npc.sprite || 'chiyo'}`;
      const tex = this._sampleSheetFrame(sheetKey, 'idle', game.time + npc.x * 0.013, false);
      if (!tex) continue;
      const ay = this.assets.getSheetAnchorY(sheetKey);
      const sp = this._getPooledSprite(this.entitySprites, this.entityLayer, eIdx++, tex);
      sp.anchor.set(0.5, ay);
      sp.x = npc.x;
      sp.y = npc.y;
      const faceToPlayer = game.player.x >= npc.x ? 1 : -1;
      sp.scale.set(faceToPlayer * CHAR_SCALE, CHAR_SCALE);

      if (Math.abs(npc.y - CONFIG.GROUND_Y) < 4 && this._isOverPuddle(stage, npc.x)) {
        const rsp = this._getPooledSprite(this.reflectionSprites, this.reflectionLayer, rIdx++, tex);
        rsp.anchor.set(0.5, ay);
        rsp.x = npc.x;
        rsp.y = CONFIG.GROUND_Y + 2;
        rsp.scale.set(faceToPlayer * CHAR_SCALE, -CHAR_SCALE * 0.48);
        rsp.alpha = 0.28;
        rsp.tint = 0x699bb0;
      }
    }

    // Boss 战后跪地待决的十文字 / 第二章战后炎镜
    if (stage.id === 'rust_bell_hall' && game.flags.bossDefeated) {
      const bTex = this.assets.getSheetFrame('boss_tenmonji', 'death', 4);
      if (bTex) {
        const ay = this.assets.getSheetAnchorY('boss_tenmonji');
        const sp = this._getPooledSprite(this.entitySprites, this.entityLayer, eIdx++, bTex);
        sp.anchor.set(0.5, ay);
        sp.x = 910;
        sp.y = CONFIG.GROUND_Y;
        sp.scale.set(-CHAR_SCALE, CHAR_SCALE);
      }
    }
    if (stage.id === 'duanfeng_pavilion' && game.flags.bossMasterDefeated) {
      const bTex = this.assets.getSheetFrame('boss_master', 'death', 4);
      if (bTex) {
        const ay = this.assets.getSheetAnchorY('boss_master');
        const sp = this._getPooledSprite(this.entitySprites, this.entityLayer, eIdx++, bTex);
        sp.anchor.set(0.5, ay);
        sp.x = 930;
        sp.y = CONFIG.GROUND_Y;
        sp.scale.set(-CHAR_SCALE, CHAR_SCALE);
      }
    }

    // 敌人（四套紧凑模型：普通杂兵 enemy_grunt / 铁伞&护岗重甲 enemy_monk / 第一章十文字 / 第二章青岚师父）
    for (const en of game.enemies) {
      if (en.dead) continue;
      let tex = null;
      let ay = 1.0;

      if (en.type === 'dummy') {
        tex = this.assets.sprites.props.dummy;
        ay = 1.0;
      } else {
        const sheetKey = en.type === 'bossMaster'
          ? 'boss_master'
          : (en.isBoss ? 'boss_tenmonji' : ((en.type === 'monk' || en.type === 'bambooGuardian') ? 'enemy_monk' : 'enemy_grunt'));
        ay = this.assets.getSheetAnchorY(sheetKey);

        if (en.dying) {
          const p = 1 - Math.max(0, en.dyingTimer / Math.max(0.01, en.stateMaxTimer || 0.62));
          tex = this._sampleSheetFrame(sheetKey, 'death', p, true);
        } else if (en.state === 'hurt') {
          const p = 1 - Math.max(0, en.stateTimer / 0.18);
          tex = this._sampleSheetFrame(sheetKey, 'hurt', p, true);
        } else if (en.state === 'stagger') {
          tex = this._sampleSheetFrame(sheetKey, 'stagger', en.animTime, false);
        } else if (en.state === 'guardBroken') {
          tex = this._sampleSheetFrame(sheetKey, 'guardBroken', en.animTime, false);
        } else if (en.state === 'windup') {
          const wName = en.isBoss ? 'windup_iai' : 'windup';
          const cfg = CONFIG.ENEMIES[en.type] || CONFIG.ENEMIES.boss;
          const dur = en.isBoss ? (cfg.iaiWindup || 0.55) : (cfg.windup || 0.50);
          const p = 1 - Math.max(0, en.stateTimer / dur);
          tex = this._sampleSheetFrame(sheetKey, wName, p, true);
        } else if (en.state === 'attack') {
          const dur = Math.max(0.12, en.stateMaxTimer || 0.22);
          const p = 1 - Math.max(0, en.stateTimer / dur);
          tex = this._sampleSheetFrame(sheetKey, 'attack', p, true);
        } else if (en.state === 'chase' || Math.abs(en.vx) > 15) {
          tex = this._sampleSheetFrame(sheetKey, 'run', en.animTime, false);
        } else {
          tex = this._sampleSheetFrame(sheetKey, 'idle', en.animTime, false);
        }
      }

      if (!tex) continue;
      const sp = this._getPooledSprite(this.entitySprites, this.entityLayer, eIdx++, tex);
      sp.anchor.set(0.5, ay);
      const jx = en.type === 'dummy' && en.shakeTimer > 0 ? Math.sin(game.time * 70) * 3 : 0;
      sp.x = en.x + jx;
      sp.y = en.y;
      const eFace = en.type === 'dummy' ? 1 : en.facing;
      const dScale = en.type === 'dummy' ? 0.72 : CHAR_SCALE;
      sp.scale.set(eFace * dScale, dScale);

      if (en.type === 'archer') sp.tint = 0xc5d8c2;
      else if (en.type === 'bambooGuardian') sp.tint = 0xb8e6c2;
      if (en.type === 'clone') { sp.alpha = 0.56; sp.tint = 0x8ea894; }
      if (en.frozenTimer > 0) sp.tint = 0x9be2ff; // 白鹭冰冻冰蓝着色
      else if (en.scorchTimer > 0) sp.tint = 0xff9e66; // 烛龙灼烧炽橙着色
      if (en.dying) {
        sp.alpha = Math.min(1, en.dyingTimer * 2.4);
      }
      if (en.flashTimer > 0 && game.settings.flash) sp.tint = 0xffffff;

      if (!en.dying && Math.abs(en.y - CONFIG.GROUND_Y) < 6 && this._isOverPuddle(stage, en.x)) {
        const rsp = this._getPooledSprite(this.reflectionSprites, this.reflectionLayer, rIdx++, tex);
        rsp.anchor.set(0.5, ay);
        rsp.x = en.x;
        rsp.y = CONFIG.GROUND_Y + 2;
        rsp.scale.set(eFace * dScale, -dScale * 0.46);
        rsp.alpha = en.type === 'clone' ? 0.14 : 0.25;
        rsp.tint = 0x699bb0;
      }
    }

    // 玩家“朔”：《Inari》紧凑像素全帧状态机 + 独立中性灰阶刀光遮罩层（按当前佩刀动态染色，彻底杜绝红白藏锋串色！）
    const p = game.player;
    const curBlade = CONFIG.BLADES[p.bladeId] || CONFIG.BLADES.cangfeng;
    const sakuAnchorY = this.assets.getSheetAnchorY('saku');
    let pClip = 'idle';
    let pParam = p.animTime;
    let pByProg = false;

    if (p.state === 'dying' || p.state === 'dead') {
      pClip = 'death';
      pParam = p.state === 'dead' ? 1 : (1 - Math.max(0, p.dyingTimer / Math.max(0.01, p.stateMaxTimer || 0.68)));
      pByProg = true;
    } else if (p.state === 'hurt') {
      pClip = 'hurt';
      pParam = 1 - Math.max(0, p.stateTimer / Math.max(0.01, p.stateMaxTimer || CONFIG.PLAYER.HURT_STUN));
      pByProg = true;
    } else if (p.state === 'dodge') {
      pClip = 'roll';
      pParam = 1 - Math.max(0, p.stateTimer / Math.max(0.01, p.stateMaxTimer || CONFIG.PLAYER.DODGE_DUR));
      pByProg = true;
    } else if (p.state === 'sakuraDash') {
      pClip = 'roll';
      pParam = p.animTime * 2.2;
      pByProg = false;
    } else if (p.state === 'uppercut') {
      pClip = 'uppercut';
      pParam = 1 - Math.max(0, p.stateTimer / Math.max(0.01, p.stateMaxTimer || CONFIG.PHYSICS.UPPERCUT_DUR));
      pByProg = true;
    } else if (p.state === 'draw') {
      pClip = 'draw_slash';
      pParam = 1 - Math.max(0, p.stateTimer / Math.max(0.01, p.stateMaxTimer || 0.30));
      pByProg = true;
    } else if (p.state === 'heavyWindup' || p.state === 'shanlanCharge') {
      pClip = 'heavy_windup';
      pParam = p.state === 'shanlanCharge'
        ? Math.min(0.99, p.shanlanCharge)
        : (1 - Math.max(0, p.stateTimer / Math.max(0.01, p.stateMaxTimer || CONFIG.PLAYER.HEAVY_WINDUP)));
      pByProg = true;
    } else if (p.state === 'heavy') {
      pClip = 'heavy_slash';
      pParam = 1 - Math.max(0, p.stateTimer / Math.max(0.01, p.stateMaxTimer || CONFIG.PLAYER.HEAVY_RECOVERY));
      pByProg = true;
    } else if (p.state === 'counter') {
      pClip = 'sheathed_idle';
      pParam = p.animTime * 1.4;
      pByProg = false;
    } else if (p.state === 'art') {
      pClip = 'atk4';
      pParam = 1 - Math.max(0, p.stateTimer / Math.max(0.01, p.stateMaxTimer || 0.30));
      pByProg = true;
    } else if (p.state === 'attack') {
      pClip = `atk${Math.max(1, Math.min(4, p.attackStage || 1))}`;
      pParam = 1 - Math.max(0, p.stateTimer / Math.max(0.01, p.stateMaxTimer || 0.20));
      pByProg = true;
    } else if (!p.onGround) {
      if (p.vy < -65) {
        pClip = 'jump';
        pParam = p.locoTimer > 0 ? (1 - p.locoTimer / 0.14) : 1.0;
        pByProg = true;
      } else if (Math.abs(p.vy) <= 65) {
        pClip = 'apex';
        pParam = p.animTime;
      } else {
        pClip = 'fall';
        pParam = p.animTime;
      }
    } else if (p.locoPhase === 'skid' && p.locoTimer > 0) {
      pClip = 'skid'; pParam = 1 - p.locoTimer / 0.17; pByProg = true;
    } else if (p.locoPhase === 'run_start' && p.locoTimer > 0) {
      pClip = 'run_start'; pParam = 1 - p.locoTimer / 0.11; pByProg = true;
    } else if (p.locoPhase === 'run_stop' && p.locoTimer > 0) {
      pClip = 'run_stop'; pParam = 1 - p.locoTimer / 0.12; pByProg = true;
    } else if (p.locoPhase === 'land' && p.locoTimer > 0 && Math.abs(p.vx) < 25) {
      pClip = 'land'; pParam = 1 - p.locoTimer / 0.11; pByProg = true;
    } else if (p.locoPhase === 'walk' && Math.abs(p.vx) > 8) {
      pClip = 'walk'; pParam = p.animTime;
    } else if (Math.abs(p.vx) > 16) {
      pClip = 'run'; pParam = p.animTime;
    } else if (p.sheathed) {
      pClip = 'sheathed_idle'; pParam = p.animTime;
    } else {
      pClip = 'idle'; pParam = p.animTime;
    }

    const pTex = this._sampleSheetFrame('saku', pClip, pParam, pByProg);
    const smearTex = this._sampleSheetFrame('saku_smear', pClip, pParam, pByProg);

    if (pTex) {
      const psp = this._getPooledSprite(this.entitySprites, this.entityLayer, eIdx++, pTex);
      psp.anchor.set(0.5, sakuAnchorY);
      psp.x = p.x;
      psp.y = p.y;
      psp.scale.set(p.facing * CHAR_SCALE, CHAR_SCALE);

      if (p.state === 'hurt') psp.tint = 0xff9e94;
      else if (p.state === 'counter') psp.tint = p.bladeId === 'wugou' ? 0xf4f7fb : 0xbfeaff;
      if (p.flashTimer > 0 && game.settings.flash) psp.tint = 0xffc8c0;
      if (p.invulnTimer > 0 && p.state !== 'dodge' && p.state !== 'dying' && Math.floor(game.time * 24) % 2 === 0) {
        psp.alpha = 0.74;
      }

      if (p.y >= CONFIG.GROUND_Y - 26 && this._isOverPuddle(stage, p.x)) {
        const rsp = this._getPooledSprite(this.reflectionSprites, this.reflectionLayer, rIdx++, pTex);
        rsp.anchor.set(0.5, sakuAnchorY);
        rsp.x = p.x;
        rsp.y = CONFIG.GROUND_Y + (CONFIG.GROUND_Y - p.y) * 0.4 + 2;
        rsp.scale.set(p.facing * CHAR_SCALE, -CHAR_SCALE * 0.48);
        rsp.alpha = Math.max(0.08, 0.28 - (CONFIG.GROUND_Y - p.y) * 0.006);
        rsp.tint = 0x7eaac0;
      }
    }

    // 独立动态着色刀光遮罩层（墨染上斩为笔直墨线故隐藏弯曲遮罩；其余全部按 curBlade.smearColor 精准上色！）
    const hideSmear = !smearTex || p.state === 'dying' || p.state === 'dead' || p.state === 'hurt'
      || (p.bladeId === 'moran' && p.state === 'uppercut');
    if (this.playerSmearSprite) {
      if (!hideSmear) {
        this.playerSmearSprite.texture = smearTex;
        this.playerSmearSprite.visible = true;
        this.playerSmearSprite.anchor.set(0.5, sakuAnchorY);
        this.playerSmearSprite.x = p.x;
        this.playerSmearSprite.y = p.y;
        this.playerSmearSprite.scale.set(p.facing * CHAR_SCALE, CHAR_SCALE);
        this.playerSmearSprite.tint = curBlade.smearColor ?? curBlade.colorPrimary ?? 0xffffff;
        this.playerSmearSprite.alpha = p.bladeId === 'moran' ? 0.92 : 0.96;
      } else {
        this.playerSmearSprite.visible = false;
      }
    }

    this._hidePoolFrom(this.entitySprites, eIdx);
    this._hidePoolFrom(this.reflectionSprites, rIdx);
  }

  _renderLights(stage, time) {
    for (const item of this.lightSprites) {
      const flick = 1 + Math.sin(time * 5.2 + item.phase) * 0.07;
      item.sp.width = item.baseSize * flick;
      item.sp.height = item.baseSize * flick;
      item.sp.alpha = item.baseAlpha * (0.94 + Math.sin(time * 7.1 + item.phase) * 0.06);
    }
  }

  _renderCombatFx(game) {
    const g = this.fxGfx;
    g.clear();
    const p = game.player;
    const stage = game.stage;

    const bob = Math.sin(game.time * 4) * 3;
    for (const it of stage.interactables) {
      if (it.kind === 'dansuiAltar' && !game.flags.gotDansui) {
        g.rect(it.x - 18, it.y - 38 + bob, 36, 3).fill({ color: 0x9ec9d6 });
        drawImpactStar(g, it.x, it.y - 36 + bob, 14, 0x9ec9d6, 0.75);
      } else if (it.kind === 'yoruhaAltar' && !game.flags.gotYoruha) {
        g.rect(it.x - 13, it.y - 36 + bob, 26, 3).fill({ color: 0xebe5d5 });
        drawImpactStar(g, it.x, it.y - 35 + bob, 14, 0xa67db8, 0.80);
      } else if (it.kind === 'chanshiyuAltar' && !game.player.ownedBlades.chanshiyu) {
        g.rect(it.x - 16, it.y - 36 + bob, 32, 3).fill({ color: 0xe8ff9c });
        drawImpactStar(g, it.x, it.y - 35 + bob, 14, 0xb6f25c, 0.92);
      } else if (it.kind === 'shanlanAltar' && !game.player.ownedBlades.shanlan) {
        g.rect(it.x - 20, it.y - 38 + bob, 40, 4).fill({ color: 0x8ccdf2 });
        drawImpactStar(g, it.x, it.y - 37 + bob, 16, 0x6cb8e6, 0.95);
      } else if (it.kind === 'xiaolingBlade' && !game.flags.pickedXiaolingBlade) {
        drawImpactStar(g, it.x, it.y - 24 + bob, 9, 0xd6b667, 0.85);
      } else if ((it.kind === 'hiddenSoul' && !game.flags.gotHiddenShrineSoul) || (it.kind === 'hiddenSoulCh2' && !game.flags.gotHiddenSoulCh2)) {
        drawImpactStar(g, it.x, it.y - 28 + bob, 12, 0xe0533c, 0.92);
      } else if (it.kind === 'northGate' && !game.flags.inscriptionResolved) {
        const pulse = 0.55 + 0.35 * Math.sin(game.time * 4);
        g.rect(it.x - 28, it.y - 98, 56, 3).fill({ color: 0xe0533c, alpha: pulse });
        g.rect(it.x - 24, it.y - 94, 48, 94).fill({ color: 0xb83227, alpha: 0.14 * pulse });
      }
    }

    if ((stage.id === 'rust_bell_hall' || stage.id === 'duanfeng_pavilion') && game.bossActive && stage.bossArenaMinX) {
      const pulse = 0.6 + 0.3 * Math.sin(game.time * 6);
      const wallCol = stage.id === 'duanfeng_pavilion' ? 0x6cb8e6 : 0xe0533c;
      g.rect(stage.bossArenaMinX - 2, CONFIG.GROUND_Y - 130, 3, 130).fill({ color: wallCol, alpha: pulse });
    }

    // 玩家状态特效：山岚野太刀【U 蓄风 / 长按 K 耗气蓄力】播放 pixelfx-godot 24 帧苍蓝云银旋风循环动画（丝滑灵动，与蝉时雨翠竹金彻底区隔！）
    const b = CONFIG.BLADES[p.bladeId];
    const isShanlanWind = p.bladeId === 'shanlan' && (p.sheathed || p.state === 'shanlanCharge') && p.state !== 'dying' && p.state !== 'dead';
    const windSheet = this.assets.vfxSheets.pfx_shanlan_wind_aura;
    const glintTex = this.assets.vfxTex.vfx_sheathe_glint;
    if (isShanlanWind && windSheet && windSheet.frames.length > 0) {
      const tier = p.state === 'shanlanCharge' ? (0.5 + p.shanlanCharge * 2.5) : p.fengyi;
      const animFps = 12 + tier * 3.5; // 随岚风/蓄力阶层平滑加速旋风流转！
      const fIdx = Math.floor(game.time * animFps) % windSheet.frames.length;
      this.sheatheGlintSprite.texture = windSheet.frames[fIdx];
      this.sheatheGlintSprite.visible = true;
      this.sheatheGlintSprite.anchor.set(windSheet.anchorX, windSheet.anchorY);
      this.sheatheGlintSprite.x = Math.round(p.x);
      this.sheatheGlintSprite.y = Math.round(p.y + 2);
      const lvl = p.state === 'shanlanCharge' ? (0.80 + p.shanlanCharge * 0.42) : (0.76 + p.fengyi * 0.12);
      this.sheatheGlintSprite.scale.set(lvl * p.facing, lvl);
      this.sheatheGlintSprite.alpha = p.fengyi >= 3 || p.state === 'shanlanCharge' ? 0.96 : 0.88;
      this.sheatheGlintSprite.tint = 0xffffff;
      // 长按 K 耗气蓄力风力槽（脚下高可读苍蓝像素蓄力条！）
      if (p.state === 'shanlanCharge') {
        const bw = 34;
        const bx = p.x - bw / 2;
        const by = p.y + 5;
        g.rect(bx - 1, by - 1, bw + 2, 5).fill({ color: 0x0d0d12, alpha: 0.9 });
        g.rect(bx, by, Math.max(2, bw * p.shanlanCharge), 3).fill({ color: p.shanlanCharge >= 0.85 ? 0xedf9ff : 0x6cb8e6 });
      }
    } else if (p.sheathed && p.state !== 'dying' && p.state !== 'dead' && glintTex) {
      this.sheatheGlintSprite.texture = glintTex;
      this.sheatheGlintSprite.anchor.set(0.5);
      this.sheatheGlintSprite.visible = true;
      this.sheatheGlintSprite.x = Math.round(p.x + p.facing * 2);
      this.sheatheGlintSprite.y = Math.round(p.y - 13);
      const pulse = 0.55 + 0.45 * Math.sin(game.time * (p.fengyi >= 3 ? 11 : 6.5));
      const sc = p.fengyi >= 3 ? (0.72 + pulse * 0.24) : (0.48 + p.fengyi * 0.10 + pulse * 0.12);
      this.sheatheGlintSprite.scale.set(sc);
      this.sheatheGlintSprite.alpha = p.fengyi >= 3 ? 0.92 : (0.45 + pulse * 0.35);
      this.sheatheGlintSprite.tint = p.bladeId === 'moran' ? 0xf2ece0 : (p.bladeId === 'sakura' ? 0xffd7e6 : b.smearColor ?? b.colorPrimary);
      if (p.fengyi >= 3 && Math.floor(game.time * 24) % 4 === 0) {
        const mx = Math.round(p.x + (Math.sin(game.time * 17) * 7));
        const my = Math.round(p.y - 8 - ((game.time * 24) % 18));
        g.rect(mx, my, 1.5, 1.5).fill({ color: b.colorGlow, alpha: 0.75 });
      }
    } else if (this.sheatheGlintSprite) {
      this.sheatheGlintSprite.visible = false;
    }
    if (p.counterActive || p.mirrorCounterActive) {
      const cCol = p.mirrorCounterActive ? 0xffffff : 0x9ec9d6;
      g.circle(p.x, p.y - 17, 17 + Math.sin(game.time * 20) * 1.5).stroke({ width: 2.0, color: cCol, alpha: 0.90 });
    }
    if (p.state === 'heavyWindup') {
      drawImpactStar(g, p.x - p.facing * 4, p.y - 28, 9, b.smearColor ?? b.colorGlow, 0.85);
    }

    // 敌人预警红/金十字星芒、弓取红线、血条、夜标
    for (const en of game.enemies) {
      if (en.dead || en.dying || en.type === 'dummy') continue;
      if (en.state === 'windup') {
        const gx = en.x + en.facing * (en.isBoss ? 14 : 6);
        const gy = en.y - (en.isBoss ? 48 : 30);
        const danger = en.attackType === 'thrust' || en.attackType === 'iai';
        drawImpactStar(g, gx, gy, danger ? 18 : 13, danger ? 0xe0533c : 0xd6b667, 0.96);

        if (en.type === 'archer') {
          // 弓取与足轻共用普通敌人基础模型，瞄准时绘制清晰和弓与红线以即时区分
          const bx = en.x + en.facing * 10;
          const by = en.y - 20;
          g.arc(bx - en.facing * 5, by, 10, en.facing > 0 ? -1.1 : Math.PI - 1.1, en.facing > 0 ? 1.1 : Math.PI + 1.1)
            .stroke({ width: 2.0, color: 0xb4774f, alpha: 0.95 });
          g.moveTo(en.x, by)
            .lineTo(en.x + Math.cos(en.attackAngle) * 190, by + Math.sin(en.attackAngle) * 190)
            .stroke({ width: 1.4, color: 0xe0533c, alpha: 0.72 });
        }
      }
      if (en.marked) {
        g.circle(en.x, en.y - 18, 13).stroke({ width: 1.8, color: 0xa67db8, alpha: 0.92 });
        drawImpactStar(g, en.x, en.y - 34, 7, 0xd7bde2, 0.9);
      }
      if (en.sakuraMarks > 0) {
        // 樱花斩“双樱铭”环绕光瓣（1~2 枚呼应刀根双樱）
        for (let m = 0; m < en.sakuraMarks; m++) {
          const ang = game.time * 4.5 + m * Math.PI;
          const sx = en.x + Math.cos(ang) * 14;
          const sy = en.y - en.height * 0.65 + Math.sin(ang) * 6;
          g.ellipse(sx, sy, 4.2, 2.4).fill({ color: 0xf7b8cc, alpha: 0.95 });
          g.circle(sx, sy, 1.4).fill({ color: 0xfff4f8, alpha: 0.95 });
        }
      }
      if (!en.isBoss && en.type !== 'clone' && en.hp < en.maxHp) {
        const bw = en.isElite ? 38 : 26;
        const bx = en.x - bw / 2;
        const by = en.y - en.height - 8;
        g.rect(bx - 1, by - 1, bw + 2, 4).fill({ color: 0x0d0d12 });
        g.rect(bx, by, Math.max(1, bw * (en.hp / en.maxHp)), 2.5).fill({ color: 0xc23529 });
      }
    }

    // 樱花斩 3 层居合巨轮【樱满月】虚影
    for (const moon of game.fx.sakuraMoons || []) {
      drawSakuraMoon(g, moon);
    }

    // 投射物（高级浪墙 / 墨波 / 墨染丝带 / 樱花刃涡 / 刀雨 / 箭矢）
    for (const pr of game.projectiles) {
      if (pr.kind === 'bladeRain') {
        if (!pr.exploded) {
          const prog = 1 - Math.max(0, pr.timer / pr.maxTimer);
          g.rect(pr.x - pr.radius * 0.4, 0, pr.radius * 0.8, pr.y).fill({ color: 0xb83227, alpha: 0.14 + prog * 0.28 });
          g.rect(pr.x - pr.radius, pr.y - 4, pr.radius * 2, 6).fill({ color: 0xe0533c, alpha: 0.55 + prog * 0.42 });
        } else {
          g.rect(pr.x - 2.5, pr.y - 62, 5, 62).fill({ color: 0xf2ece0 });
          g.rect(pr.x - 10, pr.y - 48, 20, 3.5).fill({ color: 0xe0533c });
          drawImpactStar(g, pr.x, pr.y - 6, 18, 0xe0533c, 0.9);
        }
      } else if (pr.kind === 'arrow') {
        const ang = Math.atan2(pr.vy, pr.vx);
        const dx = Math.cos(ang) * 11;
        const dy = Math.sin(ang) * 11;
        g.moveTo(pr.x - dx * 1.8, pr.y - dy * 1.8).lineTo(pr.x + dx, pr.y + dy).stroke({ width: 2.2, color: 0xf2ece0 });
        g.circle(pr.x + dx, pr.y + dy, 2.8).fill({ color: 0xe0533c });
      } else if (pr.kind === 'waveWall' || pr.kind === 'waterWave') {
        drawWaterWaveProjectile(g, pr, game.time);
      } else if (pr.kind === 'inkRibbon') {
        drawInkRibbonProjectile(g, pr, game.time);
      } else if (pr.kind === 'sakuraVortex') {
        drawSakuraVortexProjectile(g, pr, game.time);
      } else if (pr.kind === 'galePillar') {
        if (!pr.exploded) {
          const prog = 1 - Math.max(0, pr.timer / Math.max(0.01, pr.maxTimer || 0.5));
          g.rect(pr.x - pr.radius, pr.y - 4, pr.radius * 2, 5).fill({ color: 0x6cb8e6, alpha: 0.48 + prog * 0.5 });
        }
      } else if (pr.kind === 'cicadaNeedle') {
        const ang = Math.atan2(pr.vy, pr.vx);
        const dx = Math.cos(ang) * 12;
        const dy = Math.sin(ang) * 12;
        g.moveTo(pr.x - dx * 1.4, pr.y - dy * 1.4).lineTo(pr.x + dx, pr.y + dy).stroke({ width: 2.2, color: 0xb6f25c });
        g.circle(pr.x + dx, pr.y + dy, 2.2).fill({ color: 0xfff7b8 });
      } else if (pr.kind === 'sonicPulse') {
        drawSonicPulseProjectile(g, pr);
      } else if (pr.kind === 'inkWave') {
        const dir = pr.vx >= 0 ? 1 : -1;
        drawStyledSlash(g, {
          kind: 'arc', x: pr.x, y: pr.y, angle: dir > 0 ? 0 : Math.PI,
          arc: 2.0, radius: pr.radius, colorPrimary: 0x0d0d12, colorEdge: 0xebe5d5, colorGlow: 0xe0533c,
          life: 0.2, maxLife: 0.2
        });
      }
    }

    // 冲击环（双层细环）
    for (const rg of game.fx.rings) {
      const a = Math.max(0, rg.life / rg.maxLife);
      g.circle(rg.x, rg.y, rg.r).stroke({ width: 2.6, color: rg.color, alpha: a });
      g.circle(rg.x, rg.y, Math.max(2, rg.r * 0.72)).stroke({ width: 1.2, color: 0xf2ece0, alpha: a * 0.6 });
    }

    // 墨染直墨痕（普攻原地留痕无伤消散 / 上斩笔直墨线 / 拔刀斩图二式依次瞬发交错直墨痕！）
    for (const ic of game.fx.inkCuts || []) {
      if (ic.delay > 0) continue;
      if (ic.playSfx && !ic.sfxPlayed) {
        ic.sfxPlayed = true;
        game.audio.playSlash('moran', false);
      }
      const t = Math.max(0, ic.life / ic.maxLife);
      // 极速 0.045s 划出整条笔锋直墨，随后短暂停留并柔和消散
      const drawProg = Math.min(1, (ic.maxLife - ic.life) / 0.045);
      const ex = ic.x0 + (ic.x1 - ic.x0) * drawProg;
      const ey = ic.y0 + (ic.y1 - ic.y0) * drawProg;
      const fade = Math.min(1, t * 1.85);
      // 图二柔墨阴影底层（偏移 3px 的淡墨深影）
      g.moveTo(ic.x0 + 2, ic.y0 + 3).lineTo(ex + 2, ey + 3)
        .stroke({ width: (ic.shadowWidth || 7.5) * (0.7 + 0.3 * t), color: 0x161820, alpha: fade * 0.34 });
      // 宣纸白极细衬边，令黑墨痕在暗夜背景下清晰锐利
      g.moveTo(ic.x0, ic.y0).lineTo(ex, ey)
        .stroke({ width: (ic.thick || 2.4) + 1.8, color: 0xf2ece0, alpha: fade * 0.72 });
      // 纯炭墨利刃主痕
      g.moveTo(ic.x0, ic.y0).lineTo(ex, ey)
        .stroke({ width: (ic.thick || 2.4), color: 0x0b0c12, alpha: fade * 0.96 });
    }

    // 像素战斗特效精灵池（无缝支持 pixelfx-godot 真多帧动画表 + Nano Banana 单帧精灵！）
    let vbIdx = 0;
    let vfIdx = 0;
    const tornadoSheet = this.assets.vfxSheets.pfx_shanlan_tornado;
    for (const pr of game.projectiles) {
      if (pr.kind === 'windVortex' && tornadoSheet && tornadoSheet.frames.length > 0) {
        const fIdx = Math.floor(game.time * tornadoSheet.fps) % tornadoSheet.frames.length;
        const sp = this._getPooledSprite(this.vfxFrontSprites, this.vfxFrontLayer, vfIdx++, tornadoSheet.frames[fIdx]);
        sp.anchor.set(tornadoSheet.anchorX, tornadoSheet.anchorY);
        sp.x = pr.x;
        sp.y = pr.y + 4;
        const sc = 0.72 + Math.min(0.28, (pr.radius - 30) * 0.012);
        sp.scale.set(sc, sc);
        sp.alpha = Math.min(1, pr.life * 2.5);
      } else if (pr.kind === 'galeWave' && this.assets.vfxTex.vfx_shanlan_wave) {
        const sp = this._getPooledSprite(this.vfxFrontSprites, this.vfxFrontLayer, vfIdx++, this.assets.vfxTex.vfx_shanlan_wave);
        sp.anchor.set(0.5);
        sp.x = pr.x;
        sp.y = pr.y;
        sp.scale.set((pr.facing || (pr.vx >= 0 ? 1 : -1)) * 1.15, 1.15);
        sp.alpha = Math.min(1, pr.life * 2.5);
      }
    }
    for (const vs of game.fx.vfxSprites || []) {
      const sheet = this.assets.vfxSheets[vs.texKey];
      const t = Math.max(0, vs.life / vs.maxLife);
      const prog = 1 - t;
      const curScale = vs.scale + (vs.growTo - vs.scale) * prog;
      let tex = null;
      let ax = 0.5;
      let ay = 0.5;
      let alphaVal = Math.min(1, t * 2.1) * (vs.alpha ?? 1.0);
      if (sheet && sheet.frames.length > 0) {
        const sf = Math.max(0, Math.min(sheet.frames.length - 1, vs.startFrame || 0));
        const ef = vs.endFrame != null ? Math.max(sf, Math.min(sheet.frames.length - 1, vs.endFrame)) : (sheet.frames.length - 1);
        const fIdx = Math.min(ef, sf + Math.floor(prog * (ef - sf + 0.999)));
        tex = sheet.frames[fIdx];
        ax = sheet.anchorX;
        ay = sheet.anchorY;
        alphaVal = Math.min(1, t * 3.5) * (vs.alpha ?? 1.0);
      } else {
        tex = this.assets.vfxTex[vs.texKey];
      }
      if (!tex) continue;
      const sp = vs.behind
        ? this._getPooledSprite(this.vfxBackSprites, this.vfxBackLayer, vbIdx++, tex)
        : this._getPooledSprite(this.vfxFrontSprites, this.vfxFrontLayer, vfIdx++, tex);
      sp.anchor.set(ax, ay);
      sp.x = vs.x;
      sp.y = vs.y;
      sp.scale.set((vs.facing || 1) * curScale, curScale);
      sp.rotation = vs.rotation || 0;
      sp.tint = vs.tint ?? 0xffffff;
      sp.alpha = alphaVal;
    }
    this._hidePoolFrom(this.vfxBackSprites, vbIdx);
    this._hidePoolFrom(this.vfxFrontSprites, vfIdx);

    // 墨染旧兼容圆相（保留兜底）
    for (const em of game.fx.emblems || []) {
      drawInkCircleEmblem(g, em);
    }

    // 毛笔渐细刀光与 3 层居合撕裂斩线
    for (const s of game.fx.slashArcs) {
      drawStyledSlash(g, s);
    }

    // 高级粒子（拖尾火花 / 十字星芒 / 夜刃紫蛾 / 樱瓣 / 墨滴）
    for (const pt of game.fx.particles) {
      drawAdvancedParticle(g, pt);
    }
  }

  _drawWeather(particles, sw, sh, isSetsuna, isIaiFreeze) {
    const g = this.weatherGfx;
    g.clear();

    if (isIaiFreeze) {
      g.rect(0, 0, sw, sh * 0.14).fill({ color: 0x0d0d12, alpha: 0.80 });
      g.rect(0, sh * 0.86, sw, sh * 0.14).fill({ color: 0x0d0d12, alpha: 0.80 });
    }

    for (const wp of particles) {
      const sx = wp.nx * sw;
      const sy = wp.ny * sh;
      if (wp.kind === 'rain') {
        const len = isSetsuna ? 38 : 20;
        g.moveTo(sx, sy).lineTo(sx - (isSetsuna ? 3 : 5), sy + len)
          .stroke({ width: isSetsuna ? 1.6 : 1.1, color: isSetsuna ? 0xf2ece0 : 0x9ec9d6, alpha: isSetsuna ? 0.48 : 0.34 });
      } else if (wp.kind === 'ash') {
        g.rect(sx, sy, 3.2, 2.2).fill({ color: wp.col, alpha: 0.70 });
      } else if (wp.kind === 'sakura') {
        g.ellipse(sx, sy, 3.5, 2.0).fill({ color: wp.col, alpha: 0.82 });
      } else if (wp.kind === 'bambooLeaf') {
        g.ellipse(sx, sy, 4.4, 1.8).fill({ color: wp.col || 0x7fd99b, alpha: 0.85 });
      } else if (wp.kind === 'leaf') {
        g.ellipse(sx, sy, 4.0, 1.8).fill({ color: 0xb4774f, alpha: 0.75 });
      }
    }
  }
}
