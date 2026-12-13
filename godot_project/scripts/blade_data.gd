extends Node
## 《霜见刀谭》Godot 4 完整核心数据层（Autoload: BladeData）
## 含：HD 和纸水墨主题与中文宋体 SystemFont、12 刀总谱、7 把可玩佩刀完整数值与刀语、
##     第一章 4 关 + 第二章《风岚听蝉》晴天武侠竹林 2 关全关卡定义、敌人/Boss 数值与全境舆图

const GROUND_Y := 264.0
const PLAYER_MAX_HP := 100
const PLAYER_MAX_KI := 100.0
const KI_REGEN_DELAY := 1.5
const KI_REGEN_RATE := 14.0
const MED_HEAL := 40
const MED_MAX := 3
const MED_PRICE := 15
const OFFERING_PRICE := 20
const INTEL_PRICE := 10
const FAME_DISCOUNT_THRESHOLD := 20
const FAME_DISCOUNT_RATE := 0.90

var _tex_cache := {}
var _ui_font: SystemFont = null
var _ui_theme: Theme = null

func load_tex(res_path: String) -> Texture2D:
	if res_path.is_empty():
		return null
	if _tex_cache.has(res_path):
		return _tex_cache[res_path]
	if ResourceLoader.exists(res_path):
		var r = load(res_path)
		if r is Texture2D:
			_tex_cache[res_path] = r
			return r
	var abs_path: String = ProjectSettings.globalize_path(res_path)
	var img := Image.new()
	if img.load(abs_path) == OK:
		var tex := ImageTexture.create_from_image(img)
		_tex_cache[res_path] = tex
		return tex
	return null

func get_ui_font() -> Font:
	if _ui_font == null:
		_ui_font = SystemFont.new()
		_ui_font.font_names = PackedStringArray([
			"Noto Serif SC", "Source Han Serif SC", "SimSun", "STSong",
			"NSimSun", "FangSong", "Microsoft YaHei UI", "Microsoft YaHei"
		])
		_ui_font.antialiasing = TextServer.FONT_ANTIALIASING_GRAY
		_ui_font.hinting = TextServer.HINTING_NORMAL
	return _ui_font

func make_panel_style(bg: Color, border: Color, border_w: int = 2, pad_x: int = 14, pad_y: int = 10) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(border_w)
	sb.content_margin_left = pad_x
	sb.content_margin_right = pad_x
	sb.content_margin_top = pad_y
	sb.content_margin_bottom = pad_y
	sb.shadow_color = Color(0.0, 0.0, 0.0, 0.45)
	sb.shadow_size = 6
	return sb

func make_btn_style(bg: Color, border: Color, border_w: int = 2) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(border_w)
	sb.content_margin_left = 16
	sb.content_margin_right = 16
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	return sb

func get_ui_theme() -> Theme:
	if _ui_theme != null:
		return _ui_theme
	var t := Theme.new()
	var f: Font = get_ui_font()
	t.default_font = f
	t.default_font_size = 16
	t.set_color("font_color", "Label", Color("#f2ece0"))
	t.set_color("font_color", "Button", Color("#f2ece0"))
	t.set_color("font_hover_color", "Button", Color("#fff6de"))
	t.set_color("font_pressed_color", "Button", Color("#ffd878"))
	t.set_color("font_disabled_color", "Button", Color("#767d8a"))
	t.set_stylebox("normal", "Button", make_btn_style(Color(0.09, 0.10, 0.14, 0.94), Color("#c9bda6"), 2))
	t.set_stylebox("hover", "Button", make_btn_style(Color(0.24, 0.11, 0.12, 0.96), Color("#e0533c"), 2))
	t.set_stylebox("pressed", "Button", make_btn_style(Color(0.36, 0.12, 0.12, 0.98), Color("#d6b667"), 2))
	t.set_stylebox("disabled", "Button", make_btn_style(Color(0.08, 0.09, 0.11, 0.65), Color("#464b56"), 1))
	t.set_stylebox("focus", "Button", make_btn_style(Color(0.20, 0.11, 0.12, 0.95), Color("#d6b667"), 2))
	_ui_theme = t
	return _ui_theme

const BLADE_ORDER := [
	"cangfeng", "dansui", "yoruha", "chanshiyu", "shanlan", "moran", "sakura"
]

const UPGRADE_COST := {
	2: {"soul": 1, "copper": 40},
	3: {"soul": 2, "copper": 100}
}

