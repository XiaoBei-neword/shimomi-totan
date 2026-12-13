// ============================================================================
// 《霜见刀谭》霜见国全境舆图数据
// 第一章 4 地 · 第二章《风岚听蝉》仅解锁 2 地（风岚竹岗 + 断风亭）· 后续章节迷雾封印
// ============================================================================

export const WORLD_MAP_REGIONS = [
  {
    id: 'hiiragi_town',
    stageId: 'hiiragi_town',
    name: '柊町 · 焦土长街',
    chapter: '第一章',
    playable: true,
    x: 22,
    y: 76,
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
    x: 47,
    y: 74,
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
    x: 68,
    y: 82,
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
    y: 56,
    icon: '钟',
    desc: '灰烬奉行十文字驻守的古钟本殿。堂外石灯可随时重整，步入朱门迎来第一章三阶段宿命决战。',
    unlockHint: '取得雨哭岭刀铭残片并返柊町与千代商议后启封北侧鸟居',
    blades: [],
    landmarks: ['堂外重整神社', '锈钟庭院（十文字 Boss）']
  },
  // ================= 第二章《风岚听蝉》：仅解锁两个地点（晴天淡绿中国武侠风） =================
  {
    id: 'fenglan_bamboo_ridge',
    stageId: 'fenglan_bamboo_ridge',
    name: '风岚竹岗 · 听蝉古径',
    chapter: '第二章 · 已开放',
    playable: true,
    secretLockFlag: 'chapter2Unlocked',
    x: 24,
    y: 38,
    icon: '竹',
    desc: '晴日日光穿竹而落的淡绿武侠竹海。拜访隐居于亭畔的绿袍【青岚师父】，承其指引依次领悟【蝉时雨】与野太刀【山岚】。',
    unlockHint: '通关第一章或自标题【直入第二章《风岚听蝉》】开启',
    blades: ['chanshiyu', 'shanlan'],
    landmarks: ['竹岗石祠', '亭畔拜访青岚师父', '听蝉风铃竹台（蝉时雨）', '风岚巨石岗（山岚）']
  },
  {
    id: 'duanfeng_pavilion',
    stageId: 'duanfeng_pavilion',
    name: '断风亭 · 听竹台',
    chapter: '第二章 · Boss 战',
    playable: true,
    secretLockFlag: 'duanfengUnlocked',
    x: 52,
    y: 34,
    icon: '亭',
    desc: '俯瞰晴空云海与万顷青竹的绝壁八角古亭。绿袍白刃的【青岚师父】立于云台之上，以三阶段「问风试刃」考校你的蝉鸣与山岚刀意。',
    unlockHint: '于风岚竹岗拜访青岚师父并领悟【蝉时雨】或【山岚】后，由东端石阶步入',
    blades: [],
    landmarks: ['听竹小祠', '断风亭云台（青岚师父 Boss）']
  },
  // ================= 后续章节未解锁迷雾区域 =================
  {
    id: 'sumizome_hermitage',
    stageId: null,
    name: '墨染旧庵 · 残卷墨池',
    chapter: '后续章节 · 未解锁',
    playable: false,
    x: 14,
    y: 20,
    icon: '墨',
    desc: '隐没山岚的废画师草庵，黑池终年浮着未干宿墨。第十一铭【墨染】静候于残卷深处。',
    unlockHint: '未解锁区域 · 后续章节开启（可在【十二刀谱】提前试刃墨染）',
    blades: ['moran'],
    landmarks: ['残卷墨池', '枯笔碑林']
  },
  {
    id: 'akaro_forge_city',
    stageId: null,
    name: '赤炭炉城 · 火取古窑',
    chapter: '第三章 · 未解锁',
    playable: false,
    x: 72,
    y: 44,
    icon: '炉',
    desc: '火取一门世代铸刃的赤红山城。熔炉深处回响着【烛龙】与百鬼暗桩【饿鬼】的低鸣。',
    unlockHint: '未解锁区域 · 第三章主线解锁',
    blades: ['zhulong', 'egui'],
    landmarks: ['祖炉熔火井', '百鬼暗桩']
  },
  {
    id: 'shirasagi_ferry',
    stageId: null,
    name: '白鹭渡 · 雾镜寒湖',
    chapter: '第三章 · 未解锁',
    playable: false,
    x: 84,
    y: 28,
    icon: '镜',
    desc: '冰雾弥漫的古渡与镜谷，传闻【白鹭】与【无垢】沉眠于寒湖彼岸。',
    unlockHint: '未解锁区域 · 第三章主线解锁',
    blades: ['bailu', 'wugou'],
    landmarks: ['寒江古渡', '雾镜幽谷']
  },
  {
    id: 'sakura_moon_hill',
    stageId: null,
    name: '樱月古丘 · 散华神木',
    chapter: '终章 · 未解锁',
    playable: false,
    x: 70,
    y: 22,
    icon: '樱',
    desc: '绯夜樱满月下的古丘神木，第十二铭【樱花斩】插于神木根下。',
    unlockHint: '未解锁区域 · 终章开启（可在【十二刀谱】提前试刃樱花斩）',
    blades: ['sakura'],
    landmarks: ['散华神木', '樱满月祭坛']
  },
  {
    id: 'mufeng_keep',
    stageId: null,
    name: '月见天守 · 无锋终境',
    chapter: '终章 · 未解锁',
    playable: false,
    x: 42,
    y: 23,
    icon: '蝕',
    desc: '矗立在蚀月正下方的幕府最高天守。万刀熔炉正在此运转，一切抉择终将汇归于此。',
    unlockHint: '未解锁区域 · 终章主线解锁',
    blades: ['shiliuye'],
    landmarks: ['天守回廊', '无锋铸炉大殿']
  }
];

export const WORLD_MAP_ROUTES = [
  { from: 'hiiragi_town', to: 'ukoku_ridge', unlockedBy: 'always' },
  { from: 'ukoku_ridge', to: 'waterfall_cave', unlockedBy: 'gotRustKey' },
  { from: 'hiiragi_town', to: 'rust_bell_hall', unlockedBy: 'inscriptionResolved' },
  { from: 'hiiragi_town', to: 'fenglan_bamboo_ridge', unlockedBy: 'chapter2Unlocked' },
  { from: 'fenglan_bamboo_ridge', to: 'duanfeng_pavilion', unlockedBy: 'duanfengUnlocked' },
  { from: 'duanfeng_pavilion', to: 'akaro_forge_city', unlockedBy: 'future' },
  { from: 'akaro_forge_city', to: 'shirasagi_ferry', unlockedBy: 'future' },
  { from: 'fenglan_bamboo_ridge', to: 'sumizome_hermitage', unlockedBy: 'future' },
  { from: 'shirasagi_ferry', to: 'sakura_moon_hill', unlockedBy: 'future' },
  { from: 'duanfeng_pavilion', to: 'mufeng_keep', unlockedBy: 'future' },
  { from: 'sakura_moon_hill', to: 'mufeng_keep', unlockedBy: 'future' }
];
