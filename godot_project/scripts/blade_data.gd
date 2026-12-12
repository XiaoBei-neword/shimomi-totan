extends Node
## 《霜见刀谭》Godot 4 十二名刀数据与霜见国全境舆图配置（Autoload: BladeData）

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

const BLADES := {
	"cangfeng": {
		"num": 1, "name": "藏锋", "seal": "藏", "role": "均衡 / 居合", "resource": "锋意",
		"no_shake": false, "speed_mult": 1.0, "fengyi_mult": 1.25, "combo_end_cd": 0.40,
		"icon": "res://assets/blades/blade_cangfeng.png", "vfx": "res://assets/vfx/vfx_cangfeng_slash.png",
		"voice_sheathe": "……收好。刃在鞘里，才听得清风。", "unlocked_default": true
	},
	"dansui": {
		"num": 2, "name": "断水", "seal": "断", "role": "重击 / 反击", "resource": "锋意",
		"no_shake": false, "speed_mult": 0.96, "fengyi_mult": 1.0, "combo_end_cd": 0.46,
		"icon": "res://assets/blades/blade_dansui.png", "vfx": "res://assets/vfx/vfx_dansui_wave.png",
		"voice_sheathe": "雨落三千，刀只取一滴。", "unlocked_default": true
	},
	"yoruha": {
		"num": 3, "name": "夜刃", "seal": "夜", "role": "速攻 / 背刺", "resource": "锋意",
		"no_shake": false, "speed_mult": 1.08, "fengyi_mult": 1.0, "combo_end_cd": 0.28,
		"icon": "res://assets/blades/blade_yoruha.png", "vfx": "res://assets/vfx/vfx_yoruha_burst.png",
		"voice_sheathe": "嘘，穿到他们背后去。", "unlocked_default": true
	},
	"zhulong": {
		"num": 4, "name": "烛龙", "seal": "烛", "role": "火焰 / 蓄力破甲", "resource": "锋意",
		"icon": "res://assets/blades/blade_zhulong.png", "unlocked_default": false, "chapter": "第二章 · 赤炭炉城"
	},
	"bailu": {
		"num": 5, "name": "白鹭", "seal": "鹭", "role": "寒霜 / 中距牵制", "resource": "锋意",
		"icon": "res://assets/blades/blade_bailu.png", "unlocked_default": false, "chapter": "第二章 · 白鹭渡"
	},
	"chanshiyu": {
		"num": 6, "name": "蝉时雨", "seal": "蝉", "role": "音律 / 高频连段", "resource": "锋意",
		"icon": "res://assets/blades/blade_chanshiyu.png", "unlocked_default": false, "chapter": "第二章 · 枯禅寺"
	},
	"wugou": {
		"num": 7, "name": "无垢", "seal": "镜", "role": "镜面 / 绝对弹反", "resource": "锋意",
		"icon": "res://assets/blades/blade_wugou.png", "unlocked_default": false, "chapter": "第二章 · 雾镜谷"
	},
	"egui": {
		"num": 8, "name": "饿鬼", "seal": "饿", "role": "诅咒 / 以伤换血", "resource": "锋意",
		"icon": "res://assets/blades/blade_egui.png", "unlocked_default": false, "chapter": "第二章 · 百鬼暗桩"
	},
	"shanlan": {
		"num": 9, "name": "山岚", "seal": "岚", "role": "疾风 / 聚怪清场", "resource": "锋意",
		"icon": "res://assets/blades/blade_shanlan.png", "unlocked_default": false, "chapter": "第三章 · 风折古道"
	},
	"shiliuye": {
		"num": 10, "name": "十六夜", "seal": "月", "role": "蚀月 / 时间操纵", "resource": "锋意",
		"icon": "res://assets/blades/blade_shiliuye.png", "unlocked_default": false, "chapter": "第三章 · 月见天守"
	},
	"moran": {
		"num": 11, "name": "墨染", "seal": "墨", "role": "水墨 / 丝带直墨（零屏震）", "resource": "墨水",
		"no_shake": true, "speed_mult": 1.06, "fengyi_mult": 1.90, "combo_end_cd": 0.28,
		"icon": "res://assets/blades/blade_moran.png", "vfx": "res://assets/vfx/vfx_moran_ribbon.png",
		"voice_sheathe": "研墨莫急，留白处自有锋芒。", "unlocked_default": true, "chapter": "第二章 · 墨染旧庵（可试刃）"
	},
	"sakura": {
		"num": 12, "name": "樱花斩", "seal": "樱", "role": "灵活飞旋 / 1-3-5 段位移", "resource": "樱魄",
		"no_shake": false, "speed_mult": 1.15, "fengyi_mult": 1.12, "combo_end_cd": 0.30,
		"icon": "res://assets/blades/blade_sakura.png", "vfx": "res://assets/vfx/vfx_sakura_slash.png",
		"voice_sheathe": "花只开七日，随风旋舞方见春。", "unlocked_default": true, "chapter": "第三章 · 樱月古丘（可试刃）"
	}
}

const REGIONS := [
	{"id": "hiiragi_town", "name": "柊町 · 焦土长街", "pos": Vector2(0.24, 0.74), "unlocked": true, "current": true, "hint": "第一章初始城镇"},
	{"id": "ukoku_ridge", "name": "雨哭岭 · 断桥古道", "pos": Vector2(0.49, 0.70), "unlocked": true, "current": false, "hint": "第一章野外古道"},
	{"id": "waterfall_cave", "name": "瀑布暗洞 · 百鬼刀冢", "pos": Vector2(0.67, 0.80), "unlocked": false, "current": false, "hint": "未解锁 · 需铁伞僧【锈钥】"},
	{"id": "rust_bell_hall", "name": "锈钟堂 · 奉行本殿", "pos": Vector2(0.34, 0.47), "unlocked": false, "current": false, "hint": "未解锁 · 第一章 Boss 终幕"},
	{"id": "sumizome_hermitage", "name": "墨染旧庵 · 残卷墨池", "pos": Vector2(0.16, 0.44), "unlocked": false, "current": false, "hint": "未解锁 · 第二章（第 11 铭·墨染）"},
	{"id": "akaro_forge_city", "name": "赤炭炉城 · 火取古窑", "pos": Vector2(0.56, 0.42), "unlocked": false, "current": false, "hint": "未解锁 · 第二章（烛龙 / 饿鬼）"},
	{"id": "shirasagi_ferry", "name": "白鹭渡 · 雾镜寒湖", "pos": Vector2(0.78, 0.52), "unlocked": false, "current": false, "hint": "未解锁 · 第二章（白鹭 / 蝉时雨 / 无垢）"},
	{"id": "sakura_moon_hill", "name": "樱月古丘 · 散华神木", "pos": Vector2(0.74, 0.23), "unlocked": false, "current": false, "hint": "未解锁 · 第三章（第 12 铭·樱花斩 / 山岚）"},
	{"id": "mufeng_keep", "name": "月见天守 · 无锋终境", "pos": Vector2(0.42, 0.18), "unlocked": false, "current": false, "hint": "未解锁 · 第三章终局（十六夜）"}
]
