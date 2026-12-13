// ============================================================================
// 《霜见刀谭》资源管理器（紧凑《Inari》风格 1:1 多帧像素精灵表 + 外部背景 + 预加载立绘）
// ============================================================================
import * as PIXI from 'pixi.js';
import { SPRITE_MANIFEST } from '../data/spriteManifest.js';
import { buildAllSpriteCanvases, buildSoftGlowCanvas, buildHorizonMistCanvas } from '../render/spriteArt.js';

function canvasToNearestTexture(canvas) {
  const tex = PIXI.Texture.from(canvas);
  if (tex.source) tex.source.scaleMode = 'nearest';
  return tex;
}

function makeFallbackSealSvg(char, bg = '#151720', accent = '#c23529') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">
    <rect width="200" height="200" fill="${bg}"/>
    <rect x="16" y="16" width="168" height="168" fill="none" stroke="${accent}" stroke-width="5"/>
    <text x="100" y="122" font-size="78" fill="#f2ece0" text-anchor="middle" font-family="serif" font-weight="bold">${char}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export class AssetStore {
  constructor() {
    this.backgrounds = {};
    this.portraits = {};
    // 紧凑《Inari》风格多帧像素精灵表（切片缓存，零运行时裁剪开销）
    this.sheets = {};
    // Nano Banana 统一低像素简约特效贴图（全部 nearest 1:1 采样，零绿/蓝边）
    this.vfxTex = {};
    this.sprites = { props: {} };
    this.softGlowTex = null;
    this.horizonMistTex = null;
  }

  getSheetClip(sheetKey, animName) {
    const sh = this.sheets[sheetKey];
    if (!sh) return null;
    return sh.clips[animName] || sh.clips.idle || null;
  }

  getSheetFrame(sheetKey, animName, frameIdx = 0) {
    const clip = this.getSheetClip(sheetKey, animName);
    if (!clip || clip.frames.length === 0) return null;
    const idx = Math.max(0, Math.min(clip.frames.length - 1, frameIdx));
    return clip.frames[idx];
  }

  getSheetAnchorY(sheetKey) {
    const sh = this.sheets[sheetKey];
    return sh ? sh.anchorY : 0.90625;
  }

  async _preloadPortraitUrl(url, fallbackChar) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      return URL.createObjectURL(blob);
    } catch {
      return makeFallbackSealSvg(fallbackChar);
    }
  }

  async _loadSpriteSheet(sheetKey, spec) {
    try {
      const baseTex = await PIXI.Assets.load(spec.file);
      if (!baseTex || !baseTex.source) return;
      baseTex.source.scaleMode = 'nearest';

      const clips = {};
      for (const [animName, info] of Object.entries(spec.anims)) {
        const frames = [];
        for (let col = 0; col < info.count; col++) {
          const rect = new PIXI.Rectangle(
            col * spec.cellW,
            info.row * spec.cellH,
            spec.cellW,
            spec.cellH
          );
          frames.push(new PIXI.Texture({ source: baseTex.source, frame: rect }));
        }
        clips[animName] = {
          frames,
          fps: info.fps,
          loop: info.loop
        };
      }
      this.sheets[sheetKey] = {
        cellW: spec.cellW,
        cellH: spec.cellH,
        anchorX: spec.anchorX,
        anchorY: spec.anchorY,
        clips
      };
    } catch {
      // ignore missing sheet
    }
  }

  async loadAll() {
    // 1. 加载全部外部 16-bit HD 视差背景（第一章 + MV + 第二章晴天武侠竹林双境）
    const bgFiles = {
      title_eclipse: './assets/backgrounds/title_eclipse.jpg',
      mv_blade_hunt: './assets/backgrounds/mv_blade_hunt.jpg',
      bg_town: './assets/backgrounds/bg_town.jpg',
      bg_ridge: './assets/backgrounds/bg_ridge.jpg',
      bg_cave: './assets/backgrounds/bg_cave.jpg',
      bg_boss: './assets/backgrounds/bg_boss.jpg',
      bg_fenglan_bamboo: './assets/backgrounds/bg_fenglan_bamboo.jpg',
      bg_duanfeng_pavilion: './assets/backgrounds/bg_duanfeng_pavilion.jpg'
    };

    await Promise.all(
      Object.entries(bgFiles).map(async ([key, url]) => {
        try {
          this.backgrounds[key] = await PIXI.Assets.load(url);
        } catch {
          this.backgrounds[key] = null;
        }
      })
    );

    // 2. 加载并切片全部紧凑《Inari》风格 1:1 像素精灵表（共 205 帧）
    await Promise.all(
      Object.entries(SPRITE_MANIFEST).map(([key, spec]) => this._loadSpriteSheet(key, spec))
    );

    // 3. 预加载全部角色立绘 + 全部 12 把统一低像素简约名刀图鉴（Nano Banana 重绘去背）至内存 Blob URL
    const portraitDefs = {
      saku: ['./assets/portraits/saku.jpg', '朔'],
      chiyo: ['./assets/portraits/chiyo.jpg', '锻'],
      tenmonji: ['./assets/portraits/tenmonji.jpg', '十'],
      xiaoling: ['./assets/portraits/xiaoling.jpg', '铃'],
      tokuro: ['./assets/portraits/tokuro.jpg', '茶'],
      blade_cangfeng: ['./assets/blades/blade_cangfeng.png', '藏'],
      blade_dansui: ['./assets/blades/blade_dansui.png', '断'],
      blade_yoruha: ['./assets/blades/blade_yoruha.png', '夜'],
      blade_zhulong: ['./assets/blades/blade_zhulong.png', '烛'],
      blade_bailu: ['./assets/blades/blade_bailu.png', '鹭'],
      blade_chanshiyu: ['./assets/blades/blade_chanshiyu.png', '蝉'],
      blade_wugou: ['./assets/blades/blade_wugou.png', '镜'],
      blade_egui: ['./assets/blades/blade_egui.png', '饿'],
      blade_shanlan: ['./assets/blades/blade_shanlan.png', '岚'],
      blade_shiliuye: ['./assets/blades/blade_shiliuye.png', '月'],
      blade_moran: ['./assets/blades/blade_moran.png', '墨'],
      blade_sakura: ['./assets/blades/blade_sakura.png', '樱'],
      vfx_moran_emblem3: ['./assets/vfx/vfx_moran_emblem3.png', '圆']
    };

    await Promise.all(
      Object.entries(portraitDefs).map(async ([key, [url, ch]]) => {
        this.portraits[key] = await this._preloadPortraitUrl(url, ch);
      })
    );

    // 3b. 加载全部 20 张 Nano Banana 低像素简约战斗特效 PNG（nearest 点对点采样）
    const vfxKeys = [
      'vfx_moran_emblem1', 'vfx_moran_emblem2', 'vfx_moran_emblem3',
      'vfx_moran_ribbon', 'vfx_moran_web', 'vfx_sheathe_glint',
      'vfx_sakura_moon', 'vfx_sakura_vortex', 'vfx_sakura_slash',
      'vfx_dansui_wave', 'vfx_yoruha_burst', 'vfx_cangfeng_slash',
      'vfx_chanshiyu_slash', 'vfx_chanshiyu_echo', 'vfx_chanshiyu_pulse', 'vfx_chanshiyu_rain',
      'vfx_shanlan_wave', 'vfx_shanlan_vortex', 'vfx_shanlan_cleave', 'vfx_shanlan_charge'
    ];
    await Promise.all(
      vfxKeys.map(async (vk) => {
        try {
          const tex = await PIXI.Assets.load(`./assets/vfx/${vk}.png`);
          if (tex && tex.source) tex.source.scaleMode = 'nearest';
          this.vfxTex[vk] = tex;
        } catch {
          this.vfxTex[vk] = null;
        }
      })
    );

    // 4. 加载场景像素建筑道具、柔边辉光与地平雾带纹理
    this.softGlowTex = PIXI.Texture.from(buildSoftGlowCanvas());
    this.horizonMistTex = PIXI.Texture.from(buildHorizonMistCanvas());
    const raw = buildAllSpriteCanvases();
    for (const pid of Object.keys(raw.props)) {
      const p = raw.props[pid];
      this.sprites.props[pid] = Array.isArray(p)
        ? p.map(canvasToNearestTexture)
        : canvasToNearestTexture(p);
    }
  }
}
