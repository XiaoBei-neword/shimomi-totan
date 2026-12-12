// ============================================================================
// 《霜见刀谭》次世代日式水墨/浮世绘战斗特效渲染器（PixiJS v8 Graphics）
// 含：毛笔渐细新月刀光、三刀独立特效（墨爆/浪花/蛾翅紫烟）、十字闪光、水洼涟漪、飘动围巾物理丝带
// ============================================================================

// 绘制非等宽毛笔渐细弯月刀光（两头尖锐如笔锋，中段饱满发光）
export function drawBrushCrescent(g, cx, cy, radius, centerAngle, arcSpan, maxThick, color, alpha) {
  const segs = 16;
  const startA = centerAngle - arcSpan * 0.5;
  const outer = [];
  const inner = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const a = startA + arcSpan * u;
    // 正弦抛物线包络：两端收尖，中段 0.6 处最饱满，模拟居合挥刀笔锋
    const taper = Math.pow(Math.sin(u * Math.PI), 0.72) * (0.7 + 0.45 * u);
    const halfT = maxThick * taper * 0.5;
    const rOut = radius + halfT;
    const rIn = Math.max(2, radius - halfT);
    outer.push(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    inner.push(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
  }

  const pts = [];
  for (let i = 0; i < outer.length; i += 2) {
    pts.push(outer[i], outer[i + 1]);
  }
  for (let i = inner.length - 2; i >= 0; i -= 2) {
    pts.push(inner[i], inner[i + 1]);
  }

  g.poly(pts).fill({ color, alpha });
}

// 绘制三把刀差异化的高级刀光
export function drawStyledSlash(g, s) {
  const t = Math.max(0, s.life / s.maxLife);
  const fade = Math.min(1, t * 1.45);

  // 1. 3层居合全屏撕裂红白一闪斩线
  if (s.kind === 'iaiLine') {
    const len = 520;
    const slope = 44;
    // 外层血红宽光晕
    g.poly([
      s.x - len, s.y - slope - 9 * t,
      s.x + len, s.y + slope - 2 * t,
      s.x + len, s.y + slope + 2 * t,
      s.x - len, s.y - slope + 9 * t
    ]).fill({ color: s.colorGlow, alpha: fade * 0.72 });
    // 中央灼白极锐刀锋线
    g.poly([
      s.x - len, s.y - slope - 3 * t,
      s.x + len, s.y + slope - 0.8 * t,
      s.x + len, s.y + slope + 0.8 * t,
      s.x - len, s.y - slope + 3 * t
    ]).fill({ color: 0xf7f2e8, alpha: fade });
    // 中心十字星芒
    drawImpactStar(g, s.x, s.y, 48 * t, s.colorGlow, fade);
    return;
  }

  // 1b. 墨染：丝带游墨双弧刀光（黑墨与宣纸白丝带交缠，极轻盈写意）
  if (s.kind === 'inkRibbon') {
    drawBrushCrescent(g, s.x, s.y, s.radius + 2, s.angle - 0.14, s.arc * 1.12, 9.5 * t, 0xf7f2e8, fade * 0.85);
    drawBrushCrescent(g, s.x, s.y, s.radius, s.angle, s.arc * 1.06, 7.2 * t, 0x0d0d12, fade * 0.96);
    drawBrushCrescent(g, s.x, s.y, s.radius + 7, s.angle + 0.22, s.arc * 0.92, 3.4 * t, 0x0d0d12, fade * 0.85);
    drawBrushCrescent(g, s.x, s.y, s.radius - 6, s.angle - 0.20, s.arc * 0.78, 2.2 * t, 0xf2ece0, fade * 0.75);
    return;
  }

  // 1c. 樱花斩：樱粉月晕弯月刀光（透粉微光 + 玫瑰金刃边）
  if (s.kind === 'sakuraArc') {
    drawBrushCrescent(g, s.x, s.y, s.radius + 2, s.angle, s.arc * 1.08, 16 * t, 0x6b2848, fade * 0.55);
    drawBrushCrescent(g, s.x, s.y, s.radius, s.angle, s.arc * 1.02, 11.5 * t, 0xf7b8cc, fade * 0.95);
    drawBrushCrescent(g, s.x, s.y, s.radius + 3, s.angle + 0.06, s.arc * 0.82, 4.5 * t, 0xfff0f5, fade);
    return;
  }

  // 2. 完整 360° 藏锋墨环居合
  if (s.arc >= Math.PI * 1.95) {
    drawBrushCrescent(g, s.x, s.y, s.radius, s.angle, Math.PI * 1.88, 18 * t, s.colorEdge, fade * 0.92);
    drawBrushCrescent(g, s.x, s.y, s.radius - 1, s.angle + 0.15, Math.PI * 1.72, 11 * t, s.colorPrimary, fade);
    drawBrushCrescent(g, s.x, s.y, s.radius + 3, s.angle - 0.1, Math.PI * 1.35, 5 * t, s.colorGlow, fade * 0.95);
    return;
  }

  // 3. 三刀各自独有的毛笔弯月刀光
  // 外层深墨/水波/紫烟底影
  drawBrushCrescent(g, s.x, s.y, s.radius, s.angle, s.arc * 1.04, 17 * t, s.colorEdge, fade * 0.88);
  // 中层主刃光
  drawBrushCrescent(g, s.x, s.y, s.radius + 1, s.angle, s.arc * 0.96, 10.5 * t, s.colorPrimary, fade);
  // 内侧细锋芒高光
  drawBrushCrescent(g, s.x, s.y, s.radius + 3.5, s.angle + 0.08, s.arc * 0.72, 4.2 * t, s.colorGlow, fade * 0.95);
  // 细丝飞白笔触（墨丝/浪花飞沫/月牙碎光）
  drawBrushCrescent(g, s.x, s.y, s.radius + 7, s.angle - 0.12, s.arc * 0.65, 2.0 * t, 0xf2ece0, fade * 0.7);
}

// 绘制打击十字刀芒星光（轻/重/暴击/破盾命中时绽放）
export function drawImpactStar(g, x, y, size, color, alpha) {
  if (size <= 1) return;
  const w = size * 0.14;
  // 横锋
  g.poly([x - size, y, x, y - w, x + size, y, x, y + w]).fill({ color, alpha });
  // 纵锋
  g.poly([x, y - size * 0.85, x + w, y, x, y + size * 0.85, x - w, y]).fill({ color, alpha });
  // 白芯
  g.circle(x, y, Math.max(2, size * 0.16)).fill({ color: 0xf7f2e8, alpha });
}

// 绘制断水浮世绘“浪墙 / 水刃波”立体浪头与白沫
export function drawWaterWaveProjectile(g, pr, time) {
  const dir = pr.vx >= 0 ? 1 : -1;
  const r = pr.radius;
  const waveBob = Math.sin(time * 24) * 2;
  // 深靛海浪外廓
  drawBrushCrescent(g, pr.x - dir * 6, pr.y + waveBob, r, dir > 0 ? 0 : Math.PI, 2.25, 16, 0x273e5c, 0.88);
  // 湛青水刃主体
  drawBrushCrescent(g, pr.x - dir * 3, pr.y + waveBob, r, dir > 0 ? 0 : Math.PI, 2.1, 11, 0x699bb0, 0.95);
  // 沫青浪尖白沫
  drawBrushCrescent(g, pr.x + dir * 1, pr.y + waveBob - 2, r + 2, dir > 0 ? -0.15 : Math.PI + 0.15, 1.55, 5, 0xebe5d5, 0.95);
  // 浪花飞沫小圆点
  for (let i = -2; i <= 2; i++) {
    const fx = pr.x + dir * (r * 0.85) + Math.sin(time * 18 + i) * 3;
    const fy = pr.y + i * (r * 0.34);
    g.circle(fx, fy, 2.2).fill({ color: 0xf2ece0, alpha: 0.85 });
  }
}

// 绘制墨染“数道墨痕 / 游墨丝带”蜿蜒水墨丝带投射物
export function drawInkRibbonProjectile(g, pr, time) {
  const dir = pr.vx >= 0 ? 1 : -1;
  const len = pr.ribbonLen || 44;
  const segs = 9;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const px = pr.x - dir * u * len;
    const wave = Math.sin(time * 18 - u * 5.2 + (pr.phase || 0)) * (4.5 + u * 4.5);
    const py = pr.y + wave;
    pts.push({ x: px, y: py, u });
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const w = Math.max(1.2, (1 - a.u) * 7.2);
    // 宣纸白外廓令黑墨丝带在暗背景上极致清晰
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: w + 3.0, color: 0xf5f0e4, alpha: (1 - a.u * 0.7) * 0.85 });
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: w, color: 0x0b0c12, alpha: (1 - a.u * 0.5) * 0.98 });
  }
  // 笔锋墨滴
  g.circle(pr.x + dir * 2, pr.y, 2.8).fill({ color: 0xf5f0e4, alpha: 0.9 });
  g.circle(pr.x + dir * 2, pr.y, 1.6).fill({ color: 0x0b0c12, alpha: 0.98 });
}

