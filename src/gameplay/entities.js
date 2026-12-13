// ============================================================================
// 《霜见刀谭》横版实体、重力平台物理、敌人与十文字三阶段 Boss AI、粒子特效
// ============================================================================
import { CONFIG } from '../data/config.js';

let nextUid = 1;

export function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    halfW: 9,
    height: 32,
    facing: 1,
    onGround: true,
    coyoteTimer: 0,
    dropThroughTimer: 0,
    hp: CONFIG.PLAYER.MAX_HP,
    maxHp: CONFIG.PLAYER.MAX_HP,
    ki: CONFIG.PLAYER.MAX_KI,
    maxKi: CONFIG.PLAYER.MAX_KI,
    kiDelay: 0,
    sheathed: false,
    fengyi: 0,
    fengyiProg: 0,
    bladeId: 'cangfeng',
    ownedBlades: {
      cangfeng: true, dansui: false, yoruha: false,
      chanshiyu: false, shanlan: false,
      moran: false, sakura: false
    },
    bladeLevels: {
      cangfeng: 1, dansui: 1, yoruha: 1,
      chanshiyu: 1, shanlan: 1,
      moran: 1, sakura: 1
    },
    meds: CONFIG.PLAYER.MED_START,
    state: 'idle',
    stateTimer: 0,
    stateMaxTimer: 0,
    comboStep: 0,
    attackStage: 1,          // 1..4 对应 4 段 18 帧攻击（4+3+3+8）
    atk4SecondHitDone: false,
    comboResetTimer: 0,
    attackCd: 0,             // 平 A 冷却：防止疯狂连按 J 无限普攻
    sakuraDashQueue: [],     // 樱花斩拔刀斩 1 / 3 / 5 段连续飞旋位移队列
    sakuraDashSeg: null,
    sakuraDashDmg: 0,
    sakuraDashIsIai: false,
    moranLastStacks: 1,      // 记录墨染最近消耗的墨水层数，用于匹配 1/2/3 阶圆相击杀图标
    uppercutAvailable: true, // 伪二段跳 W+J 上斩突进可用标记（落地/命中/完美闪避刷新）
    uppercutHitSet: null,
    locoPhase: 'idle',       // idle / run_start / walk / run / skid / run_stop / land
    locoTimer: 0,
    footDustTimer: 0,
    dodgeCd: 0,
    setsunaCd: 0,
    invulnTimer: 0,
    perfectWindowTimer: 0,
    dodgeDir: 1,
    artCd: {
      cangfeng: 0, dansui: 0, yoruha: 0,
      chanshiyu: 0, shanlan: 0,
      moran: 0, sakura: 0
    },
    counterActive: false,
    counterTriggered: false,
    chanshiyuHitCount: 0,
    // 山岚野太刀专属状态：长按 K 耗气蓄力换风力 + 蓄风层数保留
    shanlanCharge: 0,
    shanlanChargeTime: 0,
    shanlanChargeTier: 0,
    shanlanWindStacks: 0,
    shanlanAuraTick: 0,
    drawCancelWindow: 0,
    heavyTargetId: null,
    heavyStreak: 0,
    flashTimer: 0,
    dyingTimer: 0,
    animName: 'idle',
    animTime: 0
  };
}

export function createEnemy(spawn) {
  const uid = spawn.uniqueId || `e_${nextUid++}`;
  if (spawn.type === 'dummy') {
    return {
      uid,
      type: 'dummy',
      name: '演武草人',
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      halfW: 14,
      height: 50,
      facing: -1,
      onGround: true,
      hp: 9999,
      maxHp: 9999,
      state: 'idle',
      flashTimer: 0,
      shakeTimer: 0,
      animTime: 0,
      dead: false
    };
  }

  const cfg = CONFIG.ENEMIES[spawn.type] || CONFIG.ENEMIES.ashigaru;
  const isBoss = !!cfg.isBoss;
  return {
    uid,
    type: spawn.type,
    name: cfg.name,
    isElite: !!cfg.isElite,
    isBoss,
    isTutorial: !!spawn.isTutorial,
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    halfW: isBoss ? 18 : (cfg.isElite ? 13 : 9),
    height: isBoss ? 50 : (cfg.isElite ? 42 : 32),
    facing: -1,
    onGround: true,
    hp: cfg.maxHp,
    maxHp: cfg.maxHp,
    state: 'idle',
    stateTimer: 0,
    stateMaxTimer: 0,
    attackType: 'basic',
    attackAngle: Math.PI,
    hasHitThisSwing: false,
    aiCooldown: 0.45 + Math.random() * 0.45,
    guardBrokenTimer: 0,
    staggerTimer: 0,
    marked: false,
    markTimer: 0,
    sakuraMarks: 0,          // 樱花斩“双樱铭”印记（0..2，满 2 绽放）
    scorchTimer: 0,          // 烛龙灼烧计时
    scorchTick: 0,
    frozenTimer: 0,          // 白鹭寒霜冻结计时（速度降至 20%）
    flashTimer: 0,
    animName: 'idle',
    animTime: Math.random() * 4,
    phase: 1,
    iaiActive: false,
    unblockable: false,
    dying: false,
    dyingTimer: 0,
    dead: false,
    dropGiven: false
  };
}

// 横版重力、单向平台站立与边界限制
export function applySidePhysics(ent, dt, stage, game, allowDrop = false) {
  const prevY = ent.y;

  // 水平位移与边界（Boss 战期间限制在竞技场范围）
  ent.x += ent.vx * dt;
  let minX = 24;
  let maxX = stage.width - 24;
  if (stage.bossArenaMinX && stage.bossArenaMaxX && game.bossActive) {
    minX = stage.bossArenaMinX + 12;
    maxX = stage.bossArenaMaxX - 12;
  }
  if (ent.x < minX) ent.x = minX;
  if (ent.x > maxX) ent.x = maxX;

  // 重力下落（跳跃顶点附近轻度降重，赋予《Inari》式干脆滞空节奏）
  const apexMult = (!ent.onGround && Math.abs(ent.vy) < CONFIG.PHYSICS.APEX_VY_THRESH)
    ? CONFIG.PHYSICS.APEX_GRAVITY_MULT
    : 1.0;
  ent.vy = Math.min(CONFIG.PHYSICS.MAX_FALL_SPEED, ent.vy + CONFIG.PHYSICS.GRAVITY * apexMult * dt);
  ent.y += ent.vy * dt;

  let landed = false;

  // 单向平台检测（仅在下落且脚底穿过平台顶面时站稳）
  if (ent.vy >= 0 && !(allowDrop && ent.dropThroughTimer > 0)) {
    for (const pf of stage.platforms || []) {
      if (ent.x + ent.halfW * 0.6 > pf.x && ent.x - ent.halfW * 0.6 < pf.x + pf.w) {
        if (prevY <= pf.y + 4 && ent.y >= pf.y) {
          ent.y = pf.y;
          ent.vy = 0;
          landed = true;
          break;
        }
      }
    }
  }

  // 主地面碰撞
  if (!landed && ent.y >= CONFIG.GROUND_Y) {
    ent.y = CONFIG.GROUND_Y;
    ent.vy = 0;
    landed = true;
  }

  const wasInAir = !ent.onGround;
  ent.onGround = landed;
  return wasInAir && landed;
}

