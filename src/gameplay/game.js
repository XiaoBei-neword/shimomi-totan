// ============================================================================
// 《霜见刀谭》横版游戏主控引擎（固定 1/60s 步进、相机、关卡与状态机）
// ============================================================================
import { CONFIG } from '../data/config.js';
import { STAGES } from '../data/stages.js';
import {
  createPlayer,
  createEnemy,
  applySidePhysics,
  updateEnemy,
  updateProjectiles,
  updateFx,
  spawnSparks,
  spawnRing,
  spawnAfterimage,
  spawnVfxSprite,
  spawnSakuraPetals
} from './entities.js';
import { CombatSystem } from './combat.js';
import { DialogueSystem } from './dialogue.js';
import { MvDirector } from './mvDirector.js';

export class SideScrollGame {
  constructor({ renderer, assets, input, audio, ui }) {
    this.renderer = renderer;
    this.assets = assets;
    this.input = input;
    this.audio = audio;
    this.ui = ui;
    this.combat = new CombatSystem();
    this.dialogue = new DialogueSystem(ui, audio, input);
    this.mv = new MvDirector(audio);

    this.screen = 'title';
    this.time = 0;
    this.stage = null;
    this.stageEnemiesCache = {};
    this.visitedStages = { hiiragi_town: true };

    this.player = null;
    this.enemies = [];
    this.projectiles = [];
    this.weatherParticles = [];
    this.fx = null;

    this.camX = 0;
    this.shakeMag = 0;
    this.hitstopTimer = 0;
    this.iaiFreezeTimer = 0;
    this.setsunaTimer = 0;

    this.copper = CONFIG.ECONOMY.START_COPPER;
    this.souls = 0;
    this.fame = 0;
    this.materials = { ironScrap: 0, ashCloth: 0 };
    this.loreReadCount = 0;
    this.respawn = { stageId: 'hiiragi_town', x: 190, y: CONFIG.GROUND_Y };

    this.flags = {};
    this.tutorialDone = {};
    this.telemetry = null;

    this.bossActive = false;
    this.pendingBossEndingTimer = 0;
    this.pendingMasterEndingTimer = 0;
    this.settings = { shake: true, flash: true, showHints: true };

    this.toastText = '';
    this.toastTimer = 0;
    this.portalCooldown = 0;
    this.nearInteractable = null;

    this.resetState();
    this._initWeather('drizzle');
  }

  resetState() {
    this.copper = CONFIG.ECONOMY.START_COPPER;
    this.souls = 0;
    this.fame = 0;
    this.materials = { ironScrap: 0, ashCloth: 0 };
    this.loreReadCount = 0;
    this.respawn = { stageId: 'hiiragi_town', x: 190, y: CONFIG.GROUND_Y };
    this.flags = {};
    this.tutorialDone = { sheathe: false, drawSlash: false, perfectDodge: false, switchBlade: false };
    this.telemetry = {
      playTime: 0, kills: 0, sheatheCount: 0, iaiCount: 0, perfectDodges: 0, deaths: 0,
      bladeDamage: { cangfeng: 0, dansui: 0, yoruha: 0, chanshiyu: 0, shanlan: 0, moran: 0, sakura: 0 },
      bladeKills: { cangfeng: 0, dansui: 0, yoruha: 0, chanshiyu: 0, shanlan: 0, moran: 0, sakura: 0 }
    };
    this.stageEnemiesCache = {};
    this.visitedStages = { hiiragi_town: true };
    this.bossActive = false;
    this.pendingBossEndingTimer = 0;
    this.pendingMasterEndingTimer = 0;
    this.hitstopTimer = 0;
    this.iaiFreezeTimer = 0;
    this.setsunaTimer = 0;
    this.shakeMag = 0;
    this.toastTimer = 0;
    this.toastText = '';
    this.fx = { particles: [], slashArcs: [], afterimages: [], rings: [], calligraphy: [], dmgNums: [], emblems: [], sakuraMoons: [], vfxSprites: [], inkCuts: [] };
    this.player = createPlayer(220, CONFIG.GROUND_Y);
    this.loadStage('hiiragi_town', 220, CONFIG.GROUND_Y);
  }

  startOpeningMv(returnToTitle = false) {
    if (!returnToTitle) {
      this.resetState();
    }
    this.screen = 'mv';
    this._initWeather('drizzle');
    this.mv.start(returnToTitle);
    this.ui._lastMvActId = null;
    this.ui.updateMv(this.mv);
    this.ui.setScreen('mv');
    this.input.clearAll();
  }

  skipOrFinishMv() {
    const backTitle = this.mv.returnToTitle;
    this.mv.stop();
    if (backTitle) {
      this.screen = 'title';
      this.ui.setScreen('title');
      this.input.clearAll();
      return;
    }
    this.screen = 'play';
    this.ui.setScreen('play');
    this.dialogue.triggerBladeVoice(this, 'kill', 'cangfeng', '……你又要拔我吗。');
    this.showToast('初入柊町：按 A/D 行走、W/空格跳跃，向右按 E 与刀匠千代交谈。', 3.8);
    this.input.clearAll();
  }

  restartGame() {
    if (this.dialogue.isActive()) this.dialogue.close();
    if (this.ui.isShopOpen()) this.ui.closeShop();
    this.ui.hideBladeVoice();
    this.startOpeningMv(false);
  }