const BLADES := {
	"cangfeng": {
		"id": "cangfeng", "slot": 1, "num": 1, "name": "藏锋", "seal": "藏",
		"title": "师父遗刀 · 均衡 / 居合", "resource": "锋意",
		"smear_color": Color("#e0533c"), "hex_primary": "#ebe5d5", "hex_glow": "#e0533c",
		"no_shake": false, "speed_mult": 1.0, "light_speed": 1.0, "light_step_cd": 0.08, "combo_end_cd": 0.38,
		"light_dmg": [11, 13, 15, 22], "light_range": 48.0, "heavy_range": 56.0, "draw_range": 84.0,
		"fengyi_mult": 1.25, "full_draw_bonus": 1.20, "level_mult": [1.0, 1.0, 1.18, 1.36],
		"art_name": "燕返", "art_desc": "两段交叉墨斩，可紧接拔刀斩与平 A 后摇释放。",
		"art_cost": 25.0, "art_cd": 4.0,
		"passive_name": "藏", "passive_desc": "收刀积锋意速度 +25%；满层拔刀斩伤害 +20%。",
		"icon": "res://assets/blades/blade_cangfeng.png", "portrait": "res://assets/portraits/blade_cangfeng.jpg",
		"vfx": "res://assets/vfx/vfx_cangfeng_slash.png",
		"voices": {
			"sheathe": ["……收好。", "再等一拍。", "刃在鞘里，才听得清风。", "他握刀的手，比你的稳。"],
			"kill": ["你又要拔我吗。", "又多了一个名字。", "血会冷。刀不会忘。"],
			"iai": ["——就是现在。", "这一下，像师父。"],
			"bossP1": "十文字……刀铭还在他怀里。",
			"bossP2": "别被灰烬迷惑。盯住本体。",
			"bossP3": "他快碎了。收刀，等那一瞬。",
			"bossMasterP1": "青岚师父……这一招的起手，和柊一刀斋有三分神似。",
			"bossMasterP2": "竹影重重，莫被虚影乱了拍子。",
			"bossMasterP3": "好沉的晴岚之风——稳住呼吸，收刀待机。",
			"death": "……手还是抖了。"
		}
	},
	"dansui": {
		"id": "dansui", "slot": 2, "num": 2, "name": "断水", "seal": "断",
		"title": "山祠旧刃 · 重击 / 反击", "resource": "锋意",
		"smear_color": Color("#9ec9d6"), "hex_primary": "#699bb0", "hex_glow": "#9ec9d6",
		"no_shake": false, "speed_mult": 0.96, "light_speed": 0.88, "light_step_cd": 0.13, "combo_end_cd": 0.46,
		"light_dmg": [14, 17, 20, 28], "light_range": 56.0, "heavy_range": 64.0, "draw_range": 92.0,
		"fengyi_mult": 1.0, "full_draw_bonus": 1.0, "level_mult": [1.0, 1.0, 1.18, 1.36],
		"art_name": "逆浪", "art_desc": "0.6s 反击架式，受击免伤并放 50 伤穿透水波；未受击返还 50% 气。",
		"art_cost": 25.0, "art_cd": 6.0, "counter_dur": 0.60, "counter_dmg": 50,
		"passive_name": "流水", "passive_desc": "对同一目标连续重击第 3 下激出穿透水刃波。",
		"icon": "res://assets/blades/blade_dansui.png", "portrait": "res://assets/portraits/blade_dansui.jpg",
		"vfx": "res://assets/vfx/vfx_dansui_wave.png",
		"voices": {
			"sheathe": ["雨落三千，\n刀只取一滴。\n余下皆为多余。", "水归深潭，\n锋芒暂眠。"],
			"kill": ["他等的人没来。\n所以它一直在等。", "浪过无痕，\n此身亦然。"],
			"iai": ["千雨归一，\n长堤崩雪。\n——断。"],
			"bossP1": "钟声沉底，灰烬难覆冷雨。",
			"bossP2": "虚影如泡，以静制躁。",
			"bossP3": "铁雨倾盆，逆浪方见岸。",
			"bossMasterP1": "晴岚如潮，逆浪可试其深浅。",
			"bossMasterP2": "风针虽密，稳立架式皆可化去。",
			"bossMasterP3": "山风倾压而来，当以一浪止之。",
			"death": "水漫过肩，\n人沉入旧梦。"
		}
	},
	"yoruha": {
		"id": "yoruha", "slot": 3, "num": 3, "name": "夜刃", "seal": "夜",
		"title": "百鬼诱刃 · 速攻 / 背刺", "resource": "锋意",
		"smear_color": Color("#a67db8"), "hex_primary": "#a67db8", "hex_glow": "#d7bde2",
		"no_shake": false, "speed_mult": 1.08, "light_speed": 1.22, "light_step_cd": 0.05, "combo_end_cd": 0.28,
		"light_dmg": [9, 10, 12, 19], "light_range": 42.0, "heavy_range": 48.0, "draw_range": 74.0,
		"fengyi_mult": 1.0, "full_draw_bonus": 1.0, "level_mult": [1.0, 1.0, 1.18, 1.36],
		"art_name": "无月", "art_desc": "穿身闪影突进（0.3s 无敌）；击中背刺标记目标立即刷新冷却。",
		"art_cost": 30.0, "art_cd": 5.0, "dash_invuln": 0.30, "dash_dmg": 24,
		"passive_name": "夜行", "passive_desc": "背刺 +50%；完美闪避标记敌人，下一次攻击必暴击。",
		"icon": "res://assets/blades/blade_yoruha.png", "portrait": "res://assets/portraits/blade_yoruha.jpg",
		"vfx": "res://assets/vfx/vfx_yoruha_burst.png",
		"voices": {
			"sheathe": ["嘘，穿到他们背后去，那里软得很。", "杀快一点，痛就追不上你。"],
			"kill": ["哎呀，这一下真干脆——我喜欢。", "背后开个口子多省事。"],
			"iai": ["三道影，一命归——赏你的！"],
			"bossP1": "哟，灰烬奉行。他的后背可真宽敞。",
			"bossP2": "假的假的，戳一下就碎！",
			"bossP3": "小心那道红刺——危险可从不骗你！",
			"bossMasterP1": "青袍老前辈身法可真快，得绕到他背后才有戏。",
			"bossMasterP2": "分身别硬扛，穿身过去戳真身！",
			"bossMasterP3": "亮红光的那一下绝不能硬接，闪开再偷袭！",
			"death": "喂喂，这就倒下了？我还没看够呢。"
		}
	},
	"chanshiyu": {
		"id": "chanshiyu", "slot": 4, "num": 6, "name": "蝉时雨", "seal": "蝉",
		"title": "竹岗音刃 · 音律 / 疾雨连斩", "resource": "清响",
		"smear_color": Color("#b6f25c"), "hex_primary": "#b6f25c", "hex_glow": "#fff5a8",
		"no_shake": false, "speed_mult": 1.09, "light_speed": 1.50, "light_step_cd": 0.025, "combo_end_cd": 0.13,
		"light_dmg": [8, 9, 10, 17], "light_range": 48.0, "heavy_range": 54.0, "draw_range": 108.0,
		"fengyi_mult": 1.18, "full_draw_bonus": 1.18, "level_mult": [1.0, 1.0, 1.18, 1.36],
		"art_name": "骤雨", "art_desc": "翠竹金露共鸣爆发：震碎飞行弹道、打断敌方前摇并附带清响声波伤害！",
		"art_cost": 25.0, "art_cd": 4.5,
		"passive_name": "余响", "passive_desc": "极短普攻间隔；每累计命中 4 次触发音裂余响并回 10 气；拔刀斩延时落 3/5/7 道音裂。",
		"icon": "res://assets/blades/blade_chanshiyu.png", "portrait": "res://assets/blades/blade_chanshiyu.png",
		"vfx": "res://assets/vfx/vfx_chanshiyu_slash.png",
		"voices": {
			"sheathe": ["晴竹风止时，夏蝉第一声便落在刃上。", "听拍子——一、二、三，第四响最清越。"],
			"kill": ["余响绕竹不散，来敌已伏。", "一阵蝉时雨，清脆来去，不染尘泥。"],
			"iai": ["——七响蝉鸣，急雨贯竹！", "声先于刃，刃落成雨！"],
			"bossP1": "听准拍子，莫被对方节奏带偏。",
			"bossP2": "一记【骤雨】，震散漫天寒针与虚影！",
			"bossP3": "别断拍子，用清响压住山风！",
			"bossMasterP1": "师父这一招起手极稳，听风声辨他虚实。",
			"bossMasterP2": "竹影与针雨袭来——放【骤雨】震散它们！",
			"bossMasterP3": "晴空骤雨，请师父品这一记七响蝉鸣！",
			"death": "蝉声……戛然而止了。"
		}
	},
	"shanlan": {
		"id": "shanlan", "slot": 5, "num": 9, "name": "山岚", "seal": "岚",
		"title": "野太刀 · 蓄风三变 / 耗气重斩", "resource": "岚风",
		"is_odachi": true, "hold_heavy_charge": true,
		"smear_color": Color("#6cb8e6"), "hex_primary": "#7ec4eb", "hex_glow": "#edf9ff",
		"no_shake": false, "speed_mult": 0.92, "light_speed": 0.62, "light_step_cd": 0.18, "combo_end_cd": 0.56,
		"light_dmg": [18, 22, 26, 36], "light_range": 66.0, "heavy_range": 78.0, "draw_range": 122.0,
		"fengyi_mult": 1.15, "full_draw_bonus": 1.25, "level_mult": [1.0, 1.0, 1.18, 1.36],
		"art_name": "断崖风 / 岚涡聚怪", "art_desc": "常规【I】跃劈断崖风；【U 蓄风后接 I】召出 20 帧苍蓝像素龙卷强力聚怪撕裂！",
		"art_cost": 25.0, "art_cd": 5.0,
		"passive_name": "野太刀 · 蓄风三变", "passive_desc": "不可入鞘，按【U】聚岚蓄风（0~3 层）：接 J 裂风波、接 I 龙卷聚怪、接 K 山岚崩岳斩；长按 K 持续耗气蓄力重斩！",
		"icon": "res://assets/blades/blade_shanlan.png", "portrait": "res://assets/blades/blade_shanlan.png",
		"vfx": "res://assets/vfx/vfx_shanlan_wave.png",
		"voices": {
			"sheathe": ["野太刀不归鞘，只以肩扛山风。", "风够厚了——选 J 裂风、I 聚怪，还是 K 崩岳？"],
			"kill": ["山风过岗，万竹低眉。", "重刃挟岚，何须多余花哨。"],
			"iai": ["——山岚崩岳，万风归一！", "裂风贯林，势不可挡！"],
			"bossP1": "蓄满一式苍岚重斩，正面砸开他的架势！",
			"bossP2": "分身散落？【U 蓄风 + I】一记岚涡全卷过来斩了！",
			"bossP3": "长按 K 倾气入刃，以真山岚正面破他！",
			"bossMasterP1": "青岚师父当年扛过我。今日看徒弟能蓄起几分山风！",
			"bossMasterP2": "虚影扰人——【蓄风 + I】卷成一团，再长按 K 一斩清场！",
			"bossMasterP3": "师父使出全力了！蓄风接 K，敬他一记山岚崩岳！",
			"death": "风散了……刃还是太沉吗。"
		}
	},
	"moran": {
		"id": "moran", "slot": 6, "num": 11, "name": "墨染", "seal": "墨",
		"title": "残卷画刃 · 水墨 / 丝带连舞（零屏震）", "resource": "墨水",
		"smear_color": Color("#222633"), "hex_primary": "#f2ece0", "hex_glow": "#cfd4dc",
		"no_shake": true, "speed_mult": 1.06, "light_speed": 1.32, "light_step_cd": 0.04, "combo_end_cd": 0.28,
		"light_dmg": [9, 10, 11, 17], "light_range": 52.0, "heavy_range": 58.0, "draw_range": 118.0,
		"fengyi_mult": 1.90, "full_draw_bonus": 1.15, "level_mult": [1.0, 1.0, 1.18, 1.36],
		"art_name": "游墨丝带", "art_desc": "挥出三道蜿蜒推进的穿透墨绫，零震动且可取消后摇。",
		"art_cost": 25.0, "art_cd": 4.0,
		"passive_name": "留墨速研", "passive_desc": "攒墨全场最快；全程零屏震；普攻留墨痕、上斩为直墨线、拔刀斩瞬发交错直墨痕。",
		"icon": "res://assets/blades/blade_moran.png", "portrait": "res://assets/portraits/blade_moran.jpg",
		"vfx": "res://assets/vfx/vfx_moran_ribbon.png",
		"voices": {
			"sheathe": ["研墨莫急，留白处自有锋芒。", "丝带未落，墨已成锋。"],
			"kill": ["落笔无声，一圆相已成。"],
			"iai": ["——十道直墨，瞬息落卷。"],
			"bossMasterP1": "晴日竹林如宣纸，正宜借师父剑势挥墨。",
			"death": "……墨干了。"
		}
	},
	"sakura": {
		"id": "sakura", "slot": 7, "num": 12, "name": "樱花斩", "seal": "樱",
		"title": "散华晶刃 · 灵活飞旋 / 1-3-5 段位移", "resource": "樱魄",
		"smear_color": Color("#f7b8cc"), "hex_primary": "#f7b8cc", "hex_glow": "#ffd7e6",
		"no_shake": false, "speed_mult": 1.15, "light_speed": 1.24, "light_step_cd": 0.05, "combo_end_cd": 0.30,
		"light_dmg": [10, 11, 13, 19], "light_range": 50.0, "heavy_range": 56.0, "draw_range": 130.0,
		"fengyi_mult": 1.12, "full_draw_bonus": 1.20, "level_mult": [1.0, 1.0, 1.18, 1.36],
		"art_name": "花吹雪", "art_desc": "0.25s 无敌穿斩并留樱花刃涡，兼具灵动与爆发。",
		"art_cost": 25.0, "art_cd": 4.5,
		"passive_name": "双樱飞旋", "passive_desc": "移速 +15%，拔刀斩随樱魄执行 1/3/5 段飞旋位移斩。",
		"icon": "res://assets/blades/blade_sakura.png", "portrait": "res://assets/portraits/blade_sakura.png",
		"vfx": "res://assets/vfx/vfx_sakura_slash.png",
		"voices": {
			"sheathe": ["花只开七日，随风旋舞方见春。"],
			"kill": ["花落人已远。"],
			"iai": ["——五瓣飞樱，樱满月现！"],
			"bossMasterP1": "青竹配落樱，请师父接这一舞！",
			"death": "春风……停了。"
		}
	}
}