// ================= 特效生成助手 =================
export function spawnParticle(fx, p) {
  if (fx.particles.length >= CONFIG.MAX_PARTICLES) {
    fx.particles.shift();
  }
  fx.particles.push(p);
}

export function spawnInkSplash(fx, x, y, dir, count, colorOverride, shape = 'streak') {
  for (let i = 0; i < count; i++) {
    const a = (dir >= 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.95;
    const spd = 65 + Math.random() * 165;
    spawnParticle(fx, {
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 48,
      gravity: 230,
      life: 0.24 + Math.random() * 0.30,
      maxLife: 0.54,
      size: Math.random() < 0.4 ? 4.2 : 2.6,
      color: colorOverride ?? (Math.random() < 0.68 ? 0xc23529 : 0x0d0d12),
      shape: i % 3 === 0 ? shape : 'dot',
      drag: 0.90
    });
  }
}

export function spawnSparks(fx, x, y, count, color = 0xd6b667, shape = 'streak') {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 75 + Math.random() * 165;
    spawnParticle(fx, {
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 22,
      gravity: shape === 'moth' ? -15 : 150,
      life: 0.18 + Math.random() * 0.22,
      maxLife: 0.40,
      size: shape === 'moth' ? 4.5 : 3.2,
      color,
      shape,
      drag: 0.87
    });
  }
}

export function spawnHitStar(fx, x, y, size = 18, color = 0xe0533c) {
  spawnParticle(fx, {
    x, y, vx: 0, vy: 0, gravity: 0,
    life: 0.18, maxLife: 0.18, size, color, shape: 'star', drag: 1
  });
}

export function spawnRing(fx, x, y, maxR = 46, color = 0xebe5d5, dur = 0.26) {
  fx.rings.push({ x, y, r: 6, maxR, color, life: dur, maxLife: dur });
}

export function spawnSlashArc(fx, opts) {
  fx.slashArcs.push({
    kind: opts.kind || 'arc',
    x: opts.x,
    y: opts.y,
    angle: opts.angle || 0,
    arc: opts.arc || Math.PI * 0.95,
    radius: opts.radius || 46,
    colorPrimary: opts.colorPrimary ?? 0xebe5d5,
    colorEdge: opts.colorEdge ?? 0x0d0d12,
    colorGlow: opts.colorGlow ?? 0xe0533c,
    life: opts.dur || 0.22,
    maxLife: opts.dur || 0.22
  });
}

export function spawnAfterimage(fx, tex, x, y, facing, tint = 0x7c4a8a, dur = 0.28, opts = {}) {
  fx.afterimages.push({
    tex, x, y, facing, tint, life: dur, maxLife: dur,
    rotation: opts.rotation || 0,
    anchorY: opts.anchorY ?? 0.90625
  });
}

export function spawnCalligraphy(fx, text, x, y, color = '#e0533c', scale = 1, dur = 0.72) {
  fx.calligraphy.push({ text, x, y, color, scale, life: dur, maxLife: dur });
}

export function spawnInkEmblem(fx, x, y, tier = 1, radius = 22, dur = 0.85) {
  fx.emblems.push({ x, y, tier, radius, life: dur, maxLife: dur });
}

export function spawnSakuraMoon(fx, x, y, radius = 78, dur = 1.25) {
  fx.sakuraMoons.push({ x, y, radius, life: dur, maxLife: dur });
}

export function spawnSakuraPetals(fx, x, y, count = 10) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 28 + Math.random() * 92;
    spawnParticle(fx, {
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 16,
      vx: Math.cos(a) * spd - 14,
      vy: Math.sin(a) * spd - 36,
      gravity: 42,
      life: 0.45 + Math.random() * 0.48,
      maxLife: 0.93,
      size: 2.6 + Math.random() * 1.8,
      color: i % 3 === 0 ? 0xffe2ec : 0xf7b8cc,
      shape: 'petal',
      drag: 0.96
    });
  }
}

// 生成像素战斗特效精灵（自动支持单帧 PNG 与 pixelfx-godot 多帧序列动画！）
export function spawnVfxSprite(fx, texKey, x, y, opts = {}) {
  fx.vfxSprites.push({
    texKey,
    x,
    y,
    facing: opts.facing ?? 1,
    scale: opts.scale ?? 1.0,
    growTo: opts.growTo ?? (opts.scale ?? 1.0),
    rotation: opts.rotation ?? 0,
    spin: opts.spin ?? 0,
    alpha: opts.alpha ?? 1.0,
    tint: opts.tint ?? 0xffffff,
    behind: !!opts.behind,
    startFrame: opts.startFrame ?? 0,
    endFrame: opts.endFrame ?? null,
    life: opts.dur ?? 0.34,
    maxLife: opts.dur ?? 0.34
  });
}

// 生成墨染直墨痕（普攻留存无伤害刀痕 / 上斩笔直墨线 / 拔刀斩图二式依次瞬发交错直墨痕）
export function spawnInkCut(fx, opts) {
  fx.inkCuts.push({
    x0: opts.x0,
    y0: opts.y0,
    x1: opts.x1,
    y1: opts.y1,
    delay: opts.delay ?? 0,
    life: opts.dur ?? 0.85,
    maxLife: opts.dur ?? 0.85,
    thick: opts.thick ?? 2.6,
    shadowWidth: opts.shadowWidth ?? 7.5,
    isShadowOnly: !!opts.isShadowOnly,
    playSfx: !!opts.playSfx,
    sfxPlayed: false
  });
}

