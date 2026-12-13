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
      { x: 34, y: GY, r: 42, toMap: 'fenglan_bamboo_ridge', toX: 110, toY: GY, label: '← 山径 · 往风岚竹岗（第二章）', auto: true, requireFlag: 'chapter2Unlocked' },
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
  // ============ 第二章《风岚听蝉》：仅解锁两地 · 晴天淡绿中国武侠风 ============
  // ============ 只解锁两把刀：【蝉时雨】与野太刀【山岚】（拜访师父指引） ============
  // =========================================================================

  // ================= 5. 风岚竹岗 · 听蝉古径（拜访青岚师父 + 蝉时雨 + 山岚） =================
  fenglan_bamboo_ridge: {
    id: 'fenglan_bamboo_ridge',
    name: '风岚竹岗 · 听蝉古径',
    bgKey: 'bg_fenglan_bamboo',
    width: 3260,
    weather: 'bamboo_sunny',
    groundStyle: 'bamboo',
    ambientTint: 0xdff2d8,
    ambientAlpha: 0.08,
    shrineX: 195,
    platforms: [
      { x: 950, y: GY - 54, w: 130, style: 'wood' },   // 竹海木栈台（衔接听蝉竹亭）
      { x: 1120, y: GY - 104, w: 190, style: 'roof' }, // 听蝉风铃竹亭（第六铭【蝉时雨】！）
      { x: 1620, y: GY - 56, w: 135, style: 'stone' }, // 晴岚石阶（藏有隐匿刀魄 ×1）
      { x: 2040, y: GY - 58, w: 145, style: 'wood' },  // 竹岗高台
      { x: 2300, y: GY - 52, w: 130, style: 'wood' },  // 巨石前踏台（衔接风岚巨石岗）
      { x: 2480, y: GY - 92, w: 220, style: 'stone' }  // 风岚巨石岗（第九铭野太刀【山岚】！）
    ],
    puddles: [
      { x: 270, w: 120 },
      { x: 960, w: 140 },
      { x: 1860, w: 130 }
    ],
    props: [
      { type: 'shrine', x: 195, y: GY, layer: 'back' },
      { type: 'bamboo', x: 310, y: GY, layer: 'back' },
      { type: 'lantern', x: 430, y: GY, layer: 'back', glow: true },
      { type: 'bamboo', x: 660, y: GY, layer: 'back' },
      { type: 'bladeMound', x: 920, y: GY, layer: 'back' },
      { type: 'altar', x: 1215, y: GY - 104, layer: 'back', glow: true, glowTint: 0xb6f25c }, // 蝉时雨风铃刀台（翠竹金露）
      { type: 'lantern', x: 1150, y: GY - 104, layer: 'back', glow: true },
      { type: 'bladeMound', x: 1685, y: GY - 56, layer: 'back' },                              // 隐匿刀魄处
      { type: 'bamboo', x: 1920, y: GY, layer: 'back' },
      { type: 'altar', x: 2590, y: GY - 92, layer: 'back', glow: true, glowTint: 0x6cb8e6 },  // 山岚野太刀石台（苍岚云银）
      { type: 'lantern', x: 2515, y: GY - 92, layer: 'back', glow: true },
      { type: 'lantern', x: 2665, y: GY - 92, layer: 'back', glow: true },
      { type: 'torii', x: 3080, y: GY, layer: 'back' },
      { type: 'bamboo', x: 600, y: GY + 14, layer: 'front' },
      { type: 'bamboo', x: 1460, y: GY + 14, layer: 'front' },
      { type: 'bamboo', x: 2320, y: GY + 14, layer: 'front' }
    ],
    npcs: [
      { id: 'master', name: '青岚师父', title: '风岚隐师（拜访请教）', sprite: 'master', x: 490, y: GY, facing: -1, interact: 'npc_master' }
    ],
    interactables: [
      { id: 'bamboo_shrine', kind: 'shrine', label: '竹岗石祠（休整 / 供奉 20 铜钱）', x: 195, y: GY, r: 46 },
      { id: 'bamboo_mound', kind: 'mound', label: '听刀 · 晴竹残碑', x: 920, y: GY, r: 42, loreIdx: 5 },
      { id: 'chanshiyu_altar', kind: 'chanshiyuAltar', label: '听蝉风铃竹台 · 第六铭【蝉时雨】', x: 1215, y: GY - 104, r: 54 },
      { id: 'ch2_hidden_soul', kind: 'hiddenSoulCh2', label: '晴岚石阶 · 拾取隐匿刀魄', x: 1685, y: GY - 56, r: 46 },
      { id: 'shanlan_altar', kind: 'shanlanAltar', label: '风岚巨石岗 · 第九铭野太刀【山岚】', x: 2590, y: GY - 92, r: 56 },
      { id: 'duanfeng_gate', kind: 'duanfengGate', label: '断风亭石阶 · 赴师父问风之约', x: 3080, y: GY, r: 56 }
    ],
    portals: [
      { x: 36, y: GY, r: 42, toMap: 'hiiragi_town', toX: 110, toY: GY, label: '← 返回柊町', auto: true }
    ],
    spawns: [
      { type: 'ashigaru', x: 860, y: GY },
      { type: 'archer', x: 1170, y: GY - 104 },
      { type: 'ashigaru', x: 1420, y: GY },
      { type: 'ashigaru', x: 1840, y: GY },
      { type: 'archer', x: 2095, y: GY - 58 },
      { type: 'bambooGuardian', x: 2380, y: GY, uniqueId: 'bamboo_guardian' },
      { type: 'ashigaru', x: 2810, y: GY }
    ]
  },

  // ================= 6. 断风亭 · 听竹台（第二章 Boss 战地点：青岚师父 · 问风试刃） =================
  duanfeng_pavilion: {
    id: 'duanfeng_pavilion',
    name: '断风亭 · 听竹台',
    bgKey: 'bg_duanfeng_pavilion',
    width: 1480,
    weather: 'bamboo_sunny',
    groundStyle: 'pavilion',
    ambientTint: 0xe4f5de,
    ambientAlpha: 0.06,
    shrineX: 185,
    bossTriggerX: 520,
    bossArenaMinX: 420,
    bossArenaMaxX: 1400,
    platforms: [
      { x: 560, y: GY - 58, w: 125, style: 'wood' },
      { x: 1120, y: GY - 58, w: 125, style: 'wood' }
    ],
    puddles: [
      { x: 640, w: 160 },
      { x: 960, w: 160 }
    ],
    props: [
      { type: 'shrine', x: 185, y: GY, layer: 'back' },
      { type: 'lantern', x: 275, y: GY, layer: 'back', glow: true },
      { type: 'torii', x: 415, y: GY, layer: 'back' },
      { type: 'bamboo', x: 480, y: GY, layer: 'back' },
      { type: 'lantern', x: 540, y: GY, layer: 'back', glow: true },
      { type: 'lantern', x: 1275, y: GY, layer: 'back', glow: true },
      { type: 'bamboo', x: 1365, y: GY, layer: 'back' }
    ],
    npcs: [],
    interactables: [
      { id: 'pavilion_shrine', kind: 'shrine', label: '听竹小祠（战前休整 / 供奉 20 铜钱）', x: 185, y: GY, r: 48 },
      { id: 'master_aftermath', kind: 'masterAftermath', label: '向青岚师父抱拳礼毕（第二章收束抉择）', x: 930, y: GY, r: 62, requireFlag: 'bossMasterDefeated' }
    ],
    portals: [
      { x: 36, y: GY, r: 42, toMap: 'fenglan_bamboo_ridge', toX: 2980, toY: GY, label: '← 返回风岚竹岗', auto: true }
    ],
    spawns: []
  }
};
