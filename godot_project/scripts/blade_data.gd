extends Node
## 《霜见刀谭》Godot 4 十二名刀数据与霜见国全境舆图配置（Autoload: BladeData）
## 第二章《风岚听蝉》精炼重构：晴天淡绿武侠竹林「风岚竹岗」与「断风亭」，仅实装蝉时雨 / 山岚两把新章主刀 + 墨染 / 樱花斩先行试刃

var _tex_cache := {}

func load_tex(res_path: String) -> Texture2D:
	if _tex_cache.has(res_path):
		return _tex_cache[res_path]
	if ResourceLoader.exists(res_path):
		var r := load(res_path)
		if r is Texture2D:
			_tex_cache[res_path] = r
			return r
	var abs_path := ProjectSettings.globalize_path(res_path)
	var img := Image.new()
	if img.load(abs_path) == OK:
		var tex := ImageTexture.create_from_image(img)
		_tex_cache[res_path] = tex
		return tex
	return null

const BLADE_ORDER := [
	"cangfeng", "dansui", "yoruha", "chanshiyu", "shanlan", "moran", "sakura"
]

const BLADES := {
	"cangfeng": {
		"num": 1, "name": "藏锋", "seal": "藏", "role": "均衡 / 居合", "resource": "锋意",
		"smear_color": Color("#e0533c"), "no_shake": false, "speed_mult": 1.0, "fengyi_mult": 1.25, "combo_end_cd": 0.40,
		"icon": "res://assets/blades/blade_cangfeng.png", "vfx": "res://assets/vfx/vfx_cangfeng_slash.png",
		"voice_sheathe": "……收好。刃在鞘里，才听得清风。", "unlocked_default": true
	},
	"dansui": {
		"num": 2, "name": "断水", "seal": "断", "role": "重击 / 反击", "resource": "锋意",
		"smear_color": Color("#9ec9d6"), "no_shake": false, "speed_mult": 0.96, "fengyi_mult": 1.0, "combo_end_cd": 0.46,
		"icon": "res://assets/blades/blade_dansui.png", "vfx": "res://assets/vfx/vfx_dansui_wave.png",
		"voice_sheathe": "雨落三千，刀只取一滴。", "unlocked_default": true
	},
	"yoruha": {
		"num": 3, "name": "夜刃", "seal": "夜", "role": "速攻 / 背刺", "resource": "锋意",
		"smear_color": Color("#a67db8"), "no_shake": false, "speed_mult": 1.08, "fengyi_mult": 1.0, "combo_end_cd": 0.28,
		"icon": "res://assets/blades/blade_yoruha.png", "vfx": "res://assets/vfx/vfx_yoruha_burst.png",
		"voice_sheathe": "嘘，穿到他们背后去。", "unlocked_default": true
	},
	"zhulong": {
		"num": 4, "name": "烛龙", "seal": "烛", "role": "火焰 / 蓄力破甲", "resource": "锋意",
		"smear_color": Color("#f28238"), "icon": "res://assets/blades/blade_zhulong.png", "unlocked_default": false, "chapter": "后续章节 · 赤炭炉城"
	},
	"bailu": {
		"num": 5, "name": "白鹭", "seal": "鹭", "role": "寒霜 / 中距牵制", "resource": "锋意",
		"smear_color": Color("#c2ecff"), "icon": "res://assets/blades/blade_bailu.png", "unlocked_default": false, "chapter": "后续章节 · 白鹭渡"
	},
	"chanshiyu": {
		"num": 6, "name": "蝉时雨", "seal": "蝉", "role": "音律 / 竹雨残响", "resource": "清响",
		"smear_color": Color("#b6f25c"), "no_shake": false, "speed_mult": 1.09, "light_speed": 1.50, "light_step_cd": 0.025, "fengyi_mult": 1.18, "combo_end_cd": 0.13,
		"icon": "res://assets/blades/blade_chanshiyu.png", "vfx": "res://assets/vfx/vfx_chanshiyu_slash.png",
		"voice_sheathe": "晴日竹梢蝉鸣止，清响落作骤雨声。", "unlocked_default": true, "chapter": "第二章 · 风岚竹岗"
	},
	"wugou": {
		"num": 7, "name": "无垢", "seal": "镜", "role": "镜面 / 绝对弹反", "resource": "锋意",
		"smear_color": Color("#f4f7fb"), "icon": "res://assets/blades/blade_wugou.png", "unlocked_default": false, "chapter": "后续章节 · 雾镜谷"
	},
	"egui": {
		"num": 8, "name": "饿鬼", "seal": "饿", "role": "诅咒 / 以伤换血", "resource": "锋意",
		"smear_color": Color("#c92a3e"), "icon": "res://assets/blades/blade_egui.png", "unlocked_default": false, "chapter": "后续章节 · 百鬼暗桩"
	},
	"shanlan": {
		"num": 9, "name": "山岚", "seal": "岚", "role": "野太刀 / 蓄风聚怪 & 耗气重斩", "resource": "岚风",
		"smear_color": Color("#6cb8e6"), "no_shake": false, "speed_mult": 0.92, "light_speed": 0.62, "light_step_cd": 0.18, "fengyi_mult": 1.15, "combo_end_cd": 0.56,
		"cannot_sheathe": true,
		"icon": "res://assets/blades/blade_shanlan.png", "vfx": "res://assets/vfx/vfx_shanlan_wave.png",
		"voice_sheathe": "无鞘之刃，以岚为鞘！[U蓄风→J/I/K | 长按K耗气蓄力]", "unlocked_default": true, "chapter": "第二章 · 风岚竹岗"
	},
	"shiliuye": {
		"num": 10, "name": "十六夜", "seal": "月", "role": "蚀月 / 时间操纵", "resource": "锋意",
		"smear_color": Color("#d6b667"), "icon": "res://assets/blades/blade_shiliuye.png", "unlocked_default": false, "chapter": "终章 · 月见天守"
	},
	"moran": {
		"num": 11, "name": "墨染", "seal": "墨", "role": "水墨 / 丝带直墨（零屏震）", "resource": "墨水",
		"smear_color": Color("#222633"), "no_shake": true, "speed_mult": 1.06, "fengyi_mult": 1.90, "combo_end_cd": 0.28,
		"icon": "res://assets/blades/blade_moran.png", "vfx": "res://assets/vfx/vfx_moran_ribbon.png",
		"voice_sheathe": "研墨莫急，留白处自有锋芒。", "unlocked_default": true, "chapter": "先行试刃"
	},
	"sakura": {
		"num": 12, "name": "樱花斩", "seal": "樱", "role": "灵活飞旋 / 1-3-5 段位移", "resource": "樱魄",
		"smear_color": Color("#f7b8cc"), "no_shake": false, "speed_mult": 1.15, "fengyi_mult": 1.12, "combo_end_cd": 0.30,
		"icon": "res://assets/blades/blade_sakura.png", "vfx": "res://assets/vfx/vfx_sakura_slash.png",
		"voice_sheathe": "花只开七日，随风旋舞方见春。", "unlocked_default": true, "chapter": "先行试刃"
	}
}