  // 直接踏入第二章《风岚听蝉》（晴天淡绿竹林 · 拜访青岚师父指引解锁【蝉时雨】与【山岚】）
  startChapterTwo(carryOver = false) {
    if (this.dialogue.isActive()) this.dialogue.close();
    if (this.ui.isShopOpen()) this.ui.closeShop();
    this.ui.hideBladeVoice();

    if (!carryOver) {
      this.resetState();
      this.player.ownedBlades.dansui = true;
      this.player.ownedBlades.yoruha = true;
      this.copper = 60;
      this.souls = 2;
      this.fame = 10;
      this.flags.metChiyo = true;
      this.flags.gotDansui = true;
      this.flags.gotYoruha = true;
      this.flags.gotRustKey = true;
      this.flags.inscriptionResolved = true;
      this.flags.bossDefeated = true;
      this.flags.endingChoice = 'cang';
      this.visitedStages.ukoku_ridge = true;
      this.visitedStages.waterfall_cave = true;
      this.visitedStages.rust_bell_hall = true;
    }

    this.flags.chapter2Unlocked = true;
    this.player.hp = this.player.maxHp;
    this.player.ki = this.player.maxKi;
    this.player.meds = Math.max(this.player.meds, 2);
    this.setRespawn('fenglan_bamboo_ridge', STAGES.fenglan_bamboo_ridge.shrineX, CONFIG.GROUND_Y);
    this.loadStage('fenglan_bamboo_ridge', 240, CONFIG.GROUND_Y);
    this.screen = 'play';
    this.ui.setScreen('play');
    this.input.clearAll();
    this.audio.playWindChime();
    this.showToast('第二章《风岚听蝉》开启！向右亭畔按 [E] 拜访【青岚师父】，承其指引寻得【蝉时雨】与【山岚】！', 4.8);
    this.dialogue.triggerBladeVoice(this, 'sheathe', this.player.bladeId);
  }

  fastTravelTo(stageId) {
    const st = STAGES[stageId];
    if (!st) return;
    if (this.screen === 'map') {
      this.screen = 'play';
      this.ui.setScreen('play');
    }
    this.setRespawn(stageId, st.shrineX || 190, CONFIG.GROUND_Y);
    this.loadStage(stageId, st.shrineX || 190, CONFIG.GROUND_Y);
    this.audio.playWindChime();
    this.showToast(`驿传抵达【${st.name}】`, 2.2);
    this.input.clearAll();
  }

  togglePause() {
    if (this.screen === 'play') {
      this.screen = 'pause';
      this.ui.setScreen('pause');
    } else if (this.screen === 'pause') {
      this.screen = 'play';
      this.ui.setScreen('play');
      this.input.clearAll();
    }
  }

  toggleMap(defaultTab = 'map') {
    if (this.screen === 'play') {
      if (this.dialogue.isActive() || this.ui.isShopOpen()) return;
      this.screen = 'map';
      this.audio.playUiClick();
      this.ui.openMap(this, defaultTab);
      this.input.clearAll();
    } else if (this.screen === 'map') {
      this.screen = 'play';
      this.audio.playUiClick();
      this.ui.setScreen('play');
      this.input.clearAll();
    }
  }

  unlockPreviewBlade(bladeId) {
    if (!CONFIG.BLADES[bladeId]) return;
    const p = this.player;
    const wasOwned = !!p.ownedBlades[bladeId];
    p.ownedBlades[bladeId] = true;
    p.bladeId = bladeId;
    p.comboStep = 0;
    p.counterActive = false;
    const b = CONFIG.BLADES[bladeId];
    this.audio.playBossPhase();
    this.showToast(wasOwned ? `已佩刀【${b.name}】· ${b.artName}` : `先行试刃解锁【${b.name}】（按 ${b.slot} 键切换）`, 2.6);
    if (!wasOwned) {
      this.dialogue.triggerBladeVoice(this, 'sheathe', bladeId);
    }
  }

  loadStage(stageId, px, py) {
    if (this.stage) {
      this.stageEnemiesCache[this.stage.id] = this.enemies.filter((e) => !e.dead && !e.dying && !e.isBoss && e.type !== 'clone');
    }

    const stage = STAGES[stageId];
    this.stage = stage;
    this.visitedStages[stageId] = true;
    this.player.x = px;
    this.player.y = py;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.onGround = true;
    this.player.uppercutAvailable = true;
    this.player.locoPhase = 'idle';
    this.player.locoTimer = 0;
    this.projectiles = [];
    this.bossActive = false;
    this.hitstopTimer = 0;
    this.iaiFreezeTimer = 0;
    this.setsunaTimer = 0;
    this.portalCooldown = 0.50;

    if (this.stageEnemiesCache[stageId]) {
      this.enemies = this.stageEnemiesCache[stageId];
    } else {
      this.enemies = [];
      for (const sp of stage.spawns) {
        if (sp.uniqueId === 'ridge_monk' && this.flags.defeatedMonk) continue;
        if (sp.uniqueId === 'bamboo_guardian' && this.flags.defeatedBambooGuardian) continue;
        this.enemies.push(createEnemy(sp));
      }
    }

    if (stageId === 'rust_bell_hall' || stageId === 'fenglan_bamboo_ridge' || stageId === 'duanfeng_pavilion') {
      this.setRespawn(stageId, stage.shrineX, CONFIG.GROUND_Y);
    }

    this._initWeather(stage.weather);
    this._centerCameraImmediate();
  }

  respawnOutdoorEnemies() {
    this.stageEnemiesCache = {};
    if (this.stage && this.stage.id !== 'rust_bell_hall') {
      this.enemies = this.stage.spawns.map((sp) => createEnemy(sp));
    }
  }

  _initWeather(mode) {
    this.weatherParticles = [];
    if (mode === 'bamboo_sunny') {
      // 晴天淡绿中国武侠竹林：柔和漂浮翠竹叶与晴日光尘（无雨无暗灰！）
      for (let i = 0; i < 32; i++) {
        this.weatherParticles.push({
          kind: 'bambooLeaf', nx: Math.random(), ny: Math.random(),
          vx: -0.045 - Math.random() * 0.03, vy: 0.035 + Math.random() * 0.04,
          col: i % 3 === 0 ? 0x6ba668 : (i % 3 === 1 ? 0x9cd48e : 0xe4f5cf)
        });
      }
      return;
    }
    const rainCount = mode === 'rain' ? 95 : (mode === 'drizzle' ? 45 : 0);
    for (let i = 0; i < rainCount; i++) {
      this.weatherParticles.push({ kind: 'rain', nx: Math.random(), ny: Math.random(), vx: -0.05, vy: mode === 'rain' ? 0.92 : 0.65 });
    }
    const ashCount = mode === 'ash' ? 56 : (mode === 'cave' ? 30 : 18);
    for (let j = 0; j < ashCount; j++) {
      this.weatherParticles.push({
        kind: 'ash', nx: Math.random(), ny: Math.random(),
        vx: -0.02 - Math.random() * 0.03, vy: -0.03 - Math.random() * 0.04,
        col: mode === 'cave' ? 0x8b4da8 : (j % 3 === 0 ? 0xf28238 : 0x6d7482)
      });
    }
    for (let k = 0; k < 14; k++) {
      this.weatherParticles.push({
        kind: mode === 'rain' ? 'leaf' : 'sakura', nx: Math.random(), ny: Math.random(),
        vx: -0.03 - Math.random() * 0.02, vy: 0.05 + Math.random() * 0.05,
        col: k % 3 === 0 ? 0xb83227 : 0xebe5d5
      });
    }
  }

