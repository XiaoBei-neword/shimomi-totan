// ============================================================================
// 《霜见刀谭》横版战斗系统（收刀/拔刀斩/3层居合/刹那完美闪避/三刀专属技）
// ============================================================================
import { CONFIG } from '../data/config.js';
import {
  spawnInkSplash,
  spawnSparks,
  spawnHitStar,
  spawnRing,
  spawnSlashArc,
  spawnAfterimage,
  spawnCalligraphy,
  spawnInkEmblem,
  spawnSakuraMoon,
  spawnSakuraPetals,
  spawnVfxSprite,
  spawnInkCut
} from './entities.js';

export class CombatSystem {
  getBlade(player) {
    return CONFIG.BLADES[player.bladeId] || CONFIG.BLADES.cangfeng;
  }

  // 墨染核心手感约束：攻击/命中/拔刀斩全程无屏幕震动，如丝带与墨水般轻盈流畅
  _attackShake(game, mag) {
    if (this.getBlade(game.player).noShake) return;
    game.addShake(mag);
  }

  getLevelMult(player) {
    const b = this.getBlade(player);
    return b.levelMult[player.bladeLevels[player.bladeId] || 1] || 1.0;
  }

  canAct(player) {
    return player.state === 'idle' || player.state === 'move';
  }

  isBehindEnemy(player, enemy) {
    if (enemy.type === 'dummy') return false;
    return (player.x - enemy.x) * enemy.facing < -4;
  }

  toggleSheathe(game) {
    const p = game.player;
    if (!this.canAct(p) && p.state !== 'attack') return;
    p.sheathed = !p.sheathed;
    p.state = 'idle';
    p.stateTimer = 0;
    p.comboStep = 0;

    if (p.sheathed) {
      game.telemetry.sheatheCount++;
      game.audio.playSheathe();
      spawnSparks(game.fx, p.x, p.y - 24, 6, this.getBlade(p).colorGlow);
      if (Math.random() < 0.36 || game.telemetry.sheatheCount === 1) {
        game.dialogue.triggerBladeVoice(game, 'sheathe');
      }
      game.tutorialDone.sheathe = true;
    } else {
      game.audio.playDraw(0, p.bladeId);
    }
  }

  switchBlade(game, bladeId) {
    const p = game.player;
    if (!p.ownedBlades[bladeId] || p.bladeId === bladeId) return;
    if (p.state === 'hurt' || p.state === 'dead' || p.state === 'dodge') return;
    p.bladeId = bladeId;
    p.comboStep = 0;
    p.heavyTargetId = null;
    p.heavyStreak = 0;
    p.counterActive = false;
    p.mirrorCounterActive = false;
    game.audio.playSheathe();
    const b = this.getBlade(p);
    spawnRing(game.fx, p.x, p.y - 24, 34, b.smearColor ?? b.colorPrimary, 0.24);
    game.showToast(`换佩【${b.name}】· ${b.artName}`, 1.8);
    game.tutorialDone.switchBlade = true;
  }

  cycleBlade(game) {
    const p = game.player;
    const order = ['cangfeng', 'dansui', 'yoruha', 'zhulong', 'bailu', 'chanshiyu', 'wugou', 'egui', 'moran', 'sakura'];
    const owned = order.filter((id) => !!p.ownedBlades[id]);
    if (owned.length <= 1) return;
    const idx = owned.indexOf(p.bladeId);
    const nextId = owned[(idx + 1) % owned.length];
    this.switchBlade(game, nextId);
  }

  useMedicine(game) {
    const p = game.player;
    if (!this.canAct(p)) return;
    if (p.meds <= 0) {
      game.showToast('伤药已尽，可返柊町找千代购置。', 1.6);
      return;
    }
    if (p.hp >= p.maxHp) {
      game.showToast('气血已满，无须饮药。', 1.3);
      return;
    }
    p.meds--;
    p.hp = Math.min(p.maxHp, p.hp + CONFIG.PLAYER.MED_HEAL);
    p.state = 'med';
    p.stateTimer = CONFIG.PLAYER.MED_LOCK;
    p.vx = 0;
    game.audio.playMedicine();
    spawnRing(game.fx, p.x, p.y - 22, 38, 0x4b6346, 0.30);
    spawnSparks(game.fx, p.x, p.y - 26, 9, 0xd6b667);
  }

  startDodge(game, moveX) {
    const p = game.player;
    if (p.dodgeCd > 0 || p.state === 'hurt' || p.state === 'dead' || p.state === 'dodge' || p.state === 'med') return;

    p.state = 'dodge';
    p.stateTimer = CONFIG.PLAYER.DODGE_DUR;
    p.stateMaxTimer = CONFIG.PLAYER.DODGE_DUR;
    p.dodgeCd = CONFIG.PLAYER.DODGE_CD;
    p.invulnTimer = Math.max(p.invulnTimer, CONFIG.PLAYER.DODGE_INVULN);
    p.perfectWindowTimer = CONFIG.PLAYER.PERFECT_DODGE_WINDOW;
    p.counterActive = false;
    p.dodgeDir = moveX !== 0 ? (moveX > 0 ? 1 : -1) : p.facing;
    p.facing = p.dodgeDir;
    p.vy = 0; // 空中闪避短瞬滞空，手感俐落

    game.audio.playSlash('yoruha', false);
    const tex = game.assets.getSheetFrame('saku', 'roll', 1);
    if (tex) spawnAfterimage(game.fx, tex, p.x, p.y, p.facing, this.getBlade(p).colorPrimary, 0.24, { anchorY: game.assets.getSheetAnchorY('saku') });

    if (p.setsunaCd <= 0) {
      const threat = this.findImminentThreat(game);
      if (threat) this.triggerSetsuna(game, threat);
    }
  }

  findImminentThreat(game) {
    const p = game.player;
    const win = CONFIG.PLAYER.PERFECT_DODGE_WINDOW;
    for (const e of game.enemies) {
      if (e.dead || e.dying || e.type === 'dummy' || e.type === 'archer') continue;
      const distX = Math.abs(p.x - e.x);
      const distY = Math.abs(p.y - e.y);
      const range = e.isBoss ? 120 : 72;
      if (distX <= range && distY <= 60) {
        if ((e.state === 'windup' && e.stateTimer <= win) || (e.state === 'attack' && !e.hasHitThisSwing)) {
          return e;
        }
      }
    }
    for (const pr of game.projectiles) {
      if (pr.owner !== 'enemy') continue;
      if (pr.kind === 'arrow' && Math.hypot(p.x - pr.x, (p.y - 24) - pr.y) <= 56) {
        return { x: pr.x, y: pr.y, isProjectile: true };
      }
      if (pr.kind === 'bladeRain' && !pr.exploded && pr.timer <= win && Math.abs(p.x - pr.x) <= pr.radius + 20) {
        return { x: pr.x, y: pr.y, isProjectile: true };
      }
    }
    return null;
  }

  triggerSetsuna(game, attacker) {
    const p = game.player;
    if (p.setsunaCd > 0) return;

    p.setsunaCd = CONFIG.PLAYER.SETSUNA_CD;
    p.perfectWindowTimer = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 0.45);
    p.uppercutAvailable = true; // 完美闪避同步刷新 W+J 上斩伪二段跳！
    game.setsunaTimer = Math.max(game.setsunaTimer, CONFIG.PLAYER.SETSUNA_DUR);
    game.telemetry.perfectDodges++;
    game.tutorialDone.perfectDodge = true;

    game.audio.playPerfectDodge();
    game.addShake(CONFIG.PLAYER.SHAKE_HEAVY);
    spawnRing(game.fx, p.x, p.y - 18, 72, 0xe0533c, 0.40);
    spawnCalligraphy(game.fx, '刹那', p.x, p.y - 44, '#e0533c', 1.4, 0.78);