// ================= 横版敌人 AI =================
export function updateEnemy(e, dt, enemyDt, game) {
  const player = game.player;
  const stage = game.stage;
  e.animTime += enemyDt;
  if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);
  if (e.markTimer > 0) {
    e.markTimer -= dt;
    if (e.markTimer <= 0) e.marked = false;
  }
  if (e.frozenTimer > 0) {
    e.frozenTimer = Math.max(0, e.frozenTimer - dt);
  }
  if (e.scorchTimer > 0 && !e.dead && !e.dying && e.type !== 'dummy') {
    e.scorchTimer -= dt;
    e.scorchTick += dt;
    if (e.scorchTick >= 0.65) {
      e.scorchTick -= 0.65;
      const dot = 4;
      e.hp -= dot;
      spawnSparks(game.fx, e.x, e.y - e.height * 0.55, 3, 0xf28238, 'dot');
      game.fx.dmgNums.push({ x: e.x, y: e.y - e.height - 6, val: `-${dot} 灼`, color: '#ffd175', life: 0.45, maxLife: 0.45 });
      if (e.hp <= 0) {
        game.combat.handleEnemyDeath(game, e);
        return;
      }
    }
  }
  // 白鹭寒霜冻结大幅迟缓敌人动作与移动（Boss 减缓至 50%，常规敌人 22%）
  const freezeScale = e.frozenTimer > 0 ? (e.isBoss ? 0.52 : 0.22) : 1.0;
  const effDt = enemyDt * freezeScale;

  if (e.type === 'dummy') {
    if (e.shakeTimer > 0) e.shakeTimer = Math.max(0, e.shakeTimer - dt);
    return;
  }
  if (e.dead) return;

  // 敌人 5 帧死亡倒地演出阶段
  if (e.dying) {
    applySidePhysics(e, dt, stage, game, false);
    e.vx *= Math.pow(0.02, dt);
    e.dyingTimer -= dt;
    if (e.dyingTimer <= 0) {
      e.dead = true;
    }
    return;
  }

  // 水平速度阻尼与重力（不因攻击/受击悬空）
  applySidePhysics(e, effDt, stage, game, false);
  e.vx *= Math.pow(0.03, effDt);

  if (e.state === 'guardBroken') {
    e.guardBrokenTimer -= effDt;
    if (e.guardBrokenTimer <= 0) { e.state = 'idle'; e.aiCooldown = 0.4; }
    return;
  }
  if (e.state === 'stagger') {
    e.staggerTimer -= effDt;
    if (e.staggerTimer <= 0) { e.state = 'idle'; e.aiCooldown = 0.35; }
    return;
  }
  if (e.state === 'hurt') {
    e.stateTimer -= effDt;
    if (e.stateTimer <= 0) e.state = 'idle';
    return;
  }
  if (e.state === 'phaseShift') {
    e.stateTimer -= dt;
    if (e.stateTimer <= 0) { e.state = 'idle'; e.aiCooldown = 0.45; }
    return;
  }

  if (e.isBoss) {
    if (e.type === 'bossMaster') updateBossMasterAI(e, effDt, game);
    else updateBossAI(e, effDt, game);
    return;
  }

  const cfg = CONFIG.ENEMIES[e.type];
  const dx = player.x - e.x;
  const dy = (player.y - 16) - (e.y - 16);
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const dir = dx >= 0 ? 1 : -1;

  if (e.state === 'windup') {
    e.stateTimer -= effDt;
    if (e.stateTimer <= 0) {
      e.state = 'attack';
      e.stateTimer = cfg.activeDur || 0.18;
      e.stateMaxTimer = e.stateTimer;
      e.hasHitThisSwing = false;
      if (e.type === 'archer') {
        const spd = cfg.arrowSpeed;
        game.projectiles.push({
          owner: 'enemy',
          kind: 'arrow',
          x: e.x + e.facing * 12,
          y: e.y - 18,
          vx: Math.cos(e.attackAngle) * spd,
          vy: Math.sin(e.attackAngle) * spd,
          dmg: cfg.dmg,
          radius: 5,
          life: 2.2
        });
        game.audio.playSlash('yoruha', false);
      } else {
        const isHeavyMob = e.type === 'monk' || e.type === 'bambooGuardian';
        e.vx = e.facing * (isHeavyMob ? 120 : 145);
        game.audio.playSlash(e.type === 'bambooGuardian' ? 'shanlan' : 'cangfeng', isHeavyMob);
        spawnSlashArc(game.fx, {
          x: e.x + e.facing * 14,
          y: e.y - 18,
          angle: e.facing > 0 ? 0 : Math.PI,
          arc: Math.PI * 0.9,
          radius: isHeavyMob ? 38 : 30,
          colorPrimary: e.type === 'bambooGuardian' ? 0x9ce8b2 : 0xd8d4c8,
          colorEdge: e.type === 'bambooGuardian' ? 0x1d472d : 0x6b1d1c,
          colorGlow: e.type === 'bambooGuardian' ? 0xf2fff4 : 0xe0533c,
          dur: 0.16
        });
      }
    }
    return;
  }

  if (e.state === 'attack') {
    e.stateTimer -= effDt;
    if (!e.hasHitThisSwing && e.type !== 'archer') {
      const reach = (cfg.attackRange || 46) + 12;
      const inFront = (player.x - e.x) * e.facing >= -12;
      if (inFront && absX <= reach && absY <= 44) {
        e.hasHitThisSwing = true;
        game.combat.damagePlayer(game, cfg.dmg, e, false);
      }
    }
    if (e.stateTimer <= 0) {
      e.state = 'recover';
      e.stateTimer = cfg.recovery || 0.72;
    }
    return;
  }

  if (e.state === 'recover') {
    e.stateTimer -= effDt;
    if (e.stateTimer <= 0) {
      e.state = 'idle';
      e.aiCooldown = 0.25 + Math.random() * 0.3;
    }
    return;
  }

  if (e.aiCooldown > 0) e.aiCooldown -= effDt;
  if (absX > cfg.detectRange) {
    e.state = 'idle';
    return;
  }

  e.facing = dir;

  if (e.type === 'archer') {
    // 严禁屏幕外冷箭：必须处于当前可视画面内才允许拉弓
    const onScreen = e.x >= game.camX + 18 && e.x <= game.camX + game.renderer.viewW - 18;
    if (absX < cfg.preferredMin) {
      e.state = 'chase';
      e.vx = -dir * cfg.speed;
    } else if (absX > cfg.preferredMax || !onScreen) {
      e.state = 'chase';
      e.vx = dir * cfg.speed * 0.85;
    } else if (e.aiCooldown <= 0 && onScreen) {
      e.state = 'windup';
      e.stateTimer = cfg.windup;
      e.attackAngle = Math.atan2(dy, dx);
      game.audio.playTelegraph();
    } else {
      e.state = 'idle';
    }
  } else {
    if (absX > cfg.attackRange - 4) {
      e.state = 'chase';
      e.vx = dir * cfg.speed;
    } else if (e.aiCooldown <= 0 && absY < 56) {
      e.state = 'windup';
      e.stateTimer = cfg.windup;
      e.attackAngle = dir > 0 ? 0 : Math.PI;
      game.audio.playTelegraph();
    } else {
      e.state = 'idle';
    }
  }
}