  _updateWeather(dt, isSetsuna) {
    const scale = isSetsuna ? 0.16 : 1.0;
    for (let i = 0; i < this.weatherParticles.length; i++) {
      const wp = this.weatherParticles[i];
      wp.nx += wp.vx * dt * scale;
      wp.ny += wp.vy * dt * scale;
      if (wp.kind === 'sakura' || wp.kind === 'leaf') {
        wp.nx += Math.sin(this.time * 2 + i) * 0.02 * dt * scale;
      }
      if (wp.nx < -0.02) wp.nx += 1.04;
      if (wp.nx > 1.02) wp.nx -= 1.04;
      if (wp.ny > 1.02) wp.ny -= 1.04;
      if (wp.ny < -0.02) wp.ny += 1.04;
    }
  }

  addCopper(n) { this.copper = Math.max(0, Math.min(CONFIG.ECONOMY.COPPER_MAX, this.copper + n)); }
  addSoul(n) { this.souls = Math.max(0, Math.min(CONFIG.ECONOMY.SOUL_MAX, this.souls + n)); }
  addFame(n) { this.fame = Math.max(0, Math.min(CONFIG.ECONOMY.FAME_MAX, this.fame + n)); }
  setRespawn(stageId, x, y) { this.respawn = { stageId, x, y }; }
  addShake(mag) { if (this.settings.shake) this.shakeMag = Math.max(this.shakeMag, mag); }

  showToast(text, dur = 2.4) {
    this.toastText = text;
    this.toastTimer = dur;
    this.ui.setToast(text);
  }

  getActiveBoss() {
    return this.enemies.find((e) => e.isBoss) || null;
  }

  beginBossFight() {
    this.bossActive = true;
    this.enemies = [createEnemy({ type: 'boss', x: 1080, y: CONFIG.GROUND_Y })];
    this.audio.playBossPhase();
    this.addShake(CONFIG.PLAYER.SHAKE_IAI);
    this.showToast('灰烬奉行 · 十文字：“柊一刀斋的徒弟……拔刀吧！”', 3.2);
    this.dialogue.triggerBladeVoice(this, 'bossP1');
  }

  beginMasterBossFight() {
    this.bossActive = true;
    this.enemies = [createEnemy({ type: 'bossMaster', x: 1080, y: CONFIG.GROUND_Y })];
    this.audio.playBossPhase();
    this.addShake(CONFIG.PLAYER.SHAKE_IAI);
    this.showToast('青岚师父：“云台晴风起——亮出【蝉时雨】与【山岚】，让为师看看你的进境！”', 3.4);
    this.dialogue.triggerBladeVoice(this, 'bossMasterP1');
  }

  onPlayerDeath() {
    this.telemetry.deaths++;
    this.bossActive = false;
    this.screen = 'death';
    const b = CONFIG.BLADES[this.player.bladeId];
    this.ui.showDeath(b ? b.voices.death : '……手松了。');
  }

  respawnAfterDeath() {
    this.stageEnemiesCache = {};
    const p = this.player;
    p.hp = p.maxHp;
    p.ki = p.maxKi;
    p.fengyi = 0;
    p.fengyiProg = 0;
    p.sheathed = false;
    p.state = 'idle';
    p.stateTimer = 0;
    p.stateMaxTimer = 0;
    p.dyingTimer = 0;
    p.uppercutAvailable = true;
    p.locoPhase = 'idle';
    p.locoTimer = 0;
    p.invulnTimer = 0.8;
    p.counterActive = false;
    this.setsunaTimer = 0;
    this.iaiFreezeTimer = 0;
    this.hitstopTimer = 0;
    this.bossActive = false;
    this.loadStage(this.respawn.stageId, this.respawn.x, this.respawn.y);
    this.screen = 'play';
    this.ui.setScreen('play');
    this.input.clearAll();
    this.showToast('已在最近神社重整，佩刀、货币与抉择尽数保留。', 2.6);
  }

  finishChapterOne(choice) {
    this.flags.endingChoice = choice;
    this.flags.chapter2Unlocked = true;
    this.screen = 'ending';
    this.audio.playBossPhase();
    this.ui.showEnding(this, choice, false);
  }

  finishChapterTwo(choice) {
    this.flags.ch2EndingChoice = choice;
    this.screen = 'ending';
    this.audio.playBossPhase();
    this.ui.showEnding(this, choice, true);
  }