const BLADE_CODEX := [
	{"num": 1, "id": "cangfeng", "name": "藏锋", "chapter": "第一章 · 初始", "playable": true, "role": "均衡 / 居合", "icon": "res://assets/blades/blade_cangfeng.png", "hint": "开场自带（师父柊一刀斋遗刀）"},
	{"num": 2, "id": "dansui", "name": "断水", "chapter": "第一章 · 雨哭岭", "playable": true, "role": "重击 / 反击", "icon": "res://assets/blades/blade_dansui.png", "hint": "雨哭岭供刀石台主线必得"},
	{"num": 3, "id": "yoruha", "name": "夜刃", "chapter": "第一章 · 隐藏洞", "playable": true, "role": "速攻 / 背刺", "icon": "res://assets/blades/blade_yoruha.png", "hint": "击破铁伞僧得锈钥，开瀑布暗洞取得"},
	{"num": 4, "id": "zhulong", "name": "烛龙", "chapter": "第三章 · 未解锁", "playable": false, "role": "火焰 / 破甲", "icon": "res://assets/blades/blade_zhulong.png", "hint": "后续章节 · 赤炭炉城封印"},
	{"num": 5, "id": "bailu", "name": "白鹭", "chapter": "第三章 · 未解锁", "playable": false, "role": "寒霜 / 牵制", "icon": "res://assets/blades/blade_bailu.png", "hint": "后续章节 · 白鹭渡封印"},
	{"num": 6, "id": "chanshiyu", "name": "蝉时雨", "chapter": "第二章 · 风岚竹岗", "playable": true, "role": "音律 / 翠竹金露疾斩", "icon": "res://assets/blades/blade_chanshiyu.png", "hint": "第二章拜访青岚师父得第一段指引后于【听蝉风铃竹台】请出"},
	{"num": 7, "id": "wugou", "name": "无垢", "chapter": "第三章 · 未解锁", "playable": false, "role": "镜面 / 弹反", "icon": "res://assets/blades/blade_wugou.png", "hint": "后续章节 · 雾镜谷封印"},
	{"num": 8, "id": "egui", "name": "饿鬼", "chapter": "第三章 · 未解锁", "playable": false, "role": "诅咒 / 嗜血", "icon": "res://assets/blades/blade_egui.png", "hint": "后续章节 · 百鬼暗桩封印"},
	{"num": 9, "id": "shanlan", "name": "山岚", "chapter": "第二章 · 风岚竹岗", "playable": true, "role": "野太刀 / 苍岚蓄风三变", "icon": "res://assets/blades/blade_shanlan.png", "hint": "取得蝉时雨后复命青岚师父得第二段指引，于【风岚巨石岗】请出"},
	{"num": 10, "id": "shiliuye", "name": "十六夜", "chapter": "终章 · 未解锁", "playable": false, "role": "蚀月 / 操时", "icon": "res://assets/blades/blade_shiliuye.png", "hint": "终章 · 月见天守封印"},
	{"num": 11, "id": "moran", "name": "墨染", "chapter": "先行试刃（可选）", "playable": true, "trial": true, "role": "水墨 / 零屏震直墨", "icon": "res://assets/blades/blade_moran.png", "hint": "可在十二刀谱一键先行试刃"},
	{"num": 12, "id": "sakura", "name": "樱花斩", "chapter": "先行试刃（可选）", "playable": true, "trial": true, "role": "飞旋 / 1-3-5 段位移", "icon": "res://assets/blades/blade_sakura.png", "hint": "可在十二刀谱一键先行试刃"}
]