const REGIONS := [
	{"id": "hiiragi_town", "name": "柊町 · 焦土长街", "pos": Vector2(0.16, 0.72), "unlocked": true, "current": true, "hint": "第一章初始城镇 [F1]"},
	{"id": "ukoku_ridge", "name": "雨哭岭 · 断桥古道", "pos": Vector2(0.36, 0.70), "unlocked": true, "current": false, "hint": "第一章野外古道"},
	{"id": "waterfall_cave", "name": "瀑布暗洞 · 百鬼刀冢", "pos": Vector2(0.51, 0.80), "unlocked": true, "current": false, "hint": "第一章隐藏洞（夜刃）"},
	{"id": "rust_bell_hall", "name": "锈钟堂 · 奉行本殿", "pos": Vector2(0.28, 0.47), "unlocked": true, "current": false, "hint": "第一章 Boss 十文字"},
	{"id": "fenglan_bamboo_ridge", "name": "风岚竹岗 · 听蝉古径", "pos": Vector2(0.56, 0.45), "unlocked": true, "current": false, "hint": "第二章晴天竹林 [F2]（拜访青岚师父 · 蝉时雨 / 山岚）"},
	{"id": "duanfeng_pavilion", "name": "断风亭 · 听竹台", "pos": Vector2(0.79, 0.36), "unlocked": true, "current": false, "hint": "第二章 Boss 战 [F3]（青岚师父 · 问风试刃）"},
	{"id": "akaro_forge_city", "name": "赤炭炉城 · 火取古窑", "pos": Vector2(0.18, 0.25), "unlocked": false, "current": false, "hint": "未解锁 · 后续章节（烛龙 / 饿鬼）"},
	{"id": "shirasagi_ferry", "name": "白鹭渡 · 雾镜寒湖", "pos": Vector2(0.42, 0.22), "unlocked": false, "current": false, "hint": "未解锁 · 后续章节（白鹭 / 无垢）"},
	{"id": "mufeng_keep", "name": "月见天守 · 无锋终境", "pos": Vector2(0.68, 0.16), "unlocked": false, "current": false, "hint": "未解锁 · 终章（十六夜）"}
]
