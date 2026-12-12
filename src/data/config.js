// ============================================================================
// 《霜见刀谭》横版卷轴版 · 核心配置表（数值、色板、横版物理、刀谱、敌人与文案）
// ============================================================================

export const CONFIG = {
  // 逻辑虚拟高度固定 360px，宽度随屏幕比例全屏自适应（100vw × 100vh 无黑边）
  VIRTUAL_H: 360,
  GROUND_Y: 304,
  FIXED_DT: 1 / 60,
  MAX_PARTICLES: 360,

  // 24 色限定和风墨绘色板
  PALETTE: {
    inkBlack: '#0d0d12',
    charcoal: '#181a22',
    slate: '#282c38',
    ash: '#434958',
    mist: '#6d7482',
    silver: '#a3a8b0',
    bone: '#d8d4c8',
    washi: '#ebe5d5',
    vermilionDark: '#6b1d1c',
    vermilion: '#b83227',
    crimson: '#e0533c',
    rustDark: '#4a281d',
    rust: '#7c462e',
    ochre: '#a86d48',
    indigoDark: '#172338',
    indigo: '#273e5c',
    waterDark: '#3d6382',
    water: '#699bb0',
    spray: '#9ec9d6',
    goldDark: '#9e7e3c',
    gold: '#d6b667',
    mossDark: '#2c3d2d',
    moss: '#4b6346',
    purple: '#5e3869'
  },

  // 横版物理参数（《Inari》式干脆跑跳动量、顶点滞空与 W+J 上斩伪二段跳）
  PHYSICS: {
    GRAVITY: 950,
    APEX_GRAVITY_MULT: 0.68, // 跳跃顶点轻微滞空，提升空中手感与节奏感
    APEX_VY_THRESH: 58,
    MAX_FALL_SPEED: 430,
    JUMP_VEL: -328,
    JUMP_CUT_MULT: 0.46,     // 松开跳跃键可变跳高
    COYOTE_TIME: 0.11,       // 离地土狼时间
    JUMP_BUFFER: 0.12,       // 落地前跳跃输入缓冲
    UPPERCUT_VY: -348,       // W+J 上斩向上突进初速（伪二段跳）
    UPPERCUT_VX: 118,        // W+J 上斩水平前冲速度
    UPPERCUT_DUR: 0.28,      // 上斩 5 帧动作时长
    UPPERCUT_DMG: 16,        // 上斩基础伤害
    GROUND_ACCEL: 1580,      // 地面起步加速度（干脆不打滑）
    GROUND_DECEL: 1380,      // 地面松键减速
    SKID_DECEL: 2450,        // 高速反向急刹减速度
    AIR_ACCEL: 1150          // 空中水平微调加速度
  },

  // 玩家战斗与手感参数（严格保留核心体验与原版平衡公式）
  PLAYER: {
    MAX_HP: 100,
    MAX_KI: 100,
    KI_REGEN_DELAY: 1.5,
    KI_REGEN_PER_SEC: 12,
    BASE_SPEED: 156,              // 横版奔跑移速（像素/秒）
    WALK_SPEED: 84,               // 慢行/潜行移速（8 帧行走循环）
    LIGHT_STEP_CD: 0.08,          // 单段轻斩间隔防狂按（避免按死 J 零间隔连发）
    COMBO_END_CD: 0.42,           // 4 段平 A 连招结束后的强制收招冷却（破除无限狂按 J）
    SHEATHE_SPEED_MULT: 1.10,     // 收刀移速 +10%
    SHEATHE_DMG_TAKEN_MULT: 1.25, // 收刀受击 +25%
    FENGYI_MAX: 3,
    FENGYI_INTERVAL: 1.2,
    DRAW_BASE_DMG: 18,
    DRAW_PER_STACK_DMG: 14,       // 18 + 14 * 层数（3层 = 60）
    IAI_FREEZE_DUR: 0.5,
    IAI_SLOWMO_DUR: 1.0,
    DODGE_INVULN: 0.22,
    DODGE_DUR: 0.22,
    DODGE_SPEED: 340,
    DODGE_CD: 0.8,
    PERFECT_DODGE_WINDOW: 0.18,
    SETSUNA_DUR: 0.9,
    SETSUNA_ENEMY_SCALE: 0.25,
    SETSUNA_CD: 3.5,
    HEAVY_DMG: 24,
    HEAVY_WINDUP: 0.50,
    HEAVY_RECOVERY: 0.24,
    HURT_STUN: 0.25,
    HURT_INVULN: 0.50,
    MED_HEAL: 40,
    MED_MAX: 3,
    MED_START: 2,
    MED_LOCK: 0.40,
    HITSTOP_LIGHT: 0.05,
    HITSTOP_HEAVY: 0.09,
    HITSTOP_IAI: 0.16,
    SHAKE_LIGHT: 3,
    SHAKE_HEAVY: 6,
    SHAKE_IAI: 12,
    FLASH_DUR: 0.10
  },

  // 三币经济配置
  ECONOMY: {
    COPPER_MAX: 999,
    SOUL_MAX: 99,
    FAME_MAX: 100,
    START_COPPER: 30,
    MED_PRICE: 15,
    INTEL_PRICE: 10,
    OFFER_PRICE: 20,
    FAME_DISCOUNT_THRESHOLD: 20,
    FAME_DISCOUNT_RATE: 0.9,
    APPRENTICE_DANSUI_DISCOUNT: 20,
    UPGRADE_COST: {
      2: { soul: 1, copper: 40 },
      3: { soul: 2, copper: 100 }
    },
    MATERIAL_PRICES: {
      ironScrap: { name: '残铁屑', price: 8, desc: '从灰烬足轻身上捡得的钝铁，可卖给千代回炉。' },
      ashCloth: { name: '灰烬布', price: 12, desc: '浸过焦烟与雨水的布片，刀匠用来拭油。' }
    }
  },

  // 三把可玩佩刀（横版招式、拔刀演出、刀技与刀语迥然不同）
  BLADES: {
    cangfeng: {
      id: 'cangfeng',
      slot: 1,
      name: '藏锋',
      title: '师父遗刀 · 均衡 / 居合',
      seal: '藏',
      colorPrimary: 0xebe5d5,
      colorEdge: 0x0d0d12,
      colorGlow: 0xe0533c,
      hexPrimary: '#ebe5d5',
      hexGlow: '#e0533c',
      lightDmg: [11, 13, 15, 22],
      lightSpeed: 1.0,
      lightRange: 48,
      heavyRange: 56,
      drawRange: 80,
      artName: '燕返',
      artDesc: '两段疾风交叉斩，可紧接拔刀斩后释放。',
      artCost: 25,
      artCd: 4.0,
      passiveName: '藏',
      passiveDesc: '收刀积锋意速度 +25%；满层拔刀斩伤害 +20%。',
      fengyiSpeedMult: 1.25,
      fullDrawBonus: 1.20,
      levelMult: [1, 1.0, 1.18, 1.36],
      voices: {
        sheathe: ['……收好。', '再等一拍。', '刃在鞘里，才听得清风。', '他握刀的手，比你的稳。'],
        kill: ['你又要拔我吗。', '又多了一个名字。', '血会冷。刀不会忘。', '够了。收刀。'],
        iai: ['——就是现在。', '这一下，像师父。'],
        bossP1: '十文字……刀铭还在他怀里。',
        bossP2: '别被灰烬迷惑。盯住本体。',
        bossP3: '他快碎了。收刀，等那一瞬。',
        death: '……手还是抖了。'
      }
    },
    dansui: {
      id: 'dansui',
      slot: 2,
      name: '断水',
      title: '山祠旧刃 · 重击 / 反击',
      seal: '断',
      colorPrimary: 0x699bb0,
      colorEdge: 0x9ec9d6,
      colorGlow: 0xd6b667,
      hexPrimary: '#699bb0',
      hexGlow: '#9ec9d6',
      lightDmg: [14, 17, 20, 28],
      lightSpeed: 0.88,
      lightRange: 56,
      heavyRange: 64,
      drawRange: 88,
      artName: '逆浪',
      artDesc: '0.6s 反击架式，受击免伤并放 50 伤穿透水波；未受击返还 50% 气。',
      artCost: 25,
      artCd: 6.0,
      counterDur: 0.60,
      counterDmg: 50,
      passiveName: '流水',
      passiveDesc: '对同一目标连续重击第 3 下激出穿透水刃波。',
      fengyiSpeedMult: 1.0,
      fullDrawBonus: 1.0,
      levelMult: [1, 1.0, 1.18, 1.36],
      voices: {
        sheathe: [
          '雨落三千，\n刀只取一滴。\n余下皆为多余。',
          '水归深潭，\n人归旧伞，\n锋芒暂眠。',
          '等潮来，\n莫追浪。\n静处自有雷声。'
        ],
        kill: [
          '他等的人没来。\n所以它一直在等。\n你又在等谁？',
          '浪过无痕，\n石上留湿，\n此身亦然。'
        ],
        iai: ['千雨归一，\n长堤崩雪。\n——断。', '潮至满盈，\n不得不倾。'],
        bossP1: '钟声沉底，\n灰烬难覆冷雨。\n守住脚步。',
        bossP2: '虚影如泡，\n真身在浪后。\n以静制躁。',
        bossP3: '铁雨倾盆，\n逆浪方见岸。',
        death: '水漫过肩，\n人沉入旧梦。'
      }
    },
    yoruha: {
      id: 'yoruha',
      slot: 3,
      name: '夜刃',
      title: '百鬼诱刃 · 速攻 / 背刺',
      seal: '夜',
      colorPrimary: 0x7c4a8a,
      colorEdge: 0xd8d4c8,
      colorGlow: 0xe0533c,
      hexPrimary: '#a67db8',
      hexGlow: '#e0533c',
      lightDmg: [9, 10, 12, 19],
      lightSpeed: 1.22,
      lightRange: 40,
      heavyRange: 46,
      drawRange: 68,
      artName: '无月',
      artDesc: '穿身闪影突进（0.3s 无敌）；击中背刺标记目标立即刷新冷却。',
      artCost: 30,
      artCd: 5.0,
      dashInvuln: 0.30,
      dashDmg: 24,
      passiveName: '夜行',
      passiveDesc: '背刺 +50%；完美闪避标记敌人，下一次攻击必暴击。',
      backstabMult: 1.50,
      critMult: 1.50,
      fengyiSpeedMult: 1.0,
      fullDrawBonus: 1.0,
      levelMult: [1, 1.0, 1.18, 1.36],
      voices: {
        sheathe: [
          '藏着干嘛？反正血味早就飘出去了。',
          '嘘，穿到他们背后去，那里软得很。',
          '别听那两把老骨头的。杀快一点，痛就追不上你。'
        ],
        kill: [
          '哎呀，这一下真干脆——我喜欢。',
          '死人可不会讲大道理，对吧？',
          '看，背后开个口子多省事。'
        ],
        iai: ['三道影，一命归——赏你的！', '眨眼了吗？晚咯。'],
        bossP1: '哟，大名鼎鼎的灰烬奉行。他的后背可真宽敞。',
        bossP2: '假的假的，戳一下就碎。别跟影子客气！',
        bossP3: '小心那道红刺——骗你的事多了，危险可从不骗你！',
        death: '喂喂，这就倒下了？我还没看够呢。'
      }
    },
    moran: {
      id: 'moran',
      slot: 4,
      name: '墨染',
      title: '残卷画刃 · 水墨 / 丝带连舞（零屏震）',
      seal: '墨',
      resourceName: '墨水',
      noShake: true,       // 全程无屏震，轻盈如墨水丝带
      moveSpeedMult: 1.06,
      comboEndCd: 0.28,
      colorPrimary: 0xf2ece0,
      colorEdge: 0x0d0d12,
      colorGlow: 0x262934,
      hexPrimary: '#f2ece0',
      hexGlow: '#cfd4dc',
      lightDmg: [9, 10, 11, 17],
      lightSpeed: 1.32,
      lightRange: 52,
      heavyRange: 58,
      drawRange: 118,
      artName: '游墨丝带',
      artDesc: '挥出三道如丝带般蜿蜒推进的墨水长绫，多段穿透且零震动，可取消招式后摇。',
      artCost: 25,
      artCd: 4.0,
      passiveName: '留墨速研',
      passiveDesc: 'U 键攒“墨水”全场最快（0.63s/滴）；攻击零屏震，普攻刀痕短暂留于原处消散；上斩化作一道笔直墨线；拔刀斩依次瞬发交错直墨痕。',
      fengyiSpeedMult: 1.90, // 按 U 键蓄力比任何其他刀都更快！
      fullDrawBonus: 1.15,
      levelMult: [1, 1.0, 1.18, 1.36],
      voices: {
        sheathe: ['研墨莫急，留白处自有锋芒。', '丝带未落，墨已成锋。', '听，笔锋正沾满这一池黑雨。'],
        kill: ['落笔无声，一圆相已成。', '浓淡恰好，多一滴便俗了。', '这一卷白纸，容不下多余的噪响。'],
        iai: ['——十道直墨，瞬息落卷。', '墨痕交错，无声断尘。'],
        bossP1: '奉行大人，你的铁甲太重——不如借墨水洗去火气。',
        bossP2: '影子也是墨，一笔便可抹平。',
        bossP3: '越急越乱。收刀速研，落笔莫抖。',
        death: '……墨干了。改日再续这一卷。'
      }
    },
    sakura: {
      id: 'sakura',
      slot: 5,
      name: '樱花斩',
      title: '散华晶刃 · 灵活飞旋 / 1-3-5 段位移',
      seal: '樱',
      resourceName: '樱魄',
      moveSpeedMult: 1.15, // 强调极致灵活与轻盈机动！
      comboEndCd: 0.30,
      colorPrimary: 0xf7b8cc,
      colorEdge: 0x6b2848,
      colorGlow: 0xffd7e6,
      hexPrimary: '#f7b8cc',
      hexGlow: '#ffd7e6',
      lightDmg: [10, 11, 13, 19],
      lightSpeed: 1.24,
      lightRange: 50,
      heavyRange: 56,
      drawRange: 92,
      artName: '花吹雪·旋舞',
      artDesc: '0.28s 无敌凌空飞旋穿斩，沿途悬停 3 朵旋转樱花刃涡并重置空中上斩。',
      artCost: 25,
      artCd: 4.5,
      passiveName: '飞樱双铭',
      passiveDesc: '移速 +15%、普攻附带飞旋花涡；命中叠双樱铭满 2 印盛放回 8 气；拔刀斩随樱魄层数打出 1 / 3 / 5 段连续飞旋位移斩！',
      fengyiSpeedMult: 1.12,
      fullDrawBonus: 1.18,
      levelMult: [1, 1.0, 1.18, 1.36],
      voices: {
        sheathe: ['花只开七日，\n随风旋舞方见春。', '风起前，\n樱已在刃上静候。', '莫停步，这一春才刚落第一瓣。'],
        kill: ['五瓣飞旋，刃上双樱又添一抹绯色。', '月圆时，它会替你记住这一刹春风。'],
        iai: ['五瓣飞樱——\n穿月旋舞，一斩留春！', '瞬华五闪，满月归鞘。'],
        bossP1: '铁钟太沉了。跟得上飞樱的脚步吗？',
        bossP2: '虚影追不上春风，一旋便散。',
        bossP3: '蚀月将倾，樱月犹明——与我共舞五拍。',
        death: '花未开尽……风便停了。'
      }
    }
  },

  // 全部十二把名刀总谱（全部配有 Nano Banana 统一低像素简约刀图）
  BLADE_CODEX: [
    { num: 1,  id: 'cangfeng', name: '藏锋',   seal: '藏', role: '均衡 / 居合',     chapter: '第一章',         regionId: 'hiiragi_town',       playable: true,  portrait: 'blade_cangfeng', unlockHint: '开场初始持有（师父柊一刀斋遗刀）', summary: '360° 环形墨斩；刀技【燕返】可接在拔刀斩后；收刀积锋意 +25%。' },
    { num: 2,  id: 'dansui',   name: '断水',   seal: '断', role: '重击 / 反击',     chapter: '第一章',         regionId: 'ukoku_ridge',        playable: true,  portrait: 'blade_dansui',   unlockHint: '推进主线抵达雨哭岭山祠必得',       summary: '宽扇水刃 + 3 层推进浪墙；刀技【逆浪】受击免伤放 50 伤穿透水波。' },
    { num: 3,  id: 'yoruha',   name: '夜刃',   seal: '夜', role: '速攻 / 背刺',     chapter: '第一章 · 隐藏',  regionId: 'waterfall_cave',     playable: true,  portrait: 'blade_yoruha',   unlockHint: '持铁伞僧【锈钥】开启雨哭岭瀑布暗洞', summary: '瞬移折斩 + 3 紫影合斩；刀技【无月】穿身无敌，命中夜标立即刷新冷却。' },
    { num: 4,  id: 'zhulong',  name: '烛龙',   seal: '烛', role: '火焰 / 蓄力破甲', chapter: '第二章 · 待解锁', regionId: 'akaro_forge_city',   playable: false, portrait: 'blade_zhulong',  unlockHint: '第二章【赤炭炉城】击败炉守将领解锁', summary: '纵劈裂地火线与三段熔岩柱；刀技【焚昼】滞留火环融解敌盾。' },
    { num: 5,  id: 'bailu',    name: '白鹭',   seal: '鹭', role: '寒霜 / 中距牵制', chapter: '第二章 · 待解锁', regionId: 'shirasagi_ferry',    playable: false, portrait: 'blade_bailu',    unlockHint: '第二章【白鹭渡】冰湖渡船夫支线解锁', summary: '扇形冰羽冻结敌人；刀技【雪落无声】后撤留霜镜，对冻敌拔刀无视护甲。' },
    { num: 6,  id: 'chanshiyu',name: '蝉时雨', seal: '蝉', role: '音律 / 高频连段', chapter: '第二章 · 待解锁', regionId: 'shirasagi_ferry',    playable: false, portrait: 'blade_chanshiyu',unlockHint: '第二章【枯禅寺】钟楼风铃谜题解锁',   summary: '极速五连细斩与延时七道音裂；刀技【骤雨】声波打断全场远程蓄力。' },
    { num: 7,  id: 'wugou',    name: '无垢',   seal: '镜', role: '镜面 / 绝对弹反', chapter: '第二章 · 待解锁', regionId: 'shirasagi_ferry',    playable: false, portrait: 'blade_wugou',    unlockHint: '第二章【雾镜谷】饶恕迷途剑士解锁',   summary: '镜面刀幕双倍奉还弹道与斩击；刀技【明镜】精准映照敌重击致其失衡。' },
    { num: 8,  id: 'egui',     name: '饿鬼',   seal: '饿', role: '诅咒 / 以伤换血', chapter: '第二章 · 待解锁', regionId: 'akaro_forge_city',   playable: false, portrait: 'blade_egui',     unlockHint: '第二章【百鬼刀会暗桩】交易或强夺解锁', summary: '大弧斩按人数吸血；刀技【吞铭】斩杀瞬回生命并得 2 层锋意。' },
    { num: 9,  id: 'shanlan',  name: '山岚',   seal: '岚', role: '疾风 / 聚怪清场', chapter: '第三章 · 待解锁', regionId: 'sakura_moon_hill',   playable: false, portrait: 'blade_shanlan',  unlockHint: '第三章【风折古道】协守山村解锁',     summary: '旋身裂风涡流聚怪断敌；刀技【断崖风】跃起下劈掀飞并净空地形。' },
    { num: 10, id: 'shiliuye', name: '十六夜', seal: '月', role: '蚀月 / 时间操纵', chapter: '第三章 · 待解锁', regionId: 'mufeng_keep',        playable: false, portrait: 'blade_shiliuye', unlockHint: '第三章【月见天守】击败叛徒刀守解锁', summary: '3 层拔刀延展刹那至 2.2s；刀技【月蚀】时间冻结目标并延时结算总伤。' },
    { num: 11, id: 'moran',    name: '墨染',   seal: '墨', role: '水墨 / 丝带直墨', chapter: '第二章 · 待解锁', regionId: 'sumizome_hermitage', playable: true, previewUnlockable: true, portrait: 'blade_moran', emblemImg: 'vfx_moran_emblem3', unlockHint: '第二章【墨染旧庵】解锁（支持下方提前试刃）', summary: '攻击零屏震、普攻刀痕留于原地消散（无伤）；上斩为笔直墨线；U 键蓄墨全场最快；拔刀斩依次瞬发交错直墨痕，击杀浮现三阶圆相墨印。' },
    { num: 12, id: 'sakura',   name: '樱花斩', seal: '樱', role: '灵活飞旋 / 多段位移', chapter: '第三章 · 待解锁', regionId: 'sakura_moon_hill',   playable: true, previewUnlockable: true, portrait: 'blade_sakura', unlockHint: '第三章【樱月古丘】解锁（支持下方提前试刃）', summary: '移速 +15% 强调灵活飞旋；拔刀斩随樱魄层数打出 1 / 3 / 5 段连续飞旋瞬身位移斩；被动【飞樱双铭】满 2 印盛放回 8 气；3 层居合映出像素樱满月。' }
  ],

  // 敌人与 Boss 配置
  ENEMIES: {
    ashigaru: {
      id: 'ashigaru',
      name: '灰烬足轻',
      maxHp: 40,
      speed: 72,
      dmg: 14,
      windup: 0.48,
      activeDur: 0.14,
      recovery: 0.72,
      attackRange: 46,
      detectRange: 230,
      copperMin: 3,
      copperMax: 8
    },
    archer: {
      id: 'archer',
      name: '弓取',
      maxHp: 30,
      speed: 78,
      dmg: 12,
      windup: 0.66,
      activeDur: 0.10,
      recovery: 1.15,
      preferredMin: 115,
      preferredMax: 240,
      arrowSpeed: 260,
      detectRange: 290,
      copperMin: 3,
      copperMax: 8
    },
    monk: {
      id: 'monk',
      name: '铁伞僧',
      isElite: true,
      maxHp: 70,
      speed: 58,
      dmg: 18,
      windup: 0.56,
      activeDur: 0.18,
      recovery: 0.88,
      attackRange: 54,
      detectRange: 250,
      guardBreakDur: 1.8,
      copperMin: 15,
      copperMax: 15
    },
    boss: {
      id: 'boss',
      name: '灰烬奉行 · 十文字',
      isBoss: true,
      maxHp: 300,
      speed: 96,
      p2Ratio: 0.66,
      p3Ratio: 0.30,
      iaiDmg: 22,
      iaiWindup: 0.55,
      crossDmg: 18,
      crossWindup: 0.45,
      thrustDmg: 28,
      thrustWindup: 0.58,
      rainDmg: 16,
      rainWindup: 0.72,
      staggerDur: 2.0,
      copperReward: 80,
      soulReward: 2
    },
    clone: {
      id: 'clone',
      name: '灰烬分身',
      maxHp: 1,
      speed: 92,
      dmg: 10,
      windup: 0.48,
      activeDur: 0.12,
      recovery: 0.80,
      attackRange: 44,
      detectRange: 380
    }
  },

  // 序章三屏文案
  PROLOGUE_SCREENS: [
    {
      step: '序 · 壹 / 叁',
      bgKey: 'title_eclipse',
      text: '霜见国每六十年一逢“蚀月”。\n月色如锈时，历战之刃皆会苏醒，忆起旧主之名；\n未得刀铭者，则化妖刀噬人。'
    },
    {
      step: '序 · 贰 / 叁',
      bgKey: 'bg_town',
      text: '幕府“灰烬奉行”颁行刀狩令，收缴万刀欲铸“无锋”。\n昨夜大火吞没柊町，十文字斩杀师父柊一刀斋，夺走镇町刀铭。\n临终之际，师父将拒绝出鞘的“藏锋”按进你掌心——\n“朔……别让刀替你记住。”'
    },
    {
      step: '序 · 叁 / 叁',
      bgKey: 'bg_boss',
      text: '灰烬尚温，细雨初落。\n你握住黑鞘，第一次听见铁刃深处传来低哑回响：\n“……你又要拔我吗。”'
    }
  ],

  INSCRIPTIONS: [
    '【刀铭残片 · 壹】\n“刀铭不是刻在刀茎上的字，是握刀的人咽下最后一口气时，留在铁里的那一点余温。”',
    '【刀铭残片 · 贰】\n“六十年前的蚀月之夜，两柄同门之刃踏入灰烬。一人封刀守町，一人披上奉行黑袍。”',
    '【刀铭残片 · 叁】\n“无锋若成，万刀尽哑。世间再无人记得血仇，也再无人记得自己曾爱过谁。”',
    '【刀铭残片 · 肆】\n“火取一门的炉火从不为幕府燃起。他们把最沉的一块铁，埋在了雨哭岭的流水下。”',
    '【刀铭残片 · 伍】\n“百鬼刀会从不铸刀。他们只在雨夜把无铭的刃抛给快死的人，看谁先咬住谁。”'
  ],

  INTEL_ITEMS: [
    {
      id: 'intel_monk',
      name: '情报：雨哭岭的铁伞僧',
      desc: '打听幕府精英的弱点与随身之物。',
      text: '千代压低声音：“竹林断桥守着个铁伞僧，正面轻斩全会被铁伞弹开。记住用【K 重斩】砸破他的伞架，或跳到他背后斩击！他腰间拴着一把生锈铜钥，和最东边的瀑布有关。”'
    },
    {
      id: 'intel_waterfall',
      name: '情报：瀑布后的空刀架',
      desc: '打听雨哭岭最东端瀑布的传闻。',
      text: '千代皱眉：“雨哭岭尽头的大瀑布后面藏着百鬼刀会的暗洞，水幕前立着半截空刀架。里面那把短刃嘴毒得很……拿了锈钥进去，可别全信它的话。”'
    },
    {
      id: 'intel_boss',
      name: '情报：十文字的居合破绽',
      desc: '打听灰烬奉行·十文字的刀路。',
      text: '千代叹气：“十文字和令师出自同门。他蹲身亮起金红闪光时便是居合突进——别硬扛，在刀锋及身前一瞬【L 闪避】踏入刹那，他会露出足足两息破绽，正好回敬三层拔刀斩。”'
    }
  ]
};
