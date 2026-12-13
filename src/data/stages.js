// ============================================================================
// 《霜见刀谭》横版 4 张连通关卡定义（平台、建筑景深、NPC、交互点、传送与刷怪）
// 地面基准线 GROUND_Y = 264；支持可跳上/下穿的单向木台与多层次高低差
// ============================================================================
import { CONFIG } from './config.js';

const GY = CONFIG.GROUND_Y; // 264

export const STAGES = {
  // ================= 1. 柊町 · 焦土长街（城镇枢纽 + 演武道场） =================
  hiiragi_town: {
    id: 'hiiragi_town',
    name: '柊町 · 焦土长街',
    bgKey: 'bg_town',
    width: 2180,
    weather: 'drizzle',
    groundStyle: 'stone',
    ambientTint: 0x161b26,
    shrineX: 190,
    // 单向可站立平台（可按 W/Space 跳上，S+Space 穿下）
    platforms: [
      { x: 470, y: GY - 70, w: 148, style: 'roof' },   // 铁匠铺挑檐木台
      { x: 960, y: GY - 60, w: 112, style: 'wood' },   // 茶寮灯架台
      { x: 1470, y: GY - 64, w: 120, style: 'wood' }   // 道场观景台
    ],
    // 地面水洼区间（用于实时倒影渲染）
    puddles: [
      { x: 250, w: 110 },
      { x: 740, w: 140 },
      { x: 1260, w: 120 },
      { x: 1780, w: 130 }
    ],
    // 场景建筑与装饰物（layer: 'back' 在角色后，'front' 在角色前遮挡）
    props: [
      { type: 'sakura', x: 110, y: GY, layer: 'back' },
      { type: 'shrine', x: 190, y: GY, layer: 'back' },
      { type: 'lantern', x: 265, y: GY, layer: 'back', glow: true },
      { type: 'bladeMound', x: 340, y: GY, layer: 'back' },
      { type: 'house', x: 545, y: GY, layer: 'back', glow: true },
      { type: 'lantern', x: 675, y: GY, layer: 'back', glow: true },
      { type: 'torii', x: 900, y: GY, layer: 'back' },
      { type: 'lantern', x: 830, y: GY, layer: 'back', glow: true },
      { type: 'lantern', x: 970, y: GY, layer: 'back', glow: true },
      { type: 'pine', x: 1110, y: GY, layer: 'back' },
      { type: 'lantern', x: 1260, y: GY, layer: 'back', glow: true },
      { type: 'sign', x: 1430, y: GY, layer: 'back' },
      { type: 'pine', x: 1620, y: GY, layer: 'back' },
      { type: 'torii', x: 2035, y: GY, layer: 'back' },
      { type: 'lantern', x: 1960, y: GY, layer: 'back', glow: true },
      { type: 'pine', x: 35, y: GY + 16, layer: 'front' },
      { type: 'bamboo', x: 1360, y: GY + 14, layer: 'front' }
    ],
    npcs: [
      { id: 'chiyo', name: '千代', title: '火取刀匠', sprite: 'chiyo', x: 560, y: GY, facing: -1, interact: 'npc_chiyo' },
      { id: 'xiaoling', name: '小铃', title: '柊町少女', sprite: 'xiaoling', x: 760, y: GY, facing: -1, interact: 'npc_xiaoling' },
      { id: 'tokuro', name: '藤九郎', title: '老守夜人', sprite: 'tokuro', x: 1190, y: GY, facing: -1, interact: 'npc_tokuro' }
    ],
    interactables: [
      { id: 'town_shrine', kind: 'shrine', label: '柊町神社（休整 / 供奉 20 铜钱）', x: 190, y: GY, r: 46 },
      { id: 'town_mound', kind: 'mound', label: '听刀 · 焦土刀冢', x: 340, y: GY, r: 38, loreIdx: 0 },
      { id: 'north_gate', kind: 'northGate', label: '北鸟居 · 通往锈钟堂', x: 900, y: GY, r: 46 },
      { id: 'dojo_sign', kind: 'sign', label: '阅读演武木牌', x: 1430, y: GY, r: 38 }
    ],
    portals: [
      { x: 34, y: GY, r: 42, toMap: 'sumizome_hermitage', toX: 110, toY: GY, label: '← 西北山道 · 往墨染旧庵（第二章）', auto: true, requireFlag: 'chapter2Unlocked' },
      { x: 2110, y: GY, r: 52, toMap: 'ukoku_ridge', toX: 90, toY: GY, label: '往雨哭岭 →', auto: true }
    ],
    spawns: [
      { type: 'dummy', x: 1580, y: GY },
      { type: 'ashigaru', x: 1810, y: GY, isTutorial: true }
    ]
  },

  // ================= 2. 雨哭岭 · 断崖雨道（多平台纵深 + 断水 + 精英 + 支线 + 瀑布秘洞） =================
  ukoku_ridge: {
    id: 'ukoku_ridge',
    name: '雨哭岭 · 断崖雨道',
    bgKey: 'bg_ridge',
    width: 3360,
    weather: 'rain',
    groundStyle: 'ridge',
    ambientTint: 0x101c28,
    shrineX: 1620,
    // 高低错落的山道木架、悬崖石阶与隐蔽古祠高台！
    platforms: [
      { x: 430, y: GY - 64, w: 120, style: 'wood' },   // 弓取制高木台
      { x: 860, y: GY - 62, w: 120, style: 'stone' },  // 山壁阶梯 1（通往隐蔽古祠）
      { x: 1020, y: GY - 120, w: 220, style: 'stone' }, // 隐蔽古祠悬崖高台（藏有 1 刀魄！）
      { x: 1280, y: GY - 64, w: 110, style: 'wood' },  // 下山跳台
      { x: 1960, y: GY - 68, w: 130, style: 'wood' },  // 断桥前竹棚
      { x: 2630, y: GY - 66, w: 125, style: 'stone' }  // 瀑布前高岩
    ],
    puddles: [
      { x: 160, w: 110 },
      { x: 640, w: 150 },
      { x: 1520, w: 220 },
      { x: 2180, w: 240 },
      { x: 2940, w: 260 }
    ],
    props: [
      { type: 'torii', x: 95, y: GY, layer: 'back' },
      { type: 'pine', x: 260, y: GY, layer: 'back' },
      { type: 'bamboo', x: 570, y: GY, layer: 'back' },
      { type: 'bladeMound', x: 750, y: GY, layer: 'back' },       // 小铃胁差落点
      { type: 'bladeMound', x: 1125, y: GY - 120, layer: 'back' },     // 悬崖隐蔽古祠刀冢
      { type: 'lantern', x: 1055, y: GY - 120, layer: 'back', glow: true },
      { type: 'sakura', x: 1530, y: GY, layer: 'back' },
      { type: 'shrine', x: 1620, y: GY, layer: 'back' },          // 雨哭岭神社
      { type: 'lantern', x: 1700, y: GY, layer: 'back', glow: true },
      { type: 'altar', x: 1790, y: GY, layer: 'back', glow: true }, // 断水供刀石台
      { type: 'bamboo', x: 2100, y: GY, layer: 'back' },
      { type: 'bamboo', x: 2490, y: GY, layer: 'back' },
      { type: 'lantern', x: 2770, y: GY, layer: 'back', glow: true }, // 雨中的信石灯笼
      { type: 'pine', x: 2850, y: GY, layer: 'back' },
      { type: 'waterfall', x: 3175, y: GY, layer: 'back' },       // 巨幅动态瀑布
      { type: 'bladeRack', x: 3115, y: GY, layer: 'back', glow: true }, // 空刀架强提示
      { type: 'bamboo', x: 400, y: GY + 16, layer: 'front' },
      { type: 'pine', x: 1900, y: GY + 16, layer: 'front' },
      { type: 'bamboo', x: 2560, y: GY + 14, layer: 'front' }
    ],
    npcs: [
      { id: 'apprentice', name: '学徒阿辰', title: '铁铺学徒', sprite: 'apprentice', x: 1220, y: GY, facing: -1, interact: 'event_apprentice', hideWhenFlag: 'apprenticeResolved' }
    ],
    interactables: [
      { id: 'xiaoling_blade_spot', kind: 'xiaolingBlade', label: '泥中无铭胁差（支线）', x: 750, y: GY, r: 42 },
      { id: 'hidden_soul_shrine', kind: 'hiddenSoul', label: '悬崖隐蔽古祠 · 拾取刀魄', x: 1125, y: GY - 120, r: 44 },
      { id: 'ridge_shrine', kind: 'shrine', label: '雨哭岭神社（休整 / 供奉 20 铜钱）', x: 1620, y: GY, r: 48 },
      { id: 'dansui_altar', kind: 'dansuiAltar', label: '供刀石台 · 断水与刀铭', x: 1790, y: GY, r: 48 },
      { id: 'letter_lantern', kind: 'letterLantern', label: '雨中山道石灯笼（支线）', x: 2770, y: GY, r: 44 },
      { id: 'waterfall_lock', kind: 'waterfallLock', label: '瀑布空刀架与锈锁', x: 3115, y: GY, r: 52 }
    ],
    portals: [
      { x: 32, y: GY, r: 44, toMap: 'hiiragi_town', toX: 2010, toY: GY, label: '← 返回柊町', auto: true }
    ],
    spawns: [
      // 山道入口伏兵（2 足轻 + 高台 1 弓取）
      { type: 'ashigaru', x: 340, y: GY },
      { type: 'ashigaru', x: 460, y: GY },
      { type: 'archer', x: 490, y: GY - 64 },
      // 胁差林地守卫（1 足轻 + 1 弓取）
      { type: 'ashigaru', x: 720, y: GY },
      { type: 'archer', x: 820, y: GY },
      // 竹林断桥精英战（铁伞僧 + 2 足轻）
      { type: 'monk', x: 2330, y: GY, uniqueId: 'ridge_monk' },
      { type: 'ashigaru', x: 2210, y: GY },
      { type: 'ashigaru', x: 2450, y: GY }
    ]
  },

  // ================= 3. 瀑布隐洞 · 百鬼藏锋处（夜刃隐藏洞） =================
  waterfall_cave: {
    id: 'waterfall_cave',
    name: '瀑布隐洞 · 紫烟古窟',
    bgKey: 'bg_cave',
    width: 1320,
    weather: 'cave',
    groundStyle: 'cave',
    ambientTint: 0x160f22,
    shrineX: 120,
    platforms: [
      { x: 360, y: GY - 60, w: 130, style: 'stone' },
      { x: 760, y: GY - 66, w: 140, style: 'stone' },
      { x: 980, y: GY - 94, w: 220, style: 'stone' }  // 夜刃高台石坛
    ],
    puddles: [
      { x: 180, w: 220 },
      { x: 560, w: 260 },
      { x: 960, w: 240 }
    ],
    props: [
      { type: 'waterfall', x: 55, y: GY, layer: 'back' },
      { type: 'bladeMound', x: 280, y: GY, layer: 'back' },
      { type: 'lantern', x: 420, y: GY - 60, layer: 'back', glow: true },
      { type: 'bladeMound', x: 650, y: GY, layer: 'back' },
      { type: 'lantern', x: 1020, y: GY - 94, layer: 'back', glow: true },
      { type: 'altar', x: 1090, y: GY - 94, layer: 'back', glow: true },
      { type: 'lantern', x: 1160, y: GY - 94, layer: 'back', glow: true }
    ],
    npcs: [],
    interactables: [
      { id: 'cave_mound', kind: 'mound', label: '听刀 · 百鬼残冢', x: 280, y: GY, r: 42, loreIdx: 4 },
      { id: 'yoruha_altar', kind: 'yoruhaAltar', label: '紫布石台 · 无镡短刃“夜刃”', x: 1090, y: GY - 94, r: 52 }
    ],
    portals: [
      { x: 48, y: GY, r: 42, toMap: 'ukoku_ridge', toX: 3040, toY: GY, label: '← 穿出瀑布', auto: true }
    ],
    spawns: [
      { type: 'ashigaru', x: 490, y: GY },
      { type: 'ashigaru', x: 670, y: GY },
      { type: 'archer', x: 825, y: GY - 66 }
    ]
  },

  // ================= 4. 锈钟堂 · 蚀月终庭（Boss 竞技场） =================
  rust_bell_hall: {
    id: 'rust_bell_hall',
    name: '锈钟堂 · 裂钟终庭',
    bgKey: 'bg_boss',
    width: 1460,
    weather: 'ash',
    groundStyle: 'temple',
    ambientTint: 0x1a1216,
    shrineX: 190,
    bossTriggerX: 500,
    bossArenaMinX: 430,
    bossArenaMaxX: 1380,
    platforms: [
      { x: 560, y: GY - 70, w: 120, style: 'wood' },  // 左侧木梁台（可腾跃躲避地斩/刀雨）
      { x: 1120, y: GY - 70, w: 120, style: 'wood' }  // 右侧木梁台
    ],
    puddles: [
      { x: 520, w: 180 },
      { x: 820, w: 220 },
      { x: 1100, w: 160 }
    ],
    props: [
      { type: 'sakura', x: 110, y: GY, layer: 'back' },
      { type: 'shrine', x: 190, y: GY, layer: 'back' },
      { type: 'lantern', x: 290, y: GY, layer: 'back', glow: true },
      { type: 'torii', x: 420, y: GY, layer: 'back' },
      { type: 'lantern', x: 540, y: GY, layer: 'back', glow: true },
      { type: 'rustBell', x: 910, y: GY - 34, layer: 'back' }, // 巨型裂纹悬空锈钟
      { type: 'lantern', x: 1280, y: GY, layer: 'back', glow: true },
      { type: 'sakura', x: 1370, y: GY, layer: 'back' }
    ],
    npcs: [],
    interactables: [
      { id: 'hall_shrine', kind: 'shrine', label: '堂前小祠（休整 / 供奉 20 铜钱）', x: 190, y: GY, r: 48 },
      { id: 'boss_aftermath', kind: 'bossAftermath', label: '面对裂钟下的十文字（终局抉择）', x: 910, y: GY, r: 58, requireFlag: 'bossDefeated' }
    ],
    portals: [
      { x: 36, y: GY, r: 42, toMap: 'hiiragi_town', toX: 900, toY: GY, label: '← 返回柊町', auto: true }
    ],
    spawns: []
  },

  // =========================================================================
  // ================= 第二章《百炉百鬼》三座全新可玩横版关卡 =================
  // =========================================================================

  // ================= 5. 墨染旧庵 · 残卷墨池（第二章序幕 · 墨童 + 第11铭 墨染） =================
  sumizome_hermitage: {
    id: 'sumizome_hermitage',
    name: '墨染旧庵 · 残卷墨池',
    bgKey: 'bg_moran_hermitage',
    width: 2380,
    weather: 'rain',
    groundStyle: 'hermitage',
    ambientTint: 0x0f121a,
    shrineX: 210,
    platforms: [
      { x: 580, y: GY - 64, w: 150, style: 'roof' },   // 破旧草庵飞檐
      { x: 920, y: GY - 118, w: 160, style: 'wood' },  // 悬空画架竹台（藏有第二章刀魄 ×1！）
      { x: 1340, y: GY - 66, w: 130, style: 'wood' },  // 墨池残桥木台
      { x: 1740, y: GY - 76, w: 170, style: 'stone' }  // 残卷石坛（墨染供刀台）
    ],
    puddles: [
      { x: 260, w: 180 },
      { x: 760, w: 260 },
      { x: 1320, w: 240 },
      { x: 1880, w: 220 }
    ],
    props: [
      { type: 'shrine', x: 210, y: GY, layer: 'back' },
      { type: 'lantern', x: 295, y: GY, layer: 'back', glow: true },
      { type: 'bamboo', x: 460, y: GY, layer: 'back' },
      { type: 'house', x: 655, y: GY, layer: 'back', glow: true },
      { type: 'bladeMound', x: 1000, y: GY - 118, layer: 'back' }, // 悬空刀魄处
      { type: 'lantern', x: 950, y: GY - 118, layer: 'back', glow: true },
      { type: 'bladeMound', x: 1180, y: GY, layer: 'back' },
      { type: 'bamboo', x: 1480, y: GY, layer: 'back' },
      { type: 'altar', x: 1825, y: GY - 76, layer: 'back', glow: true, glowTint: 0xf2ece0 }, // 墨染刀台
      { type: 'lantern', x: 1765, y: GY - 76, layer: 'back', glow: true },
      { type: 'torii', x: 2220, y: GY, layer: 'back' },
      { type: 'bamboo', x: 860, y: GY + 14, layer: 'front' },
      { type: 'pine', x: 1620, y: GY + 16, layer: 'front' }
    ],
    npcs: [
      { id: 'painter', name: '墨童', title: '残庵守卷人', sprite: 'painter', x: 420, y: GY, facing: -1, interact: 'npc_painter' }
    ],
    interactables: [
      { id: 'hermitage_shrine', kind: 'shrine', label: '墨池古祠（休整 / 供奉 20 铜钱）', x: 210, y: GY, r: 46 },
      { id: 'hermitage_mound', kind: 'mound', label: '听刀 · 残卷笔冢', x: 1180, y: GY, r: 42, loreIdx: 5 },
      { id: 'ch2_hidden_soul', kind: 'hiddenSoulCh2', label: '画架竹台 · 拾取隐匿刀魄', x: 1000, y: GY - 118, r: 44 },
      { id: 'moran_altar', kind: 'moranAltar', label: '残卷墨池刀台 · 第十一铭【墨染】', x: 1825, y: GY - 76, r: 52 }
    ],
    portals: [
      { x: 36, y: GY, r: 42, toMap: 'hiiragi_town', toX: 110, toY: GY, label: '← 返回柊町', auto: true },
      { x: 2310, y: GY, r: 52, toMap: 'akaro_forge_city', toX: 95, toY: GY, label: '往赤炭炉城 →', auto: true }
    ],
    spawns: [
      { type: 'ashigaru', x: 820, y: GY },
      { type: 'archer', x: 1380, y: GY - 66 },
      { type: 'ashigaru', x: 1520, y: GY },
      { type: 'ashigaru', x: 2040, y: GY },
      { type: 'archer', x: 2120, y: GY }
    ]
  },

  // ================= 6. 赤炭炉城 · 火取古窑（火取长老炉翁 + 抉择 + 烛龙 + 饿鬼） =================
  akaro_forge_city: {
    id: 'akaro_forge_city',
    name: '赤炭炉城 · 火取古窑',
    bgKey: 'bg_akaro_forge',
    width: 3180,
    weather: 'ash',
    groundStyle: 'forge',
    ambientTint: 0x22120e,
    shrineX: 230,
    platforms: [
      { x: 520, y: GY - 68, w: 165, style: 'stone' },  // 古窑石栈 1
      { x: 960, y: GY - 64, w: 140, style: 'wood' },   // 吊桥跳台
      { x: 1180, y: GY - 122, w: 200, style: 'stone' },// 高窑锻台（烛龙供刀石台）
      { x: 1740, y: GY - 66, w: 145, style: 'stone' }, // 铁灰瓮城台
      { x: 2360, y: GY - 72, w: 180, style: 'wood' },  // 百鬼暗桩藏刃台（饿鬼）
      { x: 2740, y: GY - 62, w: 130, style: 'stone' }  // 东城门哨台
    ],
    puddles: [
      { x: 640, w: 120 },
      { x: 1580, w: 160 }
    ],
    props: [
      { type: 'torii', x: 95, y: GY, layer: 'back' },
      { type: 'shrine', x: 230, y: GY, layer: 'back' },
      { type: 'house', x: 460, y: GY, layer: 'back', glow: true },
      { type: 'lantern', x: 350, y: GY, layer: 'back', glow: true },
      { type: 'lantern', x: 680, y: GY, layer: 'back', glow: true },
      { type: 'bladeMound', x: 840, y: GY, layer: 'back' },
      { type: 'altar', x: 1280, y: GY - 122, layer: 'back', glow: true, glowTint: 0xf28238 }, // 烛龙刀台
      { type: 'lantern', x: 1210, y: GY - 122, layer: 'back', glow: true },
      { type: 'lantern', x: 1350, y: GY - 122, layer: 'back', glow: true },
      { type: 'house', x: 1620, y: GY, layer: 'back', glow: true },
      { type: 'bladeRack', x: 2390, y: GY - 72, layer: 'back', glow: true },
      { type: 'altar', x: 2460, y: GY - 72, layer: 'back', glow: true, glowTint: 0xc92a3e },  // 饿鬼刀台
      { type: 'torii', x: 3020, y: GY, layer: 'back' },
      { type: 'lantern', x: 2940, y: GY, layer: 'back', glow: true },
      { type: 'pine', x: 1470, y: GY + 16, layer: 'front' },
      { type: 'bamboo', x: 2150, y: GY + 16, layer: 'front' }
    ],
    npcs: [
      { id: 'elder', name: '火取炉翁', title: '祖窑长老', sprite: 'elder', x: 470, y: GY, facing: -1, interact: 'npc_elder' }
    ],
    interactables: [
      { id: 'forge_shrine', kind: 'shrine', label: '祖炉神社（休整 / 供奉 20 铜钱）', x: 230, y: GY, r: 46 },
      { id: 'forge_mound', kind: 'mound', label: '听刀 · 赤炭祖碑', x: 840, y: GY, r: 42, loreIdx: 6 },
      { id: 'zhulong_altar', kind: 'zhulongAltar', label: '祖窑熔火台 · 第四铭【烛龙】', x: 1280, y: GY - 122, r: 52 },
      { id: 'egui_altar', kind: 'eguiAltar', label: '百鬼暗桩血匣 · 第八铭【饿鬼】', x: 2460, y: GY - 72, r: 52 }
    ],
    portals: [
      { x: 36, y: GY, r: 42, toMap: 'sumizome_hermitage', toX: 2210, toY: GY, label: '← 返回墨染旧庵', auto: true },
      { x: 3115, y: GY, r: 52, toMap: 'shirasagi_ferry', toX: 95, toY: GY, label: '往白鹭渡寒湖 →', auto: true }
    ],
    spawns: [
      { type: 'ashigaru', x: 760, y: GY },
      { type: 'archer', x: 1020, y: GY - 64 },
      { type: 'furnaceWarden', x: 1290, y: GY, uniqueId: 'forge_warden' },
      { type: 'ashigaru', x: 1790, y: GY },
      { type: 'archer', x: 1810, y: GY - 66 },
      { type: 'ashigaru', x: 2240, y: GY },
      { type: 'ashigaru', x: 2640, y: GY },
      { type: 'archer', x: 2800, y: GY - 62 }
    ]
  },

  // ================= 7. 白鹭渡 · 雾镜寒湖（渡船老翁 + 白鹭/蝉时雨/无垢 + Boss 炎镜终战） =================
  shirasagi_ferry: {
    id: 'shirasagi_ferry',
    name: '白鹭渡 · 雾镜寒湖',
    bgKey: 'bg_shirasagi_ferry',
    width: 3360,
    weather: 'snow',
    groundStyle: 'ice',
    ambientTint: 0x0e1928,
    shrineX: 230,
    bossTriggerX: 2260,
    bossArenaMinX: 2140,
    bossArenaMaxX: 3280,
    platforms: [
      { x: 640, y: GY - 62, w: 140, style: 'wood' },   // 寒汀断桥
      { x: 1060, y: GY - 118, w: 190, style: 'roof' }, // 枯禅钟楼飞檐（蝉时雨！）
      { x: 1580, y: GY - 68, w: 165, style: 'stone' }, // 雾镜残台（无垢！）
      { x: 2340, y: GY - 72, w: 120, style: 'wood' },  // Boss 战左湖木栈台
      { x: 2940, y: GY - 72, w: 120, style: 'wood' }   // Boss 战右湖木栈台
    ],
    puddles: [
      { x: 140, w: 380 },
      { x: 780, w: 420 },
      { x: 1460, w: 460 },
      { x: 2220, w: 940 }
    ],
    props: [
      { type: 'shrine', x: 230, y: GY, layer: 'back' },
      { type: 'lantern', x: 315, y: GY, layer: 'back', glow: true },
      { type: 'altar', x: 540, y: GY, layer: 'back', glow: true, glowTint: 0xc2ecff },         // 白鹭刀台
      { type: 'pine', x: 760, y: GY, layer: 'back' },
      { type: 'bladeMound', x: 920, y: GY, layer: 'back' },
      { type: 'altar', x: 1155, y: GY - 118, layer: 'back', glow: true, glowTint: 0xc6e89e },  // 蝉时雨刀台
      { type: 'lantern', x: 1090, y: GY - 118, layer: 'back', glow: true },
      { type: 'altar', x: 1660, y: GY - 68, layer: 'back', glow: true, glowTint: 0xffffff },   // 无垢刀台
      { type: 'lantern', x: 1600, y: GY - 68, layer: 'back', glow: true },
      { type: 'shrine', x: 1990, y: GY, layer: 'back' },                                        // Boss 前重整寒祠
      { type: 'lantern', x: 2065, y: GY, layer: 'back', glow: true },
      { type: 'torii', x: 2150, y: GY, layer: 'back' },                                         // 湖心红鸟居（Boss 竞技场入口）
      { type: 'lantern', x: 2560, y: GY, layer: 'back', glow: true },
      { type: 'lantern', x: 3060, y: GY, layer: 'back', glow: true },
      { type: 'sakura', x: 3230, y: GY, layer: 'back' }
    ],
    npcs: [
      { id: 'ferryman', name: '渡船老翁', title: '寒湖守渡人', sprite: 'ferryman', x: 400, y: GY, facing: -1, interact: 'npc_ferryman' }
    ],
    interactables: [
      { id: 'ferry_shrine', kind: 'shrine', label: '白鹭寒社（休整 / 供奉 20 铜钱）', x: 230, y: GY, r: 46 },
      { id: 'bailu_altar', kind: 'bailuAltar', label: '寒汀冰石台 · 第五铭【白鹭】', x: 540, y: GY, r: 48 },
      { id: 'ferry_mound', kind: 'mound', label: '听刀 · 断船残碑', x: 920, y: GY, r: 42, loreIdx: 7 },
      { id: 'chanshiyu_altar', kind: 'chanshiyuAltar', label: '枯禅风铃台 · 第六铭【蝉时雨】', x: 1155, y: GY - 118, r: 52 },
      { id: 'wugou_altar', kind: 'wugouAltar', label: '雾镜净石台 · 第七铭【无垢】', x: 1660, y: GY - 68, r: 52 },
      { id: 'ferry_boss_shrine', kind: 'shrine', label: '鸟居前寒祠（Boss 战前休整）', x: 1990, y: GY, r: 48 },
      { id: 'enkyo_aftermath', kind: 'enkyoAftermath', label: '面对寒湖跪地的炎镜（第二章抉择）', x: 2780, y: GY, r: 60, requireFlag: 'bossEnkyoDefeated' }
    ],
    portals: [
      { x: 36, y: GY, r: 42, toMap: 'akaro_forge_city', toX: 3010, toY: GY, label: '← 返回赤炭炉城', auto: true }
    ],
    spawns: [
      { type: 'ashigaru', x: 840, y: GY },
      { type: 'archer', x: 1120, y: GY - 118 },
      { type: 'ashigaru', x: 1380, y: GY },
      { type: 'monk', x: 1790, y: GY, uniqueId: 'ferry_monk' }
    ]
  }
};