// 绘制墨染三阶专属【圆相墨痕】击杀/拔刀印记（严格还原参考图：1单斩 / 2三道平行墨痕 / 3十字圆相）
export function drawInkCircleEmblem(g, em) {
  const t = Math.max(0, em.life / em.maxLife);
  const pop = 1 + (1 - Math.min(1, (1 - t) * 4.5)) * 0.25;
  const fade = Math.min(1, t * 2.2);
  const r = (em.radius || 22) * pop;
  const x = em.x;
  const y = em.y;
  const tier = em.tier || 1;

  // 柔和和纸白底晕衬托纯墨书法圆相
  g.circle(x, y, r * 1.18).fill({ color: 0xf5f0e4, alpha: fade * 0.22 });
  // 干笔开放式圆相（Ensō）
  drawBrushCrescent(g, x, y, r, -0.45, Math.PI * 1.72, (tier === 3 ? 6.2 : 4.6) * pop, 0xf5f0e4, fade * 0.82);
  drawBrushCrescent(g, x, y, r, -0.45, Math.PI * 1.72, (tier === 3 ? 4.4 : 3.2) * pop, 0x0b0c12, fade * 0.98);

  const drawBrushStroke = (x0, y0, x1, y1, thick) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    // 笔头略粗、笔尾收尖的书法斜斩
    const w0 = thick * 0.22;
    const w1 = thick * 0.65;
    g.poly([
      x0 - nx * (w0 + 1.4), y0 - ny * (w0 + 1.4),
      x1 - nx * (w1 + 1.4), y1 - ny * (w1 + 1.4),
      x1 + nx * (w1 + 1.4), y1 + ny * (w1 + 1.4),
      x0 + nx * (w0 + 1.4), y0 + ny * (w0 + 1.4)
    ]).fill({ color: 0xf5f0e4, alpha: fade * 0.85 });
    g.poly([
      x0 - nx * w0, y0 - ny * w0,
      x1 - nx * w1, y1 - ny * w1,
      x1 + nx * w1, y1 + ny * w1,
      x0 + nx * w0, y0 + ny * w0
    ]).fill({ color: 0x0b0c12, alpha: fade });
  };

  if (tier === 1) {
    // 1 阶：单道斜斩破圆
    drawBrushStroke(x - r * 0.85, y + r * 1.15, x + r * 0.65, y - r * 1.20, 4.4);
  } else if (tier === 2) {
    // 2 阶：三道平行斜墨痕破圆（对应图 2 中间印记）
    drawBrushStroke(x - r * 1.15, y + r * 0.85, x - r * 0.05, y - r * 1.15, 3.8);
    drawBrushStroke(x - r * 0.65, y + r * 1.18, x + r * 0.50, y - r * 1.10, 4.2);
    drawBrushStroke(x - r * 0.10, y + r * 1.15, x + r * 1.05, y - r * 0.85, 3.8);
  } else {
    // 3 阶：巨幅交错十字墨印破圆（对应图 2 右侧满墨印记）
    drawBrushStroke(x - r * 0.95, y + r * 1.18, x + r * 0.92, y - r * 1.18, 5.4);
    drawBrushStroke(x + r * 0.95, y + r * 1.18, x - r * 0.92, y - r * 1.18, 5.4);
    // 飞溅墨滴
    g.circle(x - r * 1.25, y - r * 0.55, 2.2).fill({ color: 0x0b0c12, alpha: fade });
    g.circle(x + r * 1.28, y + r * 0.45, 2.5).fill({ color: 0x0b0c12, alpha: fade });
  }
}