// ================= Boss：灰烬奉行 · 十文字（横版 3 阶段） =================
function updateBossAI(b, enemyDt, game) {
  const cfg = CONFIG.ENEMIES.boss;
  const player = game.player;
  const dx = player.x - b.x;
  const absX = Math.abs(dx);
  const absY = Math.abs(player.y - b.y);
  const dir = dx >= 0 ? 1 : -1;

  const ratio = b.hp / b.maxHp;
  if (b.phase === 1 && ratio <= cfg.p2Ratio) {
    triggerBossPhase(b, 2, game);
    return;
  }
  if (b.phase < 3 && ratio <= cfg.p3Ratio) {
    triggerBossPhase(b, 3, game);
    return;
  }

  if (b.state === 'windup') {
    b.stateTimer -= enemyDt;
    if (b.stateTimer <= 0) {
      b.state = 'attack';
      b.hasHitThisSwing = false;
      if (b.attackType === 'iai') {
        b.stateTimer = 0.26;
        b.iaiActive = true;
        b.vx = b.facing * 480;
        game.audio.playDraw(2, 'cangfeng');
        spawnSlashArc(game.fx, {
          x: b.x + b.facing * 24, y: b.y - 36, angle: b.facing > 0 ? 0 : Math.PI,
          arc: Math.PI * 1.15, radius: 68, colorPrimary: 0xebe5d5, colorEdge: 0xb83227, colorGlow: 0xd6b667, dur: 0.25
        });
      } else if (b.attackType === 'cross' || b.attackType === 'doubleCross') {
        b.stateTimer = 0.22;
        b.vx = b.facing * 190;
        game.audio.playSlash('cangfeng', true);
        spawnSlashArc(game.fx, {
          x: b.x + b.facing * 22, y: b.y - 38, angle: b.facing > 0 ? 0 : Math.PI,
          arc: Math.PI * 1.35, radius: 74, colorPrimary: 0xebe5d5, colorEdge: 0x0d0d12, colorGlow: 0xe0533c, dur: 0.24
        });
      } else if (b.attackType === 'thrust') {
        b.stateTimer = 0.26;
        b.unblockable = true;
        b.iaiActive = true;
        b.vx = b.facing * 540;
        game.audio.playDraw(3, 'yoruha');
        spawnRing(game.fx, b.x, b.y - 36, 62, 0xe0533c, 0.26);
      } else if (b.attackType === 'rain') {
        b.stateTimer = 0.30;
        game.audio.playBossPhase();
        // 空中垂直刀雨落地（5 处醒目红柱预警 0.72s）
        for (let i = 0; i < 5; i++) {
          let tx = i === 0 ? player.x : (player.x + (i - 2) * 105 + (Math.random() - 0.5) * 35);
          tx = Math.max(game.stage.bossArenaMinX + 36, Math.min(game.stage.bossArenaMaxX - 36, tx));
          game.projectiles.push({
            owner: 'enemy',
            kind: 'bladeRain',
            x: tx,
            y: CONFIG.GROUND_Y,
            vx: 0,
            vy: 0,
            radius: 26,
            dmg: cfg.rainDmg,
            timer: cfg.rainWindup,
            maxTimer: cfg.rainWindup,
            life: cfg.rainWindup + 0.20,
            exploded: false
          });
        }
      }
    }
    return;
  }

  if (b.state === 'attack') {
    b.stateTimer -= enemyDt;
    if ((b.attackType === 'iai' || b.attackType === 'thrust') && Math.random() < 0.5) {
      const bTex = game.assets.getSheetFrame('boss_tenmonji', 'attack', 0);
      if (bTex) spawnAfterimage(game.fx, bTex, b.x, b.y, b.facing, 0x6b1d1c, 0.20, { anchorY: game.assets.getSheetAnchorY('boss_tenmonji') });
    }
    if (!b.hasHitThisSwing && b.attackType !== 'rain') {
      const reach = (b.attackType === 'iai' || b.attackType === 'thrust') ? 58 : 74;
      if (absX <= reach && absY <= 62) {
        b.hasHitThisSwing = true;
        const dmg = b.attackType === 'thrust' ? cfg.thrustDmg : (b.attackType === 'iai' ? cfg.iaiDmg : cfg.crossDmg);
        game.combat.damagePlayer(game, dmg, b, b.unblockable);
      }
    }
    if (b.stateTimer <= 0) {
      if (b.state === 'stagger') return;
      b.iaiActive = false;
      b.unblockable = false;
      if (b.attackType === 'doubleCross') {
        b.attackType = 'cross';
        b.state = 'windup';
        b.stateTimer = 0.36;
        b.facing = dir;
        game.audio.playTelegraph();
      } else {
        b.state = 'recover';
        b.stateTimer = b.phase === 3 ? 0.50 : 0.70;
      }
    }
    return;
  }

  if (b.state === 'recover') {
    b.stateTimer -= enemyDt;
    if (b.stateTimer <= 0) {
      b.state = 'idle';
      b.aiCooldown = b.phase === 3 ? 0.28 : 0.45;
    }
    return;
  }

  if (b.aiCooldown > 0) b.aiCooldown -= enemyDt;
  b.facing = dir;

  const spd = cfg.speed * (b.phase === 3 ? 1.25 : 1.0);
  if (b.aiCooldown <= 0) {
    const roll = Math.random();
    if (b.phase === 1) {
      if (absX > 115 || roll < 0.52) { b.attackType = 'iai'; b.stateTimer = cfg.iaiWindup; }
      else { b.attackType = 'cross'; b.stateTimer = cfg.crossWindup; }
    } else if (b.phase === 2) {
      if (absX > 125 || roll < 0.42) { b.attackType = 'iai'; b.stateTimer = cfg.iaiWindup; }
      else { b.attackType = 'doubleCross'; b.stateTimer = cfg.crossWindup; }
    } else {
      if (roll < 0.34) { b.attackType = 'rain'; b.stateTimer = 0.48; }
      else if (roll < 0.70) { b.attackType = 'thrust'; b.stateTimer = cfg.thrustWindup; }
      else { b.attackType = 'iai'; b.stateTimer = cfg.iaiWindup * 0.9; }
    }
    b.state = 'windup';
    game.audio.playTelegraph();
  } else if (absX > 76) {
    b.state = 'chase';
    b.vx = dir * spd;
  } else {
    b.state = 'idle';
  }
}