const ENEMIES := {
	"dummy": {"name": "演武草人", "hp": 9999, "speed": 0.0, "dmg": 0, "windup": 9.0, "range": 0.0, "detect": 0.0, "copper": 0, "sheet": "grunt"},
	"ashigaru": {"name": "灰烬足轻", "hp": 42, "speed": 64.0, "dmg": 12, "windup": 0.45, "range": 42.0, "detect": 210.0, "copper": 6, "sheet": "grunt"},
	"archer": {"name": "弓取", "hp": 32, "speed": 56.0, "dmg": 10, "windup": 0.60, "range": 220.0, "detect": 260.0, "copper": 7, "sheet": "grunt", "ranged": true},
	"monk": {"name": "铁伞僧", "hp": 72, "speed": 54.0, "dmg": 18, "windup": 0.56, "range": 52.0, "detect": 240.0, "copper": 18, "sheet": "monk", "elite": true, "shield": true},
	"bambooGuardian": {"name": "听风护岗僧", "hp": 90, "speed": 62.0, "dmg": 18, "windup": 0.54, "range": 56.0, "detect": 260.0, "copper": 25, "sheet": "monk", "elite": true, "shield": true},
	"clone": {"name": "虚影分身", "hp": 1, "speed": 90.0, "dmg": 10, "windup": 0.48, "range": 42.0, "detect": 380.0, "copper": 0, "sheet": "grunt"},
	"boss": {"name": "灰烬奉行 · 十文字", "hp": 300, "speed": 96.0, "dmg": 22, "windup": 0.52, "range": 66.0, "detect": 480.0, "copper": 80, "souls": 2, "sheet": "boss_tenmonji", "is_boss": true},
	"bossMaster": {"name": "青岚师父 · 问风试刃", "hp": 360, "speed": 108.0, "dmg": 20, "windup": 0.48, "range": 68.0, "detect": 500.0, "copper": 100, "souls": 2, "sheet": "boss_master", "is_boss": true}
}