// 绘制樱花斩 3 层居合巨轮【淡粉樱满月】虚影（直接还原参考图 3 背景满月）
export function drawSakuraMoon(g, moon) {
  const t = Math.max(0, moon.life / moon.maxLife);
  const enter = Math.min(1, (1 - t) * 5.0);
  const fade = Math.min(1, t * 2.2) * enter;
  const r = (moon.radius || 76) * (0.86 + 0.14 * enter);
  // 外层绯粉月晕
  g.circle(moon.x, moon.y, r * 1.32).fill({ color: 0xf7b8cc, alpha: fade * 0.14 });
  g.circle(moon.x, moon.y, r * 1.14).fill({ color: 0xffd7e6, alpha: fade * 0.24 });
  // 淡樱粉月轮本体
  g.circle(moon.x, moon.y, r).fill({ color: 0xffe6ee, alpha: fade * 0.68 });
  // 细腻淡粉月海暗斑（还原图 3）
  g.circle(moon.x + r * 0.30, moon.y - r * 0.22, r * 0.16).fill({ color: 0xf2bfd0, alpha: fade * 0.48 });
  g.circle(moon.x - r * 0.26, moon.y + r * 0.28, r * 0.22).fill({ color: 0xf2bfd0, alpha: fade * 0.36 });
  // 月缘光环
  g.circle(moon.x, moon.y, r).stroke({ width: 2.0, color: 0xfff5f8, alpha: fade * 0.85 });
}