function triggerBossPhase(b, newPhase, game) {
  b.phase = newPhase;
  b.state = 'phaseShift';
  b.stateTimer = 0.85;
  b.iaiActive = false;
  b.unblockable = false;
  b.vx = 0;

  game.audio.playBossPhase();
  game.addShake(CONFIG.PLAYER.SHAKE_IAI);
  spawnRing(game.fx, b.x, b.y - 40, 110, newPhase === 3 ? 0xe0533c : 0xd6b667, 0.46);
  spawnInkSplash(game.fx, b.x, b.y - 36, 1, 24, newPhase === 3 ? 0xe0533c : 0x6d7482);

  if (newPhase === 2) {
    spawnCalligraphy(game.fx, '贰 · 灰影', b.x, b.y - 96, '#d6b667', 1.2, 0.95);
    const c1 = createEnemy({ type: 'clone', x: Math.max(game.stage.bossArenaMinX + 40, b.x - 110), y: CONFIG.GROUND_Y });
    const c2 = createEnemy({ type: 'clone', x: Math.min(game.stage.bossArenaMaxX - 40, b.x + 110), y: CONFIG.GROUND_Y });
    game.enemies.push(c1, c2);
    game.showToast('十文字：“刀铭太重，孤身一人背不动——那就让灰烬来背。”', 3.4);
    game.dialogue.triggerBladeVoice(game, 'bossP2');
  } else if (newPhase === 3) {
    spawnCalligraphy(game.fx, '叁 · 狂蚀', b.x, b.y - 96, '#e0533c', 1.3, 1.0);
    game.showToast('十文字：“若忘却才能止息血雨，我愿做最后一把脏了的刀！”', 3.6);
    game.dialogue.triggerBladeVoice(game, 'bossP3');
  }
}

// ================= 第二章 Boss：青岚师父 · 问风试刃（绿袍白刃武侠宗师 · 3 阶段） =================
function updateBossMasterAI(b, enemyDt, game) {
  const cfg = CONFIG.ENEMIES.bossMaster;
  const player = game.player;
  const dx = player.x - b.x;
  const absX = Math.abs(dx);
  const absY = Math.abs(player.y - b.y);
  const dir = dx >= 0 ? 1 : -1;

  const ratio = b.hp / b.maxHp;
  if (b.phase === 1 && ratio <= cfg.p2Ratio) {
    triggerMasterPhase(b, 2, game);
    return;
  }
  if (b.phase < 3 && ratio <= cfg.p3Ratio) {
    triggerMasterPhase(b, 3, game);
    return;
  }

  if (b.state === 'windup') {
    b.stateTimer -= enemyDt;
    if (b.stateTimer <= 0) {
      b.state = 'attack';
      b.hasHitThisSwing = false;
      if (b.attackType === 'cleave') {
        b.stateTimer = 0.24;
        b.vx = b.facing * 230;
        game.audio.playShanlanWave(0.65);
        spawnVfxSprite(game.fx, 'vfx_shanlan_cleave', b.x + b.facing * 32, b.y - 24, {
          facing: b.facing, scale: 1.05, dur: 0.28
        });
      } else if (b.attackType === 'galeWave') {
        b.stateTimer = 0.24;
        game.audio.playShanlanWave(0.8);
        game.projectiles.push({
          owner: 'enemy', kind: 'galeWave',
          x: b.x + b.facing * 24, y: b.y - 24,
          vx: b.facing * 280, vy: 0,
          dmg: cfg.waveDmg, radius: 22, life: 1.35, facing: b.facing
        });
      } else if (b.attackType === 'cicadaFan') {
        b.stateTimer = 0.24;
        game.audio.playChanshiyuPulse();
        spawnVfxSprite(game.fx, 'vfx_chanshiyu_rain', b.x + b.facing * 24, b.y - 30, {
          facing: b.facing, scale: 0.95, dur: 0.30
        });
        const angles = [-0.22, 0, 0.22];
        for (const off of angles) {
          const base = b.facing > 0 ? 0 : Math.PI;
          const ang = base + off;
          game.projectiles.push({
            owner: 'enemy', kind: 'cicadaNeedle',
            x: b.x + b.facing * 18, y: b.y - 28,
            vx: Math.cos(ang) * 270, vy: Math.sin(ang) * 270,
            dmg: cfg.needleDmg, radius: 7, life: 2.0
          });
        }
      } else if (b.attackType === 'pillars') {
        b.stateTimer = 0.30;
        game.audio.playShanlanVortex();
        for (let i = 0; i < 3; i++) {
          let tx = i === 0 ? player.x : (player.x + (i === 1 ? -115 : 115));
          tx = Math.max(game.stage.bossArenaMinX + 42, Math.min(game.stage.bossArenaMaxX - 42, tx));
          game.projectiles.push({
            owner: 'enemy', kind: 'galePillar', x: tx, y: CONFIG.GROUND_Y,
            vx: 0, vy: 0, radius: 28, dmg: cfg.pillarDmg,
            timer: cfg.pillarWindup, maxTimer: cfg.pillarWindup,
            burstLife: 0.36, life: cfg.pillarWindup + 0.36, exploded: false
          });
        }
      } else if (b.attackType === 'iai') {
        b.stateTimer = 0.26;
        b.iaiActive = true;
        b.vx = b.facing * 500;
        game.audio.playChanshiyuSlash(3);
        spawnVfxSprite(game.fx, 'vfx_chanshiyu_slash', b.x + b.facing * 24, b.y - 24, {
          facing: b.facing, scale: 1.25, dur: 0.28
        });
      } else if (b.attackType === 'thrust') {
        b.stateTimer = 0.26;
        b.unblockable = true;
        b.iaiActive = true;
        b.vx = b.facing * 560;
        game.audio.playShanlanCleave(0.9);
        spawnRing(game.fx, b.x, b.y - 28, 68, 0x7fd99b, 0.28);
      }
    }
    return;
  }

  if (b.state === 'attack') {
    b.stateTimer -= enemyDt;
    if ((b.attackType === 'iai' || b.attackType === 'thrust') && Math.random() < 0.5) {
      const bTex = game.assets.getSheetFrame('boss_master', 'attack', 1);
      if (bTex) spawnAfterimage(game.fx, bTex, b.x, b.y, b.facing, 0x7fd99b, 0.22, { anchorY: game.assets.getSheetAnchorY('boss_master') });
    }
    if (!b.hasHitThisSwing && b.attackType !== 'pillars' && b.attackType !== 'cicadaFan' && b.attackType !== 'galeWave') {
      const reach = (b.attackType === 'iai' || b.attackType === 'thrust') ? 62 : 76;
      if (absX <= reach && absY <= 62) {
        b.hasHitThisSwing = true;
        const dmg = b.attackType === 'thrust' ? cfg.thrustDmg : (b.attackType === 'iai' ? cfg.iaiDmg : cfg.cleaveDmg);
        game.combat.damagePlayer(game, dmg, b, b.unblockable);
      }
    }
    if (b.stateTimer <= 0) {
      if (b.state === 'stagger') return;
      b.iaiActive = false;
      b.unblockable = false;
      b.state = 'recover';
      b.stateTimer = b.phase === 3 ? 0.46 : 0.66;
    }
    return;
  }

  if (b.state === 'recover') {
    b.stateTimer -= enemyDt;
    if (b.stateTimer <= 0) {
      b.state = 'idle';
      b.aiCooldown = b.phase === 3 ? 0.26 : 0.44;
    }
    return;
  }

  if (b.aiCooldown > 0) b.aiCooldown -= enemyDt;
  b.facing = dir;

  const spd = cfg.speed * (b.phase === 3 ? 1.22 : 1.0);
  if (b.aiCooldown <= 0) {
    const roll = Math.random();
    if (b.phase === 1) {
      if (absX > 125 || roll < 0.45) { b.attackType = 'galeWave'; b.stateTimer = cfg.waveWindup; }
      else { b.attackType = 'cleave'; b.stateTimer = cfg.cleaveWindup; }
    } else if (b.phase === 2) {
      if (roll < 0.38) { b.attackType = 'cicadaFan'; b.stateTimer = cfg.needleWindup; }
      else if (roll < 0.72 || absX > 130) { b.attackType = 'iai'; b.stateTimer = cfg.iaiWindup; }
      else { b.attackType = 'cleave'; b.stateTimer = cfg.cleaveWindup; }
    } else {
      if (roll < 0.30) { b.attackType = 'pillars'; b.stateTimer = 0.44; }
      else if (roll < 0.55) { b.attackType = 'cicadaFan'; b.stateTimer = cfg.needleWindup * 0.9; }
      else if (roll < 0.82) { b.attackType = 'thrust'; b.stateTimer = cfg.thrustWindup; }
      else { b.attackType = 'iai'; b.stateTimer = cfg.iaiWindup * 0.9; }
    }
    b.state = 'windup';
    game.audio.playTelegraph();
  } else if (absX > 78) {
    b.state = 'chase';
    b.vx = dir * spd;
  } else {
    b.state = 'idle';
  }
}

