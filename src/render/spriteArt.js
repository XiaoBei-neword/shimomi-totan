// ============================================================================
// 《霜见刀谭》高精度 2× HD 绘画级像素角色、Boss 与做旧和风建筑生成器
// 角色/NPC 128×128、铁伞僧 148×152、Boss 十文字 200×200（世界 0.5× 缩放对齐外部高清精灵）
// ============================================================================
import { CONFIG } from '../data/config.js';

const P = CONFIG.PALETTE;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  return { c, ctx };
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function fillPath(ctx, pts, fill, stroke = '#0d0d12', lw = 2.4) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function gradV(ctx, y0, y1, c0, c1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  return g;
}

// 柔边径向光晕纹理（消除硬边圆盘）
export function buildSoftGlowCanvas() {
  const { c, ctx } = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255, 245, 225, 0.95)');
  grad.addColorStop(0.24, 'rgba(240, 195, 130, 0.44)');
  grad.addColorStop(0.58, 'rgba(210, 115, 75, 0.14)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

// 地平线柔雾带纹理
export function buildHorizonMistCanvas() {
  const { c, ctx } = makeCanvas(64, 96);
  const grad = ctx.createLinearGradient(0, 0, 0, 96);
  grad.addColorStop(0.0, 'rgba(13, 15, 22, 0)');
  grad.addColorStop(0.65, 'rgba(16, 20, 30, 0.42)');
  grad.addColorStop(1.0, 'rgba(13, 14, 20, 0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 96);
  return c;
}

// ================= 高精度 2× 绘画级像素人物底座（128×128） =================
function drawSculptedCharacter(ctx, opts) {
  const bob = (opts.bob || 0) * 1.5;
  const lp = opts.legPhase || 0;
  const y0 = bob;

  // 柔脚影
  ctx.fillStyle = 'rgba(10,10,16,0.55)';
  ctx.beginPath();
  ctx.ellipse(64, 122, 24, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 飘带 / 围巾后尾
  if (opts.scarf) {
    const wv = Math.sin(lp * 1.1) * 4;
    fillPath(ctx, [
      [54, 48 + y0], [34, 52 + y0 + wv], [20, 62 + y0 - wv * 0.5],
      [28, 68 + y0 - wv * 0.5], [44, 60 + y0 + wv * 0.4], [58, 56 + y0]
    ], opts.scarf, '#0d0d12', 2.2);
  }

  // 双腿（草鞋 + 绑腿 + 宽袴）
  const stride = opts.running ? Math.sin(lp * 1.05) * 13 : 0;
  const drawLeg = (hipX, footX, shade, front) => {
    // 裤腿袴
    fillPath(ctx, [
      [hipX - 9, 76 + y0], [hipX + 9, 76 + y0],
      [footX + 7, 102 + y0], [footX - 8, 102 + y0]
    ], shade, '#0d0d12', 2.2);
    // 绑腿护胫
    fillPath(ctx, [
      [footX - 5, 100 + y0], [footX + 5, 100 + y0],
      [footX + 4, 116], [footX - 4, 116]
    ], front ? '#343946' : '#232630', '#0d0d12', 2);
    // 草鞋与足袋
    fillPath(ctx, [
      [footX - 5, 115], [footX + 9, 116], [footX + 11, 121], [footX - 6, 121]
    ], '#b89f82', '#0d0d12', 2);
  };
  drawLeg(56, 52 - stride, opts.hakamaDark || '#171922', false);
  drawLeg(68, 72 + stride, opts.hakama || '#232735', true);

  // 下摆长裙 / 阵羽织衣摆
  if (opts.longKimono) {
    fillPath(ctx, [
      [48, 70 + y0], [76, 70 + y0], [82, 114 + y0], [43, 114 + y0]
    ], gradV(ctx, 70, 114, opts.kimono || '#6b1d1c', '#2a1216'), '#0d0d12', 2.4);
    // 衣褶纵线
    ctx.strokeStyle = 'rgba(13,13,18,0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(58, 74 + y0); ctx.lineTo(54, 112 + y0); ctx.moveTo(69, 74 + y0); ctx.lineTo(72, 112 + y0); ctx.stroke();
  } else {
    // 武士草摺/羽织下摆
    fillPath(ctx, [
      [48, 72 + y0], [78, 72 + y0], [84, 90 + y0], [44, 88 + y0]
    ], gradV(ctx, 72, 90, opts.cloak || '#262d3d', '#141722'), '#0d0d12', 2.2);
  }

  // 躯干上衣与甲胄层次
  fillPath(ctx, [
    [50, 44 + y0], [76, 44 + y0], [78, 74 + y0], [48, 74 + y0]
  ], gradV(ctx, 44, 74, opts.kimono || '#2d3b54', '#182030'), '#0d0d12', 2.4);

  // 围裙 / 胸甲细节
  if (opts.apron) {
    fillPath(ctx, [
      [55, 50 + y0], [74, 50 + y0], [77, 102 + y0], [52, 102 + y0]
    ], gradV(ctx, 50, 102, '#22314a', '#121a29'), '#0d0d12', 2);
  } else if (opts.armor) {
    // 精致铁甲片与肩甲
    fillPath(ctx, [
      [53, 48 + y0], [75, 48 + y0], [74, 70 + y0], [52, 70 + y0]
    ], gradV(ctx, 48, 70, '#464d5c', '#222630'), '#0d0d12', 2);
    ctx.strokeStyle = '#0d0d12';
    ctx.lineWidth = 1.5;
    for (let ry = 54; ry <= 66; ry += 5) {
      ctx.beginPath(); ctx.moveTo(53, ry + y0); ctx.lineTo(74, ry + y0); ctx.stroke();
    }
    // 左侧大袖肩甲
    fillPath(ctx, [
      [44, 46 + y0], [58, 45 + y0], [56, 62 + y0], [42, 60 + y0]
    ], '#3b414f', '#0d0d12', 2);
  }

  // 束腰带（Obi）
  fillPath(ctx, [
    [48, 68 + y0], [78, 68 + y0], [78, 75 + y0], [48, 75 + y0]
  ], opts.sash || '#9e7e3c', '#0d0d12', 2);

  // 披风 / 外羽织左肩垂褶
  if (opts.cloakDrape) {
    fillPath(ctx, [
      [56, 44 + y0], [42, 48 + y0], [34, 88 + y0], [50, 86 + y0]
    ], gradV(ctx, 44, 88, opts.cloak || '#364538', '#1c241d'), '#0d0d12', 2.2);
  }

  // 头部与侧颜雕塑
  ctx.fillStyle = gradV(ctx, 22, 44, opts.skin || '#d6bfa4', '#a88a6d');
  ctx.strokeStyle = '#0d0d12';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(64, 33 + y0, 10, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 侧眼与眉宇
  ctx.fillStyle = '#0d0d12';
  ctx.fillRect(67, 31 + y0, 4, 2);
  ctx.fillStyle = opts.eyeGlow || '#14151c';
  ctx.fillRect(68, 33 + y0, 3, 2);

  // 发型与帽子
  if (opts.hat === 'headband') {
    fillPath(ctx, [[52, 34 + y0], [53, 22 + y0], [66, 20 + y0], [74, 26 + y0], [64, 28 + y0], [56, 36 + y0]], '#1a1b22', '#0d0d12', 2);
    fillPath(ctx, [[45, 24 + y0], [55, 22 + y0], [54, 32 + y0], [43, 30 + y0]], '#1a1b22', '#0d0d12', 2); // 脑后发髻
    fillPath(ctx, [[53, 25 + y0], [74, 26 + y0], [73, 30 + y0], [53, 29 + y0]], '#b83227', '#0d0d12', 1.6); // 红头巾
    fillPath(ctx, [[40, 29 + y0], [53, 27 + y0], [52, 31 + y0], [38, 34 + y0]], '#8c221b', '#0d0d12', 1.5);
  } else if (opts.hat === 'bob') {
    fillPath(ctx, [
      [51, 42 + y0], [52, 22 + y0], [65, 20 + y0], [74, 26 + y0],
      [71, 31 + y0], [60, 29 + y0], [58, 43 + y0]
    ], '#171820', '#0d0d12', 2);
  } else if (opts.hat === 'jingasa') {
    fillPath(ctx, [[36, 29 + y0], [64, 15 + y0], [92, 29 + y0], [64, 32 + y0]], gradV(ctx, 15, 32, '#5a6270', '#232730'), '#0d0d12', 2.4);
    ctx.strokeStyle = '#a3a8b0';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(46, 27 + y0); ctx.lineTo(64, 18 + y0); ctx.lineTo(82, 27 + y0); ctx.stroke();
  } else if (opts.hat === 'hood') {
    fillPath(ctx, [
      [48, 46 + y0], [49, 23 + y0], [64, 18 + y0], [76, 26 + y0],
      [75, 42 + y0], [64, 44 + y0]
    ], gradV(ctx, 18, 46, '#384c38', '#1d291f'), '#0d0d12', 2.4);
    fillPath(ctx, [[61, 27 + y0], [74, 28 + y0], [73, 39 + y0], [61, 39 + y0]], '#12151a', '#0d0d12', 1.5);
    ctx.fillStyle = '#e0533c';
    ctx.fillRect(68, 32 + y0, 3, 2); // 兜帽深处红目
  } else {
    fillPath(ctx, [[52, 34 + y0], [53, 22 + y0], [66, 20 + y0], [74, 27 + y0], [62, 28 + y0], [56, 36 + y0]], '#1c1e26', '#0d0d12', 2);
  }

  // 右前臂与武器
  if (opts.weaponFn) opts.weaponFn(ctx, y0);
}

// ================= 铁伞僧 2× HD 绘画精灵（148×152） =================
function drawSculptedMonk(ctx, bob, lp, mode) {
  const y = bob * 2;
  ctx.fillStyle = 'rgba(10,10,16,0.6)';
  ctx.beginPath(); ctx.ellipse(72, 144, 34, 6, 0, 0, Math.PI * 2); ctx.fill();

  const stride = Math.sin(lp * 1.4) * 10;
  // 粗壮双足
  fillPath(ctx, [[50 - stride, 114 + y], [64 - stride, 114 + y], [62 - stride, 140], [48 - stride, 140]], '#161820', '#0d0d12', 2.4);
  fillPath(ctx, [[74 + stride, 114 + y], [88 + stride, 114 + y], [90 + stride, 140], [74 + stride, 140]], '#20232e', '#0d0d12', 2.4);

  // 厚重铁铜僧袍
  fillPath(ctx, [[40, 50 + y], [96, 50 + y], [104, 122 + y], [34, 122 + y]], gradV(ctx, 50, 122, '#4f2c1f', '#1e1618'), '#0d0d12', 2.8);
  fillPath(ctx, [[52, 52 + y], [84, 52 + y], [86, 116 + y], [50, 116 + y]], '#22252e', '#0d0d12', 2);
  // 粗金绳袈裟腰带
  fillPath(ctx, [[42, 86 + y], [96, 86 + y], [96, 95 + y], [42, 95 + y]], '#b59246', '#0d0d12', 2.2);

  // 宽大破旧竹斗笠与僧首
  ctx.fillStyle = '#c4ac90';
  ctx.beginPath(); ctx.ellipse(68, 38 + y, 12, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  fillPath(ctx, [[26, 34 + y], [68, 12 + y], [110, 34 + y], [68, 39 + y]], gradV(ctx, 12, 39, '#a86d48', '#4f2c1d'), '#0d0d12', 2.8);

  // 巨型黑铁骨架重伞
  if (mode === 'shield') {
    // 正面撑开的圆弧铁伞盾
    ctx.beginPath();
    ctx.moveTo(96, 36 + y);
    ctx.quadraticCurveTo(132, 74 + y, 96, 122 + y);
    ctx.lineTo(86, 118 + y);
    ctx.quadraticCurveTo(114, 74 + y, 86, 40 + y);
    ctx.closePath();
    ctx.fillStyle = gradV(ctx, 36, 122, '#697282', '#232730');
    ctx.fill();
    ctx.strokeStyle = '#0d0d12'; ctx.lineWidth = 2.8; ctx.stroke();
    // 伞骨与中央金铁枪尖
    ctx.strokeStyle = '#a3a8b0'; ctx.lineWidth = 2;
    for (let ry = 54; ry <= 104; ry += 16) {
      ctx.beginPath(); ctx.moveTo(92, ry + y); ctx.lineTo(116, ry + y); ctx.stroke();
    }
    fillPath(ctx, [[116, 72 + y], [136, 78 + y], [116, 84 + y]], '#d6b667', '#0d0d12', 2);
  } else if (mode === 'windup') {
    fillPath(ctx, [[44, 6 + y], [112, 6 + y], [122, 24 + y], [36, 24 + y]], '#4d5464', '#0d0d12', 2.6);
    fillPath(ctx, [[56, 2 + y], [100, 2 + y], [96, 10 + y], [60, 10 + y]], '#e0533c', '#0d0d12', 1.8);
    fillPath(ctx, [[74, 24 + y], [82, 24 + y], [82, 66 + y], [74, 66 + y]], '#6b3e28', '#0d0d12', 2);
  } else if (mode === 'attack') {
    fillPath(ctx, [[84, 62 + y], [140, 56 + y], [144, 116 + y], [88, 112 + y]], gradV(ctx, 56, 116, '#ebe5d5', '#464d5c'), '#0d0d12', 2.6);
  } else if (mode === 'broken') {
    fillPath(ctx, [[14, 78 + y], [38, 72 + y], [30, 126 + y], [10, 120 + y]], '#464d5c', '#0d0d12', 2.2);
    // 破防金星环
    ctx.strokeStyle = '#d6b667'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(68, 14 + y, 22, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

// ================= Boss：灰烬奉行 · 十文字 2× HD 绘画精灵（200×200） =================
function drawSculptedBoss(ctx, bob, lp, mode) {
  const crouch = (mode === 'iai' || mode === 'stagger') ? 22 : 0;
  const y = bob * 2 + crouch;

  ctx.fillStyle = 'rgba(10,10,16,0.72)';
  ctx.beginPath(); ctx.ellipse(100, 190, 52, 9, 0, 0, Math.PI * 2); ctx.fill();

  const stride = mode === 'run' ? Math.sin(lp * 1.5) * 18 : 0;
  // 披风背影飘摆
  fillPath(ctx, [
    [76, 68 + y], [42, 84 + y], [24, 168 + y * 0.4], [64, 162 + y * 0.4]
  ], gradV(ctx, 68, 168, '#261419', '#0d0d12'), '#0d0d12', 2.8);

  // 战靴与重铁护胫
  fillPath(ctx, [[72 - stride, 136 + y], [90 - stride, 136 + y], [86 - stride, 186], [68 - stride, 186]], '#161922', '#0d0d12', 2.8);
  fillPath(ctx, [[106 + stride, 136 + y], [124 + stride, 136 + y], [128 + stride, 186], [108 + stride, 186]], '#222736', '#0d0d12', 2.8);

  // 奉行重甲阵羽织躯干
  fillPath(ctx, [
    [62, 66 + y], [134, 66 + y], [142, 148 + y], [54, 148 + y]
  ], gradV(ctx, 66, 148, '#202b45', '#101420'), '#0d0d12', 3);
  // 胸甲骨白“十文字”家纹
  px(ctx, 96, 80 + y, 6, 38, '#dfd9cb');
  px(ctx, 81, 93 + y, 36, 6, '#dfd9cb');
  // 朱红层叠大袖肩甲
  fillPath(ctx, [[46, 66 + y], [72, 64 + y], [68, 102 + y], [40, 98 + y]], gradV(ctx, 64, 102, '#c23529', '#5a1615'), '#0d0d12', 2.6);
  fillPath(ctx, [[124, 64 + y], [150, 66 + y], [156, 98 + y], [128, 102 + y]], gradV(ctx, 64, 102, '#c23529', '#5a1615'), '#0d0d12', 2.6);
  // 朱红金扣腰绳
  fillPath(ctx, [[60, 122 + y], [136, 122 + y], [136, 134 + y], [60, 134 + y]], '#b83227', '#0d0d12', 2.4);
  fillPath(ctx, [[90, 120 + y], [108, 120 + y], [108, 136 + y], [90, 136 + y]], '#d6b667', '#0d0d12', 2);

  // 威严铁兜帽 + 裂面具 + 独目绯红
  fillPath(ctx, [[72, 34 + y], [124, 34 + y], [128, 66 + y], [68, 66 + y]], gradV(ctx, 34, 66, '#485060', '#181a22'), '#0d0d12', 2.8);
  fillPath(ctx, [[80, 48 + y], [116, 48 + y], [114, 65 + y], [82, 65 + y]], '#1a1c24', '#0d0d12', 2);
  // 炽烈绯红独目
  if (mode !== 'stagger') {
    ctx.fillStyle = '#e85842';
    ctx.fillRect(102, 53 + y, 10, 4);
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(106, 54 + y, 4, 2);
  }
  // 鎏金弯月十字角前立
  fillPath(ctx, [[64, 10 + y], [76, 36 + y], [82, 34 + y], [74, 14 + y]], '#d6b667', '#0d0d12', 2);
  fillPath(ctx, [[132, 10 + y], [120, 36 + y], [114, 34 + y], [122, 14 + y]], '#d6b667', '#0d0d12', 2);
  fillPath(ctx, [[95, 8 + y], [103, 8 + y], [103, 38 + y], [95, 38 + y]], '#dfc073', '#0d0d12', 2);
  fillPath(ctx, [[85, 19 + y], [113, 19 + y], [113, 25 + y], [85, 25 + y]], '#9e7e3c', '#0d0d12', 1.8);

  // 巨型大太刀姿态
  if (mode === 'idle' || mode === 'run') {
    fillPath(ctx, [[132, 86 + y], [142, 86 + y], [148, 22 + y], [142, 16 + y]], gradV(ctx, 16, 86, '#f2ece0', '#8d96a6'), '#0d0d12', 2.2);
    fillPath(ctx, [[130, 86 + y], [142, 86 + y], [138, 128 + y], [128, 128 + y]], '#4a281d', '#0d0d12', 2.2);
  } else if (mode === 'iai') {
    // 居合伏身：黑鞘横腰 + 鞘口金红十字爆芒
    fillPath(ctx, [[24, 114 + y], [134, 114 + y], [134, 125 + y], [24, 125 + y]], '#12131a', '#0d0d12', 2.4);
    fillPath(ctx, [[118, 104 + y], [164, 116 + y], [118, 128 + y], [132, 116 + y]], '#e85842', null, 0);
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath(); ctx.arc(134, 116 + y, 8, 0, Math.PI * 2); ctx.fill();
  } else if (mode === 'attack0') {
    fillPath(ctx, [[64, 6 + y], [78, 6 + y], [94, 72 + y], [82, 74 + y]], '#f2ece0', '#0d0d12', 2.4);
  } else if (mode === 'attack1') {
    fillPath(ctx, [[112, 88 + y], [194, 80 + y], [198, 92 + y], [112, 100 + y]], gradV(ctx, 80, 100, '#f2ece0', '#b83227'), '#0d0d12', 2.4);
  } else if (mode === 'attack2') {
    fillPath(ctx, [[116, 112 + y], [186, 134 + y], [182, 144 + y], [112, 122 + y]], '#a3a8b0', '#0d0d12', 2.2);
  } else if (mode === 'summon') {
    fillPath(ctx, [[94, 4 + y], [104, 4 + y], [106, 74 + y], [92, 74 + y]], '#e0533c', '#0d0d12', 2.2);
  } else if (mode === 'stagger') {
    // 单膝跪地，大太刀拄地
    fillPath(ctx, [[132, 92 + y], [140, 92 + y], [140, 186], [132, 186]], '#b5bac4', '#0d0d12', 2.2);
  }
}

export function buildAllSpriteCanvases() {
  const sprites = { npcs: {}, enemies: {}, props: {} };

  // ================= 1. 高精 2× NPC（千代 / 小铃 / 阿辰；藤九郎已用外部真实像素图） =================
  // 千代（持锻铁重锤）
  sprites.npcs.chiyo = [0, 1].map((i) => {
    const o = makeCanvas(128, 128);
    drawSculptedCharacter(o.ctx, {
      bob: i, hat: 'headband', kimono: '#7c462e', apron: true, sash: '#b59246', scarf: '#6b1d1c',
      weaponFn: (ctx, y) => {
        // 扛在肩头的锻造铁锤
        fillPath(ctx, [[68, 64 + y], [76, 66 + y], [54, 24 + y], [47, 26 + y]], '#6b3d26', '#0d0d12', 2);
        fillPath(ctx, [[34, 16 + y], [62, 14 + y], [64, 30 + y], [36, 32 + y]], gradV(ctx, 14, 32, '#6d7482', '#262a34'), '#0d0d12', 2.4);
      }
    });
    return o.c;
  });

  // 小铃（褪色骨白与暗朱长振袖）
  sprites.npcs.xiaoling = [0, 1].map((i) => {
    const o = makeCanvas(128, 128);
    drawSculptedCharacter(o.ctx, {
      bob: i, hat: 'bob', kimono: '#8e2d28', longKimono: true, sash: '#d8d4c8',
      weaponFn: (ctx, y) => {
        fillPath(ctx, [[64, 58 + y], [76, 62 + y], [74, 72 + y], [62, 68 + y]], '#dfd9cb', '#0d0d12', 2);
      }
    });
    return o.c;
  });

  // 学徒阿辰
  sprites.npcs.apprentice = [0, 1].map((i) => {
    const o = makeCanvas(128, 128);
    drawSculptedCharacter(o.ctx, {
      bob: i, hat: 'headband', kimono: '#2d4c68', apron: true, sash: '#d8d4c8'
    });
    return o.c;
  });

  // 兜底藤九郎（实际渲染时优先用 public/assets/sprites/tokuro.png）
  sprites.npcs.tokuro = sprites.npcs.apprentice;

  // ================= 2. 高精 2× 敌人与 Boss =================
  // 灰烬足轻（128×128）
  const ash = { idle: [], run: [], windup: null, attack: [] };
  const drawAshKatana = (mode) => (ctx, y) => {
    if (mode === 'windup') {
      fillPath(ctx, [[64, 48 + y], [74, 48 + y], [60, 4 + y], [52, 6 + y]], '#f2ece0', '#0d0d12', 2.2);
      fillPath(ctx, [[50, 2 + y], [64, 2 + y], [58, 12 + y]], '#e0533c', null, 0);
    } else if (mode === 'slash') {
      fillPath(ctx, [[72, 56 + y], [122, 50 + y], [124, 58 + y], [72, 64 + y]], '#f2ece0', '#0d0d12', 2.2);
    } else {
      fillPath(ctx, [[70, 62 + y], [110, 44 + y], [112, 50 + y], [72, 68 + y]], '#c5cad4', '#0d0d12', 2);
    }
  };
  for (let i = 0; i < 2; i++) {
    const o = makeCanvas(128, 128);
    drawSculptedCharacter(o.ctx, { bob: i, hat: 'jingasa', armor: true, kimono: '#363c4a', sash: '#8a2520', weaponFn: drawAshKatana('idle') });
    ash.idle.push(o.c);
  }
  for (let r = 0; r < 6; r++) {
    const o = makeCanvas(128, 128);
    drawSculptedCharacter(o.ctx, { running: true, legPhase: r, bob: r % 2, hat: 'jingasa', armor: true, kimono: '#363c4a', sash: '#8a2520', weaponFn: drawAshKatana('idle') });
    ash.run.push(o.c);
  }
  { const o = makeCanvas(128, 128); drawSculptedCharacter(o.ctx, { hat: 'jingasa', armor: true, kimono: '#363c4a', sash: '#e0533c', weaponFn: drawAshKatana('windup') }); ash.windup = o.c; }
  for (let a = 0; a < 3; a++) {
    const o = makeCanvas(128, 128);
    drawSculptedCharacter(o.ctx, { hat: 'jingasa', armor: true, kimono: '#363c4a', sash: '#c23529', weaponFn: drawAshKatana(a === 1 ? 'slash' : 'idle') });
    ash.attack.push(o.c);
  }
  sprites.enemies.ashigaru = ash;

  // 弓取（128×128，深绿斗篷 + 长和弓）
  const arc = { idle: [], run: [], windup: null, attack: [] };
  const drawYumi = (drawn) => (ctx, y) => {
    ctx.strokeStyle = '#a86d48'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(76, 18 + y); ctx.quadraticCurveTo(96, 56 + y, 76, 98 + y); ctx.stroke();
    ctx.strokeStyle = '#dfd9cb'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(76, 18 + y); ctx.lineTo(drawn ? 62 : 76, 56 + y); ctx.lineTo(76, 98 + y); ctx.stroke();
    if (drawn) {
      ctx.strokeStyle = '#f2ece0'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(62, 56 + y); ctx.lineTo(106, 56 + y); ctx.stroke();
      fillPath(ctx, [[102, 51 + y], [114, 56 + y], [102, 61 + y]], '#e0533c', '#0d0d12', 1.4);
    }
  };
  for (let i = 0; i < 2; i++) {
    const o = makeCanvas(128, 128);
    drawSculptedCharacter(o.ctx, { bob: i, hat: 'hood', cloakDrape: true, cloak: '#2f4032', kimono: '#1e2422', sash: '#7c462e', weaponFn: drawYumi(false) });
    arc.idle.push(o.c);
  }
  for (let r = 0; r < 6; r++) {
    const o = makeCanvas(128, 128);
    drawSculptedCharacter(o.ctx, { running: true, legPhase: r, bob: r % 2, hat: 'hood', cloakDrape: true, cloak: '#2f4032', kimono: '#1e2422', sash: '#7c462e', weaponFn: drawYumi(false) });
    arc.run.push(o.c);
  }
  { const o = makeCanvas(128, 128); drawSculptedCharacter(o.ctx, { hat: 'hood', cloakDrape: true, cloak: '#2f4032', kimono: '#1e2422', sash: '#e0533c', weaponFn: drawYumi(true) }); arc.windup = o.c; }
  arc.attack = [arc.windup, arc.idle[0], arc.idle[1]];
  sprites.enemies.archer = arc;

  // 铁伞僧（148×152）
  const monk = { idle: [], run: [], windup: null, attack: [], broken: null };
  for (let i = 0; i < 2; i++) { const o = makeCanvas(148, 152); drawSculptedMonk(o.ctx, i, 0, 'shield'); monk.idle.push(o.c); }
  for (let r = 0; r < 4; r++) { const o = makeCanvas(148, 152); drawSculptedMonk(o.ctx, r % 2, r, 'shield'); monk.run.push(o.c); }
  { const o = makeCanvas(148, 152); drawSculptedMonk(o.ctx, 0, 0, 'windup'); monk.windup = o.c; }
  for (let a = 0; a < 3; a++) { const o = makeCanvas(148, 152); drawSculptedMonk(o.ctx, a === 1 ? 1 : 0, 0, a === 0 ? 'windup' : (a === 1 ? 'attack' : 'shield')); monk.attack.push(o.c); }
  { const o = makeCanvas(148, 152); drawSculptedMonk(o.ctx, 1, 0, 'broken'); monk.broken = o.c; }
  sprites.enemies.monk = monk;

  // Boss 十文字（200×200）
  const boss = { idle: [], run: [], iai: null, attack: [], summon: null, stagger: null };
  for (let i = 0; i < 2; i++) { const o = makeCanvas(200, 200); drawSculptedBoss(o.ctx, i, 0, 'idle'); boss.idle.push(o.c); }
  for (let r = 0; r < 4; r++) { const o = makeCanvas(200, 200); drawSculptedBoss(o.ctx, r % 2, r, 'run'); boss.run.push(o.c); }
  { const o = makeCanvas(200, 200); drawSculptedBoss(o.ctx, 0, 0, 'iai'); boss.iai = o.c; }
  for (let a = 0; a < 3; a++) { const o = makeCanvas(200, 200); drawSculptedBoss(o.ctx, 0, 0, 'attack' + a); boss.attack.push(o.c); }
  { const o = makeCanvas(200, 200); drawSculptedBoss(o.ctx, 0, 0, 'summon'); boss.summon = o.c; }
  { const o = makeCanvas(200, 200); drawSculptedBoss(o.ctx, 0, 0, 'stagger'); boss.stagger = o.c; }
  sprites.enemies.boss = boss;

  // ================= 3. 做旧烟熏和风建筑与场景物件 =================
  {
    const o = makeCanvas(108, 132);
    const c = o.ctx;
    px(c, 0, 10, 108, 8, P.inkBlack);
    px(c, 4, 5, 100, 7, P.charcoal);
    px(c, 6, 14, 96, 10, P.vermilionDark);
    px(c, 10, 15, 88, 5, '#962b22');
    px(c, 12, 34, 84, 8, P.inkBlack);
    px(c, 14, 35, 80, 6, P.vermilionDark);
    px(c, 46, 22, 16, 18, P.inkBlack);
    px(c, 49, 25, 10, 12, P.charcoal);
    px(c, 51, 27, 6, 8, P.goldDark);
    [22, 74].forEach((x) => {
      px(c, x, 24, 12, 102, P.inkBlack);
      px(c, x + 1, 24, 10, 98, P.vermilionDark);
      px(c, x + 3, 24, 5, 96, '#962b22');
      px(c, x + 4, 54, 4, 14, P.charcoal);
      px(c, x - 3, 116, 18, 16, P.inkBlack);
      px(c, x - 1, 118, 14, 12, P.slate);
    });
    sprites.props.torii = o.c;
  }

  {
    const o = makeCanvas(148, 116);
    const c = o.ctx;
    px(c, 0, 26, 148, 18, P.inkBlack);
    px(c, 8, 14, 132, 22, '#131b2b');
    px(c, 16, 8, 116, 14, P.indigoDark);
    px(c, 22, 5, 104, 4, P.slate);
    for (let x = 12; x < 136; x += 9) {
      px(c, x, 16, 2, 24, P.inkBlack);
      px(c, x + 3, 18, 2, 20, '#222d42');
    }
    px(c, 10, 44, 128, 72, P.inkBlack);
    px(c, 14, 46, 120, 68, '#2b1e1a');
    px(c, 20, 50, 108, 62, '#3d3633');
    px(c, 20, 50, 108, 10, '#241f1e');
    [20, 48, 98, 124].forEach((mx) => px(c, mx, 48, 4, 66, '#1f1512'));
    for (let wy = 62; wy < 110; wy += 12) px(c, 20, wy, 108, 1, 'rgba(13,13,18,0.35)');
    px(c, 52, 62, 44, 52, P.inkBlack);
    px(c, 56, 66, 36, 46, '#2b1111');
    px(c, 61, 78, 26, 30, P.vermilionDark);
    px(c, 66, 86, 16, 18, P.vermilion);
    px(c, 70, 92, 8, 10, P.gold);
    px(c, 50, 56, 48, 14, P.indigoDark);
    for (let nx = 52; nx < 96; nx += 15) px(c, nx, 58, 12, 11, '#111929');
    [26, 102].forEach((wx) => {
      px(c, wx, 64, 20, 22, P.inkBlack);
      px(c, wx + 2, 66, 16, 18, '#6e472b');
      px(c, wx + 4, 68, 12, 14, P.ochre);
      px(c, wx + 9, 66, 2, 18, P.inkBlack);
      px(c, wx + 2, 74, 16, 2, P.inkBlack);
    });
    sprites.props.house = o.c;
  }

  {
    const o = makeCanvas(80, 84);
    const c = o.ctx;
    px(c, 6, 18, 68, 10, P.inkBlack);
    px(c, 14, 10, 52, 12, '#141d2e');
    px(c, 22, 4, 36, 8, P.indigoDark);
    px(c, 32, 0, 16, 4, P.goldDark);
    px(c, 16, 28, 48, 40, P.inkBlack);
    px(c, 19, 30, 42, 36, '#301d16');
    px(c, 22, 32, 36, 32, P.rustDark);
    px(c, 30, 36, 20, 28, P.inkBlack);
    px(c, 36, 43, 8, 9, P.goldDark);
    px(c, 38, 45, 4, 5, P.gold);
    px(c, 19, 32, 42, 3, P.ochre);
    [25, 39, 53].forEach((sx) => px(c, sx, 35, 3, 9, P.bone));
    px(c, 10, 68, 60, 16, P.charcoal);
    px(c, 16, 72, 48, 6, P.slate);
    px(c, 24, 78, 32, 6, P.ash);
    sprites.props.shrine = o.c;
  }

  {
    const o = makeCanvas(24, 52);
    const c = o.ctx;
    px(c, 9, 2, 6, 4, P.ash);
    px(c, 2, 6, 20, 6, P.inkBlack);
    px(c, 4, 8, 16, 3, P.slate);
    px(c, 5, 12, 14, 12, P.charcoal);
    px(c, 8, 14, 8, 8, P.gold);
    px(c, 10, 16, 4, 4, P.washi);
    px(c, 4, 24, 16, 4, P.slate);
    px(c, 9, 28, 6, 16, P.charcoal);
    px(c, 10, 28, 3, 16, P.slate);
    px(c, 5, 44, 14, 8, P.inkBlack);
    px(c, 7, 45, 10, 4, P.slate);
    sprites.props.lantern = o.c;
  }

  {
    const o = makeCanvas(104, 122);
    const c = o.ctx;
    px(c, 46, 52, 12, 70, P.inkBlack);
    px(c, 48, 52, 7, 68, '#2b1b17');
    px(c, 50, 54, 3, 64, P.rustDark);
    px(c, 24, 42, 26, 6, '#231614');
    px(c, 54, 46, 28, 5, '#231614');
    [[16, 24, 28, 16], [40, 14, 32, 18], [62, 22, 26, 16], [26, 32, 22, 12], [54, 34, 24, 12], [32, 22, 28, 14]].forEach(([x, y, w, h]) => {
      px(c, x, y + 4, w, h, '#3b242c');
      px(c, x + 2, y + 2, w - 4, h - 4, '#6e4954');
      px(c, x + 5, y, w - 10, h - 6, '#a3828a');
      for (let i = 0; i < 8; i++) px(c, x + 3 + ((i * 7) % (w - 6)), y + 1 + ((i * 5) % (h - 4)), 3, 2, i % 3 === 0 ? P.washi : P.bone);
    });
    sprites.props.sakura = o.c;
  }

  {
    const o = makeCanvas(92, 118);
    const c = o.ctx;
    px(c, 40, 50, 12, 68, P.inkBlack);
    px(c, 42, 50, 7, 66, '#261915');
    [[10, 42, 72, 18], [16, 24, 60, 18], [26, 8, 40, 16]].forEach(([x, y, w, h]) => {
      px(c, x, y, w, h, P.inkBlack);
      px(c, x + 3, y + 3, w - 6, h - 5, '#1d2b20');
      px(c, x + 8, y + 2, w - 16, 5, P.mossDark);
      for (let i = 0; i < 6; i++) px(c, x + 6 + i * 10, y + 4, 4, 2, P.moss);
    });
    sprites.props.pine = o.c;
  }

  {
    const o = makeCanvas(52, 118);
    const c = o.ctx;
    [8, 22, 38].forEach((bx, idx) => {
      px(c, bx, idx * 6, 5, 118 - idx * 6, P.inkBlack);
      px(c, bx + 1, idx * 6, 3, 118 - idx * 6, '#1f2e22');
      px(c, bx + 2, idx * 6, 1, 118 - idx * 6, P.mossDark);
      for (let y = 16; y < 114; y += 18) px(c, bx, y, 5, 2, P.inkBlack);
      px(c, bx - 7, 22 + idx * 14, 8, 3, P.mossDark);
      px(c, bx + 5, 34 + idx * 12, 8, 3, '#1f2e22');
    });
    sprites.props.bamboo = o.c;
  }

  {
    const o = makeCanvas(44, 46);
    const c = o.ctx;
    px(c, 4, 34, 36, 12, P.charcoal);
    px(c, 8, 28, 28, 12, P.slate);
    px(c, 12, 30, 20, 4, P.ash);
    px(c, 20, 4, 4, 28, P.silver);
    px(c, 15, 13, 14, 3, P.inkBlack);
    px(c, 20, 2, 4, 11, P.rustDark);
    px(c, 11, 16, 3, 16, P.mist);
    px(c, 30, 18, 3, 14, P.mist);
    px(c, 20, 20, 4, 4, P.vermilion);
    sprites.props.bladeMound = o.c;
  }

  {
    const o = makeCanvas(48, 38);
    const c = o.ctx;
    px(c, 6, 32, 36, 6, '#261712');
    px(c, 11, 8, 6, 26, P.rustDark);
    px(c, 31, 8, 6, 26, P.rustDark);
    px(c, 11, 20, 26, 4, P.rust);
    px(c, 34, 10, 10, 4, P.purple);
    px(c, 37, 14, 8, 4, P.purple);
    px(c, 21, 24, 6, 6, P.gold);
    px(c, 23, 26, 2, 2, P.washi);
    sprites.props.bladeRack = o.c;
  }

  {
    const o = makeCanvas(56, 38);
    const c = o.ctx;
    px(c, 4, 26, 48, 12, P.charcoal);
    px(c, 8, 18, 40, 12, P.slate);
    px(c, 12, 14, 32, 6, P.ash);
    px(c, 16, 12, 24, 3, P.mist);
    sprites.props.altar = o.c;
  }

  {
    const o = makeCanvas(32, 42);
    const c = o.ctx;
    px(c, 14, 22, 4, 20, '#261712');
    px(c, 3, 4, 26, 20, P.inkBlack);
    px(c, 5, 6, 22, 16, P.rustDark);
    px(c, 7, 8, 18, 12, P.rust);
    px(c, 9, 11, 14, 2, P.inkBlack);
    px(c, 9, 15, 11, 2, P.inkBlack);
    sprites.props.sign = o.c;
  }

  {
    const o = makeCanvas(36, 54);
    const c = o.ctx;
    px(c, 14, 38, 8, 16, P.rustDark);
    px(c, 8, 48, 20, 6, P.charcoal);
    px(c, 10, 16, 16, 24, P.inkBlack);
    px(c, 12, 18, 12, 20, P.ochre);
    px(c, 4, 22, 28, 5, P.rust);
    px(c, 12, 5, 12, 12, P.ochre);
    px(c, 10, 24, 16, 3, P.vermilion);
    sprites.props.dummy = o.c;
  }

  {
    const o = makeCanvas(116, 130);
    const c = o.ctx;
    px(c, 4, 6, 108, 12, P.inkBlack);
    px(c, 8, 8, 100, 8, '#2b1b16');
    px(c, 44, 16, 28, 14, P.charcoal);
    px(c, 30, 30, 56, 68, P.inkBlack);
    px(c, 34, 34, 48, 60, '#272c36');
    px(c, 22, 92, 72, 24, P.inkBlack);
    px(c, 26, 95, 64, 18, P.charcoal);
    px(c, 38, 38, 12, 52, P.slate);
    px(c, 60, 42, 14, 16, P.rustDark);
    px(c, 46, 68, 16, 14, '#361f18');
    px(c, 55, 46, 5, 36, P.inkBlack);
    px(c, 59, 64, 5, 34, P.inkBlack);
    px(c, 57, 56, 2, 28, P.crimson);
    px(c, 61, 70, 2, 24, P.vermilion);
    sprites.props.rustBell = o.c;
  }

  sprites.props.waterfall = [];
  for (let wf = 0; wf < 3; wf++) {
    const o = makeCanvas(104, 240);
    const c = o.ctx;
    px(c, 6, 0, 92, 240, '#233b52');
    px(c, 14, 0, 22, 240, P.waterDark);
    px(c, 44, 0, 28, 240, P.water);
    px(c, 78, 0, 14, 240, P.waterDark);
    const off = wf * 16;
    for (let y = 0; y < 240; y += 28) {
      px(c, 18, (y + off) % 240, 5, 14, P.spray);
      px(c, 50, (y + off + 10) % 240, 8, 18, P.washi);
      px(c, 80, (y + off + 20) % 240, 4, 12, P.spray);
    }
    px(c, 0, 222, 104, 18, P.spray);
    px(c, 8, 228, 88, 12, P.washi);
    sprites.props.waterfall.push(o.c);
  }

  return sprites;
}
