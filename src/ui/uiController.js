// ============================================================================
// 《霜见刀谭》全屏高可读 UI 控制器 + 原生 DPI 世界坐标文字投影层
// ============================================================================
import { CONFIG } from '../data/config.js';
import { WORLD_MAP_REGIONS, WORLD_MAP_ROUTES } from '../data/worldMap.js';

export class UIController {
  constructor(assets, audio) {
    this.assets = assets;
    this.audio = audio;
    this.game = null;
    this.shopOpen = false;
    this.mapTab = 'map';
    this.selectedRegionId = 'hiiragi_town';
    this.els = {};
  }

  init(game) {
    this.game = game;
    const $ = (id) => document.getElementById(id);
    this.els = {
      worldLabels: $('world-labels-layer'),
      title: $('ui-title'),
      titleCtrlModal: $('title-controls-modal'),
      btnTitleStart: $('btn-title-start'),
      btnTitleCh2: $('btn-title-ch2'),
      btnTitleMv: $('btn-title-mv'),
      btnTitleControls: $('btn-title-controls'),
      btnTitleFullscreen: $('btn-title-fullscreen'),
      btnTitleMute: $('btn-title-mute'),

      mv: $('ui-mv'),
      mvActTag: $('mv-act-tag'),
      mvTitleCard: $('mv-title-card'),
      mvCaptionBox: $('mv-caption-box'),
      mvHeadline: $('mv-headline'),
      mvSubtitle: $('mv-subtitle'),
      mvProgressFill: $('mv-progress-fill'),
      btnMvSkip: $('btn-mv-skip'),

      hud: $('ui-hud'),
      hpFill: $('hud-hp-fill'),
      hpNum: $('hud-hp-num'),
      kiFill: $('hud-ki-fill'),
      kiNum: $('hud-ki-num'),
      fengyiLabel: $('hud-fengyi-label'),
      pips: [$('pip-0'), $('pip-1'), $('pip-2')],
      stance: $('hud-stance'),
      bladeSlotsWrap: $('hud-blade-slots'),
      med: $('hud-med'),
      artName: $('hud-art-name'),
      bladeLv: $('hud-blade-lv'),
      copper: $('hud-copper'),
      soul: $('hud-soul'),
      fame: $('hud-fame'),
      btnHudMap: $('btn-hud-map'),
      hudBladeCount: $('hud-blade-count'),
      zoneName: $('hud-zone-name'),
      objective: $('hud-objective'),
      toast: $('hud-toast'),
      keystrip: $('hud-keystrip'),

      map: $('ui-map'),
      btnMapTabWorld: $('btn-map-tab-world'),
      btnMapTabCodex: $('btn-map-tab-codex'),
      mapCodexCount: $('map-codex-count'),
      btnMapClose: $('btn-map-close'),
      mapWorldView: $('map-world-view'),
      mapSvgWrap: $('map-svg-wrap'),
      mapDetailPanel: $('map-detail-panel'),
      mapCodexView: $('map-codex-view'),

      bossBar: $('ui-boss-bar'),
      bossPhaseSeal: $('boss-phase-seal'),
      bossName: $('boss-name'),
      bossHpText: $('boss-hp-text'),
      bossBarFill: $('boss-bar-fill'),

      bvToast: $('blade-voice-toast'),
      bvSpeaker: $('bv-speaker'),
      bvLine: $('bv-line'),

      dialogue: $('ui-dialogue'),
      dlgPortraitWrap: $('dlg-portrait-wrap'),
      dlgPortraitImg: $('dlg-portrait-img'),
      dlgSeal: $('dlg-seal'),
      dlgSpeaker: $('dlg-speaker'),
      dlgRole: $('dlg-role'),
      dlgText: $('dlg-text'),
      dlgChoices: $('dlg-choices'),
      dlgTip: $('dlg-tip'),

      shop: $('ui-shop'),
      shopCopper: $('shop-copper'),
      shopSoul: $('shop-soul'),
      shopFame: $('shop-fame'),
      shopDiscountBanner: $('shop-discount-banner'),
      shopContent: $('shop-content'),
      shopMsg: $('shop-msg'),
      btnShopClose: $('btn-shop-close'),

      pause: $('ui-pause'),
      btnPauseResume: $('btn-pause-resume'),
      btnPauseFullscreen: $('btn-pause-fullscreen'),
      btnPauseShake: $('btn-pause-shake'),
      btnPauseFlash: $('btn-pause-flash'),
      btnPauseMute: $('btn-pause-mute'),
      btnPauseRestart: $('btn-pause-restart'),

      death: $('ui-death'),
      deathQuote: $('death-quote'),
      btnDeathRetry: $('btn-death-retry'),

      ending: $('ui-ending'),
      endingTitle: $('ending-title'),
      endingSeal: $('ending-seal'),
      endingSub: $('ending-sub'),
      endingBody: $('ending-body'),
      endingStats: $('ending-stats'),
      endingFlags: $('ending-flags'),
      btnEndingCh2: $('btn-ending-ch2'),
      btnEndingRestart: $('btn-ending-restart')
    };

    this._bindEvents();
  }