function triggerMasterPhase(b, newPhase, game) {
  b.phase = newPhase;
  b.state = 'phaseShift';
  b.stateTimer = 0.85;
  b.iaiActive = false;
  b.unblockable = false;
  b.vx = 0;

  game.audio.playBossPhase();
  game.addShake(CONFIG.PLAYER.SHAKE_IAI);
  spawnRing(game.fx, b.x, b.y - 36, 118, newPhase === 3 ? 0x6cb8e6 : 0xb6f25c, 0.46);
  spawnVfxSprite(game.fx, newPhase === 3 ? 'pfx_shanlan_tornado' : 'pfx_chanshiyu_pulse', b.x, b.y + 2, {
    scale: newPhase === 3 ? 0.85 : 1.15, startFrame: 0, endFrame: 14, dur: 0.65
  });

  if (newPhase === 2) {
    spawnCalligraphy(game.fx, '贰 · 听蝉骤雨', b.x, b.y - 92, '#d8f77c', 1.2, 0.95);
    const c1 = createEnemy({ type: 'clone', x: Math.max(game.stage.bossArenaMinX + 40, b.x - 115), y: CONFIG.GROUND_Y });
    const c2 = createEnemy({ type: 'clone', x: Math.min(game.stage.bossArenaMaxX - 40, b.x + 115), y: CONFIG.GROUND_Y });
    game.enemies.push(c1, c2);
    game.showToast('青岚师父：“不错！且接我二式【听蝉骤雨】——用骤雨震针，或以山岚卷影！”', 3.6);
    game.dialogue.triggerBladeVoice(game, 'bossMasterP2');
  } else if (newPhase === 3) {
    spawnCalligraphy(game.fx, '叁 · 晴岗断风', b.x, b.y - 92, '#7ec4eb', 1.3, 1.0);
    game.showToast('青岚师父：“好徒儿！最后一重【断风真意】，亮出你蓄满的山岚来破我吧！”', 3.8);
    game.dialogue.triggerBladeVoice(game, 'bossMasterP3');
  }
}

