// ============================================================================
// 《霜见刀谭》霜见国全境舆图数据（含第一章实装区域 + 第二/三章未解锁区域）
// ============================================================================

export const WORLD_MAP_REGIONS = [
  {
    id: 'hiiragi_town',
    stageId: 'hiiragi_town',
    name: '柊町 · 焦土长街',
    chapter: '第一章',
    playable: true,
    x: 24,
    y: 74,
    icon: '町',
    desc: '蚀月大火后的刀守故镇。西有古神社与火取铁铺，东通演武道场，北鸟居直指锈钟堂。',
    unlockHint: '初始已解锁区域',
    blades: ['cangfeng'],
    landmarks: ['镇口古神社', '火取铁铺（千代）', '小铃与藤九郎', '东侧演武场', '北侧朱红鸟居']
  },
  {
    id: 'ukoku_ridge',
    stageId: 'ukoku_ridge',
    name: '雨哭岭 · 断桥古道',
    chapter: '第一章',
    playable: true,
    x: 49,
    y: 70,
    icon: '岭',
    desc: '常年落雨的山腰古道。山祠沉眠着旧刃【断水】，断桥东侧由铁伞僧把守，最东端瀑布立着空刀架。',
    unlockHint: '自柊町东侧出口向东踏入即可探索',
    blades: ['dansui'],
    landmarks: ['雨哭岭山祠（断水）', '西侧隐蔽古祠（刀魄）', '竹林断桥（铁伞僧）', '东端瀑布空刀架']
  },
  {
    id: 'waterfall_cave',
    stageId: 'waterfall_cave',
    name: '瀑布暗洞 · 百鬼刀冢',
    chapter: '第一章 · 隐藏',
    playable: true,
    secretLockFlag: 'gotRustKey',
    x: 67,
    y: 80,
    icon: '洞',
    desc: '藏于大瀑布水幕后的幽暗紫雾石窟，百鬼刀会曾在此供奉无铭短刃【夜刃】。',
    unlockHint: '击败雨哭岭精英【铁伞僧】取得【锈钥】后于瀑布空刀架开启',
    blades: ['yoruha'],
    landmarks: ['水幕锈锁入口', '百鬼刀冢石台（夜刃）']
  },
  {
    id: 'rust_bell_hall',
    stageId: 'rust_bell_hall',
    name: '锈钟堂 · 奉行本殿',
    chapter: '第一章 · 终幕',
    playable: true,
    secretLockFlag: 'inscriptionResolved',
    x: 34,
    y: 47,
    icon: '钟',
    desc: '灰烬奉行十文字驻守的古钟本殿。堂外石灯可随时重整，步入朱门将迎来第一章三阶段宿命决战。',
    unlockHint: '取得雨哭岭刀铭残片并返柊町与千代商议后启封北侧鸟居',
    blades: [],
    landmarks: ['堂外重整神社', '锈钟庭院（十文字 Boss）']
  },
  // ================= 以下为第二、三章未解锁区域（地图迷雾封印显示） =================
  {
    id: 'sumizome_hermitage',
    stageId: null,
    name: '墨染旧庵 · 残卷墨池',
    chapter: '第二章 · 未解锁',
    playable: false,
    x: 16,
    y: 44,
    icon: '墨',
    desc: '隐没在山岚竹海间的废画师草庵，黑池终年浮着未干的宿墨。传闻第 11 铭【墨染】静候于残卷深处。',
    unlockHint: '未解锁区域 · 需推进至第二章《百炉百鬼》开启（可在【十二刀谱】提前试刃墨染）',
    blades: ['moran'],
    landmarks: ['残卷墨池', '枯笔碑林', '画师旧斋']
  },
  {
    id: 'akaro_forge_city',
    stageId: null,
    name: '赤炭炉城 · 火取古窑',
    chapter: '第二章 · 未解锁',
    playable: false,
    x: 56,
    y: 42,
    icon: '炉',
    desc: '火取一门世代铸刃的赤红山城，如今被幕府灰烬兵团封锁。熔炉深处回响着【烛龙】的余烬低鸣。',
    unlockHint: '未解锁区域 · 第二章《百炉百鬼》主线解锁',
    blades: ['zhulong', 'egui'],
    landmarks: ['祖炉熔火井', '铁灰瓮城', '百鬼暗桩']
  },
  {
    id: 'shirasagi_ferry',
    stageId: null,
    name: '白鹭渡 · 雾镜寒湖',
    chapter: '第二章 · 未解锁',
    playable: false,
    x: 78,
    y: 52,
    icon: '镜',
    desc: '冰雾弥漫的江渡与镜谷，寒鸦落于古寺风铃。传闻【白鹭】、【蝉时雨】与【无垢】散落于渡口与钟楼。',
    unlockHint: '未解锁区域 · 第二章《百炉百鬼》支线与主线解锁',
    blades: ['bailu', 'chanshiyu', 'wugou'],
    landmarks: ['寒江古渡', '枯禅钟楼', '雾镜幽谷']
  },
  {
    id: 'sakura_moon_hill',
    stageId: null,
    name: '樱月古丘 · 散华神木',
    chapter: '第三章 · 未解锁',
    playable: false,
    x: 74,
    y: 23,
    icon: '樱',
    desc: '终年笼罩在绯夜樱满月下的古丘神木，花瓣逆风悬停于蚀月光中。第 12 铭【樱花斩】便插于神木根下。',
    unlockHint: '未解锁区域 · 需推进至第三章《无锋之夜》开启（可在【十二刀谱】提前试刃樱花斩）',
    blades: ['sakura', 'shanlan'],
    landmarks: ['风折古道', '散华神木', '樱满月祭坛']
  },
  {
    id: 'mufeng_keep',
    stageId: null,
    name: '月见天守 · 无锋终境',
    chapter: '第三章 · 终局未解锁',
    playable: false,
    x: 42,
    y: 18,
    icon: '蝕',
    desc: '矗立在蚀月正下方的幕府最高天守。万刀熔炉正在此日夜吞噬刀铭，一切记忆与抉择都将在此终结。',
    unlockHint: '未解锁区域 · 第三章终局主线解锁',
    blades: ['shiliuye'],
    landmarks: ['天守回廊', '十六夜断桥', '无锋铸炉大殿']
  }
];

export const WORLD_MAP_ROUTES = [
  { from: 'hiiragi_town', to: 'ukoku_ridge', unlockedBy: 'always' },
  { from: 'ukoku_ridge', to: 'waterfall_cave', unlockedBy: 'gotRustKey' },
  { from: 'hiiragi_town', to: 'rust_bell_hall', unlockedBy: 'inscriptionResolved' },
  { from: 'hiiragi_town', to: 'sumizome_hermitage', unlockedBy: 'future' },
  { from: 'rust_bell_hall', to: 'akaro_forge_city', unlockedBy: 'future' },
  { from: 'ukoku_ridge', to: 'akaro_forge_city', unlockedBy: 'future' },
  { from: 'akaro_forge_city', to: 'shirasagi_ferry', unlockedBy: 'future' },
  { from: 'shirasagi_ferry', to: 'sakura_moon_hill', unlockedBy: 'future' },
  { from: 'akaro_forge_city', to: 'mufeng_keep', unlockedBy: 'future' },
  { from: 'sakura_moon_hill', to: 'mufeng_keep', unlockedBy: 'future' }
];