  // ================= 固定 1/60s 更新 =================
  update(dt) {
    const In = this.input;
    this.time += dt;

    if (In.justPressed('mute')) {
      const m = this.audio.toggleMute();
      this.ui.syncMuteLabels(m);
    }

    if (this.screen === 'title') {
      this._updateWeather(dt, false);
      if (In.justPressed('confirm')) {
        this.audio.unlock();
        this.startOpeningMv(false);
      }
      In.endFrame(dt);
      return;
    }

    if (this.screen === 'mv') {
      this._updateWeather(dt, false);
      const finished = this.mv.update(dt);
      this.ui.updateMv(this.mv);
      if (finished || In.justPressed('pause') || In.justPressed('confirm') || In.justPressed('jump')) {
        this.skipOrFinishMv();
      }
      In.endFrame(dt);
      return;
    }

    if (this.screen === 'death') {
      if (In.justPressed('confirm') || In.justPressed('interact') || In.justPressed('jump')) {
        this.respawnAfterDeath();
      }
      In.endFrame(dt);
      return;
    }

    if (this.screen === 'ending') {
      In.endFrame(dt);
      return;
    }

    if (this.screen === 'pause') {
      if (In.justPressed('pause')) this.togglePause();
      In.endFrame(dt);
      return;
    }

    if (this.screen === 'map') {
      if (In.justPressed('map') || In.justPressed('pause')) this.toggleMap();
      In.endFrame(dt);
      return;
    }

    this.telemetry.playTime += dt;
    this.dialogue.update(dt);

    if (this.ui.isShopOpen()) {
      if (In.justPressed('pause')) this.ui.closeShop();
      In.endFrame(dt);
      return;
    }

    if (this.dialogue.isActive()) {
      if (In.justPressed('interact') || In.justPressed('confirm') || In.justPressed('jump')) {
        this.dialogue.advance(this);
      } else if (In.justPressed('blade1')) this.dialogue.selectChoice(0, this);
      else if (In.justPressed('blade2')) this.dialogue.selectChoice(1, this);
      else if (In.justPressed('blade3')) this.dialogue.selectChoice(2, this);
      this._updateWeather(dt, false);
      this.ui.updateHud(this);
      this.ui.clearWorldLabels();
      In.endFrame(dt);
      return;
    }

    if (In.justPressed('pause')) {
      this.togglePause();
      In.endFrame(dt);
      return;
    }

    if (In.justPressed('map')) {
      this.toggleMap('map');
      In.endFrame(dt);
      return;
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.ui.setToast('');
    }

    if (this.pendingBossEndingTimer > 0) {
      this.pendingBossEndingTimer -= dt;
      if (this.pendingBossEndingTimer <= 0) {
        this.dialogue.startBossEndingChoice(this);
        In.endFrame(dt);
        return;
      }
    }
    if (this.pendingMasterEndingTimer > 0) {
      this.pendingMasterEndingTimer -= dt;
      if (this.pendingMasterEndingTimer <= 0) {
        this.dialogue.startMasterEndingChoice(this);
        In.endFrame(dt);
        return;
      }
    }

    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 36);

    if (this.iaiFreezeTimer > 0) {
      this.iaiFreezeTimer -= dt;
      updateFx(this.fx, dt * 0.25);
      this._updateCamera(dt);
      this.ui.updateHud(this);
      In.endFrame(dt);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.ui.updateHud(this);
      In.endFrame(dt);
      return;
    }

    const isSetsuna = this.setsunaTimer > 0;
    if (isSetsuna) this.setsunaTimer = Math.max(0, this.setsunaTimer - dt);
    const enemyDt = isSetsuna ? dt * CONFIG.PLAYER.SETSUNA_ENEMY_SCALE : dt;

    const nearShrine = Math.abs(this.player.x - this.stage.shrineX) < 180;
    this.audio.updateAmbience(dt, this.stage.id, isSetsuna, nearShrine);

    this._updatePlayer(dt);
    for (const en of this.enemies) updateEnemy(en, dt, enemyDt, this);
    updateProjectiles(this, dt, enemyDt);
    updateFx(this.fx, dt);
    this._updateWeather(dt, isSetsuna);

    this._checkPortalsAndTriggers(dt);
    this._findNearestInteractable();
    this._updateCamera(dt);
    this.ui.updateHud(this);