// ================= 投射物与粒子更新 =================
export function updateProjectiles(game, dt, enemyDt) {
  const list = game.projectiles;
  const player = game.player;

  for (let i = list.length - 1; i >= 0; i--) {
    const pr = list[i];
    const stepDt = pr.owner === 'enemy' ? enemyDt : dt;
    pr.life -= stepDt;

    if (pr.kind === 'bladeRain') {
      pr.timer -= stepDt;
      if (!pr.exploded && pr.timer <= 0) {
        pr.exploded = true;
        game.audio.playHit('heavy');
        spawnRing(game.fx, pr.x, pr.y - 4, pr.radius + 10, 0xe0533c, 0.25);
        spawnInkSplash(game.fx, pr.x, pr.y - 10, 1, 12, 0xb83227);
        if (Math.abs(player.x - pr.x) <= pr.radius + player.halfW && player.y >= pr.y - 54) {
          game.combat.damagePlayer(game, pr.dmg, { x: pr.x, y: pr.y, isBoss: false, iaiActive: false }, false);
        }
      }
      if (pr.life <= 0) list.splice(i, 1);
      continue;
    }

    // 山岚【蓄风 + I】像素山岚龙卷（强力聚怪牵引 + 多段切割 + 卷碎敌弹道！）
    if (pr.kind === 'windVortex') {
      if (pr.moveTime > 0) {
        pr.moveTime -= stepDt;
        pr.x = Math.max(36, Math.min(game.stage.width - 36, pr.x + pr.vx * stepDt));
      }
      // 持续吸聚范围内所有敌人至龙卷中心！
      const pullR = pr.pullRadius || 165;
      for (const en of game.enemies) {
        if (en.dead || en.dying || en.type === 'dummy') continue;
        const dx = pr.x - en.x;
        const dist = Math.abs(dx);
        if (dist <= pullR) {
          const strength = en.isBoss ? 120 : 340;
          const pull = Math.sign(dx) * Math.min(Math.abs(dx) * 8, strength);
          en.x = Math.max(28, Math.min(game.stage.width - 28, en.x + pull * stepDt));
          if (!en.isBoss && dist < 44 && en.onGround) {
            en.vy = -125;
            en.onGround = false;
          }
        }
      }
      // 卷碎飞行弹道
      for (let j = list.length - 1; j >= 0; j--) {
        if (list[j].owner === 'enemy' && (list[j].kind === 'arrow' || list[j].kind === 'cicadaNeedle' || list[j].kind === 'galeWave')) {
          if (Math.hypot(list[j].x - pr.x, list[j].y - (pr.y - 26)) <= pr.radius + 26) {
            spawnSparks(game.fx, list[j].x, list[j].y, 5, 0x8ccdf2, 'dot');
            list.splice(j, 1);
            if (j < i) i--;
          }
        }
      }
      pr.tickTimer = (pr.tickTimer || 0) - stepDt;
      if (pr.tickTimer <= 0) {
        pr.tickTimer = 0.34;
        spawnSparks(game.fx, pr.x + (Math.random() - 0.5) * 32, pr.y - 24, 4, 0x8ccdf2, 'dot');
        for (const en of game.enemies) {
          if (en.dead || en.dying) continue;
          if (Math.abs(en.x - pr.x) <= pr.radius + en.halfW + 18 && Math.abs(en.y - pr.y) <= 64) {
            game.combat.damageEnemy(game, en, pr.dmg, { kind: 'light', knockback: 18, fromX: pr.x });
          }
        }
      }
      if (pr.life <= 0) list.splice(i, 1);
      continue;
    }

    // 山岚【蓄风 + K】/ 青岚师父 三阶段 裂风柱（破防风柱）
    if (pr.kind === 'galePillar') {
      pr.timer -= stepDt;
      if (!pr.exploded && pr.timer <= 0) {
        pr.exploded = true;
        game.audio.playShanlanCleave(0.75);
        spawnVfxSprite(game.fx, 'pfx_shanlan_tornado', pr.x, pr.y + 4, { scale: 0.72, growTo: 0.86, startFrame: 0, endFrame: 12, dur: 0.48 });
        spawnRing(game.fx, pr.x, pr.y - 6, pr.radius + 16, 0x6cb8e6, 0.30);
        if (pr.owner === 'enemy') {
          if (Math.abs(player.x - pr.x) <= pr.radius + player.halfW && player.y >= pr.y - 98) {
            game.combat.damagePlayer(game, pr.dmg, { x: pr.x, y: pr.y, isBoss: false, iaiActive: false }, false);
          }
        } else {
          for (const en of game.enemies) {
            if (en.dead || en.dying) continue;
            if (Math.abs(en.x - pr.x) <= pr.radius + en.halfW + 16 && en.y >= pr.y - 115) {
              if (!en.isBoss && en.type !== 'dummy') { en.vy = -210; en.onGround = false; }
              game.combat.damageEnemy(game, en, pr.dmg, { kind: 'iai', guardBreak: true, knockback: 165, fromX: pr.x });
            }
          }
        }
      }
      if (pr.life <= 0) list.splice(i, 1);
      continue;
    }

    // 蝉时雨【骤雨】全场声波脉冲：像素声波环 + 清弹道 + 打断所有敌人前摇
    if (pr.kind === 'sonicPulse') {
      const prog = 1 - Math.max(0, pr.life / Math.max(0.01, pr.maxLife));
      pr.curRadius = 24 + (pr.maxRadius - 24) * prog;
      for (let j = list.length - 1; j >= 0; j--) {
        if (list[j].owner === 'enemy' && (list[j].kind === 'arrow' || list[j].kind === 'cicadaNeedle' || list[j].kind === 'galeWave')) {
          if (Math.hypot(list[j].x - pr.x, list[j].y - pr.y) <= pr.curRadius + 18) {
            spawnVfxSprite(game.fx, 'vfx_chanshiyu_echo', list[j].x, list[j].y, { scale: 0.65, dur: 0.24 });
            list.splice(j, 1);
            if (j < i) i--;
          }
        }
      }
      pr.hitSet = pr.hitSet || {};
      for (const en of game.enemies) {
        if (en.dead || en.dying || pr.hitSet[en.uid]) continue;
        if (Math.hypot(en.x - pr.x, (en.y - en.height * 0.5) - pr.y) <= pr.curRadius + en.halfW) {
          pr.hitSet[en.uid] = true;
          if (en.state === 'windup' && !en.isBoss) {
            en.state = 'hurt';
            en.stateTimer = 0.35;
            spawnCalligraphy(game.fx, '断拍', en.x, en.y - 54, '#fff5a8', 0.95, 0.52);
          }
          game.combat.damageEnemy(game, en, pr.dmg, { kind: 'light', knockback: 60, fromX: pr.x });
        }
      }
      if (pr.life <= 0) list.splice(i, 1);
      continue;
    }

    // 蝉时雨延时音斩（使用 Nano Banana 低像素 vfx_chanshiyu_echo + 升阶五声音阶音律！）
    if (pr.kind === 'sonicSlash') {
      pr.timer -= stepDt;
      if (!pr.exploded && pr.timer <= 0) {
        pr.exploded = true;
        game.audio.playChanshiyuEcho(pr.echoIdx || 0);
        spawnVfxSprite(game.fx, 'vfx_chanshiyu_echo', pr.x, pr.y, {
          scale: 0.85, growTo: 1.08, tint: 0xeaff9c, rotation: ((pr.echoIdx || 0) % 3 - 1) * 0.45, dur: 0.26
        });
        for (const en of game.enemies) {
          if (en.dead || en.dying) continue;
          if (Math.hypot(en.x - pr.x, (en.y - en.height * 0.5) - pr.y) <= 46 + en.halfW) {
            game.combat.damageEnemy(game, en, pr.dmg, { kind: 'light', knockback: 25, fromX: pr.x });
          }
        }
      }
      if (pr.life <= 0) list.splice(i, 1);
      continue;
    }

    // 樱花斩【花吹雪 · 穿月】悬空樱花刃涡：0.45s 后盛放斩击并叠满双樱铭
    if (pr.kind === 'sakuraVortex') {
      pr.timer -= stepDt;
      if (!pr.exploded && pr.timer <= 0) {
        pr.exploded = true;
        game.audio.playSakuraBloom();
        spawnRing(game.fx, pr.x, pr.y, pr.radius + 16, 0xf7b8cc, 0.30);
        spawnSakuraPetals(game.fx, pr.x, pr.y, 12);
        for (const en of game.enemies) {
          if (en.dead || en.dying) continue;
          if (Math.hypot(en.x - pr.x, (en.y - en.height * 0.5) - pr.y) <= pr.radius + en.halfW + 18) {
            en.sakuraMarks = Math.min(2, (en.sakuraMarks || 0) + 2);
            game.combat.damageEnemy(game, en, pr.dmg, {
              kind: 'heavy', knockback: 95, fromX: pr.x, triggerSakuraBloom: true
            });
          }
        }
      }
      if (pr.life <= 0) list.splice(i, 1);
      continue;
    }

    pr.x += pr.vx * stepDt;
    pr.y += pr.vy * stepDt;

    if (pr.x < 0 || pr.x > game.stage.width || pr.y > CONFIG.GROUND_Y + 8) {
      spawnSparks(game.fx, pr.x, Math.min(pr.y, CONFIG.GROUND_Y), 4, 0xd8d4c8);
      list.splice(i, 1);
      continue;
    }

    if (pr.owner === 'enemy') {
      if (Math.abs(player.x - pr.x) <= pr.radius + player.halfW && Math.abs((player.y - 24) - pr.y) <= 24) {
        game.combat.damagePlayer(game, pr.dmg, { x: pr.x, y: pr.y, iaiActive: false }, false);
        list.splice(i, 1);
        continue;
      }
    } else {
      pr.hitSet = pr.hitSet || {};
      if (pr.clearsArrows) {
        for (let j = list.length - 1; j >= 0; j--) {
          if (list[j].owner === 'enemy' && list[j].kind === 'arrow') {
            if (Math.hypot(list[j].x - pr.x, list[j].y - pr.y) < pr.radius + 16) {
              spawnSparks(game.fx, list[j].x, list[j].y, 6, 0x9ec9d6);
              list.splice(j, 1);
              if (j < i) i--;
            }
          }
        }
      }
      for (const en of game.enemies) {
        if (en.dead || en.dying || pr.hitSet[en.uid]) continue;
        if (Math.abs(en.x - pr.x) <= pr.radius + en.halfW + 6 && Math.abs((en.y - en.height * 0.5) - pr.y) <= en.height * 0.55 + pr.radius) {
          pr.hitSet[en.uid] = true;
          if (pr.applyFreeze) {
            en.frozenTimer = Math.max(en.frozenTimer || 0, pr.applyFreeze);
          }
          game.combat.damageEnemy(game, en, pr.dmg, {
            kind: pr.hitKind || 'heavy',
            guardBreak: !!pr.guardBreak || (pr.applyFreeze && en.frozenTimer > 0),
            knockback: pr.knockback || 180,
            fromX: pr.x - pr.vx * 0.1
          });
          if (!pr.piercing) {
            list.splice(i, 1);
            break;
          }
        }
      }
    }

    if (pr.life <= 0) list.splice(i, 1);
  }
}