// 绘制樱花斩【花吹雪 · 穿月】悬空樱花刃涡
export function drawSakuraVortexProjectile(g, pr, time) {
  const rot = time * 8 + (pr.phase || 0);
  const pulse = 1 + Math.sin(time * 22) * 0.14;
  const r = (pr.radius || 18) * 0.55 * pulse;
  g.circle(pr.x, pr.y, r * 1.45).stroke({ width: 1.4, color: 0xffd7e6, alpha: 0.72 });
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5;
    const px = pr.x + Math.cos(a) * r;
    const py = pr.y + Math.sin(a) * r;
    g.ellipse(px, py, 4.6, 2.6).fill({ color: 0xf7b8cc, alpha: 0.94 });
  }
  g.circle(pr.x, pr.y, 3.0).fill({ color: 0xfff4f8, alpha: 0.98 });
}

// 绘制玩家动态飘扬围巾（丝带物理，随奔跑/跳跃/挥刀舞动）
export function drawFlowingScarf(g, trail, color = 0xdfd9cb) {
  if (!trail || trail.length < 2) return;
  for (let i = 0; i < trail.length - 1; i++) {
    const p0 = trail[i];
    const p1 = trail[i + 1];
    const frac = 1 - i / trail.length;
    const thick = Math.max(1.2, 4.2 * frac);
    g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({ width: thick + 1.4, color: 0x0d0d12, alpha: 0.75 * frac });
    g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({ width: thick, color, alpha: 0.92 * frac });
  }
}

// 绘制水洼雨滴落点涟漪
export function drawPuddleRipples(g, puddles, groundY, time) {
  for (let i = 0; i < puddles.length; i++) {
    const pd = puddles[i];
    for (let k = 0; k < 3; k++) {
      const phase = ((time * 0.85 + i * 0.37 + k * 0.33) % 1);
      const rx = pd.x + 12 + (((i * 73 + k * 41) % Math.max(12, pd.w - 24)));
      const ry = groundY + 4 + ((i + k) % 3) * 3.5;
      const radX = 3 + phase * 11;
      const radY = 1 + phase * 2.6;
      const a = (1 - phase) * 0.45;
      g.ellipse(rx, ry, radX, radY).stroke({ width: 1, color: 0x9ec9d6, alpha: a });
    }
  }
}

// 绘制夜刃蛾翅粒子与刀光飞屑
export function drawAdvancedParticle(g, pt) {
  const a = Math.max(0, Math.min(1, pt.life / pt.maxLife));
  if (pt.shape === 'moth') {
    // 夜刃紫黑蛾翅微粒
    const s = pt.size * 1.4;
    g.poly([pt.x - s, pt.y - s * 0.6, pt.x, pt.y, pt.x - s * 0.8, pt.y + s * 0.7]).fill({ color: pt.color, alpha: a });
    g.poly([pt.x + s, pt.y - s * 0.6, pt.x, pt.y, pt.x + s * 0.8, pt.y + s * 0.7]).fill({ color: pt.color, alpha: a });
    g.circle(pt.x, pt.y, 1.2).fill({ color: 0xebe5d5, alpha: a });
  } else if (pt.shape === 'petal') {
    // 樱花斩飘落光瓣（旋转粉樱花瓣）
    const s = pt.size * 1.15;
    g.ellipse(pt.x, pt.y, s, s * 0.55).fill({ color: pt.color || 0xf7b8cc, alpha: a * 0.95 });
    g.circle(pt.x + s * 0.25, pt.y, s * 0.28).fill({ color: 0xfff4f8, alpha: a * 0.85 });
  } else if (pt.shape === 'inkdrop') {
    // 墨染浓墨白边飞滴
    g.circle(pt.x, pt.y, pt.size * 0.85).fill({ color: 0xf5f0e4, alpha: a * 0.8 });
    g.circle(pt.x, pt.y, pt.size * 0.58).fill({ color: 0x0b0c12, alpha: a });
  } else if (pt.shape === 'star') {
    drawImpactStar(g, pt.x, pt.y, pt.size * (0.4 + 0.8 * a), pt.color, a);
  } else if (pt.shape === 'streak') {
    // 飞溅墨丝/火花拖尾
    const tx = pt.x - pt.vx * 0.032;
    const ty = pt.y - pt.vy * 0.032;
    g.moveTo(pt.x, pt.y).lineTo(tx, ty).stroke({ width: Math.max(1.2, pt.size * 0.65), color: pt.color, alpha: a });
  } else {
    g.circle(pt.x, pt.y, pt.size * 0.65).fill({ color: pt.color, alpha: a });
  }
}