const PROLOGUE_SCREENS := [
	{"step": "序 · 壹 / 叁", "bg": "res://assets/backgrounds/title_eclipse.jpg",
	 "text": "霜见国每六十年一逢「蚀月」。\n月色如锈时，历战之刃皆会苏醒，忆起旧主之名；\n未得刀铭者，则化妖刀噬人。"},
	{"step": "序 · 贰 / 叁", "bg": "res://assets/backgrounds/bg_town.jpg",
	 "text": "幕府「灰烬奉行」颁行刀狩令，收缴万刀欲铸「无锋」。\n昨夜大火吞没柊町，十文字斩杀师父柊一刀斋，夺走镇町刀铭。\n临终之际，师父将拒绝出鞘的【藏锋】按进你掌心——\n「朔……别让刀替你记住。」"},
	{"step": "序 · 叁 / 叁", "bg": "res://assets/backgrounds/bg_boss.jpg",
	 "text": "灰烬尚温，细雨初落。\n你握住黑鞘，第一次听见铁刃深处传来低哑回响：\n「……你又要拔我吗。」"}
]

const INSCRIPTIONS := [
	"【刀铭残片 · 壹】\n「刀铭不是刻在刀茎上的字，是握刀的人咽下最后一口气时，留在铁里的那一点余温。」",
	"【刀铭残片 · 贰】\n「六十年前的蚀月之夜，两柄同门之刃踏入灰烬。一人封刀守町，一人披上奉行黑袍。」",
	"【刀铭残片 · 叁】\n「无锋若成，万刀尽哑。世间再无人记得血仇，也再无人记得自己曾爱过谁。」",
	"【刀铭残片 · 肆】\n「火取一门的炉火从不为幕府燃起。他们把最沉的一块铁，埋在了雨哭岭的流水下。」",
	"【刀铭残片 · 伍】\n「百鬼刀会从不铸刀。他们只在雨夜把无铭的刃抛给快死的人，看谁先咬住谁。」",
	"【刀铭残片 · 陆 · 晴竹听蝉】\n「晴日竹林无雨，却有蝉声如雨落。唯有心静者，方能于风铃三响间握住【蝉时雨】。」",
	"【刀铭残片 · 柒 · 山岚野太刀】\n「野太刀无鞘可入，亦不屑藏锋。扛之于肩，蓄苍岚为势，可裂风、可聚众、可崩岳。」"
]