    if (attacker && attacker.uid) {
      if (p.bladeId === 'yoruha') {
        attacker.marked = true;
        attacker.markTimer = 6.0;
        spawnRing(game.fx, attacker.x, attacker.y - 28, 42, 0xa67db8, 0.30);
        spawnCalligraphy(game.fx, '夜标', attacker.x, attacker.y - 62, '#d7bde2', 1.0, 0.65);
      } else if (p.bladeId === 'wugou') {
        // 无垢被动【照影】：完美闪避留下一道银白镜影自动反斩周围敌人！
        const mTex = game.assets.getSheetFrame('saku', 'draw_slash', 1);
        if (mTex) spawnAfterimage(game.fx, mTex, p.x, p.y, p.facing, 0xf4f7fb, 0.42, { anchorY: game.assets.getSheetAnchorY('saku') });
        spawnRing(game.fx, p.x, p.y - 20, 62, 0xf4f7fb, 0.32);
        spawnCalligraphy(game.fx, '照影', p.x, p.y - 62, '#f4f7fb', 1.05, 0.65);
        this.hitEnemiesInRadius(game, 86, 56, Math.round(24 * this.getLevelMult(p)), { kind: 'heavy', guardBreak: true, knockback: 120 });
      }
      if (attacker.isBoss && (attacker.iaiActive || attacker.attackType === 'iai' || attacker.attackType === 'thrust')) {
        const bCfg = CONFIG.ENEMIES[attacker.type] || CONFIG.ENEMIES.boss;
        attacker.state = 'stagger';
        attacker.staggerTimer = bCfg.staggerDur || 2.0;
        attacker.iaiActive = false;
        attacker.unblockable = false;
        attacker.vx = 0;
        spawnCalligraphy(game.fx, '破绽！', attacker.x, attacker.y - 98, '#d6b667', 1.35, 1.0);
        game.showToast(`看破${attacker.name}必杀！2 秒破绽——收刀拔刀斩反击！`, 2.4);
      }
    }
  }

  // ================= 伪二段跳 · W + J 上斩突进 =================
  performUppercut(game) {
    const p = game.player;
    if (!p.uppercutAvailable) return false;
    if (p.state === 'hurt' || p.state === 'dead' || p.state === 'dying' || p.state === 'med') return false;

    const b = this.getBlade(p);
    p.sheathed = false;
    p.uppercutAvailable = false; // 每次滞空限 1 次伪二段跳（落地 / 命中敌人 / 完美闪避刷新）
    p.uppercutHitSet = {};
    p.state = 'uppercut';
    p.stateTimer = CONFIG.PHYSICS.UPPERCUT_DUR;
    p.stateMaxTimer = CONFIG.PHYSICS.UPPERCUT_DUR;
    p.onGround = false;
    p.coyoteTimer = 0;
    p.vy = CONFIG.PHYSICS.UPPERCUT_VY;
    p.vx = p.facing * CONFIG.PHYSICS.UPPERCUT_VX;
    p.comboStep = 0;
    p.kiDelay = Math.max(p.kiDelay, 0.45);

    game.audio.playJump();
    game.audio.playSlash(p.bladeId, false);
    this._attackShake(game, CONFIG.PLAYER.SHAKE_LIGHT);

    // 升龙上斩残影与刀光（墨染：上斩化作一条笔直墨线；樱花斩：飞旋花涡上冲）
    const tex = game.assets.getSheetFrame('saku', 'uppercut', 1);
    if (tex) spawnAfterimage(game.fx, tex, p.x, p.y, p.facing, b.colorPrimary, 0.24, { anchorY: game.assets.getSheetAnchorY('saku') });

    if (p.bladeId === 'moran') {
      // 墨染重做：上斩是一条利落的笔直墨线，短暂留存后消散（无二次伤害）
      spawnInkCut(game.fx, {
        x0: p.x + p.facing * 4, y0: p.y + 4,
        x1: p.x + p.facing * 26, y1: p.y - 98,
        delay: 0, dur: 0.82, thick: 3.4, shadowWidth: 9.0
      });
      spawnSparks(game.fx, p.x + p.facing * 12, p.y - 36, 7, 0x0b0c12, 'inkdrop');
    } else if (p.bladeId === 'sakura') {
      spawnVfxSprite(game.fx, 'vfx_sakura_vortex', p.x + p.facing * 8, p.y - 26, {
        facing: p.facing, scale: 0.95, growTo: 1.25, spin: p.facing * 12, dur: 0.34
      });
      spawnVfxSprite(game.fx, 'vfx_sakura_slash', p.x + p.facing * 10, p.y - 30, {
        facing: p.facing, scale: 1.0, rotation: p.facing * -0.95, dur: 0.26
      });
      spawnSakuraPetals(game.fx, p.x, p.y - 16, 10);
    } else {
      spawnSlashArc(game.fx, {
        kind: 'arc',
        x: p.x + p.facing * 8,
        y: p.y - 22,
        angle: p.facing > 0 ? -Math.PI * 0.35 : -Math.PI * 0.65,
        arc: Math.PI * 1.12,
        radius: Math.round(b.lightRange * 0.92),
        colorPrimary: b.colorPrimary,
        colorEdge: b.colorEdge,
        colorGlow: b.colorGlow,
        dur: 0.22
      });
      spawnSparks(game.fx, p.x, p.y - 8, 8, b.colorGlow, 'streak');
      spawnRing(game.fx, p.x, p.y - 6, 28, b.colorPrimary, 0.20);
    }
    return true;
  }

  // 上斩上升轨迹持续判定（带微浮空击飞与空中刷新）
  checkUppercutHit(game) {
    const p = game.player;
    const b = this.getBlade(p);
    const dmg = Math.round(CONFIG.PHYSICS.UPPERCUT_DMG * this.getLevelMult(p));
    const reachX = b.lightRange + 4;
    for (const e of game.enemies) {
      if (e.dead || e.dying || (p.uppercutHitSet && p.uppercutHitSet[e.uid])) continue;
      const dx = (e.x - p.x) * p.facing;
      const dy = (e.y - e.height * 0.5) - (p.y - 20);
      if (dx >= -16 && dx <= reachX + e.halfW && dy >= -48 && dy <= 28) {
        p.uppercutHitSet[e.uid] = true;
        if (!e.isBoss && e.type !== 'dummy' && e.type !== 'monk') {
          e.vy = -185; // 轻量敌人微浮空，打出《Inari》风格空中连段节奏
          e.onGround = false;
        }
        this.damageEnemy(game, e, dmg, { kind: 'light', knockback: 65, triggerSakuraBloom: p.bladeId === 'sakura' });
      }
    }
  }

  // ================= 4 段 18 帧连斩 + 平 A 冷却防狂按 J =================
  performAttack(game) {
    const p = game.player;
    if (p.sheathed) {
      if (this.canAct(p) || p.state === 'dodge') {
        this.performDrawSlash(game);
      }
      return;
    }
    // 平 A 冷却中禁止出刀（彻底杜绝狂按 J 无限普攻）
    if (p.attackCd > 0) return;

    const b = this.getBlade(p);
    // 第 4 段终结技后必须等待平 A 冷却结束，不可原地无限续接第 1 段
    const inCancel = p.state === 'attack' && p.attackStage < 4 && p.stateTimer <= (p.bladeId === 'moran' ? 0.09 : 0.065);
    if (!this.canAct(p) && !inCancel) return;

    const step = p.comboStep % 4; // 0..3 -> 1..4段
    p.attackStage = step + 1;
    p.comboStep = (p.comboStep + 1) % 4;
    p.comboResetTimer = p.bladeId === 'moran' ? 0.85 : 0.65;
    p.state = 'attack';
    p.atk4SecondHitDone = false;

    // 严格对齐 4 段 18 帧（4f / 3f / 3f / 8f）的紧凑节奏时长
    const baseDurs = [0.20, 0.15, 0.17, 0.40];
    const dur = baseDurs[step] / b.lightSpeed;
    p.stateTimer = dur;
    p.stateMaxTimer = dur;
    // 每段设最小节奏防连点冷却；打完第 4 段后附带明显的平 A 收招冷却！
    p.attackCd = step === 3
      ? (dur + (b.comboEndCd ?? CONFIG.PLAYER.COMBO_END_CD))
      : Math.max(CONFIG.PLAYER.LIGHT_STEP_CD, dur * 0.52);
    p.kiDelay = Math.max(p.kiDelay, 0.45);

    const stepVx = [92, 108, 134, 210][step];
    p.vx = p.facing * (p.onGround ? stepVx : stepVx * 0.55);
    if (!p.onGround && p.vy > 0) p.vy = 18; // 空中斩滞空节奏

    const dmg = Math.round((b.lightDmg[step] || b.lightDmg[0]) * this.getLevelMult(p));
    game.audio.playSlash(p.bladeId, step >= 2);

    const arcAngles = [0.06, -0.35, 0.35, -0.18];
    if (p.bladeId === 'moran') {
      // 墨染：Nano Banana 像素丝带墨弧 + 普攻刀痕短暂留于原地消散（纯视觉，无伤害）
      spawnVfxSprite(game.fx, 'vfx_moran_ribbon', p.x + p.facing * 20, p.y - 18, {
        facing: p.facing, scale: step === 3 ? 1.15 : 0.88, rotation: p.facing * arcAngles[step], dur: 0.24
      });
      const cutDefs = [
        [-12, -22, 42, -14],
        [-6, -4, 40, -34],
        [-8, -38, 42, -4],
        [-14, -20, 52, -16]
      ];
      const [dx0, dy0, dx1, dy1] = cutDefs[step];
      spawnInkCut(game.fx, {
        x0: p.x + p.facing * dx0, y0: p.y + dy0,
        x1: p.x + p.facing * dx1, y1: p.y + dy1,
        delay: 0, dur: 0.85, thick: step === 3 ? 3.0 : 2.2, shadowWidth: 6.5
      });
      spawnSparks(game.fx, p.x + p.facing * 16, p.y - 18, 4, 0x0b0c12, 'inkdrop');
    } else if (p.bladeId === 'sakura') {
      // 樱花斩：强调灵活与飞旋——普攻叠加低像素樱月斩与旋转樱花刃涡
      spawnVfxSprite(game.fx, 'vfx_sakura_slash', p.x + p.facing * 22, p.y - 18, {
        facing: p.facing, scale: step === 3 ? 1.12 : 0.88, rotation: p.facing * arcAngles[step], dur: 0.24
      });
      if (step >= 2) {
        spawnVfxSprite(game.fx, 'vfx_sakura_vortex', p.x + p.facing * 24, p.y - 18, {
          facing: p.facing, scale: 0.72, growTo: 1.05, spin: p.facing * 11, dur: 0.30
        });
      }
      spawnSakuraPetals(game.fx, p.x + p.facing * 18, p.y - 18, 6);
    } else {
      spawnSlashArc(game.fx, {
        kind: 'arc',
        x: p.x + p.facing * 12,
        y: p.y - 18,
        angle: (p.facing > 0 ? 0 : Math.PI) + arcAngles[step],
        arc: step === 3 ? Math.PI * 1.15 : (p.bladeId === 'dansui' ? Math.PI * 1.0 : Math.PI * 0.88),
        radius: b.lightRange * (step === 3 ? 0.98 : 0.82),
        colorPrimary: b.colorPrimary,
        colorEdge: b.colorEdge,
        colorGlow: b.colorGlow,
        dur: step === 3 ? 0.22 : 0.17
      });
      if (step === 3) {
        if (p.bladeId === 'cangfeng') {
          spawnVfxSprite(game.fx, 'vfx_cangfeng_slash', p.x + p.facing * 24, p.y - 18, { facing: p.facing, scale: 0.95, dur: 0.26 });
        } else if (p.bladeId === 'dansui') {
          spawnVfxSprite(game.fx, 'vfx_dansui_wave', p.x + p.facing * 24, p.y - 18, { facing: p.facing, scale: 0.95, dur: 0.26 });
        } else if (p.bladeId === 'yoruha') {
          spawnVfxSprite(game.fx, 'vfx_yoruha_burst', p.x + p.facing * 24, p.y - 18, { facing: p.facing, scale: 0.95, dur: 0.26 });
        } else {
          // 第二章五刀终结段采用本刀纯色脉冲与粒子（绝不复用红白藏锋图！）
          spawnRing(game.fx, p.x + p.facing * 22, p.y - 18, 38, b.smearColor ?? b.colorPrimary, 0.24);
          spawnSparks(game.fx, p.x + p.facing * 22, p.y - 18, 9, b.colorGlow, 'streak');
        }
      }
    }

    if (step === 3) {
      // 4 段第 1 击（横闪突进），第 2 击十字返斩将在第 2~3 帧触发！
      const tex = game.assets.getSheetFrame('saku', 'atk4', 1);
      if (tex) spawnAfterimage(game.fx, tex, p.x, p.y, p.facing, b.colorGlow, 0.22, { anchorY: game.assets.getSheetAnchorY('saku') });
      this.hitEnemiesInFront(game, b.lightRange + 8, 38, Math.round(dmg * 0.48), {
        kind: 'light',
        knockback: 45
      });
    } else {
      this.hitEnemiesInFront(game, b.lightRange, 36, dmg, {
        kind: step === 2 ? 'heavy' : 'light',
        knockback: step === 2 ? 135 : (p.bladeId === 'dansui' ? 140 : 82)
      });
    }
  }

  performAtk4SecondHit(game) {
    const p = game.player;
    const b = this.getBlade(p);
    p.atk4SecondHitDone = true;
    const dmg = Math.round((b.lightDmg[3] || 22) * 0.68 * this.getLevelMult(p));
    game.audio.playSlash(p.bladeId, true);
    this._attackShake(game, CONFIG.PLAYER.SHAKE_HEAVY);
    if (p.bladeId === 'moran') {
      // 4 段第二击在原地留下反向交叉无伤害墨痕
      spawnInkCut(game.fx, {
        x0: p.x + p.facing * -8, y0: p.y - 38,
        x1: p.x + p.facing * 48, y1: p.y - 2,
        delay: 0, dur: 0.90, thick: 3.2, shadowWidth: 7.5
      });
      spawnVfxSprite(game.fx, 'vfx_moran_ribbon', p.x + p.facing * 26, p.y - 18, {
        facing: p.facing, scale: 1.2, rotation: p.facing * 0.45, dur: 0.28
      });
    } else if (p.bladeId === 'sakura') {
      spawnVfxSprite(game.fx, 'vfx_sakura_vortex', p.x + p.facing * 22, p.y - 18, {
        facing: p.facing, scale: 1.0, growTo: 1.35, spin: -p.facing * 13, dur: 0.32
      });
      spawnSakuraPetals(game.fx, p.x + p.facing * 20, p.y - 18, 10);
    } else {
      spawnSlashArc(game.fx, {
        kind: 'arc',
        x: p.x + p.facing * 14,
        y: p.y - 18,
        angle: (p.facing > 0 ? 0 : Math.PI) + 0.42,
        arc: Math.PI * 1.25,
        radius: b.lightRange * 1.05,
        colorPrimary: 0xebe5d5,
        colorEdge: b.colorEdge,
        colorGlow: b.colorGlow,
        dur: 0.24
      });
      spawnRing(game.fx, p.x + p.facing * 16, p.y - 18, 36, b.colorGlow, 0.22);
    }
    this.hitEnemiesInFront(game, b.lightRange + 12, 42, dmg, {
      kind: 'heavy',
      knockback: 215,
      triggerSakuraBloom: p.bladeId === 'sakura'
    });
  }

  performDrawSlash(game) {
    const p = game.player;
    const b = this.getBlade(p);
    const stacks = p.fengyi;
    const lv = p.bladeLevels[p.bladeId] || 1;
    p.fengyi = 0;
    p.fengyiProg = 0;
    p.sheathed = false;
    p.state = 'draw';
    p.stateTimer = 0.30;
    p.stateMaxTimer = 0.30;
    p.kiDelay = Math.max(p.kiDelay, 0.8);

    let dmg = (CONFIG.PLAYER.DRAW_BASE_DMG + CONFIG.PLAYER.DRAW_PER_STACK_DMG * stacks) * this.getLevelMult(p);
    if (p.bladeId === 'cangfeng' && stacks >= 3) dmg *= b.fullDrawBonus;
    if (game.flags.keptInscription) dmg *= 1.10;
    dmg = Math.round(dmg);

    const isIai = stacks >= 3;
    game.audio.playDraw(stacks, p.bladeId);
    game.tutorialDone.drawSlash = true;

    if (isIai) {
      game.iaiFreezeTimer = CONFIG.PLAYER.IAI_FREEZE_DUR;
      game.setsunaTimer = Math.max(game.setsunaTimer, CONFIG.PLAYER.IAI_SLOWMO_DUR);
      p.invulnTimer = Math.max(p.invulnTimer, 0.75);
      this._attackShake(game, CONFIG.PLAYER.SHAKE_IAI);
      game.telemetry.iaiCount++;
      game.dialogue.triggerBladeVoice(game, 'iai');
      // 居合撕裂屏幕的剧场一闪斩线 + 巨型书法字（严格跟随当前佩刀色系！）
      spawnSlashArc(game.fx, { kind: 'iaiLine', x: p.x, y: p.y - 20, colorGlow: b.smearColor ?? b.colorGlow, dur: 0.42 });
      const kanjiMap = {
        cangfeng: '斬', dansui: '斷', yoruha: '夜', zhulong: '焚', bailu: '霜',
        chanshiyu: '響', wugou: '鏡', egui: '吞', moran: '墨', sakura: '櫻'
      };
      const kanji = kanjiMap[p.bladeId] || '居合';
      const kCol = b.hexGlow || b.hexPrimary || '#ebe5d5';
      spawnCalligraphy(game.fx, kanji, p.x, p.y - 58, kCol, 1.85, 0.90);
    } else {
      this._attackShake(game, CONFIG.PLAYER.SHAKE_HEAVY);
      if (stacks >= 1) {
        const label = p.bladeId === 'moran' ? (stacks === 2 ? '三墨痕' : '墨痕') : (p.bladeId === 'sakura' ? '落樱' : '拔刀');
        spawnCalligraphy(game.fx, label, p.x, p.y - 48, b.hexGlow, 1.05, 0.50);
      }
    }

    if (p.bladeId === 'cangfeng') {
      // 藏锋：360° 环形墨斩 + Nano Banana 低像素红黑斩击特效 + 开放燕返取消窗口
      p.drawCancelWindow = 0.55;
      const range = b.drawRange + (lv - 1) * 10 + (isIai ? 22 : 0);
      spawnVfxSprite(game.fx, 'vfx_cangfeng_slash', p.x + p.facing * 20, p.y - 20, {
        facing: p.facing, scale: isIai ? 1.55 : 1.15, dur: isIai ? 0.38 : 0.28
      });
      spawnSlashArc(game.fx, {
        x: p.x, y: p.y - 20, angle: 0, arc: Math.PI * 2, radius: range * 0.85,
        colorPrimary: 0x0d0d12, colorEdge: 0xebe5d5, colorGlow: 0xe0533c, dur: isIai ? 0.36 : 0.25
      });
      spawnRing(game.fx, p.x, p.y - 20, range, isIai ? 0xe0533c : 0xebe5d5, 0.32);
      if (isIai) {
        spawnInkSplash(game.fx, p.x, p.y - 20, 1, 20, 0x0d0d12);
        spawnInkSplash(game.fx, p.x, p.y - 20, -1, 18, 0xb83227);
      }
      this.hitEnemiesInRadius(game, range, 70, dmg, {
        kind: isIai ? 'iai' : 'heavy',
        guardBreak: isIai,
        knockback: isIai ? 230 : 140
      });
    } else if (p.bladeId === 'dansui') {
      // 断水：宽扇形水刃 + Nano Banana 浮世绘低像素海浪 + 3层推进浪墙
      const range = b.drawRange + (lv - 1) * 10;
      spawnVfxSprite(game.fx, 'vfx_dansui_wave', p.x + p.facing * 32, p.y - 22, {
        facing: p.facing, scale: isIai ? 1.50 : 1.15, dur: 0.36
      });
      spawnInkSplash(game.fx, p.x + p.facing * 26, p.y - 20, p.facing, 18, 0x9ec9d6);
      this.hitEnemiesInFront(game, range, 68, dmg, {
        kind: isIai ? 'iai' : 'heavy',
        guardBreak: true,
        knockback: 310,
        isHeavyTag: true
      });
      if (isIai) {
        game.projectiles.push({
          owner: 'player',
          kind: 'waveWall',
          x: p.x + p.facing * 28,
          y: p.y - 20,
          vx: p.facing * 240,
          vy: 0,
          dmg: Math.round(dmg * 0.55),
          radius: 34,
          life: 0.72,
          piercing: true,
          clearsArrows: true,
          guardBreak: true,
          knockback: 300,
          hitKind: 'iai'
        });
      }
    } else if (p.bladeId === 'yoruha') {
      // 夜刃：短距瞬移折斩 + Nano Banana 紫烟蛾群像素斩爆；3层留3道紫影同时合斩
      const startX = p.x;
      const tex = game.assets.getSheetFrame('saku', 'draw_slash', 1);
      const stepDist = isIai ? 86 : 56;
      const clampedX = Math.max(24, Math.min(game.stage.width - 24, p.x + p.facing * stepDist));
      const count = isIai ? 3 : 1;
      for (let c = 0; c < count; c++) {
        const frac = count === 1 ? 1 : (c / 2);
        const sx = startX + (clampedX - startX) * frac;
        if (tex) spawnAfterimage(game.fx, tex, sx, p.y, p.facing, 0x7c4a8a, 0.34, { anchorY: game.assets.getSheetAnchorY('saku') });
        spawnVfxSprite(game.fx, 'vfx_yoruha_burst', sx, p.y - 20, {
          facing: p.facing, scale: isIai ? 1.18 : 0.95, rotation: (c - 1) * 0.35, dur: 0.34
        });
        spawnSparks(game.fx, sx, p.y - 20, 5, 0xa67db8, 'moth');
      }
      p.x = clampedX;
      this.hitEnemiesInRadius(game, b.drawRange + 14, 58, dmg, {
        kind: isIai ? 'iai' : 'heavy',
        forceBackstabCrit: true,
        guardBreak: isIai,
        knockback: 120
      });
    } else if (p.bladeId === 'moran') {
      // 11. 墨染重做：严格还原图二！交错直线墨痕依次出现但几乎同时（零屏震）
      p.moranLastStacks = Math.max(1, stacks);
      p.drawCancelWindow = 0.55;
      const tier = stacks >= 3 ? 3 : (stacks === 2 ? 2 : 1);
      const d = p.facing;
      const ox = p.x + d * 42;
      const oy = p.y - 24;

      // 图二构图：密集斜向交错直墨痕 + 贯穿全场的长水平/长对角拖影墨线（每道间隔仅 0.022s 依次疾现！）
      const webPattern = [
        // [dx0, dy0, dx1, dy1, thick, shadowW]
        [-42, -26,  148,  -8, 2.6, 8.5],  // 长主横斜斩（贯穿右方）
        [-38,  10,   62, -16, 2.2, 7.0],  // 中斜上斩
        [-28, -42,   26,  28, 2.4, 7.2],  // 陡斜左下斩
        [-34, -22,  112,  54, 2.5, 8.0],  // 巨长右下方延展斩
        [ 14, -40,   42,  24, 2.2, 6.8],  // 竖斜交错斩
        [-22,  18,   52, -32, 2.8, 10.5], // 厚墨柔影斜斩（图二粗墨影）
        [-46,  -8,  186,  10, 3.0, 12.0], // 横贯全场超长柔影墨线
        [-14, -46,   54,  22, 2.4, 9.0],  // 粗斜交错影
        [ 32, -36,  -20,  26, 2.0, 6.0],  // 反向交叉直痕
        [-18, -14,  128, -32, 2.2, 7.0],  // 上挑延展直墨
      ];
      const cutCount = stacks >= 3 ? 10 : (stacks === 2 ? 6 : 3);
      for (let i = 0; i < cutCount; i++) {
        const [x0, y0, x1, y1, th, sw] = webPattern[i];
        spawnInkCut(game.fx, {
          x0: ox + d * x0, y0: oy + y0,
          x1: ox + d * x1, y1: oy + y1,
          delay: i * 0.024, // 依次出现但几乎同时！
          dur: isIai ? 1.05 : 0.80,
          thick: th,
          shadowWidth: sw,
          playSfx: i % 2 === 0
        });
      }
      // 叠加 Nano Banana 像素交错墨网与对应 1/2/3 阶圆相墨印
      spawnVfxSprite(game.fx, 'vfx_moran_web', ox + d * 12, oy, {
        facing: d, scale: isIai ? 1.45 : 1.05, dur: isIai ? 0.65 : 0.44
      });
      spawnVfxSprite(game.fx, `vfx_moran_emblem${tier}`, ox + d * 18, oy - 4, {
        facing: 1, scale: isIai ? 1.35 : 0.95, dur: isIai ? 0.95 : 0.68
      });
      spawnSparks(game.fx, ox, oy, isIai ? 16 : 8, 0x0b0c12, 'inkdrop');

      this.hitEnemiesInFront(game, b.drawRange + (isIai ? 48 : 14), 68, dmg, {
        kind: isIai ? 'iai' : 'light',
        guardBreak: isIai,
        knockback: 70
      });
    } else if (p.bladeId === 'sakura') {
      // 12. 樱花斩重做：强调灵活飞旋 —— 拔刀斩为 1 / 3 / 5 段连续飞旋位移斩！
      const segCount = stacks >= 3 ? 5 : (stacks === 2 ? 3 : 1);
      const minX = game.bossActive ? game.stage.bossArenaMinX + 14 : 26;
      const maxX = game.bossActive ? game.stage.bossArenaMaxX - 14 : game.stage.width - 26;
      const clampX = (val) => Math.max(minX, Math.min(maxX, val));
      const d = p.facing;
      const gy = CONFIG.GROUND_Y;
      const baseY = Math.min(p.y, gy);

      // 根据 1 / 3 / 5 段构筑灵动飞旋的穿梭轨迹（每段实时飞行并沿途斩击！）
      const waypoints = [];
      if (segCount === 1) {
        waypoints.push({ x: clampX(p.x + d * 108), y: baseY, facing: d });
      } else if (segCount === 3) {
        waypoints.push(
          { x: clampX(p.x + d * 78),  y: Math.max(gy - 78, baseY - 56), facing: d },
          { x: clampX(p.x + d * 145), y: baseY,                          facing: d },
          { x: clampX(p.x + d * 88),  y: Math.max(gy - 42, baseY - 26), facing: -d }
        );
      } else {
        // 5 段“五瓣飞樱”全场交错飞旋穿梭！
        waypoints.push(
          { x: clampX(p.x + d * 86),  y: Math.max(gy - 84, baseY - 62), facing: d },
          { x: clampX(p.x + d * 162), y: Math.max(gy - 22, baseY - 12), facing: d },
          { x: clampX(p.x + d * 42),  y: Math.max(gy - 92, baseY - 70), facing: -d },
          { x: clampX(p.x + d * 138), y: Math.max(gy - 54, baseY - 38), facing: d },
          { x: clampX(p.x + d * 188), y: baseY,                          facing: d }
        );
      }

      // 3 层满樱魄召唤 Nano Banana 低像素淡粉【樱满月】虚影
      if (isIai) {
        spawnVfxSprite(game.fx, 'vfx_sakura_moon', p.x + d * 85, baseY - 76, {
          scale: 1.45, growTo: 1.55, alpha: 0.90, behind: true, dur: 1.55
        });
        game.audio.playSakuraBloom();
      }

      p.state = 'sakuraDash';
      p.sakuraDashQueue = waypoints;
      p.sakuraDashSeg = null;
      p.sakuraDashDmg = Math.max(10, Math.round(dmg / (segCount === 5 ? 2.4 : (segCount === 3 ? 1.65 : 1.0))));
      p.sakuraDashIsIai = isIai;
      p.invulnTimer = Math.max(p.invulnTimer, segCount * 0.11 + 0.16);
      p.onGround = false;
      p.uppercutAvailable = true; // 灵动飞旋拔刀后保留空中上斩衔接！
    } else if (p.bladeId === 'zhulong') {
      // 4. 烛龙：炽焰纵劈 + 1 / 2 / 3 段依次喷发的熔岩火柱（破盾 + 灼烧引爆 +30%）
      const d = p.facing;
      spawnSlashArc(game.fx, {
        x: p.x + d * 24, y: p.y - 22, angle: d > 0 ? 0 : Math.PI,
        arc: Math.PI * 1.25, radius: b.drawRange * 0.85,
        colorPrimary: 0xf28238, colorEdge: 0x4a1d12, colorGlow: 0xffd175, dur: 0.30
      });
      this.hitEnemiesInFront(game, b.drawRange * 0.85, 62, dmg, {
        kind: isIai ? 'iai' : 'heavy', guardBreak: true, knockback: 180
      });
      const pillars = stacks >= 3 ? 3 : (stacks === 2 ? 2 : 1);
      for (let i = 0; i < pillars; i++) {
        const px = Math.max(30, Math.min(game.stage.width - 30, p.x + d * (68 + i * 62)));
        game.projectiles.push({
          owner: 'player', kind: 'lavaPillar', x: px, y: CONFIG.GROUND_Y,
          vx: 0, vy: 0, radius: 26, dmg: Math.round(dmg * 0.58),
          timer: 0.18 + i * 0.12, maxTimer: 0.18 + i * 0.12,
          burstLife: 0.34, life: 0.52 + i * 0.12, exploded: false
        });
      }
    } else if (p.bladeId === 'bailu') {
      // 5. 白鹭：1 / 2 / 3 道穿透寒霜冰羽，命中冻结敌人并无视冻敌护甲！
      const d = p.facing;
      spawnSlashArc(game.fx, {
        x: p.x + d * 18, y: p.y - 20, angle: d > 0 ? 0 : Math.PI,
        arc: Math.PI * 1.15, radius: 74,
        colorPrimary: 0xdaf4ff, colorEdge: 0x244a6e, colorGlow: 0xffffff, dur: 0.28
      });
      const count = stacks >= 3 ? 3 : (stacks === 2 ? 2 : 1);
      const spreads = count === 3 ? [-0.14, 0, 0.14] : (count === 2 ? [-0.08, 0.08] : [0]);
      for (const angOff of spreads) {
        const base = d > 0 ? 0 : Math.PI;
        const ang = base + angOff;
        game.projectiles.push({
          owner: 'player', kind: 'frostFeather',
          x: p.x + d * 20, y: p.y - 20,
          vx: Math.cos(ang) * 350, vy: Math.sin(ang) * 350,
          dmg: Math.round(dmg * (count === 3 ? 0.65 : 0.90)),
          radius: 14, life: 0.85, piercing: true, applyFreeze: isIai ? 3.0 : 2.1,
          knockback: 110, hitKind: isIai ? 'iai' : 'heavy'
        });
      }
      this.hitEnemiesInFront(game, 72, 54, Math.round(dmg * 0.65), { kind: isIai ? 'iai' : 'heavy', guardBreak: isIai, knockback: 110 });
    } else if (p.bladeId === 'chanshiyu') {
      // 6. 蝉时雨：疾风音刃 + 延时 3 / 5 / 7 道清响音裂！
      const d = p.facing;
      spawnSlashArc(game.fx, {
        x: p.x + d * 22, y: p.y - 20, angle: d > 0 ? 0 : Math.PI,
        arc: Math.PI * 1.3, radius: 78,
        colorPrimary: 0xd8f0b8, colorEdge: 0x264230, colorGlow: 0xf4fce8, dur: 0.26
      });
      this.hitEnemiesInFront(game, b.drawRange, 58, Math.round(dmg * 0.55), { kind: 'light', guardBreak: isIai, knockback: 60 });
      const echoCnt = stacks >= 3 ? 7 : (stacks === 2 ? 5 : 3);
      for (let i = 0; i < echoCnt; i++) {
        const ex = Math.max(30, Math.min(game.stage.width - 30, p.x + d * (44 + (i % 4) * 34)));
        const ey = p.y - 24 + ((i % 3) - 1) * 14;
        game.projectiles.push({
          owner: 'player', kind: 'sonicSlash', x: ex, y: ey, vx: 0, vy: 0,
          dmg: Math.max(8, Math.round(dmg * 0.28)), timer: 0.08 + i * 0.065,
          life: 0.26 + i * 0.065, exploded: false
        });
      }
    } else if (p.bladeId === 'wugou') {
      // 7. 无垢：镜面刀幕双倍奉还周围所有敌方弹道！3 层触发前后双映镜斩
      const d = p.facing;
      spawnSlashArc(game.fx, {
        x: p.x, y: p.y - 20, angle: d > 0 ? 0 : Math.PI,
        arc: isIai ? Math.PI * 2 : Math.PI * 1.35, radius: b.drawRange,
        colorPrimary: 0xffffff, colorEdge: 0x45546b, colorGlow: 0xd8e8ff, dur: 0.32
      });
      spawnRing(game.fx, p.x, p.y - 20, b.drawRange, 0xffffff, 0.30);
      for (const pr of game.projectiles) {
        if (pr.owner === 'enemy' && (pr.kind === 'arrow' || pr.kind === 'frostShard') && Math.hypot(pr.x - p.x, pr.y - (p.y - 20)) <= 125) {
          pr.owner = 'player';
          pr.vx = -pr.vx * 1.85;
          pr.vy = -pr.vy * 1.85;
          pr.dmg = Math.round((pr.dmg || 14) * 2.2);
          pr.life = 1.6;
          pr.hitSet = {};
          spawnRing(game.fx, pr.x, pr.y, 26, 0xffffff, 0.22);
          spawnCalligraphy(game.fx, '镜返', pr.x, pr.y - 26, '#f4f7fb', 0.95, 0.50);
        }
      }
      if (isIai) {
        this.hitEnemiesInRadius(game, b.drawRange + 16, 66, dmg, { kind: 'iai', guardBreak: true, knockback: 210 });
      } else {
        this.hitEnemiesInFront(game, b.drawRange, 60, dmg, { kind: 'heavy', guardBreak: true, knockback: 165 });
      }
    } else if (p.bladeId === 'egui') {
      // 8. 饿鬼：大弧噬血斩每命中 1 敌回 6 HP；3 层自损 10 HP 换取 1.45× 双重狂斩！
      const d = p.facing;
      let mult = 1.0;
      if (isIai && p.hp > 1) {
        const selfCost = Math.min(10, p.hp - 1);
        p.hp -= selfCost;
        mult = b.fullDrawBonus || 1.45;
        game.fx.dmgNums.push({ x: p.x, y: p.y - 44, val: `-${selfCost} 血祭`, color: '#ff6b7a', life: 0.65, maxLife: 0.65 });
      }
      spawnSlashArc(game.fx, {
        x: p.x + d * 20, y: p.y - 22, angle: d > 0 ? 0 : Math.PI,
        arc: Math.PI * 1.45, radius: b.drawRange,
        colorPrimary: 0xc92a3e, colorEdge: 0x1a0810, colorGlow: 0xff6b7a, dur: 0.34
      });
      if (isIai) {
        spawnSlashArc(game.fx, {
          x: p.x + d * 26, y: p.y - 22, angle: (d > 0 ? 0 : Math.PI) + 0.3,
          arc: Math.PI * 1.6, radius: b.drawRange + 14,
          colorPrimary: 0xff6b7a, colorEdge: 0x1a0810, colorGlow: 0xc92a3e, dur: 0.38
        });
      }
      const hitDmg = Math.round(dmg * mult);
      this.hitEnemiesInFront(game, b.drawRange + (isIai ? 18 : 0), 66, hitDmg, {
        kind: isIai ? 'iai' : 'heavy', guardBreak: true, knockback: 195, lifesteal: isIai ? 10 : 6
      });
    }
  }

  startHeavySlash(game) {
    const p = game.player;
    if (p.sheathed) {
      game.showToast('收刀态无法重斩：按 J 拔刀斩，或 U 拔刀。', 1.4);
      return;
    }
    if (!this.canAct(p)) return;
    p.state = 'heavyWindup';
    p.stateTimer = CONFIG.PLAYER.HEAVY_WINDUP;
    p.stateMaxTimer = CONFIG.PLAYER.HEAVY_WINDUP;
    p.vx *= 0.3;
    p.kiDelay = Math.max(p.kiDelay, 0.8);
    game.audio.playTelegraph();
    spawnSparks(game.fx, p.x, p.y - 24, 6, 0xd6b667);
  }

  finishHeavySlash(game) {
    const p = game.player;
    const b = this.getBlade(p);
    p.state = 'heavy';
    p.stateTimer = CONFIG.PLAYER.HEAVY_RECOVERY;
    p.stateMaxTimer = CONFIG.PLAYER.HEAVY_RECOVERY;
    p.vx = p.facing * 140;
    game.audio.playSlash(p.bladeId, true);
    this._attackShake(game, CONFIG.PLAYER.SHAKE_HEAVY);

    const dmg = Math.round(CONFIG.PLAYER.HEAVY_DMG * this.getLevelMult(p));
    const slashKind = p.bladeId === 'moran' ? 'inkRibbon' : (p.bladeId === 'sakura' ? 'sakuraArc' : 'arc');
    spawnSlashArc(game.fx, {
      kind: slashKind,
      x: p.x + p.facing * 16, y: p.y - 18, angle: p.facing > 0 ? 0 : Math.PI,
      arc: Math.PI * 1.1, radius: b.heavyRange * 0.88,
      colorPrimary: b.colorPrimary, colorEdge: b.colorEdge, colorGlow: b.smearColor ?? b.colorGlow, dur: 0.24
    });
    if (p.bladeId === 'sakura') spawnSakuraPetals(game.fx, p.x + p.facing * 20, p.y - 18, 10);

    this.hitEnemiesInFront(game, b.heavyRange, 48, dmg, {
      kind: 'heavy',
      guardBreak: true,
      knockback: p.bladeId === 'dansui' ? 240 : 145,
      isHeavyTag: true,
      triggerSakuraBloom: p.bladeId === 'sakura'
    });
  }

  performBladeArt(game) {
    const p = game.player;
    const b = this.getBlade(p);
    if (p.sheathed) {
      game.showToast('收刀态不可直接放刀技：请先按 U 拔刀或 J 拔刀斩。', 1.4);
      return;
    }

    const canCancelDraw = (p.bladeId === 'cangfeng' || p.bladeId === 'moran') && (p.drawCancelWindow > 0 || p.state === 'attack');
    if (!this.canAct(p) && !canCancelDraw) return;

    if (p.artCd[p.bladeId] > 0) {
      game.showToast(`${b.artName} 冷却中（${p.artCd[p.bladeId].toFixed(1)}s）`, 1.0);
      return;
    }
    if (p.ki < b.artCost) {
      game.showToast(`气力不足（需 ${b.artCost} 气）`, 1.1);
      return;
    }

    p.ki -= b.artCost;
    p.kiDelay = CONFIG.PLAYER.KI_REGEN_DELAY;
    p.artCd[p.bladeId] = b.artCd;
    p.drawCancelWindow = 0;

    const lv = p.bladeLevels[p.bladeId] || 1;
    const mult = this.getLevelMult(p);

    if (p.bladeId === 'cangfeng') {
      p.state = 'art';
      p.stateTimer = 0.30;
      p.vx = p.facing * 165;
      game.audio.playSlash('cangfeng', true);
      spawnCalligraphy(game.fx, '燕返', p.x, p.y - 58, '#ebe5d5', 1.1, 0.58);

      spawnSlashArc(game.fx, {
        x: p.x + p.facing * 20, y: p.y - 26, angle: (p.facing > 0 ? 0 : Math.PI) - 0.38,
        arc: Math.PI * 0.95, radius: 56 + lv * 4, colorPrimary: 0x0d0d12, colorEdge: 0xebe5d5, colorGlow: 0xe0533c, dur: 0.22
      });
      spawnSlashArc(game.fx, {
        x: p.x + p.facing * 26, y: p.y - 26, angle: (p.facing > 0 ? 0 : Math.PI) + 0.38,
        arc: Math.PI * 0.95, radius: 60 + lv * 4, colorPrimary: 0xebe5d5, colorEdge: 0x0d0d12, colorGlow: 0xb83227, dur: 0.28
      });

      this.hitEnemiesInFront(game, 70 + lv * 5, 58, Math.round(16 * mult), { kind: 'light', knockback: 60 });
      this.hitEnemiesInFront(game, 74 + lv * 5, 58, Math.round(22 * mult), { kind: 'heavy', knockback: 185 });

      if (lv >= 3) {
        game.projectiles.push({
          owner: 'player', kind: 'inkWave',
          x: p.x + p.facing * 24, y: p.y - 26, vx: p.facing * 300, vy: 0,
          dmg: Math.round(18 * mult), radius: 20, life: 0.48, piercing: true
        });
      }
    } else if (p.bladeId === 'dansui') {
      p.state = 'counter';
      p.stateTimer = b.counterDur;
      p.vx = 0;
      p.counterActive = true;
      p.counterTriggered = false;
      game.audio.playSheathe();
      spawnRing(game.fx, p.x, p.y - 26, 44, 0x9ec9d6, 0.35);
      spawnCalligraphy(game.fx, '逆浪', p.x, p.y - 58, '#9ec9d6', 1.1, 0.58);
    } else if (p.bladeId === 'yoruha') {
      p.state = 'art';
      p.stateTimer = b.dashInvuln;
      p.invulnTimer = Math.max(p.invulnTimer, b.dashInvuln);
      p.vy = 0;
      game.audio.playDraw(1, 'yoruha');
      spawnCalligraphy(game.fx, '无月', p.x, p.y - 58, '#d7bde2', 1.15, 0.58);

      const tex = game.assets.getSheetFrame('saku', 'roll', 2);
      const dashLen = 132 + (lv - 1) * 20;
      const steps = 6;
      const hitMap = {};
      let refreshed = false;

      for (let i = 0; i < steps; i++) {
        if (tex) spawnAfterimage(game.fx, tex, p.x, p.y, p.facing, 0x7c4a8a, 0.30, { anchorY: game.assets.getSheetAnchorY('saku') });
        spawnSparks(game.fx, p.x, p.y - 18, 2, 0xa67db8, 'moth');
        let nx = p.x + p.facing * (dashLen / steps);
        const minX = game.bossActive ? game.stage.bossArenaMinX + 12 : 24;
        const maxX = game.bossActive ? game.stage.bossArenaMaxX - 12 : game.stage.width - 24;
        p.x = Math.max(minX, Math.min(maxX, nx));
        for (const en of game.enemies) {
          if (en.dead || en.dying || hitMap[en.uid]) continue;
          if (Math.abs(en.x - p.x) <= en.halfW + 24 && Math.abs(en.y - p.y) <= 52) {
            hitMap[en.uid] = true;
            if (en.marked) refreshed = true;
            this.damageEnemy(game, en, Math.round(b.dashDmg * mult), {
              kind: 'heavy', knockback: 60, fromX: p.x
            });
          }
        }
      }
      if (refreshed) {
        p.artCd.yoruha = 0;
        spawnCalligraphy(game.fx, '影返', p.x, p.y - 62, '#d6b667', 1.0, 0.60);
        game.showToast('命中夜标，【无月】冷却立即刷新！', 1.5);
      }
    } else if (p.bladeId === 'moran') {
      // 11. 墨染刀技【游墨丝带】：三道蜿蜒推进的丝带墨绫，多段轻盈穿斩、零屏震！
      p.state = 'art';
      p.stateTimer = 0.24;
      p.stateMaxTimer = 0.24;
      p.vx = p.facing * 115;
      game.audio.playSlash('moran', true);
      spawnCalligraphy(game.fx, '游墨', p.x, p.y - 48, '#f2ece0', 1.1, 0.56);
      spawnSlashArc(game.fx, {
        kind: 'inkRibbon', x: p.x + p.facing * 14, y: p.y - 18,
        angle: p.facing > 0 ? 0 : Math.PI, arc: Math.PI * 1.15, radius: 52,
        colorPrimary: 0xf2ece0, colorEdge: 0x0b0c12, colorGlow: 0xf2ece0, dur: 0.24
      });
      for (let i = -1; i <= 1; i++) {
        game.projectiles.push({
          owner: 'player',
          kind: 'inkRibbon',
          x: p.x + p.facing * 18,
          y: p.y - 18 + i * 11,
          vx: p.facing * (270 + Math.abs(i) * 18),
          vy: i * 12,
          dmg: Math.round(14 * mult),
          radius: 15,
          ribbonLen: 52 + lv * 6,
          phase: i * 2.1,
          life: 0.62,
          piercing: true,
          clearsArrows: true,
          knockback: 55,
          hitKind: 'light'
        });
      }
    } else if (p.bladeId === 'sakura') {
      // 12. 樱花斩刀技【花吹雪 · 穿月】：0.25s 无敌优雅穿斩，留 3 朵悬空樱花刃涡延时绽放！
      p.state = 'art';
      p.stateTimer = 0.25;
      p.stateMaxTimer = 0.25;
      p.invulnTimer = Math.max(p.invulnTimer, 0.25);
      p.vy = 0;
      game.audio.playSlash('sakura', true);
      spawnCalligraphy(game.fx, '花吹雪', p.x, p.y - 48, '#ffd7e6', 1.15, 0.60);

      const tex = game.assets.getSheetFrame('saku', 'draw_slash', 1);
      const dashLen = 116 + (lv - 1) * 18;
      const minX = game.bossActive ? game.stage.bossArenaMinX + 12 : 24;
      const maxX = game.bossActive ? game.stage.bossArenaMaxX - 12 : game.stage.width - 24;
      const startX = p.x;
      const endX = Math.max(minX, Math.min(maxX, p.x + p.facing * dashLen));
      const hitMap = {};

      for (let i = 0; i < 3; i++) {
        const frac = (i + 0.5) / 3;
        const bx = startX + (endX - startX) * frac;
        const by = p.y - 18 - (i === 1 ? 10 : 0);
        if (tex) spawnAfterimage(game.fx, tex, bx, p.y, p.facing, 0xf7b8cc, 0.30, { anchorY: game.assets.getSheetAnchorY('saku') });
        spawnSakuraPetals(game.fx, bx, by, 6);
        game.projectiles.push({
          owner: 'player',
          kind: 'sakuraVortex',
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          dmg: Math.round(16 * mult),
          radius: 24 + lv * 3,
          timer: 0.36 + i * 0.12,
          life: 0.44 + i * 0.12,
          exploded: false,
          phase: i * 1.6
        });
      }
      // 路径瞬斩命中
      for (const en of game.enemies) {
        if (en.dead || en.dying || hitMap[en.uid]) continue;
        const lo = Math.min(startX, endX) - 18;
        const hi = Math.max(startX, endX) + 18;
        if (en.x >= lo && en.x <= hi && Math.abs(en.y - p.y) <= 44) {
          hitMap[en.uid] = true;
          this.damageEnemy(game, en, Math.round(12 * mult), { kind: 'light', knockback: 45, fromX: startX });
        }
      }
      p.x = endX;
    } else if (p.bladeId === 'zhulong') {
      // 4. 烛龙刀技【焚昼】：引燃滞留 3.5s 的熔炉火环，持续灼烧并融破铁盾！
      p.state = 'art';
      p.stateTimer = 0.26;
      p.stateMaxTimer = 0.26;
      game.audio.playDraw(2, 'zhulong');
      spawnCalligraphy(game.fx, '焚昼', p.x, p.y - 54, '#ffd175', 1.2, 0.62);
      spawnRing(game.fx, p.x, p.y - 18, 76, 0xf28238, 0.34);
      game.projectiles.push({
        owner: 'player', kind: 'fireRing', x: p.x, y: CONFIG.GROUND_Y,
        vx: 0, vy: 0, radius: 68 + lv * 8, dmg: Math.round(12 * mult),
        tickTimer: 0.05, life: 3.5, maxLife: 3.5
      });
    } else if (p.bladeId === 'bailu') {
      // 5. 白鹭刀技【雪落无声】：无敌轻盈后撤并留寒霜冰镜，遇敌或 1.1s 后绽放冰爆！
      p.state = 'art';
      p.stateTimer = 0.26;
      p.stateMaxTimer = 0.26;
      p.invulnTimer = Math.max(p.invulnTimer, 0.30);
      const mirrorX = p.x;
      const mirrorY = p.y - 22;
      p.vx = -p.facing * 235;
      game.audio.playDraw(1, 'bailu');
      spawnCalligraphy(game.fx, '雪落无声', mirrorX, mirrorY - 34, '#c2ecff', 1.1, 0.60);
      game.projectiles.push({
        owner: 'player', kind: 'frostMirror', x: mirrorX, y: mirrorY,
        vx: 0, vy: 0, dmg: Math.round(28 * mult), timer: 1.1, life: 1.2
      });
    } else if (p.bladeId === 'chanshiyu') {
      // 6. 蝉时雨刀技【骤雨】：全场扩散清响声波环，震碎弹道并打断敌人前摇！
      p.state = 'art';
      p.stateTimer = 0.22;
      p.stateMaxTimer = 0.22;
      game.audio.playWindChime();
      spawnCalligraphy(game.fx, '骤雨', p.x, p.y - 54, '#c6e89e', 1.2, 0.60);
      game.projectiles.push({
        owner: 'player', kind: 'sonicPulse', x: p.x, y: p.y - 20,
        vx: 0, vy: 0, curRadius: 24, maxRadius: 220 + lv * 22,
        dmg: Math.round(18 * mult), life: 0.42, maxLife: 0.42
      });
    } else if (p.bladeId === 'wugou') {
      // 7. 无垢刀技【明镜】：0.50s 绝对镜反架式（连不可挡突刺都能映照弹碎并令 Boss 失衡 2.2s！）
      p.state = 'counter';
      p.stateTimer = b.counterDur || 0.50;
      p.stateMaxTimer = p.stateTimer;
      p.vx = 0;
      p.mirrorCounterActive = true;
      p.mirrorCounterTriggered = false;
      game.audio.playWindChime();
      spawnRing(game.fx, p.x, p.y - 22, 46, 0xffffff, 0.34);
      spawnCalligraphy(game.fx, '明镜', p.x, p.y - 54, '#f4f7fb', 1.15, 0.58);
    } else if (p.bladeId === 'egui') {
      // 8. 饿鬼刀技【吞铭】：凶狠前突噬血斩，斩杀敌人瞬回 +25 HP 并得 2 层饥念！
      p.state = 'art';
      p.stateTimer = 0.28;
      p.stateMaxTimer = 0.28;
      p.invulnTimer = Math.max(p.invulnTimer, 0.22);
      p.vx = p.facing * 260;
      game.audio.playSlash('egui', true);
      spawnCalligraphy(game.fx, '吞铭', p.x, p.y - 54, '#ff6b7a', 1.2, 0.60);
      spawnSlashArc(game.fx, {
        x: p.x + p.facing * 24, y: p.y - 20, angle: p.facing > 0 ? 0 : Math.PI,
        arc: Math.PI * 1.25, radius: 68, colorPrimary: 0xc92a3e, colorEdge: 0x1a0810, colorGlow: 0xff6b7a, dur: 0.26
      });
      this.hitEnemiesInFront(game, 86, 56, Math.round(34 * mult), {
        kind: 'heavy', guardBreak: true, knockback: 140, lifesteal: 8, isEguiExecute: true
      });
    }
  }

  // 无垢刀技【明镜】触发绝对弹反（连不可挡也能反弹并令 Boss 失衡 2.2s！）
  triggerMirrorReflect(game, attacker) {
    const p = game.player;
    const b = CONFIG.BLADES.wugou;
    const mult = b.levelMult[p.bladeLevels.wugou || 1] || 1.0;

    p.mirrorCounterActive = false;
    p.mirrorCounterTriggered = true;
    p.state = 'attack';
    p.stateTimer = 0.22;
    p.invulnTimer = Math.max(p.invulnTimer, 0.50);
    p.ki = Math.min(p.maxKi, p.ki + 10);
    if (attacker) p.facing = attacker.x >= p.x ? 1 : -1;

    game.audio.playWindChime();
    game.audio.playDraw(2, 'wugou');
    game.hitstopTimer = Math.max(game.hitstopTimer, CONFIG.PLAYER.HITSTOP_IAI);
    game.addShake(CONFIG.PLAYER.SHAKE_IAI);
    spawnRing(game.fx, p.x, p.y - 22, 84, 0xffffff, 0.34);
    spawnCalligraphy(game.fx, '明镜破锋', p.x, p.y - 60, '#f4f7fb', 1.3, 0.78);

    const dmg = Math.round((b.counterDmg || 55) * mult);
    if (attacker && attacker.uid && !attacker.dead) {
      if (attacker.isBoss) {
        attacker.state = 'stagger';
        attacker.staggerTimer = 2.2;
        attacker.iaiActive = false;
        attacker.unblockable = false;
        attacker.vx = 0;
        spawnCalligraphy(game.fx, '镜破失衡！', attacker.x, attacker.y - 94, '#d8e8ff', 1.25, 0.90);
      }
      this.damageEnemy(game, attacker, dmg, { kind: 'iai', guardBreak: true, knockback: 260, fromX: p.x });
    } else {
      this.hitEnemiesInRadius(game, 96, 62, dmg, { kind: 'iai', guardBreak: true, knockback: 240 });
    }
  }

  // 樱花斩被动【双樱铭】盛放追击
  triggerSakuraBloom(game, e) {
    const p = game.player;
    e.sakuraMarks = 0;
    const bloomDmg = Math.round(18 * this.getLevelMult(p));
    p.ki = Math.min(p.maxKi, p.ki + 8);
    game.audio.playSakuraBloom();
    spawnRing(game.fx, e.x, e.y - e.height * 0.5, 42, 0xf7b8cc, 0.30);
    spawnSakuraPetals(game.fx, e.x, e.y - e.height * 0.5, 14);
    spawnCalligraphy(game.fx, '双樱绽', e.x, e.y - e.height - 14, '#ffd7e6', 0.95, 0.56);
    e.hp -= bloomDmg;
    game.fx.dmgNums.push({
      x: e.x + 10,
      y: e.y - e.height - 14,
      val: `-${bloomDmg} 樱`,
      color: '#ffd7e6',
      life: 0.62,
      maxLife: 0.62
    });
    game.telemetry.bladeDamage.sakura = (game.telemetry.bladeDamage.sakura || 0) + bloomDmg;
  }

  triggerReverseWave(game, attacker) {
    const p = game.player;
    const b = CONFIG.BLADES.dansui;
    const lv = p.bladeLevels.dansui || 1;
    const mult = b.levelMult[lv] || 1.0;

    p.counterActive = false;
    p.counterTriggered = true;
    p.state = 'attack';
    p.stateTimer = 0.22;
    p.invulnTimer = Math.max(p.invulnTimer, 0.45);
    if (attacker) p.facing = attacker.x >= p.x ? 1 : -1;

    game.audio.playDraw(2, 'dansui');
    game.hitstopTimer = Math.max(game.hitstopTimer, CONFIG.PLAYER.HITSTOP_HEAVY);
    game.addShake(CONFIG.PLAYER.SHAKE_IAI);
    spawnRing(game.fx, p.x, p.y - 26, 68, 0x9ec9d6, 0.32);
    spawnCalligraphy(game.fx, '逆浪反击', p.x, p.y - 62, '#9ec9d6', 1.2, 0.72);

    if (lv >= 3 && p.fengyi < CONFIG.PLAYER.FENGYI_MAX) p.fengyi++;

    game.projectiles.push({
      owner: 'player',
      kind: 'waterWave',
      x: p.x + p.facing * 24,
      y: p.y - 26,
      vx: p.facing * 340,
      vy: 0,
      dmg: Math.round(b.counterDmg * mult),
      radius: 28 + lv * 3,
      life: 0.75,
      piercing: true,
      clearsArrows: true,
      guardBreak: true,
      knockback: 280,
      hitKind: 'iai'
    });
  }

  hitEnemiesInFront(game, reachX, reachY, dmg, opts) {
    const p = game.player;
    for (const e of game.enemies) {
      if (e.dead || e.dying) continue;
      const dx = (e.x - p.x) * p.facing;
      const dy = Math.abs((e.y - e.height * 0.5) - (p.y - 17));
      if (dx >= -14 && dx <= reachX + e.halfW && dy <= reachY + e.height * 0.35) {
        this.damageEnemy(game, e, dmg, opts);
      }
    }
  }

  hitEnemiesInRadius(game, radiusX, radiusY, dmg, opts) {
    const p = game.player;
    for (const e of game.enemies) {
      if (e.dead || e.dying) continue;
      const dx = Math.abs(e.x - p.x);
      const dy = Math.abs((e.y - e.height * 0.5) - (p.y - 17));
      if (dx <= radiusX + e.halfW && dy <= radiusY + e.height * 0.4) {
        this.damageEnemy(game, e, dmg, opts);
      }
    }
  }

  damageEnemy(game, e, rawDmg, opts = {}) {
    const p = game.player;
    const b = this.getBlade(p);

    if (e.type === 'dummy') {
      e.flashTimer = CONFIG.PLAYER.FLASH_DUR;
      e.shakeTimer = 0.22;
      game.audio.playHit(opts.kind || 'light');
      spawnSparks(game.fx, e.x, e.y - 28, 10, 0xa86d48);
      game.addShake(opts.kind === 'iai' ? CONFIG.PLAYER.SHAKE_IAI : CONFIG.PLAYER.SHAKE_LIGHT);
      if (opts.kind === 'iai') {
        game.showToast('居合命中草人！继续向右演练【L 完美闪避】应对灰烬斥候。', 2.4);
      }
      return;
    }

    // 铁伞僧 / 炉守重甲 正面铁盾格挡
    const isShieldElite = e.type === 'monk' || e.type === 'furnaceWarden';
    if (isShieldElite && e.state !== 'guardBroken' && !opts.guardBreak) {
      const fromX = opts.fromX !== undefined ? opts.fromX : p.x;
      const hitFromFront = (fromX - e.x) * e.facing > -4;
      if (hitFromFront) {
        game.audio.playHit('block');
        spawnSparks(game.fx, e.x + e.facing * 20, e.y - 30, 12, 0xd6b667);
        spawnCalligraphy(game.fx, e.type === 'furnaceWarden' ? '铁炉格挡' : '铁伞格挡', e.x, e.y - 68, '#d8d4c8', 0.95, 0.60);
        game.showToast('正面轻斩被重盾弹开！按【K 重斩】/【烛龙·焚昼】破防，或跳过头顶背刺！', 2.2);
        return;
      }
    }

    if (isShieldElite && opts.guardBreak && e.state !== 'guardBroken') {
      e.state = 'guardBroken';
      e.guardBrokenTimer = (CONFIG.ENEMIES[e.type]?.guardBreakDur) || 1.8;
      game.audio.playHit('guardBreak');
      spawnRing(game.fx, e.x, e.y - 32, 54, 0xd6b667, 0.30);
      spawnSparks(game.fx, e.x, e.y - 32, 16, 0xd6b667);
      spawnCalligraphy(game.fx, '破防', e.x, e.y - 72, '#d6b667', 1.2, 0.72);
    }

    let dmg = rawDmg;
    let isCrit = false;
    const backstab = this.isBehindEnemy(p, e);

    if (p.bladeId === 'yoruha') {
      if (backstab) {
        dmg = Math.round(dmg * b.backstabMult);
        if (opts.forceBackstabCrit) isCrit = true;
      }
      if (e.marked) {
        isCrit = true;
        e.marked = false;
        e.markTimer = 0;
      }
      if (isCrit) {
        dmg = Math.round(dmg * b.critMult);
        spawnCalligraphy(game.fx, '暴击', e.x, e.y - 60, '#d7bde2', 1.05, 0.55);
        spawnSparks(game.fx, e.x, e.y - 28, 12, 0xebe5d5);
      }
    }

    if (e.isBoss && e.state === 'stagger') {
      dmg = Math.round(dmg * 1.25);
    }

    // 第二章五刀被动伤害修正与资源触发
    if (p.bladeId === 'zhulong') {
      if (e.scorchTimer > 0) dmg = Math.round(dmg * 1.25);
      e.scorchTimer = Math.max(e.scorchTimer || 0, 3.6);
    } else if (p.bladeId === 'bailu' && e.frozenTimer > 0) {
      dmg = Math.round(dmg * 1.35);
    } else if (p.bladeId === 'egui') {
      if (p.hp <= p.maxHp * 0.5) dmg = Math.round(dmg * 1.25);
      const heal = opts.lifesteal || 2;
      if (e.type !== 'dummy' && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + heal);
      }
    } else if (p.bladeId === 'chanshiyu' && e.type !== 'dummy') {
      p.chanshiyuHitCount = (p.chanshiyuHitCount || 0) + 1;
      if (p.chanshiyuHitCount >= 4) {
        p.chanshiyuHitCount = 0;
        p.ki = Math.min(p.maxKi, p.ki + 10);
        spawnRing(game.fx, e.x, e.y - e.height * 0.5, 44, 0xc6e89e, 0.26);
        spawnCalligraphy(game.fx, '余响', e.x, e.y - e.height - 14, '#c6e89e', 0.95, 0.52);
        dmg = Math.round(dmg * 1.25);
      }
    }

    // 断水被动“流水”：同目标连续 3 次重击额外发穿透水刃波
    if (p.bladeId === 'dansui' && opts.isHeavyTag) {
      if (p.heavyTargetId === e.uid) p.heavyStreak++;
      else { p.heavyTargetId = e.uid; p.heavyStreak = 1; }
      if (p.heavyStreak >= 3) {
        p.heavyStreak = 0;
        const dir = e.x >= p.x ? 1 : -1;
        spawnCalligraphy(game.fx, '流水', p.x, p.y - 58, '#9ec9d6', 1.0, 0.55);
        game.projectiles.push({
          owner: 'player', kind: 'waterWave',
          x: p.x + dir * 20, y: p.y - 26, vx: dir * 290, vy: 0,
          dmg: Math.round(22 * this.getLevelMult(p)), radius: 22, life: 0.60,
          piercing: true, clearsArrows: true, knockback: 180
        });
      }
    }

    e.hp -= dmg;
    e.flashTimer = CONFIG.PLAYER.FLASH_DUR;

    const hitKind = isCrit ? 'crit' : (opts.kind || 'light');
    game.audio.playHit(hitKind);
    if (p.bladeId === 'moran') {
      // 墨染：丝带轻盈零屏震，极轻微顿帧不打断行云流水节奏
      game.hitstopTimer = Math.max(game.hitstopTimer, hitKind === 'iai' ? 0.08 : 0.025);
    } else if (hitKind === 'iai') {
      game.hitstopTimer = Math.max(game.hitstopTimer, CONFIG.PLAYER.HITSTOP_IAI);
      game.addShake(CONFIG.PLAYER.SHAKE_IAI);
    } else if (hitKind === 'heavy' || hitKind === 'crit') {
      game.hitstopTimer = Math.max(game.hitstopTimer, CONFIG.PLAYER.HITSTOP_HEAVY);
      game.addShake(CONFIG.PLAYER.SHAKE_HEAVY);
    } else {
      game.hitstopTimer = Math.max(game.hitstopTimer, CONFIG.PLAYER.HITSTOP_LIGHT);
      game.addShake(CONFIG.PLAYER.SHAKE_LIGHT);
    }

    // 樱花斩被动【双樱铭】：叠加至 2 枚或被拔刀/上斩/重斩触发即盛放追击！
    if (p.bladeId === 'sakura' && e.type !== 'dummy' && e.hp > 0) {
      e.sakuraMarks = Math.min(2, (e.sakuraMarks || 0) + 1);
      if (e.sakuraMarks >= 2 || (opts.triggerSakuraBloom && e.sakuraMarks >= 1)) {
        this.triggerSakuraBloom(game, e);
      }
    }

    const pushDir = e.x >= p.x ? 1 : -1;
    e.vx += pushDir * (opts.knockback || 120) * (e.isBoss ? 0.25 : 1.0);
    if (!e.isBoss && e.state !== 'guardBroken') {
      e.state = 'hurt';
      e.stateTimer = 0.18;
    }

    const sparkCol = b.smearColor ?? b.colorGlow ?? 0xebe5d5;
    const splashCol = b.splashColor ?? b.colorPrimary ?? 0xebe5d5;
    spawnHitStar(game.fx, e.x, e.y - e.height * 0.55, hitKind === 'iai' ? 32 : (hitKind === 'heavy' || isCrit ? 24 : 16), sparkCol);
    if (p.bladeId === 'sakura') {
      spawnSakuraPetals(game.fx, e.x, e.y - e.height * 0.55, hitKind === 'iai' ? 16 : 7);
    } else if (p.bladeId === 'moran') {
      spawnSparks(game.fx, e.x, e.y - e.height * 0.55, 8, 0x0b0c12, 'inkdrop');
    } else {
      // 每把刀严格喷洒对应本刀色系的墨/水/紫烟/冰/火/镜屑，彻底杜绝红白藏锋串色！
      spawnInkSplash(game.fx, e.x, e.y - e.height * 0.55, pushDir, hitKind === 'iai' ? 16 : 9, splashCol, 'streak');
      spawnSparks(game.fx, e.x, e.y - e.height * 0.55, 7, sparkCol, p.bladeId === 'yoruha' ? 'moth' : 'streak');
    }

    game.fx.dmgNums.push({
      x: e.x + (Math.random() - 0.5) * 16,
      y: e.y - e.height - 8,
      val: `-${dmg}${isCrit ? '!' : ''}`,
      color: isCrit ? '#d6b667' : (hitKind === 'iai' ? (b.hexGlow || '#ebe5d5') : '#ebe5d5'),
      life: 0.60,
      maxLife: 0.60
    });

    game.telemetry.bladeDamage[p.bladeId] = (game.telemetry.bladeDamage[p.bladeId] || 0) + dmg;

    if (e.hp <= 0) {
      if (opts.isEguiExecute && e.type !== 'dummy') {
        p.hp = Math.min(p.maxHp, p.hp + 25);
        p.fengyi = Math.min(CONFIG.PLAYER.FENGYI_MAX, p.fengyi + 2);
        spawnCalligraphy(game.fx, '噬铭 +25', p.x, p.y - 60, '#ff6b7a', 1.1, 0.70);
      }
      if (p.bladeId === 'bailu' && e.frozenTimer > 0) {
        p.ki = Math.min(p.maxKi, p.ki + 12);
        spawnCalligraphy(game.fx, '碎冰', e.x, e.y - e.height - 16, '#c2ecff', 1.0, 0.55);
      }
      this.handleEnemyDeath(game, e);
    }
  }

  handleEnemyDeath(game, e) {
    e.hp = 0;
    const p = game.player;
    const b = this.getBlade(p);
    if (p.bladeId === 'moran') {
      // 墨染专属击杀表现：浮现 Nano Banana 低像素三阶【圆相墨痕】击杀图标 + 专属清越落墨击杀音效 + 返还 1 滴墨水！
      const tier = e.isBoss ? 3 : Math.max(1, Math.min(3, p.attackStage === 4 ? 3 : (p.moranLastStacks || 1)));
      spawnVfxSprite(game.fx, `vfx_moran_emblem${tier}`, e.x, e.y - e.height * 0.55, {
        scale: e.isBoss ? 1.45 : 1.05, growTo: e.isBoss ? 1.65 : 1.18, dur: 1.0
      });
      spawnSparks(game.fx, e.x, e.y - e.height * 0.55, 12, 0x0b0c12, 'inkdrop');
      game.audio.playMoranKill(tier);
      if (p.fengyi < CONFIG.PLAYER.FENGYI_MAX) p.fengyi++;
    } else if (p.bladeId === 'sakura') {
      spawnVfxSprite(game.fx, 'vfx_sakura_vortex', e.x, e.y - e.height * 0.55, {
        scale: 0.9, growTo: 1.4, spin: 10, dur: 0.45
      });
      spawnSakuraPetals(game.fx, e.x, e.y - e.height * 0.55, e.isBoss ? 28 : 16);
      game.audio.playSakuraBloom();
    } else {
      const deathCol = b.splashColor ?? b.smearColor ?? 0xebe5d5;
      spawnInkSplash(game.fx, e.x, e.y - e.height * 0.5, 1, 14, deathCol);
      spawnInkSplash(game.fx, e.x, e.y - e.height * 0.5, -1, 12, b.colorEdge ?? 0x0d0d12);
      spawnRing(game.fx, e.x, e.y - e.height * 0.5, e.isBoss ? 88 : 38, b.smearColor ?? deathCol, 0.36);
    }

    if (e.type === 'clone') {
      e.dead = true;
      return;
    }

    game.telemetry.kills++;
    game.telemetry.bladeKills[game.player.bladeId] = (game.telemetry.bladeKills[game.player.bladeId] || 0) + 1;

    if (e.isBoss) {
      e.dead = true;
      game.bossActive = false;
      game.enemies = [];
      game.projectiles = [];
      game.audio.playBossPhase();
      if (e.type === 'bossEnkyo') {
        game.flags.bossEnkyoDefeated = true;
        game.addCopper(CONFIG.ENEMIES.bossEnkyo.copperReward);
        game.addSoul(CONFIG.ENEMIES.bossEnkyo.soulReward);
        game.showToast('击败第二章 Boss【百鬼炉魁 · 炎镜】！获得 120 铜钱、2 刀魄。', 3.6);
        game.pendingEnkyoEndingTimer = 1.4;
      } else {
        game.flags.bossDefeated = true;
        game.flags.chapter2Unlocked = true;
        game.addCopper(CONFIG.ENEMIES.boss.copperReward);
        game.addSoul(CONFIG.ENEMIES.boss.soulReward);
        game.showToast('击败灰烬奉行 · 十文字！获得 80 铜钱、2 刀魄。', 3.4);
        game.pendingBossEndingTimer = 1.4;
      }
      return;
    }

    // 普通敌人与重甲精英进入 5 帧死亡倒地演出（0.60s 后淡出）
    e.dying = true;
    e.state = 'death';
    e.dyingTimer = 0.62;
    e.stateMaxTimer = 0.62;
    e.marked = false;

    const cfg = CONFIG.ENEMIES[e.type];
    if (cfg && !e.dropGiven) {
      e.dropGiven = true;
      const coin = cfg.copperMin + Math.floor(Math.random() * (cfg.copperMax - cfg.copperMin + 1));
      game.addCopper(coin);
      if (Math.random() < 0.45) {
        const matKey = e.type === 'archer' ? 'ashCloth' : 'ironScrap';
        game.materials[matKey] = (game.materials[matKey] || 0) + 1;
      }
      if (e.type === 'monk' && e.uid === 'ridge_monk' && !game.flags.gotRustKey) {
        game.flags.gotRustKey = true;
        game.flags.defeatedMonk = true;
        game.addSoul(1);
        game.audio.playBossPhase();
        game.showToast('击破铁伞僧！获得【锈钥】与【刀魄 ×1】——可前往最东端瀑布空刀架！', 4.2);
      } else if (e.type === 'furnaceWarden' && !game.flags.defeatedForgeWarden) {
        game.flags.defeatedForgeWarden = true;
        game.addSoul(1);
        game.audio.playBossPhase();
        game.showToast('击破赤炭炉守重甲！获得【刀魄 ×1】，可跃上高窑石台恭请【烛龙】！', 4.0);
      }
    }

    if (Math.random() < 0.42 || game.telemetry.kills === 1) {
      game.dialogue.triggerBladeVoice(game, 'kill');
    }
  }

  damagePlayer(game, rawDmg, attacker, unblockable) {
    const p = game.player;
    if (p.state === 'dead' || p.state === 'dying') return;

    if (p.perfectWindowTimer > 0 && p.setsunaCd <= 0) {
      this.triggerSetsuna(game, attacker);
      return;
    }
    if (p.mirrorCounterActive) {
      this.triggerMirrorReflect(game, attacker);
      return;
    }
    if (p.counterActive && !unblockable) {
      this.triggerReverseWave(game, attacker);
      return;
    }
    if (p.invulnTimer > 0) return;

    const dmg = p.sheathed ? Math.round(rawDmg * CONFIG.PLAYER.SHEATHE_DMG_TAKEN_MULT) : rawDmg;
    p.hp = Math.max(0, p.hp - dmg);
    p.state = 'hurt';
    p.stateTimer = CONFIG.PLAYER.HURT_STUN;
    p.stateMaxTimer = CONFIG.PLAYER.HURT_STUN;
    p.invulnTimer = CONFIG.PLAYER.HURT_INVULN;
    p.flashTimer = CONFIG.PLAYER.FLASH_DUR;
    p.kiDelay = CONFIG.PLAYER.KI_REGEN_DELAY;
    p.counterActive = false;
    p.mirrorCounterActive = false;
    if (attacker) p.vx = (p.x >= attacker.x ? 1 : -1) * 140;

    game.audio.playHurt();
    game.addShake(CONFIG.PLAYER.SHAKE_HEAVY);
    spawnInkSplash(game.fx, p.x, p.y - 18, p.x >= (attacker?.x || p.x) ? 1 : -1, 12, 0xe0533c);

    game.fx.dmgNums.push({
      x: p.x,
      y: p.y - 40,
      val: `-${dmg}${p.sheathed ? ' (收刀破绽)' : ''}`,
      color: '#e0533c',
      life: 0.72,
      maxLife: 0.72
    });

    if (p.hp <= 0) {
      // 播放完整 5 帧死亡跪倒/倒地演出后，再切入“死”重整界面
      p.state = 'dying';
      p.dyingTimer = 0.68;
      p.stateMaxTimer = 0.68;
      p.vx = (attacker ? (p.x >= attacker.x ? 1 : -1) : -p.facing) * 75;
    }
  }
}