export function updateFx(fx, dt) {
  for (let i = fx.particles.length - 1; i >= 0; i--) {
    const p = fx.particles[i];
    p.life -= dt;
    if (p.gravity) p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.drag) p.vx *= Math.pow(p.drag, dt * 60);
    if (p.y > CONFIG.GROUND_Y) { p.y = CONFIG.GROUND_Y; p.vy *= -0.25; p.vx *= 0.6; }
    if (p.life <= 0) fx.particles.splice(i, 1);
  }
  for (let i = fx.slashArcs.length - 1; i >= 0; i--) {
    fx.slashArcs[i].life -= dt;
    if (fx.slashArcs[i].life <= 0) fx.slashArcs.splice(i, 1);
  }
  for (let i = fx.afterimages.length - 1; i >= 0; i--) {
    fx.afterimages[i].life -= dt;
    if (fx.afterimages[i].life <= 0) fx.afterimages.splice(i, 1);
  }
  for (let i = fx.rings.length - 1; i >= 0; i--) {
    const rg = fx.rings[i];
    rg.life -= dt;
    const prog = 1 - Math.max(0, rg.life / rg.maxLife);
    rg.r = 6 + (rg.maxR - 6) * prog;
    if (rg.life <= 0) fx.rings.splice(i, 1);
  }
  for (let i = fx.calligraphy.length - 1; i >= 0; i--) {
    fx.calligraphy[i].life -= dt;
    fx.calligraphy[i].y -= 12 * dt;
    if (fx.calligraphy[i].life <= 0) fx.calligraphy.splice(i, 1);
  }
  for (let i = fx.dmgNums.length - 1; i >= 0; i--) {
    fx.dmgNums[i].life -= dt;
    fx.dmgNums[i].y -= 24 * dt;
    if (fx.dmgNums[i].life <= 0) fx.dmgNums.splice(i, 1);
  }
  for (let i = fx.emblems.length - 1; i >= 0; i--) {
    fx.emblems[i].life -= dt;
    if (fx.emblems[i].life <= 0) fx.emblems.splice(i, 1);
  }
  for (let i = fx.sakuraMoons.length - 1; i >= 0; i--) {
    fx.sakuraMoons[i].life -= dt;
    if (fx.sakuraMoons[i].life <= 0) fx.sakuraMoons.splice(i, 1);
  }
  for (let i = fx.vfxSprites.length - 1; i >= 0; i--) {
    const vs = fx.vfxSprites[i];
    vs.life -= dt;
    vs.rotation += (vs.spin || 0) * dt;
    if (vs.life <= 0) fx.vfxSprites.splice(i, 1);
  }
  for (let i = fx.inkCuts.length - 1; i >= 0; i--) {
    const ic = fx.inkCuts[i];
    if (ic.delay > 0) {
      ic.delay = Math.max(0, ic.delay - dt);
    } else {
      ic.life -= dt;
      if (ic.life <= 0) fx.inkCuts.splice(i, 1);
    }
  }
}