  _toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  _bindEvents() {
    const e = this.els;
    e.btnTitleStart.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      e.titleCtrlModal.classList.remove('open');
      this.game.startOpeningMv(false);
    });
    e.btnTitleCh2?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      e.titleCtrlModal.classList.remove('open');
      this.game.startChapterTwo(false);
    });
    e.btnTitleMv.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      e.titleCtrlModal.classList.remove('open');
      this.game.startOpeningMv(true);
    });
    e.btnTitleControls.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      e.titleCtrlModal.classList.toggle('open');
    });
    e.btnTitleFullscreen.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this._toggleFullscreen();
    });
    e.btnTitleMute.addEventListener('click', () => {
      this.audio.unlock();
      this.syncMuteLabels(this.audio.toggleMute());
    });
    e.btnMvSkip.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.audio.playUiClick();
      this.game.skipOrFinishMv();
    });
    // 立绘断图绝对兜底：即便外部环境异常也绝不展示浏览器破图图标
    e.dlgPortraitImg.addEventListener('error', () => {
      e.dlgPortraitWrap.classList.remove('visible');
    });
    e.dialogue.addEventListener('click', (ev) => {
      if (ev.target && ev.target.classList.contains('dialogue-choice-btn')) return;
      this.game.dialogue.advance(this.game);
    });
    e.btnShopClose.addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeShop();
    });
    e.btnPauseResume.addEventListener('click', () => {
      this.audio.playUiClick();
      this.game.togglePause();
    });
    e.btnPauseFullscreen.addEventListener('click', () => {
      this.audio.playUiClick();
      this._toggleFullscreen();
    });
    e.btnPauseShake.addEventListener('click', () => {
      this.audio.playUiClick();
      this.game.settings.shake = !this.game.settings.shake;
      this.syncPauseButtons();
    });
    e.btnPauseFlash.addEventListener('click', () => {
      this.audio.playUiClick();
      this.game.settings.flash = !this.game.settings.flash;
      this.syncPauseButtons();
    });
    e.btnPauseMute.addEventListener('click', () => {
      this.syncMuteLabels(this.audio.toggleMute());
    });
    e.btnPauseRestart.addEventListener('click', () => {
      this.audio.playUiClick();
      this.game.restartGame();
    });
    e.btnDeathRetry.addEventListener('click', () => {
      this.audio.playUiClick();
      this.game.respawnAfterDeath();
    });
    e.btnEndingCh2?.addEventListener('click', () => {
      this.audio.playUiClick();
      this.game.startChapterTwo(true);
    });
    e.btnEndingRestart.addEventListener('click', () => {
      this.audio.playUiClick();
      this.game.restartGame();
    });
    e.btnHudMap.addEventListener('click', () => {
      this.game.toggleMap('map');
    });
    e.btnMapClose.addEventListener('click', () => {
      this.game.toggleMap();
    });
    e.btnMapTabWorld.addEventListener('click', () => {
      this.audio.playUiClick();
      this.mapTab = 'map';
      this.renderMapOverlay(this.game);
    });
    e.btnMapTabCodex.addEventListener('click', () => {
      this.audio.playUiClick();
      this.mapTab = 'codex';
      this.renderMapOverlay(this.game);
    });
  }

  syncMuteLabels(muted) {
    this.els.btnTitleMute.textContent = `音效：${muted ? '关 (N)' : '开 (N)'}`;
    this.els.btnPauseMute.textContent = `音效静音：${muted ? '开 (N)' : '关 (N)'}`;
  }

  syncPauseButtons() {
    this.els.btnPauseShake.textContent = `屏幕震动：${this.game.settings.shake ? '开' : '关'}`;
    this.els.btnPauseFlash.textContent = `命中闪白：${this.game.settings.flash ? '开' : '关'}`;
    this.syncMuteLabels(this.audio.isMuted());
  }

  setScreen(screen) {
    const e = this.els;
    e.title.classList.toggle('active', screen === 'title');
    e.mv.classList.toggle('active', screen === 'mv');
    e.hud.classList.toggle('active', screen === 'play' || screen === 'pause' || screen === 'map');
    e.map.classList.toggle('active', screen === 'map');
    e.pause.classList.toggle('active', screen === 'pause');
    e.death.classList.toggle('active', screen === 'death');
    e.ending.classList.toggle('active', screen === 'ending');
    if (screen !== 'play') e.bossBar.classList.remove('active');
    if (screen === 'pause') this.syncPauseButtons();
  }

  // ================= 霜见国全境舆图 & 十二名刀录 =================
  openMap(game, defaultTab = 'map') {
    this.mapTab = defaultTab;
    this.selectedRegionId = game.stage ? game.stage.id : 'hiiragi_town';
    this.setScreen('map');
    this.clearWorldLabels();
    this.renderMapOverlay(game);
  }

  _getRegionState(reg, game) {
    if (game.stage && reg.stageId === game.stage.id) return 'current';
    if (!reg.playable) return 'locked';
    if (reg.secretLockFlag && !game.flags[reg.secretLockFlag] && !game.visitedStages[reg.stageId]) {
      return 'locked';
    }
    if (game.visitedStages[reg.stageId]) return 'visited';
    return 'available';
  }

  renderMapOverlay(game) {
    const e = this.els;
    const ownedCount = CONFIG.BLADE_CODEX.filter((c) => !!game.player.ownedBlades[c.id]).length;
    e.mapCodexCount.textContent = `(${ownedCount}/${CONFIG.BLADE_CODEX.length})`;

    const isWorld = this.mapTab === 'map';
    e.btnMapTabWorld.classList.toggle('active', isWorld);
    e.btnMapTabCodex.classList.toggle('active', !isWorld);
    e.mapWorldView.classList.toggle('active', isWorld);
    e.mapCodexView.classList.toggle('active', !isWorld);

    if (isWorld) {
      this._renderWorldMapCanvas(game);
      this._renderRegionDetail(game);
    } else {
      this._renderBladeCodex(game);
    }
  }

  _renderWorldMapCanvas(game) {
    const wrap = this.els.mapSvgWrap;
    const byId = Object.fromEntries(WORLD_MAP_REGIONS.map((r) => [r.id, r]));

    // 绘制古风霜见国山脉、蚀月与连线 SVG
    const linesHtml = WORLD_MAP_ROUTES.map((rt) => {
      const a = byId[rt.from];
      const b = byId[rt.to];
      if (!a || !b) return '';
      const isOpen = rt.unlockedBy === 'always' || (rt.unlockedBy !== 'future' && !!game.flags[rt.unlockedBy]);
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        stroke="${isOpen ? '#d6b667' : '#586070'}"
        stroke-width="${isOpen ? '0.65' : '0.45'}"
        stroke-dasharray="${isOpen ? 'none' : '1.4 1.2'}"
        opacity="${isOpen ? '0.82' : '0.48'}" />`;
    }).join('');

    const svg = `
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <radialGradient id="fogLocked" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#0b0c12" stop-opacity="0.72" />
            <stop offset="100%" stop-color="#0b0c12" stop-opacity="0" />
          </radialGradient>
        </defs>
        <!-- 北境蚀月徽记 -->
        <circle cx="42" cy="18" r="9" fill="#5e1b1d" opacity="0.34" />
        <circle cx="42" cy="18" r="5.6" fill="#0d0d12" stroke="#e0533c" stroke-width="0.55" opacity="0.72" />
        <!-- 远山墨线剪影 -->
        <path d="M0,56 L14,36 L27,48 L43,22 L59,38 L76,20 L92,37 L100,28 L100,100 L0,100 Z" fill="#1a1f2c" opacity="0.45" />
        <path d="M0,84 Q24,78 48,86 T100,82 L100,100 L0,100 Z" fill="#101826" opacity="0.65" />
        <!-- 未解锁区域迷雾云团（仅笼罩第三章北境） -->
        <ellipse cx="56" cy="20" rx="34" ry="14" fill="url(#fogLocked)" />
        <text x="6" y="10" fill="#a3a8b0" font-size="3.1" opacity="0.58" font-family="serif">第三章 · 樱月古丘与月见天守（未解锁）</text>
        <text x="6" y="54" fill="#f28238" font-size="3.0" opacity="0.72" font-family="serif">第二章 · 百炉百鬼（已开放）</text>
        <text x="6" y="94" fill="#d6b667" font-size="3.1" opacity="0.65" font-family="serif">第一章 · 柊町与雨哭岭</text>
        ${linesHtml}
      </svg>`;

    const nodesHtml = WORLD_MAP_REGIONS.map((reg) => {
      const st = this._getRegionState(reg, game);
      const selected = this.selectedRegionId === reg.id ? ' selected' : '';
      const badge = st === 'current'
        ? '<span class="map-here-tag">朔</span>'
        : (st === 'locked' ? '<span class="map-lock-tag">未解锁</span>' : '');
      return `
        <button class="map-node-btn state-${st}${selected}" data-region-id="${reg.id}" style="left:${reg.x}%;top:${reg.y}%;">
          <span class="map-node-seal">${reg.icon}${badge}</span>
          <span class="map-node-name">${reg.name.split(' · ')[0]}</span>
        </button>`;
    }).join('');

    wrap.innerHTML = svg + nodesHtml;
    wrap.querySelectorAll('.map-node-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playUiClick();
        this.selectedRegionId = btn.dataset.regionId;
        this.renderMapOverlay(game);
      });
    });
  }

  _renderRegionDetail(game) {
    const reg = WORLD_MAP_REGIONS.find((r) => r.id === this.selectedRegionId) || WORLD_MAP_REGIONS[0];
    const st = this._getRegionState(reg, game);
    const statusTextMap = {
      current: '当前所在区域',
      visited: '已探索区域',
      available: '本章可前往（未踏足）',
      locked: '未解锁区域 · 封印中'
    };

    let progressHtml = '';
    if (st === 'current' && game.stage) {
      const pct = Math.max(2, Math.min(98, (game.player.x / Math.max(1, game.stage.width)) * 100));
      progressHtml = `
        <div class="md-box" style="border-left-color:#d6b667;">
          <b>当前横版位置进度（${Math.round(pct)}%）</b>
          <div class="md-prog-track"><div class="md-prog-marker" style="left:${pct.toFixed(1)}%;"></div></div>
        </div>`;
    }

    const bladeBtns = (reg.blades || []).map((bid) => {
      const item = CONFIG.BLADE_CODEX.find((c) => c.id === bid);
      if (!item) return '';
      const owned = !!game.player.ownedBlades[bid];
      return `<button class="md-blade-link" data-jump-blade="${bid}">${item.num}. ${item.name}${owned ? '（已获）' : '（未解锁）'}</button>`;
    }).join('');

    const canTravel = reg.playable && reg.stageId && st !== 'current' && st !== 'locked';
    const travelHtml = canTravel
      ? `<div style="margin-top:6px;"><button id="btn-map-fast-travel" class="jp-btn" style="width:100%;padding:8px 14px;font-size:15px;">驿传前往【${reg.name.split(' · ')[0]}】</button></div>`
      : '';

    const panel = this.els.mapDetailPanel;
    panel.innerHTML = `
      <div class="md-head">
        <span class="seal" style="font-size:20px;padding:6px 9px;">${reg.icon}</span>
        <div>
          <div class="md-name">${reg.name}</div>
          <div class="md-chapter">${reg.chapter}</div>
        </div>
      </div>
      <div><span class="md-status-pill ${st}">${statusTextMap[st]}</span></div>
      <div class="md-desc">${reg.desc}</div>
      ${progressHtml}
      ${travelHtml}
      <div class="md-box">
        <b>${st === 'locked' ? '解锁条件' : '通路指引'}：</b>${reg.unlockHint}
      </div>
      <div>
        <b style="font-size:13px;color:#2b2620;">地域地标</b>
        <div class="md-tags">${reg.landmarks.map((lm) => `<span class="md-tag">${lm}</span>`).join('')}</div>
      </div>
      <div>
        <b style="font-size:13px;color:#2b2620;">关联刀铭（共十二把）</b>
        <div class="md-tags">${bladeBtns || '<span class="md-tag">本殿主线决战区</span>'}</div>
      </div>`;

    panel.querySelector('#btn-map-fast-travel')?.addEventListener('click', () => {
      this.audio.playUiClick();
      game.fastTravelTo(reg.stageId);
    });
    panel.querySelectorAll('.md-blade-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playUiClick();
        this.mapTab = 'codex';
        this.renderMapOverlay(game);
      });
    });
  }

  _renderBladeCodex(game) {
    const view = this.els.mapCodexView;
    const cnNums = ['', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾', '拾壹', '拾贰'];
    const p = game.player;

    view.innerHTML = CONFIG.BLADE_CODEX.map((item) => {
      const owned = !!p.ownedBlades[item.id];
      const active = p.bladeId === item.id;
      const lv = p.bladeLevels[item.id] || 1;
      const portraitUrl = item.portrait ? this.assets.portraits[item.portrait] : null;
      const emblemUrl = item.emblemImg ? this.assets.portraits[item.emblemImg] : null;

      let artHtml = '';
      if (portraitUrl) {
        const lockedFilter = (!owned && !item.previewUnlockable) ? ' style="filter:brightness(0.75) saturate(0.75);opacity:0.88;"' : '';
        artHtml = `
          <div class="codex-art-strip">
            <img class="codex-art-img" src="${portraitUrl}" alt="${item.name}"${lockedFilter} />
            ${emblemUrl ? `<img class="codex-emblem-img" src="${emblemUrl}" alt="${item.name}专属击杀图标" />` : ''}
          </div>`;
      }

      let actionHtml = '<span class="codex-locked-badge">等待后续解锁</span>';
      if (owned) {
        actionHtml = active
          ? '<span class="codex-locked-badge" style="background:#b83227;color:#f7f2e8;">当前佩刀</span>'
          : `<button class="codex-action-btn" data-equip-blade="${item.id}">立即佩刀</button>`;
      } else if (item.previewUnlockable) {
        actionHtml = `<button class="codex-action-btn preview" data-preview-blade="${item.id}">先行试刃（提前解锁）</button>`;
      }

      return `
        <div class="codex-card ${owned ? 'owned' : 'locked'}">
          <div class="codex-card-head">
            <div class="codex-card-left">
              <span class="seal" style="font-size:15px;padding:3px 7px;${owned ? '' : 'background:#2e3240;'}">${item.seal}</span>
              <div>
                <div class="codex-num">第 ${cnNums[item.num]} 铭 · ${item.chapter}${owned ? ` · Lv${lv}` : ''}</div>
                <div class="codex-name">${item.name}</div>
              </div>
            </div>
            <div class="codex-role">${item.role}</div>
          </div>
          ${artHtml}
          <div class="codex-desc">${item.summary}</div>
          <div class="codex-foot">
            <span>${item.unlockHint}</span>
            ${actionHtml}
          </div>
        </div>`;
    }).join('');

    view.querySelectorAll('[data-equip-blade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        game.combat.switchBlade(game, btn.dataset.equipBlade);
        this.renderMapOverlay(game);
        this.updateHud(game);
      });
    });
    view.querySelectorAll('[data-preview-blade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        game.unlockPreviewBlade(btn.dataset.previewBlade);
        this.renderMapOverlay(game);
        this.updateHud(game);
      });
    });
  }

  updateMv(mv) {
    const e = this.els;
    const act = mv.currentAct;
    if (this._lastMvActId !== act.id) {
      this._lastMvActId = act.id;
      e.mvActTag.textContent = act.tag;
      if (act.isTitleCard) {
        e.mvTitleCard.classList.add('visible');
        e.mvCaptionBox.style.display = 'none';
      } else {
        e.mvTitleCard.classList.remove('visible');
        e.mvCaptionBox.style.display = 'block';
        // 重触发柔和淡入动效
        e.mvCaptionBox.style.animation = 'none';
        void e.mvCaptionBox.offsetWidth;
        e.mvCaptionBox.style.animation = '';
        e.mvHeadline.textContent = act.title;
        e.mvSubtitle.textContent = act.subtitle;
      }
    }
    const pct = Math.max(0, Math.min(100, (mv.elapsed / mv.totalDuration) * 100));
    e.mvProgressFill.style.width = `${pct.toFixed(2)}%`;
  }

  updateHud(game) {
    const p = game.player;
    const b = CONFIG.BLADES[p.bladeId];
    const e = this.els;

    e.hpFill.style.width = `${Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100))}%`;
    e.hpNum.textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;
    e.kiFill.style.width = `${Math.max(0, Math.min(100, (p.ki / p.maxKi) * 100))}%`;
    e.kiNum.textContent = `${Math.floor(p.ki)}/${p.maxKi}`;

    const interval = CONFIG.PLAYER.FENGYI_INTERVAL / (b.fengyiSpeedMult || 1);
    if (e.fengyiLabel) e.fengyiLabel.textContent = b.resourceName || '锋意';
    for (let i = 0; i < 3; i++) {
      const pip = e.pips[i];
      const prog = pip.firstElementChild;
      pip.classList.toggle('moran-pip', p.bladeId === 'moran');
      pip.classList.toggle('sakura-pip', p.bladeId === 'sakura');
      if (i < p.fengyi) {
        pip.classList.add('filled');
        prog.style.width = '100%';
      } else {
        pip.classList.remove('filled');
        prog.style.width = i === p.fengyi && p.sheathed ? `${Math.min(100, (p.fengyiProg / interval) * 100)}%` : '0%';
      }
    }

    e.stance.textContent = p.sheathed ? (p.bladeId === 'moran' ? '收刀攒墨' : '收刀蓄势') : '拔刀';
    e.stance.classList.toggle('sheathed', p.sheathed);

    // 动态渲染全部已解锁佩刀槽位（支持 1-0 共 10 把名刀 + Q 键轮换，绝不溢出）
    const bladeOrder = ['cangfeng', 'dansui', 'yoruha', 'zhulong', 'bailu', 'chanshiyu', 'wugou', 'egui', 'moran', 'sakura'];
    const sig = bladeOrder.map((id) => `${id}:${p.ownedBlades[id] ? 1 : 0}:${p.bladeId === id ? 1 : 0}`).join('|');
    if (e.bladeSlotsWrap && this._lastBladeSlotsSig !== sig) {
      this._lastBladeSlotsSig = sig;
      const html = bladeOrder
        .filter((id) => !!p.ownedBlades[id] || id === 'cangfeng' || id === 'dansui' || id === 'yoruha')
        .map((id) => {
          const bd = CONFIG.BLADES[id];
          const owned = !!p.ownedBlades[id];
          const active = p.bladeId === id;
          const keyLabel = bd.slot === 10 ? '0' : String(bd.slot);
          const borderCol = active ? bd.hexPrimary : '';
          const styleStr = active ? `style="border-color:${borderCol};box-shadow:0 0 8px ${borderCol}66;"` : '';
          return `<span class="blade-chip ${id}${owned ? ' owned' : ''}${active ? ' active' : ''}" data-hud-blade="${id}" ${styleStr}>${keyLabel} ${bd.name}</span>`;
        }).join('');
      e.bladeSlotsWrap.innerHTML = html;
      e.bladeSlotsWrap.querySelectorAll('[data-hud-blade]').forEach((chip) => {
        chip.addEventListener('click', () => {
          game.combat.switchBlade(game, chip.dataset.hudBlade);
          this.updateHud(game);
        });
      });
    }

    if (e.hudBladeCount) {
      const ownedCount = CONFIG.BLADE_CODEX.filter((c) => !!p.ownedBlades[c.id]).length;
      e.hudBladeCount.textContent = `${ownedCount}/${CONFIG.BLADE_CODEX.length}`;
    }

    e.med.textContent = `药[R] ${p.meds}/${CONFIG.PLAYER.MED_MAX}`;
    const cd = p.artCd[p.bladeId] || 0;
    e.artName.textContent = `刀技[I] ${b.artName} · ${cd > 0 ? `${cd.toFixed(1)}s` : '就绪'}`;
    e.bladeLv.textContent = `Lv${p.bladeLevels[p.bladeId] || 1}`;

    e.copper.textContent = game.copper;
    e.soul.textContent = game.souls;
    e.fame.textContent = game.fame;
    e.zoneName.textContent = game.stage ? game.stage.name : '';
    e.objective.textContent = this._getObjective(game);

    const boss = game.getActiveBoss();
    const showBoss = !!(boss && game.bossActive && !boss.dead);
    if (showBoss) {
      e.bossBar.classList.add('active');
      const seals = ['', '壹', '贰', '叁'];
      e.bossPhaseSeal.textContent = seals[boss.phase] || '壹';
      if (e.bossName) e.bossName.textContent = boss.name;
      e.bossHpText.textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`;
      e.bossBarFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    } else {
      e.bossBar.classList.remove('active');
    }
    e.bvToast.classList.toggle('under-boss', showBoss);
  }

  _getObjective(game) {
    const f = game.flags;
    const stId = game.stage ? game.stage.id : '';
    if (f.chapter2Unlocked || stId === 'sumizome_hermitage' || stId === 'akaro_forge_city' || stId === 'shirasagi_ferry') {
      if (f.bossEnkyoDefeated) return '与寒湖跪地的【炎镜】对话，决断第二章终局';
      if (stId === 'sumizome_hermitage') {
        return game.player.ownedBlades.moran
          ? '已得【墨染】，继续向东赴【赤炭炉城】寻火取炉翁'
          : '与守卷墨童交谈，向东跃上残卷石台取第十一铭【墨染】';
      }
      if (stId === 'akaro_forge_city') {
        if (!f.elderChoiceResolved) return '向右与祖窑长老【火取炉翁】商议炉火大计';
        return game.player.ownedBlades.zhulong
          ? '已得【烛龙】，可探东侧百鬼暗桩【饿鬼】或东赴【白鹭渡】'
          : '击败炉守重甲、跃上高窑取【烛龙】，再向东前往【白鹭渡】';
      }
      if (stId === 'shirasagi_ferry') {
        return '寻齐寒湖三刃（白鹭 / 蝉时雨 / 无垢），踏入湖心红鸟居决战【炎镜】！';
      }
    }
    if (f.bossDefeated) return '与裂钟下的十文字决断终局（或前往柊町西侧山道赴第二章）';
    if (f.inscriptionResolved) return '前往柊町中街北鸟居按 [E] 进入【锈钟堂】决战十文字';
    if (f.gotInscription) {
      if (!f.gotYoruha) return '可向右击破铁伞僧夺锈钥探瀑布隐洞，或返柊町见千代';
      return '带刀铭残片返回柊町与千代商议';
    }
    if (!f.metChiyo) return '向右行至火取铁铺，按 [E] 与刀匠千代交谈';
    return '向右赴【雨哭岭】追索被夺的刀铭残片';
  }

  // 同步原生高清 DPI 世界坐标文字标签（NPC 名、[E] 交互提示、路标、预警、伤害数字、书法字印）
  syncWorldLabels(game) {
    const layer = this.els.worldLabels;
    const r = game.renderer;
    const sw = window.innerWidth;
    const parts = [];

    const inView = (sx) => sx > 16 && sx < sw - 16;

    // 1. NPC 头顶名称（贴合紧凑角色身高）
    for (const npc of game.stage.npcs) {
      if (npc.hideWhenFlag && game.flags[npc.hideWhenFlag]) continue;
      if (game.nearInteractable && game.nearInteractable.isNpc && game.nearInteractable.ref.id === npc.id) continue;
      const pt = r.worldToScreen(npc.x, npc.y - 40, game.camX);
      if (inView(pt.x)) {
        parts.push(`<div class="wlabel-npc" style="left:${pt.x.toFixed(1)}px;top:${pt.y.toFixed(1)}px">${npc.name}</div>`);
      }
    }

    // 2. 传送口方向路标
    for (const ptData of game.stage.portals || []) {
      if (ptData.requireFlag && !game.flags[ptData.requireFlag]) continue;
      const pt = r.worldToScreen(ptData.x, ptData.y - 72, game.camX);
      const cx = Math.max(76, Math.min(sw - 76, pt.x));
      if (pt.x > -120 && pt.x < sw + 120) {
        parts.push(`<div class="wlabel-portal" style="left:${cx.toFixed(1)}px;top:${pt.y.toFixed(1)}px">${ptData.label}</div>`);
      }
    }

    // 3. 敌人预警 / 破绽 / 冻结 / 灼烧高可读标签
    for (const en of game.enemies) {
      if (en.dead || en.dying || en.type === 'dummy') continue;
      if (en.state === 'windup' && en.attackType === 'thrust') {
        const pt = r.worldToScreen(en.x, en.y - 68, game.camX);
        if (inView(pt.x)) parts.push(`<div class="wlabel-warn" style="left:${pt.x.toFixed(1)}px;top:${pt.y.toFixed(1)}px">不可挡突刺！</div>`);
      } else if (en.isBoss && en.state === 'stagger') {
        const pt = r.worldToScreen(en.x, en.y - 68, game.camX);
        if (inView(pt.x)) parts.push(`<div class="wlabel-warn stagger" style="left:${pt.x.toFixed(1)}px;top:${pt.y.toFixed(1)}px">破绽！拔刀反击</div>`);
      } else if ((en.type === 'monk' || en.type === 'furnaceWarden') && en.state === 'guardBroken') {
        const pt = r.worldToScreen(en.x, en.y - 56, game.camX);
        if (inView(pt.x)) parts.push(`<div class="wlabel-warn stagger" style="left:${pt.x.toFixed(1)}px;top:${pt.y.toFixed(1)}px">已破防</div>`);
      } else if (en.frozenTimer > 0) {
        const pt = r.worldToScreen(en.x, en.y - en.height - 16, game.camX);
        if (inView(pt.x)) parts.push(`<div class="wlabel-warn" style="left:${pt.x.toFixed(1)}px;top:${pt.y.toFixed(1)}px;background:#244a6e;border-color:#c2ecff;">寒霜冻结</div>`);
      }
    }

    // 4. 靠近交互点的 [E] 提示签
    if (game.nearInteractable) {
      const t = game.nearInteractable;
      const pt = r.worldToScreen(t.x, t.y - 8, game.camX);
      const cx = Math.max(120, Math.min(sw - 120, pt.x));
      const cy = Math.max(90, pt.y);
      parts.push(`<div class="wlabel-prompt" style="left:${cx.toFixed(1)}px;top:${cy.toFixed(1)}px"><span class="key-pill">E</span>${t.label}</div>`);
    }

    // 5. 高清伤害数字
    for (const dn of game.fx.dmgNums) {
      const pt = r.worldToScreen(dn.x, dn.y, game.camX);
      const alpha = Math.max(0, dn.life / dn.maxLife).toFixed(2);
      parts.push(`<div class="wlabel-dmg" style="left:${pt.x.toFixed(1)}px;top:${pt.y.toFixed(1)}px;color:${dn.color};opacity:${alpha}">${dn.val}</div>`);
    }

    // 6. 巨幅书法字印（斬 / 刹那 / 居合 / 燕返 / 逆浪 / 无月）
    for (const cf of game.fx.calligraphy) {
      const pt = r.worldToScreen(cf.x, cf.y, game.camX);
      const alpha = Math.max(0, Math.min(1, (cf.life / cf.maxLife) * 1.35)).toFixed(2);
      const fz = Math.round(30 * (cf.scale || 1));
      parts.push(`<div class="wlabel-kanji" style="left:${pt.x.toFixed(1)}px;top:${pt.y.toFixed(1)}px;color:${cf.color};font-size:${fz}px;opacity:${alpha}">${cf.text}</div>`);
    }

    layer.innerHTML = parts.join('');
  }

  clearWorldLabels() {
    if (this.els.worldLabels && this.els.worldLabels.innerHTML !== '') {
      this.els.worldLabels.innerHTML = '';
    }
  }

  setToast(text) {
    if (!text) {
      this.els.toast.classList.remove('active');
      this.els.toast.textContent = '';
    } else {
      this.els.toast.classList.add('active');
      this.els.toast.textContent = text;
    }
  }

  showBladeVoice(bladeId, speaker, line) {
    const underBoss = this.els.bossBar.classList.contains('active');
    this.els.bvToast.className = `active ${bladeId}${underBoss ? ' under-boss' : ''}`;
    this.els.bvSpeaker.textContent = speaker;
    this.els.bvLine.textContent = line;
  }

  hideBladeVoice() {
    this.els.bvToast.className = '';
  }

  openDialogue(page, visibleText, finished, choices) {
    const e = this.els;
    e.dialogue.classList.add('active');
    e.dlgSeal.textContent = page.seal || '谭';
    e.dlgSpeaker.textContent = page.speaker || '';
    e.dlgRole.textContent = page.role || '';
    e.dlgText.textContent = visibleText;

    // 角色立绘头像展示
    const portraitUrl = page.portrait ? this.assets.portraits[page.portrait] : null;
    if (portraitUrl) {
      e.dlgPortraitWrap.classList.add('visible');
      if (e.dlgPortraitImg.getAttribute('src') !== portraitUrl) {
        e.dlgPortraitImg.setAttribute('src', portraitUrl);
      }
    } else {
      e.dlgPortraitWrap.classList.remove('visible');
    }

    if (choices && choices.length > 0 && finished) {
      e.dlgTip.textContent = '请选择（按 1 / 2 / 3 或鼠标点击）';
      if (e.dlgChoices.childElementCount !== choices.length) {
        e.dlgChoices.innerHTML = '';
        choices.forEach((ch, idx) => {
          const btn = document.createElement('button');
          btn.className = 'jp-btn dialogue-choice-btn';
          btn.textContent = ch.label;
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            this.game.dialogue.selectChoice(idx, this.game);
          });
          e.dlgChoices.appendChild(btn);
        });
      }
    } else {
      e.dlgChoices.innerHTML = '';
      e.dlgTip.textContent = finished ? '[E / 空格 / 点击] 继续' : '[E / 空格 / 点击] 快进';
    }
  }

  closeDialogue() {
    this.els.dialogue.classList.remove('active');
    this.els.dlgChoices.innerHTML = '';
  }

  isShopOpen() {
    return this.shopOpen;
  }

  _getDiscountedCopper(basePrice, game) {
    const econ = CONFIG.ECONOMY;
    return Math.max(0, game.fame >= econ.FAME_DISCOUNT_THRESHOLD ? Math.round(basePrice * econ.FAME_DISCOUNT_RATE) : basePrice);
  }

  openShop(game) {
    this.shopOpen = true;
    this.els.shopMsg.textContent = '';
    this.els.shop.classList.add('active');
    this.renderShop(game);
  }

  closeShop() {
    this.shopOpen = false;
    this.els.shop.classList.remove('active');
    this.game.input.clearAll();
  }

  renderShop(game) {
    const econ = CONFIG.ECONOMY;
    const e = this.els;
    const hasFameDisc = game.fame >= econ.FAME_DISCOUNT_THRESHOLD;

    e.shopCopper.textContent = game.copper;
    e.shopSoul.textContent = game.souls;
    e.shopFame.textContent = game.fame;
    e.shopDiscountBanner.style.display = hasFameDisc ? 'inline-block' : 'none';
    this.updateHud(game);

    e.shopContent.innerHTML = '';

    const addSection = (title) => {
      const h = document.createElement('div');
      h.className = 'shop-section-title';
      h.textContent = title;
      e.shopContent.appendChild(h);
      const list = document.createElement('div');
      list.className = 'shop-list';
      e.shopContent.appendChild(list);
      return list;
    };

    const addRow = (list, name, desc, btnText, disabled, onClick) => {
      const row = document.createElement('div');
      row.className = 'shop-row';
      const info = document.createElement('div');
      info.style.flex = '1';
      info.innerHTML = `<div class="shop-row-name">${name}</div><div class="shop-row-desc">${desc}</div>`;
      const btn = document.createElement('button');
      btn.className = 'jp-btn';
      btn.textContent = btnText;
      btn.disabled = !!disabled;
      btn.addEventListener('click', onClick);
      row.appendChild(info);
      row.appendChild(btn);
      list.appendChild(row);
    };

    // 1. 药石
    const supList = addSection('药石补给');
    const medCost = this._getDiscountedCopper(econ.MED_PRICE, game);
    const medFull = game.player.meds >= CONFIG.PLAYER.MED_MAX;
    addRow(
      supList,
      `金疮药（当前 ${game.player.meds}/${CONFIG.PLAYER.MED_MAX}）`,
      '饮用回复 40 HP，按 R 键使用。',
      medFull ? '已满' : `购入 · ${medCost} 铜钱`,
      medFull || game.copper < medCost,
      () => {
        if (game.copper < medCost || game.player.meds >= CONFIG.PLAYER.MED_MAX) return;
        game.copper -= medCost;
        game.player.meds++;
        this.audio.playUiClick();
        e.shopMsg.textContent = '购得金疮药一瓶。';
        this.renderShop(game);
      }
    );

    // 2. 佩刀锻造（支持全部十把可玩佩刀！）
    const forgeList = addSection('火取锻刀（刀魄稀缺，请斟酌取舍）');
    Object.keys(CONFIG.BLADES).forEach((bid) => {
      if (!game.player.ownedBlades[bid]) return;
      const b = CONFIG.BLADES[bid];
      const lv = game.player.bladeLevels[bid] || 1;
      if (lv >= 3) {
        addRow(forgeList, `${b.name} · Lv3（已臻圆满）`, `${b.passiveName}：${b.passiveDesc}`, '已满级', true, () => {});
        return;
      }
      const nextLv = lv + 1;
      const costSpec = econ.UPGRADE_COST[nextLv];
      let baseCopper = costSpec.copper;
      let extraNote = '';
      if (bid === 'dansui' && game.flags.rescuedApprentice) {
        baseCopper = Math.max(0, baseCopper - econ.APPRENTICE_DANSUI_DISCOUNT);
        extraNote = '（救学徒优惠 -20 铜钱）';
      } else if (bid === 'zhulong' && game.flags.protectedHearth) {
        baseCopper = Math.max(0, baseCopper - 20);
        extraNote = '（护祖炉优惠 -20 铜钱）';
      }
      const finalCopper = this._getDiscountedCopper(baseCopper, game);
      const needSoul = costSpec.soul;
      const canBuy = game.copper >= finalCopper && game.souls >= needSoul;

      addRow(
        forgeList,
        `${b.name}（Lv${lv} → Lv${nextLv}）`,
        `伤害倍率提升至 ×${b.levelMult[nextLv].toFixed(2)}${nextLv === 3 ? '，并强化刀技/居合特效' : ''}${extraNote}`,
        `${needSoul} 刀魄 + ${finalCopper} 铜钱`,
        !canBuy,
        () => {
          if (game.copper < finalCopper || game.souls < needSoul) return;
          game.copper -= finalCopper;
          game.souls -= needSoul;
          game.player.bladeLevels[bid] = nextLv;
          this.audio.playBossPhase();
          e.shopMsg.textContent = `炉火淬铁！【${b.name}】已晋升至 Lv${nextLv}。`;
          this.renderShop(game);
        }
      );
    });

    // 3. 战利素材
    const matList = addSection('回收战利素材');
    let hasAnyMat = false;
    for (const key in econ.MATERIAL_PRICES) {
      const count = game.materials[key] || 0;
      if (count <= 0) continue;
      hasAnyMat = true;
      const spec = econ.MATERIAL_PRICES[key];
      addRow(matList, `${spec.name} × ${count}`, spec.desc, `售出 1 个（+${spec.price} 铜钱）`, false, () => {
        if ((game.materials[key] || 0) <= 0) return;
        game.materials[key]--;
        game.addCopper(spec.price);
        this.audio.playUiClick();
        e.shopMsg.textContent = `售出 ${spec.name}，获 ${spec.price} 铜钱。`;
        this.renderShop(game);
      });
    }
    if (!hasAnyMat) {
      const empty = document.createElement('div');
      empty.className = 'shop-row-desc';
      empty.textContent = '暂无可售素材（击败灰烬足轻与弓取可拾取残铁屑、灰烬布）。';
      matList.appendChild(empty);
    }

    // 4. 情报
    const intelList = addSection('打听情报');
    const intelPrice = this._getDiscountedCopper(econ.INTEL_PRICE, game);
    for (const item of CONFIG.INTEL_ITEMS) {
      const bought = !!game.flags[`bought_${item.id}`];
      addRow(
        intelList,
        `${item.name}${bought ? '（已闻）' : ''}`,
        bought ? item.text : item.desc,
        bought ? '重听' : `${intelPrice} 铜钱`,
        !bought && game.copper < intelPrice,
        () => {
          if (!bought) {
            if (game.copper < intelPrice) return;
            game.copper -= intelPrice;
            game.flags[`bought_${item.id}`] = true;
          }
          this.audio.playUiClick();
          e.shopMsg.textContent = item.text;
          this.renderShop(game);
        }
      );
    }
  }

  showDeath(quote) {
    this.els.deathQuote.textContent = `“${quote || '……你握刀的手，还是松了。'}”`;
    this.setScreen('death');
  }

  showEnding(game, choice, isChapterTwo = false) {
    const data = isChapterTwo
      ? game.dialogue.buildChapterTwoEndingData(game, choice)
      : game.dialogue.buildEndingData(game, choice);
    const t = game.telemetry;
    const f = game.flags;
    const e = this.els;

    if (e.endingTitle) e.endingTitle.textContent = data.title || (isChapterTwo ? '第二章 · 完' : '第一章 · 完');
    if (e.btnEndingCh2) e.btnEndingCh2.style.display = isChapterTwo ? 'none' : 'inline-block';
    e.endingSeal.textContent = data.seal;
    e.endingSub.textContent = data.sub;
    e.endingBody.textContent = data.body;

    const mins = Math.floor(t.playTime / 60);
    const secs = Math.floor(t.playTime % 60);
    const timeStr = `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;

    e.endingStats.innerHTML =
      `<div>通关耗时<b>${timeStr}</b></div>` +
      `<div>击杀敌数<b>${t.kills}</b></div>` +
      `<div>最常佩刀<b>${data.favBladeName}</b></div>` +
      `<div>收刀次数<b>${t.sheatheCount}</b></div>` +
      `<div>三层居合<b>${t.iaiCount}</b></div>` +
      `<div>刹那闪避<b>${t.perfectDodges}</b></div>` +
      `<div>阵亡次数<b>${t.deaths}</b></div>` +
      `<div>终局名望<b>${game.fame}</b></div>` +
      `<div>余钱 / 刀魄<b>${game.copper} / ${game.souls}</b></div>`;

    const flagSummary = isChapterTwo
      ? [
        `赤炭祖炉：${f.protectedHearth ? '护住火脉' : (f.seizedDemonIron ? '强夺妖铁' : '未经')}`,
        `第二章终局：${choice === 'shoulu' ? '守炉护铭' : (choice === 'fenshi' ? '焚誓破执' : '吞火鬼主')}`,
        `持有佩刀：${CONFIG.BLADE_CODEX.filter((c) => !!game.player.ownedBlades[c.id]).map((c) => c.name).join(' / ')}`
      ]
      : [
        `雨哭岭遇袭：${f.rescuedApprentice ? '救出学徒阿辰' : (f.chasedCulprit ? '追截信使夺钱' : '未经')}`,
        `小铃的刀：${f.returnedXiaolingBlade ? '归还胁差' : (f.keptXiaolingBlade ? '私留化魄' : '未结')}`,
        `雨中的信：${f.deliveredLetter ? '送达石灯笼' : (f.burnedLetter ? '当场烧毁' : '未结')}`,
        `刀铭归属：${f.gaveInscriptionToChiyo ? '交千代封印' : (f.keptInscription ? '自己留存' : '未决')}`,
        `持有佩刀：${CONFIG.BLADE_CODEX.filter((c) => !!game.player.ownedBlades[c.id]).map((c) => c.name).join(' / ')}`
      ];
    e.endingFlags.textContent = `【抉择记录】 ${flagSummary.join(' · ')}`;
    this.setScreen('ending');
  }
}