const INTEL_ITEMS := [
	{"id": "intel_monk", "name": "情报：雨哭岭的铁伞僧", "desc": "打听幕府精英的弱点与随身之物。",
	 "text": "千代压低声音：「竹林断桥守着个铁伞僧，正面轻斩全会被铁伞弹开。用【K 重斩】砸破他的伞架，或跳到背后斩击！他腰间拴着生锈铜钥，和最东边的瀑布有关。」"},
	{"id": "intel_waterfall", "name": "情报：瀑布后的空刀架", "desc": "打听雨哭岭最东端瀑布的传闻。",
	 "text": "千代皱眉：「雨哭岭尽头大瀑布后面藏着百鬼刀会的暗洞，水幕前立着半截空刀架。拿了锈钥进去，就能找到短刃【夜刃】。」"}
]

const STAGES := {
	"hiiragi_town": {
		"id": "hiiragi_town", "name": "柊町 · 焦土长街", "bg": "res://assets/backgrounds/bg_town.jpg",
		"width": 2180.0, "weather": "drizzle", "ground_color": Color("#2a2c36"), "trim_color": Color("#4b5060"),
		"ambient": Color(0.08, 0.10, 0.16, 0.24), "shrine_x": 190.0,
		"platforms": [
			{"x": 470.0, "y": 196.0, "w": 148.0, "col": Color("#5c3a2b")},
			{"x": 960.0, "y": 206.0, "w": 112.0, "col": Color("#4a3a30")},
			{"x": 1470.0, "y": 202.0, "w": 120.0, "col": Color("#4a3a30")}
		],
		"npcs": [
			{"id": "chiyo", "name": "千代", "title": "火取刀匠", "sheet": "res://assets/sprites/npc_chiyo_sheet.png", "x": 560.0, "interact": "npc_chiyo"},
			{"id": "xiaoling", "name": "小铃", "title": "柊町少女", "sheet": "res://assets/sprites/npc_xiaoling_sheet.png", "x": 760.0, "interact": "npc_xiaoling"},
			{"id": "tokuro", "name": "藤九郎", "title": "老守夜人", "sheet": "res://assets/sprites/npc_tokuro_sheet.png", "x": 1190.0, "interact": "npc_tokuro"}
		],
		"interactables": [
			{"id": "town_shrine", "kind": "shrine", "label": "柊町神社（休整 / 供奉 20 铜钱）", "x": 190.0, "y": 264.0, "r": 50.0},
			{"id": "town_mound", "kind": "mound", "label": "听刀 · 焦土刀冢", "x": 340.0, "y": 264.0, "r": 44.0, "lore_idx": 0},
			{"id": "north_gate", "kind": "northGate", "label": "北鸟居 · 通往锈钟堂", "x": 900.0, "y": 264.0, "r": 50.0},
			{"id": "dojo_sign", "kind": "sign", "label": "阅读演武木牌", "x": 1430.0, "y": 264.0, "r": 42.0}
		],
		"portals": [
			{"x": 42.0, "to_map": "fenglan_bamboo_ridge", "to_x": 115.0, "label": "← 往风岚竹岗（第二章）", "req_flag": "chapter2Unlocked"},
			{"x": 2110.0, "to_map": "ukoku_ridge", "to_x": 95.0, "label": "往雨哭岭 →"}
		],
		"spawns": [
			{"type": "dummy", "x": 1580.0, "y": 264.0},
			{"type": "ashigaru", "x": 1810.0, "y": 264.0}
		]
	},
	"ukoku_ridge": {
		"id": "ukoku_ridge", "name": "雨哭岭 · 断崖雨道", "bg": "res://assets/backgrounds/bg_ridge.jpg",
		"width": 3260.0, "weather": "rain", "ground_color": Color("#212a30"), "trim_color": Color("#3b525a"),
		"ambient": Color(0.06, 0.11, 0.16, 0.28), "shrine_x": 1620.0,
		"platforms": [
			{"x": 430.0, "y": 206.0, "w": 120.0, "col": Color("#4a3e34")},
			{"x": 860.0, "y": 208.0, "w": 120.0, "col": Color("#48545c")},
			{"x": 1020.0, "y": 156.0, "w": 220.0, "col": Color("#48545c")},
			{"x": 1280.0, "y": 206.0, "w": 110.0, "col": Color("#4a3e34")},
			{"x": 1960.0, "y": 204.0, "w": 130.0, "col": Color("#4a3e34")},
			{"x": 2630.0, "y": 206.0, "w": 125.0, "col": Color("#48545c")}
		],
		"npcs": [
			{"id": "apprentice", "name": "学徒阿辰", "title": "铁铺学徒", "sheet": "res://assets/sprites/npc_apprentice_sheet.png", "x": 1220.0, "interact": "event_apprentice", "hide_flag": "apprenticeResolved"}
		],
		"interactables": [
			{"id": "xiaoling_blade_spot", "kind": "xiaolingBlade", "label": "泥中无铭胁差（支线）", "x": 750.0, "y": 264.0, "r": 46.0},
			{"id": "hidden_soul_shrine", "kind": "hiddenSoul", "label": "悬崖隐蔽古祠 · 拾取刀魄", "x": 1125.0, "y": 156.0, "r": 50.0},
			{"id": "ridge_shrine", "kind": "shrine", "label": "雨哭岭神社（休整 / 供奉 20 铜钱）", "x": 1620.0, "y": 264.0, "r": 50.0},
			{"id": "dansui_altar", "kind": "dansuiAltar", "label": "供刀石台 · 断水与刀铭", "x": 1790.0, "y": 264.0, "r": 54.0},
			{"id": "letter_lantern", "kind": "letterLantern", "label": "雨中山道石灯笼（支线）", "x": 2770.0, "y": 264.0, "r": 48.0},
			{"id": "waterfall_lock", "kind": "waterfallLock", "label": "瀑布空刀架与锈锁", "x": 3080.0, "y": 264.0, "r": 56.0}
		],
		"portals": [
			{"x": 42.0, "to_map": "hiiragi_town", "to_x": 2010.0, "label": "← 返回柊町"}
		],
		"spawns": [
			{"type": "ashigaru", "x": 380.0, "y": 264.0},
			{"type": "archer", "x": 490.0, "y": 206.0},
			{"type": "ashigaru", "x": 820.0, "y": 264.0},
			{"type": "ashigaru", "x": 1440.0, "y": 264.0},
			{"type": "archer", "x": 2020.0, "y": 204.0},
			{"type": "monk", "x": 2360.0, "y": 264.0, "unique_id": "ridge_monk"},
			{"type": "ashigaru", "x": 2860.0, "y": 264.0}
		]
	},
	"waterfall_cave": {
		"id": "waterfall_cave", "name": "瀑布暗洞 · 百鬼刀冢", "bg": "res://assets/backgrounds/bg_cave.jpg",
		"width": 1060.0, "weather": "cave", "ground_color": Color("#1d1724"), "trim_color": Color("#543a68"),
		"ambient": Color(0.11, 0.07, 0.16, 0.24), "shrine_x": 140.0,
		"platforms": [
			{"x": 420.0, "y": 208.0, "w": 160.0, "col": Color("#3c2e48")}
		],
		"npcs": [],
		"interactables": [
			{"id": "yoruha_altar", "kind": "yoruhaAltar", "label": "百鬼刀冢 · 短刃【夜刃】", "x": 810.0, "y": 264.0, "r": 58.0}
		],
		"portals": [
			{"x": 46.0, "to_map": "ukoku_ridge", "to_x": 2980.0, "label": "← 离开瀑布暗洞"}
		],
		"spawns": [
			{"type": "ashigaru", "x": 520.0, "y": 264.0}
		]
	},
	"rust_bell_hall": {
		"id": "rust_bell_hall", "name": "锈钟堂 · 奉行本殿", "bg": "res://assets/backgrounds/bg_boss.jpg",
		"width": 1460.0, "weather": "ash", "ground_color": Color("#241b1e"), "trim_color": Color("#7c352d"),
		"ambient": Color(0.11, 0.06, 0.08, 0.22), "shrine_x": 190.0,
		"boss_type": "boss", "boss_trigger_x": 500.0, "arena_min_x": 430.0, "arena_max_x": 1380.0,
		"platforms": [
			{"x": 560.0, "y": 206.0, "w": 120.0, "col": Color("#5c3a2b")},
			{"x": 1120.0, "y": 206.0, "w": 120.0, "col": Color("#5c3a2b")}
		],
		"npcs": [],
		"interactables": [
			{"id": "hall_shrine", "kind": "shrine", "label": "堂前小祠（休整 / 供奉 20 铜钱）", "x": 190.0, "y": 264.0, "r": 50.0},
			{"id": "boss_aftermath", "kind": "bossAftermath", "label": "面对裂钟下的十文字（第一章终局抉择）", "x": 910.0, "y": 264.0, "r": 66.0, "req_flag": "bossDefeated"}
		],
		"portals": [
			{"x": 42.0, "to_map": "hiiragi_town", "to_x": 900.0, "label": "← 返回柊町"}
		],
		"spawns": []
	},
	"fenglan_bamboo_ridge": {
		"id": "fenglan_bamboo_ridge", "name": "风岚竹岗 · 听蝉古径", "bg": "res://assets/backgrounds/bg_fenglan_bamboo.jpg",
		"width": 3260.0, "weather": "bamboo_sunny", "ground_color": Color("#384a3b"), "trim_color": Color("#78a876"),
		"ambient": Color(0.86, 0.95, 0.85, 0.06), "shrine_x": 195.0,
		"platforms": [
			{"x": 950.0, "y": 210.0, "w": 130.0, "col": Color("#5c4a34")},
			{"x": 1120.0, "y": 160.0, "w": 190.0, "col": Color("#4a6648")},
			{"x": 1620.0, "y": 208.0, "w": 135.0, "col": Color("#586e5d")},
			{"x": 2040.0, "y": 206.0, "w": 145.0, "col": Color("#5c4a34")},
			{"x": 2300.0, "y": 212.0, "w": 130.0, "col": Color("#5c4a34")},
			{"x": 2480.0, "y": 172.0, "w": 220.0, "col": Color("#4f6b7d")}
		],
		"npcs": [
			{"id": "master", "name": "青岚师父", "title": "风岚隐师（拜访请教）", "sheet": "res://assets/sprites/npc_master_sheet.png", "x": 490.0, "interact": "npc_master"}
		],
		"interactables": [
			{"id": "bamboo_shrine", "kind": "shrine", "label": "竹岗石祠（休整 / 供奉 20 铜钱）", "x": 195.0, "y": 264.0, "r": 50.0},
			{"id": "bamboo_mound", "kind": "mound", "label": "听刀 · 晴竹残碑", "x": 920.0, "y": 264.0, "r": 46.0, "lore_idx": 5},
			{"id": "chanshiyu_altar", "kind": "chanshiyuAltar", "label": "听蝉风铃竹台 · 第六铭【蝉时雨】", "x": 1215.0, "y": 160.0, "r": 56.0},
			{"id": "ch2_hidden_soul", "kind": "hiddenSoulCh2", "label": "晴岚石阶 · 拾取隐匿刀魄", "x": 1685.0, "y": 208.0, "r": 50.0},
			{"id": "shanlan_altar", "kind": "shanlanAltar", "label": "风岚巨石岗 · 第九铭野太刀【山岚】", "x": 2590.0, "y": 172.0, "r": 58.0},
			{"id": "duanfeng_gate", "kind": "duanfengGate", "label": "断风亭石阶 · 赴师父问风之约", "x": 3080.0, "y": 264.0, "r": 58.0}
		],
		"portals": [
			{"x": 42.0, "to_map": "hiiragi_town", "to_x": 115.0, "label": "← 返回柊町"}
		],
		"spawns": [
			{"type": "ashigaru", "x": 860.0, "y": 264.0},
			{"type": "archer", "x": 1170.0, "y": 160.0},
			{"type": "ashigaru", "x": 1420.0, "y": 264.0},
			{"type": "ashigaru", "x": 1840.0, "y": 264.0},
			{"type": "archer", "x": 2095.0, "y": 206.0},
			{"type": "bambooGuardian", "x": 2380.0, "y": 264.0, "unique_id": "bamboo_guardian"},
			{"type": "ashigaru", "x": 2810.0, "y": 264.0}
		]
	},
	"duanfeng_pavilion": {
		"id": "duanfeng_pavilion", "name": "断风亭 · 听竹台", "bg": "res://assets/backgrounds/bg_duanfeng_pavilion.jpg",
		"width": 1480.0, "weather": "bamboo_sunny", "ground_color": Color("#3b4c42"), "trim_color": Color("#7bb08a"),
		"ambient": Color(0.90, 0.96, 0.88, 0.05), "shrine_x": 185.0,
		"boss_type": "bossMaster", "boss_trigger_x": 520.0, "arena_min_x": 420.0, "arena_max_x": 1400.0,
		"platforms": [
			{"x": 560.0, "y": 206.0, "w": 125.0, "col": Color("#5c4a34")},
			{"x": 1120.0, "y": 206.0, "w": 125.0, "col": Color("#5c4a34")}
		],
		"npcs": [],
		"interactables": [
			{"id": "pavilion_shrine", "kind": "shrine", "label": "听竹小祠（战前休整 / 供奉 20 铜钱）", "x": 185.0, "y": 264.0, "r": 50.0},
			{"id": "master_aftermath", "kind": "masterAftermath", "label": "向青岚师父抱拳礼毕（第二章收束抉择）", "x": 930.0, "y": 264.0, "r": 68.0, "req_flag": "bossMasterDefeated"}
		],
		"portals": [
			{"x": 42.0, "to_map": "fenglan_bamboo_ridge", "to_x": 2960.0, "label": "← 返回风岚竹岗"}
		],
		"spawns": []
	}
}