    In.endFrame(dt);
  }

  _updatePlayer(dt) {
    const p = this.player;
    const In = this.input;
    const b = CONFIG.BLADES[p.bladeId];

    p.animTime += dt;
    if (p.flashTimer > 0) p.flashTimer = Math.max(0, p.flashTimer - dt);
    if (p.attackCd > 0) p.attackCd = Math.max(0, p.attackCd - dt);
    if (p.dodgeCd > 0) p.dodgeCd = Math.max(0, p.dodgeCd - dt);
    if (p.setsunaCd > 0) p.setsunaCd = Math.max(0, p.setsunaCd - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.perfectWindowTimer > 0) p.perfectWindowTimer = Math.max(0, p.perfectWindowTimer - dt);
    if (p.drawCancelWindow > 0) p.drawCancelWindow = Math.max(0, p.drawCancelWindow - dt);
    if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.comboStep = 0;
    }
    for (const id in p.artCd) {
      if (p.artCd[id] > 0) p.artCd[id] = Math.max(0, p.artCd[id] - dt);
    }

    if (p.onGround) p.coyoteTimer = CONFIG.PHYSICS.COYOTE_TIME;
    else if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    if (p.kiDelay > 0) p.kiDelay = Math.max(0, p.kiDelay - dt);
    else if (p.ki < p.maxKi) p.ki = Math.min(p.maxKi, p.ki + CONFIG.PLAYER.KI_REGEN_PER_SEC * dt);

    // 收刀蓄积锋意 / 墨水 / 樱魄 / 岚风（山岚野太刀为【聚岚蓄风】旋转风环！）
    if (p.sheathed && p.fengyi < CONFIG.PLAYER.FENGYI_MAX && p.state !== 'hurt' && p.state !== 'dead' && p.state !== 'dying') {
      const interval = CONFIG.PLAYER.FENGYI_INTERVAL / (b.fengyiSpeedMult || 1);
      p.fengyiProg += dt;
      if (p.fengyiProg >= interval) {
        p.fengyiProg -= interval;
        p.fengyi++;
        if (p.bladeId === 'shanlan') {
          this.audio.playShanlanGather(p.fengyi);
          spawnRing(this.fx, p.x, p.y - 12, 34 + p.fengyi * 10, 0x6cb8e6, 0.28);
          spawnSparks(this.fx, p.x, p.y - 16, 4 + p.fengyi * 2, 0xedf9ff, 'dot');
        } else {
          this.audio.playFengyiTick(p.fengyi);
          if (p.bladeId === 'sakura') {
            spawnSakuraPetals(this.fx, p.x, p.y - 16, p.fengyi === 3 ? 9 : 4);
          } else {
            spawnSparks(this.fx, p.x + p.facing * 3, p.y - 14, p.fengyi === 3 ? 7 : 4, b.colorGlow, p.bladeId === 'moran' ? 'inkdrop' : 'dot');
          }
          spawnVfxSprite(this.fx, 'vfx_sheathe_glint', p.x + p.facing * 3, p.y - 14, {
            scale: p.fengyi === 3 ? 1.25 : 0.9, tint: b.colorPrimary, dur: 0.22
          });
        }
      }
    }

    if (In.justPressed('blade1')) this.combat.switchBlade(this, 'cangfeng');
    if (In.justPressed('blade2')) this.combat.switchBlade(this, 'dansui');
    if (In.justPressed('blade3')) this.combat.switchBlade(this, 'yoruha');
    if (In.justPressed('blade4')) this.combat.switchBlade(this, 'chanshiyu');
    if (In.justPressed('blade5')) this.combat.switchBlade(this, 'shanlan');
    if (In.justPressed('blade6')) this.combat.switchBlade(this, 'moran');
    if (In.justPressed('blade7')) this.combat.switchBlade(this, 'sakura');
    if (In.justPressed('cycleBlade')) this.combat.cycleBlade(this);
    if (In.justPressed('medicine')) this.combat.useMedicine(this);

    const moveX = In.getMoveX();

    // 5 帧死亡倒地演出（播完再弹出“死”重整界面）
    if (p.state === 'dying') {
      p.dyingTimer -= dt;
      p.vx *= Math.pow(0.03, dt);
      applySidePhysics(p, dt, this.stage, this, false);
      if (p.dyingTimer <= 0) {
        p.state = 'dead';
        this.onPlayerDeath();
      }
      return;
    }

    if (p.state === 'dodge') {
      p.stateTimer -= dt;
      p.vx = p.dodgeDir * CONFIG.PLAYER.DODGE_SPEED;
      p.vy = 0;
      applySidePhysics(p, dt, this.stage, this, false);
      if (Math.random() < 0.45) {
        const rollProg = 1 - Math.max(0, p.stateTimer / CONFIG.PLAYER.DODGE_DUR);
        const rIdx = Math.min(5, Math.floor(rollProg * 6));
        const rTex = this.assets.getSheetFrame('saku', 'roll', rIdx);
        if (rTex) {
          spawnAfterimage(this.fx, rTex, p.x, p.y, p.facing, CONFIG.BLADES[p.bladeId].colorPrimary, 0.18, {
            anchorY: this.assets.getSheetAnchorY('saku')
          });
        }
      }
      if (p.stateTimer <= 0) {
        p.state = 'idle';
        p.vx *= 0.42;
      }
      return;
    }

    // 樱花斩拔刀斩：1 / 3 / 5 段连续飞旋瞬身位移斩！
    if (p.state === 'sakuraDash') {
      if (!p.sakuraDashSeg) {
        if (!p.sakuraDashQueue || p.sakuraDashQueue.length === 0) {
          // 全部位移段完成：若是 3 层居合，最后引爆全场所有双樱铭！
          if (p.sakuraDashIsIai) {
            for (const en of this.enemies) {
              if (!en.dead && !en.dying && en.sakuraMarks > 0) {
                this.combat.triggerSakuraBloom(this, en);
              }
            }
          }
          p.state = 'idle';
          p.vx = p.facing * 45;
          p.vy = -40;
          return;
        }
        const wp = p.sakuraDashQueue.shift();
        p.facing = wp.facing || p.facing;
        p.sakuraDashSeg = {
          sx: p.x, sy: p.y, tx: wp.x, ty: wp.y,
          elapsed: 0, dur: p.sakuraDashIsIai ? 0.082 : 0.095, hitSet: {}
        };
        this.audio.playSlash('sakura', false);
        spawnVfxSprite(this.fx, 'vfx_sakura_vortex', p.x, p.y - 18, {
          facing: p.facing, scale: 0.95, growTo: 1.35, spin: p.facing * 14, dur: 0.34
        });
        spawnSakuraPetals(this.fx, p.x, p.y - 18, 7);
      }

      const seg = p.sakuraDashSeg;
      seg.elapsed += dt;
      const u = Math.min(1, seg.elapsed / seg.dur);
      const ease = 1 - Math.pow(1 - u, 2);
      p.x = seg.sx + (seg.tx - seg.sx) * ease;
      p.y = seg.sy + (seg.ty - seg.sy) * ease;
      p.vx = 0;
      p.vy = 0;

      if (Math.random() < 0.65) {
        const sTex = this.assets.getSheetFrame('saku', 'roll', Math.floor(u * 5));
        if (sTex) {
          spawnAfterimage(this.fx, sTex, p.x, p.y, p.facing, 0xf7b8cc, 0.24, { anchorY: this.assets.getSheetAnchorY('saku') });
        }
      }

      // 沿飞旋穿梭路径斩击敌人
      for (const en of this.enemies) {
        if (en.dead || en.dying || seg.hitSet[en.uid]) continue;
        if (Math.abs(en.x - p.x) <= en.halfW + 34 && Math.abs((en.y - en.height * 0.5) - (p.y - 18)) <= 44) {
          seg.hitSet[en.uid] = true;
          this.combat.damageEnemy(this, en, p.sakuraDashDmg, {
            kind: p.sakuraDashIsIai ? 'iai' : 'heavy',
            guardBreak: p.sakuraDashIsIai,
            knockback: 75,
            fromX: seg.sx,
            triggerSakuraBloom: true
          });
        }
      }

      if (u >= 1) {
        spawnVfxSprite(this.fx, 'vfx_sakura_slash', p.x, p.y - 18, {
          facing: p.facing, scale: 1.08, rotation: Math.atan2(seg.ty - seg.sy, seg.tx - seg.sx), dur: 0.28
        });
        p.sakuraDashSeg = null;
      }
      return;
    }

    // W + J 上斩突进（伪二段跳）
    if (p.state === 'uppercut') {
      p.stateTimer -= dt;
      const prog = 1 - Math.max(0, p.stateTimer / Math.max(0.01, p.stateMaxTimer));
      if (moveX !== 0) {
        p.vx += moveX * CONFIG.PHYSICS.AIR_ACCEL * 0.45 * dt;
        p.vx = Math.max(-180, Math.min(180, p.vx));
      }
      const landedUp = applySidePhysics(p, dt, this.stage, this, false);
      if (prog <= 0.72) {
        this.combat.checkUppercutHit(this);
      }
      if (prog < 0.55 && Math.random() < 0.42) {
        const uTex = this.assets.getSheetFrame('saku', 'uppercut', prog < 0.25 ? 1 : 2);
        if (uTex) {
          spawnAfterimage(this.fx, uTex, p.x, p.y, p.facing, b.colorGlow, 0.18, {
            anchorY: this.assets.getSheetAnchorY('saku')
          });
        }
      }
      if (In.consumeBuffered('dodge')) {
        this.combat.startDodge(this, moveX);
        return;
      }
      if (landedUp) {
        p.uppercutAvailable = true;
        p.state = 'idle';
        p.locoPhase = 'land';
        p.locoTimer = 0.10;
        this.audio.playLand();
        spawnSparks(this.fx, p.x, p.y - 2, 4, 0x6d7482);
        return;
      }
      if (p.stateTimer <= 0) {
        p.state = 'idle';
      }
      return;
    }

    // 山岚野太刀【长按 K 耗气蓄力重斩】：按住 K 持续消耗「气」换取重斩风力（0 -> 1.0），松开或满气立即释放！
    if (p.state === 'shanlanCharge') {
      p.shanlanChargeTime += dt;
      p.vx *= 0.80;
      if (moveX !== 0) p.facing = moveX > 0 ? 1 : -1;
      applySidePhysics(p, dt, this.stage, this, false);
      if (In.consumeBuffered('dodge')) {
        p.shanlanCharge = 0;
        p.shanlanWindStacks = 0;
        this.combat.startDodge(this, moveX);
        return;
      }
      const kiDrain = 24 * dt; // 每秒消耗 24 气，最高约 40 气蓄满 100% 重斩风力
      const canDrain = p.ki >= 1 && p.shanlanCharge < 1.0;
      if (In.isHeld('heavy') && canDrain) {
        const spent = Math.min(p.ki, kiDrain);
        p.ki = Math.max(0, p.ki - spent);
        p.kiDelay = CONFIG.PLAYER.KI_REGEN_DELAY;
        p.shanlanCharge = Math.min(1.0, p.shanlanCharge + spent / 38);
        const newTier = p.shanlanCharge >= 0.95 ? 3 : (p.shanlanCharge >= 0.50 ? 2 : (p.shanlanCharge >= 0.20 ? 1 : 0));
        if (newTier > p.shanlanChargeTier) {
          p.shanlanChargeTier = newTier;
          this.audio.playShanlanGather(newTier);
          spawnRing(this.fx, p.x, p.y - 12, 38 + newTier * 12, 0x6cb8e6, 0.28);
        }
        p.shanlanAuraTick -= dt;
        if (p.shanlanAuraTick <= 0) {
          p.shanlanAuraTick = 0.22;
          spawnSparks(this.fx, p.x, p.y - 16, 4, 0x8ccdf2, 'dot');
        }
      } else if (p.shanlanChargeTime >= 0.16) {
        this.combat.releaseShanlanHeavy(this);
      }
      return;
    }

    if (p.state === 'heavyWindup') {
      p.stateTimer -= dt;
      p.vx *= 0.85;
      applySidePhysics(p, dt, this.stage, this, false);
      if (In.consumeBuffered('dodge')) { this.combat.startDodge(this, moveX); return; }
      if (p.stateTimer <= 0) this.combat.finishHeavySlash(this);
      return;
    }

    if (p.state === 'counter') {
      p.stateTimer -= dt;
      p.vx *= 0.8;
      applySidePhysics(p, dt, this.stage, this, false);
      if (p.stateTimer <= 0) {
        p.counterActive = false;
        p.state = 'idle';
        if (!p.counterTriggered) {
          const refund = Math.ceil(CONFIG.BLADES.dansui.artCost * 0.5);
          p.ki = Math.min(p.maxKi, p.ki + refund);
          this.showToast(`逆浪未受击，返还 ${refund} 点气力。`, 1.4);
        }
      }
      return;
    }

    if (p.state === 'attack' || p.state === 'heavy' || p.state === 'draw' || p.state === 'art' || p.state === 'hurt' || p.state === 'med') {
      p.stateTimer -= dt;
      p.vx *= Math.pow(0.06, dt);
      const landedAtk = applySidePhysics(p, dt, this.stage, this, false);
      if (landedAtk) p.uppercutAvailable = true;
      const prog = 1 - Math.max(0, p.stateTimer / Math.max(0.01, p.stateMaxTimer || 0.2));

      // 4 段 8 帧终结连斩：在第 2~3 帧进度处触发二段十字返斩！
      if (p.state === 'attack' && p.attackStage === 4 && !p.atk4SecondHitDone && prog >= 0.28) {
        this.combat.performAtk4SecondHit(this);
      }

      // 取消系统：连按 J 绝不打断正在挥出的攻击；但可通过【起跳 / 刀技 / 闪避 / 上斩 / 收刀蓄风 / 重斩】取消后摇与强制间隔！
      if (p.state !== 'hurt' && p.state !== 'med') {
        if (In.consumeBuffered('dodge')) {
          this.combat.startDodge(this, moveX);
          return;
        }
        // 衔接刀技（I）取消平 A / 拔刀 / 重斩后摇与攻击间隔
        if ((p.state === 'draw' && p.bladeId === 'cangfeng') || (p.state !== 'art' && prog >= 0.36)) {
          if (In.isHeld('art') || In.buffer.art > 0) {
            if (In.consumeBuffered('art') && this.combat.performBladeArt(this, true)) {
              return;
            }
          }
        }
        // 后摇阶段（prog >= 0.44）：允许【起跳】、【W+J 上斩】、【U 收刀/蓄风】、【K 重斩】取消后摇并清空强制间隔！
        if (prog >= 0.44 && p.state !== 'art') {
          if (In.isUpHeld() && !p.sheathed && p.uppercutAvailable && In.consumeBuffered('attack')) {
            In.clearJumpBuffer();
            if (moveX !== 0) p.facing = moveX > 0 ? 1 : -1;
            if (this.combat.performUppercut(this)) return;
          }
          if ((p.onGround || p.coyoteTimer > 0) && In.consumeBuffered('jump')) {
            p.state = 'move';
            p.stateTimer = 0;
            p.attackCd = 0; // 起跳取消攻击后摇与强制间隔！
            p.vy = CONFIG.PHYSICS.JUMP_VEL;
            p.onGround = false;
            p.coyoteTimer = 0;
            p.locoPhase = 'jump';
            p.locoTimer = 0.14;
            if (moveX !== 0) p.facing = moveX > 0 ? 1 : -1;
            this.audio.playJump();
            spawnSparks(this.fx, p.x, p.y - 2, 5, 0xa3a8b0);
            return;
          }
          if (In.consumeBuffered('sheathe')) {
            this.combat.toggleSheathe(this, true);
            return;
          }
          if (prog >= 0.48 && In.consumeBuffered('heavy')) {
            this.combat.startHeavySlash(this, true);
            return;
          }
        }
      }

      if (p.stateTimer <= 0) {
        p.state = 'idle';
        p.locoPhase = 'idle';
      }
      return;
    }

    // 自由行动状态
    if (In.justPressed('interact') && this.nearInteractable) {
      this._triggerInteractable(this.nearInteractable);
      return;
    }
    if (In.consumeBuffered('dodge')) { this.combat.startDodge(this, moveX); return; }
    if (In.consumeBuffered('sheathe')) { this.combat.toggleSheathe(this); return; }
    if (In.buffer.art > 0 && this.combat.performBladeArt(this)) { In.consumeBuffered('art'); return; }

    // 优先检测 W + J 组合键：上斩突进（伪二段跳，同时可取消强制平 A 间隔）
    if (In.isUpHeld() && !p.sheathed && p.uppercutAvailable && (In.justPressed('attack') || In.buffer.attack > 0)) {
      In.consumeBuffered('attack');
      In.clearJumpBuffer();
      if (moveX !== 0) p.facing = moveX > 0 ? 1 : -1;
      if (this.combat.performUppercut(this)) return;
    }
    // 强制攻击间隔期间不吞掉输入也不跳过移动/起跳，待冷却结束或起跳/技能取消后立刻出刀
    if ((p.sheathed || p.attackCd <= 0) && In.consumeBuffered('attack')) {
      if (moveX !== 0) p.facing = moveX > 0 ? 1 : -1;
      this.combat.performAttack(this);
      return;
    }
    if (In.consumeBuffered('heavy')) { this.combat.startHeavySlash(this); return; }

    // 《Inari》节奏动量移动：起步(2f) -> 行走(8f)/奔跑(6f) -> 急刹(3f) -> 结束(2f)
    const bladeSpdMult = b.moveSpeedMult || 1.0;
    const wantWalk = p.sheathed || In.isWalkHeld();
    const maxSpd = (wantWalk
      ? (p.sheathed ? CONFIG.PLAYER.BASE_SPEED * CONFIG.PLAYER.SHEATHE_SPEED_MULT : CONFIG.PLAYER.WALK_SPEED)
      : CONFIG.PLAYER.BASE_SPEED) * bladeSpdMult;
    const prevSpeed = Math.abs(p.vx);

    if (p.locoTimer > 0) p.locoTimer = Math.max(0, p.locoTimer - dt);
    if (p.footDustTimer > 0) p.footDustTimer = Math.max(0, p.footDustTimer - dt);

    if (p.onGround) {
      p.uppercutAvailable = true;
      if (moveX !== 0) {
        const reversing = (p.vx * moveX < -85) && !wantWalk;
        if (reversing) {
          // 高速反拉方向：触发 3 帧急刹（Skid）与脚底火星粉尘！
          const decel = CONFIG.PHYSICS.SKID_DECEL * dt;
          p.vx += Math.sign(moveX) * decel;
          p.facing = moveX > 0 ? 1 : -1;
          p.locoPhase = 'skid';
          p.locoTimer = 0.17;
          p.state = 'move';
          if (p.footDustTimer <= 0) {
            p.footDustTimer = 0.06;
            spawnSparks(this.fx, p.x + p.facing * 6, p.y - 2, 3, 0xa3a8b0);
          }
        } else {
          // 正常起步或续跑
          const wasIdle = prevSpeed < 22 && p.locoPhase !== 'run' && p.locoPhase !== 'walk';
          const targetVx = moveX * maxSpd;
          const acc = CONFIG.PHYSICS.GROUND_ACCEL * dt;
          if (Math.abs(targetVx - p.vx) <= acc) p.vx = targetVx;
          else p.vx += Math.sign(targetVx - p.vx) * acc;
          p.facing = moveX > 0 ? 1 : -1;
          p.state = 'move';

          if (wantWalk) {
            p.locoPhase = 'walk';
          } else if (wasIdle) {
            p.locoPhase = 'run_start';
            p.locoTimer = 0.11;
            spawnSparks(this.fx, p.x - p.facing * 5, p.y - 2, 3, 0xa3a8b0);
          } else if (p.locoPhase === 'skid' && p.locoTimer <= 0) {
            p.locoPhase = 'run';
          } else if (p.locoPhase === 'run_start' && p.locoTimer <= 0) {
            p.locoPhase = 'run';
          } else if (p.locoPhase !== 'run_start' && p.locoPhase !== 'skid') {
            p.locoPhase = 'run';
          }
        }
      } else {
        // 松开方向键：高速转急刹或收步(2f)
        if (prevSpeed > 120 && !wantWalk && p.locoPhase === 'run') {
          p.locoPhase = 'run_stop';
          p.locoTimer = 0.12;
          spawnSparks(this.fx, p.x + p.facing * 5, p.y - 2, 2, 0x6d7482);
        }
        const dec = CONFIG.PHYSICS.GROUND_DECEL * dt;
        if (Math.abs(p.vx) <= dec) {
          p.vx = 0;
          if (p.locoTimer <= 0 && p.locoPhase !== 'land') p.locoPhase = 'idle';
        } else {
          p.vx -= Math.sign(p.vx) * dec;
        }
        p.state = Math.abs(p.vx) > 10 ? 'move' : 'idle';
      }
    } else {
      // 空中灵活控制
      if (moveX !== 0) {
        const targetVx = moveX * maxSpd;
        const acc = CONFIG.PHYSICS.AIR_ACCEL * dt;
        if (Math.abs(targetVx - p.vx) <= acc) p.vx = targetVx;
        else p.vx += Math.sign(targetVx - p.vx) * acc;
        p.facing = moveX > 0 ? 1 : -1;
      } else {
        p.vx *= Math.pow(0.28, dt);
      }
      p.state = 'move';
    }

    // 跳跃（含土狼时间 + 下穿单向平台 S + 跳 + 松键可变跳高）
    if (In.consumeBuffered('jump')) {
      if (In.isHeld('down') && p.onGround && p.y < CONFIG.GROUND_Y - 2) {
        p.dropThroughTimer = 0.24;
        p.onGround = false;
        p.y += 4;
      } else if (p.coyoteTimer > 0) {
        p.vy = CONFIG.PHYSICS.JUMP_VEL;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.attackCd = 0; // 起跳立即取消强制平 A 间隔，支持空中派生！
        p.locoPhase = 'jump';
        p.locoTimer = 0.14;
        this.audio.playJump();
        spawnSparks(this.fx, p.x, p.y - 2, 5, 0xa3a8b0);
      }
    }
    if (In.justReleased('jump') && p.vy < -80) {
      p.vy *= CONFIG.PHYSICS.JUMP_CUT_MULT;
    }

    const landed = applySidePhysics(p, dt, this.stage, this, true);
    if (landed) {
      p.uppercutAvailable = true;
      p.locoPhase = 'land';
      p.locoTimer = 0.11;
      this.audio.playLand();
      spawnSparks(this.fx, p.x, p.y - 2, 5, 0x6d7482);
    }
  }

  _checkPortalsAndTriggers(dt) {
    const p = this.player;
    if (this.portalCooldown > 0) {
      this.portalCooldown -= dt;
    } else {
      for (const pt of this.stage.portals || []) {
        if (pt.requireFlag && !this.flags[pt.requireFlag]) continue;
        if (pt.auto && Math.abs(p.x - pt.x) <= pt.r && Math.abs(p.y - pt.y) <= 50) {
          this.loadStage(pt.toMap, pt.toX, pt.toY);
          this.showToast(`抵达【${this.stage.name}】`, 2.2);
          return;
        }
      }
    }

    if (this.stage.id === 'rust_bell_hall' && !this.bossActive && !this.flags.bossDefeated) {
      if (p.x >= this.stage.bossTriggerX) {
        if (!this.flags.bossIntroSeen) this.dialogue.startBossIntro(this);
        else this.beginBossFight();
      }
    }

    if (this.stage.id === 'duanfeng_pavilion' && !this.bossActive && !this.flags.bossMasterDefeated) {
      if (p.x >= this.stage.bossTriggerX) {
        if (!this.flags.masterIntroSeen) this.dialogue.startMasterIntro(this);
        else this.beginMasterBossFight();
      }
    }

    if (this.stage.id === 'hiiragi_town' && p.x > 1380 && !this.flags.seenDojoHint) {
      this.flags.seenDojoHint = true;
      this.showToast('演武场：按 [U] 收刀积 3 层锋意 → [J] 居合斩草人，再用 [L] 完美闪避应对前方斥候！', 4.6);
    }
  }

  _findNearestInteractable() {
    const p = this.player;
    let best = null;
    let bestD = 9999;

    for (const npc of this.stage.npcs) {
      if (npc.hideWhenFlag && this.flags[npc.hideWhenFlag]) continue;
      const d = Math.hypot(p.x - npc.x, p.y - npc.y);
      if (d < 48 && d < bestD) {
        bestD = d;
        best = { isNpc: true, ref: npc, x: npc.x, y: npc.y - 40, label: `${npc.name} · ${npc.title}` };
      }
    }

    for (const it of this.stage.interactables) {
      if (it.requireFlag && !this.flags[it.requireFlag]) continue;
      if (it.kind === 'xiaolingBlade' && this.flags.pickedXiaolingBlade) continue;
      const d = Math.hypot(p.x - it.x, p.y - it.y);
      if (d < (it.r || 44) && d < bestD) {
        bestD = d;
        best = { isNpc: false, ref: it, x: it.x, y: it.y - 40, label: it.label };
      }
    }

    this.nearInteractable = best;
  }

  _triggerInteractable(target) {
    if (target.isNpc) this.dialogue.interactNpc(target.ref.interact, this);
    else this.dialogue.interactObject(target.ref, this);
  }

  _centerCameraImmediate() {
    const maxCam = Math.max(0, this.stage.width - this.renderer.viewW);
    this.camX = Math.max(0, Math.min(maxCam, this.player.x - this.renderer.viewW * 0.45));
  }

  _updateCamera(dt) {
    let minCam = 0;
    let maxCam = Math.max(0, this.stage.width - this.renderer.viewW);
    if (this.stage.bossArenaMinX && this.stage.bossArenaMaxX && this.bossActive) {
      minCam = Math.max(0, this.stage.bossArenaMinX - 30);
      maxCam = Math.max(minCam, this.stage.bossArenaMaxX - this.renderer.viewW + 30);
    }
    // 朝向预判镜头偏移，让横版视野前方更开阔
    const lookAhead = this.player.facing * 42;
    const target = Math.max(minCam, Math.min(maxCam, this.player.x + lookAhead - this.renderer.viewW * 0.5));
    this.camX += (target - this.camX) * Math.min(1, dt * 7.5);
  }

  // ================= 渲染主入口 =================
  render() {
    if (this.screen === 'title') {
      this.renderer.renderBackdropScreen('title_eclipse', this.time, this.weatherParticles);
      this.ui.clearWorldLabels();
      return;
    }

    if (this.screen === 'mv') {
      this.renderer.renderMvScene(this.mv, this.time, this.weatherParticles);
      this.ui.clearWorldLabels();
      return;
    }

    this.renderer.renderWorld(this);
    if (this.screen === 'play' && !this.dialogue.isActive() && !this.ui.isShopOpen()) {
      this.ui.syncWorldLabels(this);
    } else {
      this.ui.clearWorldLabels();
    }
  }
}