const REGIONS := [
	{"id": "hiiragi_town", "stage": "hiiragi_town", "name": "柊町 · 焦土长街", "chapter": "第一章", "pos": Vector2(0.18, 0.76), "playable": true, "hint": "初始城镇（千代 / 小铃 / 藤九郎 / 演武场）"},
	{"id": "ukoku_ridge", "stage": "ukoku_ridge", "name": "雨哭岭 · 断桥古道", "chapter": "第一章", "pos": Vector2(0.45, 0.74), "playable": true, "hint": "野外古道（断水 / 阿辰 / 铁伞僧）"},
	{"id": "waterfall_cave", "stage": "waterfall_cave", "name": "瀑布暗洞 · 百鬼刀冢", "chapter": "第一章 · 隐藏", "pos": Vector2(0.68, 0.80), "playable": true, "lock_flag": "gotRustKey", "hint": "击败铁伞僧获锈钥开启（夜刃）"},
	{"id": "rust_bell_hall", "stage": "rust_bell_hall", "name": "锈钟堂 · 奉行本殿", "chapter": "第一章 · 终幕", "pos": Vector2(0.32, 0.56), "playable": true, "lock_flag": "inscriptionResolved", "hint": "交涉刀铭后启封（Boss 十文字）"},
	{"id": "fenglan_bamboo_ridge", "stage": "fenglan_bamboo_ridge", "name": "风岚竹岗 · 听蝉古径", "chapter": "第二章 · 晴天竹林", "pos": Vector2(0.56, 0.47), "playable": true, "lock_flag": "chapter2Unlocked", "hint": "拜访青岚师父得指引请出【蝉时雨 / 山岚】"},
	{"id": "duanfeng_pavilion", "stage": "duanfeng_pavilion", "name": "断风亭 · 听竹台", "chapter": "第二章 · Boss 战", "pos": Vector2(0.79, 0.42), "playable": true, "lock_flag": "duanfengUnlocked", "hint": "晴空云海八角木亭（青岚师父 · 问风试刃）"},
	{"id": "akaro_forge_city", "stage": "", "name": "赤炭炉城 · 火取古窑", "chapter": "后续章节 · 未解锁", "pos": Vector2(0.18, 0.28), "playable": false, "hint": "迷雾封印（烛龙 / 饿鬼）"},
	{"id": "shirasagi_ferry", "stage": "", "name": "白鹭渡 · 雾镜寒湖", "chapter": "后续章节 · 未解锁", "pos": Vector2(0.46, 0.24), "playable": false, "hint": "迷雾封印（白鹭 / 无垢）"},
	{"id": "mufeng_keep", "stage": "", "name": "月见天守 · 无锋终境", "chapter": "终章 · 未解锁", "pos": Vector2(0.72, 0.21), "playable": false, "hint": "迷雾封印（十六夜）"}
]
