extends Node2D
## 《霜见刀谭》Godot 4 像素场景地貌、和风/武侠建筑、水洼倒影、动态灯火与瀑布渲染器
## 彻底告别简陋色块：还原并增强柊町铁匠铺/朱红鸟居/樱花树/石灯笼暖光、雨哭岭动态瀑布与空刀架、
## 锈钟堂巨型悬空裂钟、晴天风岚竹岗竹海前中景层次与刀台悬浮名刀！

var main: Node2D
var anim_props_layer: Node2D
var front_layer: Node2D
var reflection_layer: Node2D

var _flame_sprites: Array[Sprite2D] = []
var _waterfall_sprites: Array[Sprite2D] = []
var _altar_blade_sprites: Dictionary = {}
var _saku_refl: Sprite2D
var _glow_tex: Texture2D
var _light_halos: Array[Dictionary] = []

const STAGE_DECOR := {
	"hiiragi_town": {
		"puddles": [[250.0, 110.0], [740.0, 140.0], [1260.0, 120.0], [1780.0, 130.0]],
		"props": [
			{"t": "sakura", "x": 110.0}, {"t": "shrine", "x": 190.0}, {"t": "lantern", "x": 265.0},
			{"t": "mound", "x": 340.0}, {"t": "house", "x": 545.0}, {"t": "lantern", "x": 675.0},
			{"t": "torii", "x": 900.0}, {"t": "lantern", "x": 830.0}, {"t": "lantern", "x": 970.0},
			{"t": "pine", "x": 1110.0}, {"t": "lantern", "x": 1260.0}, {"t": "sign", "x": 1430.0},
			{"t": "pine", "x": 1620.0}, {"t": "torii", "x": 2035.0}, {"t": "lantern", "x": 1960.0}
		],
		"front": [{"t": "pine", "x": 35.0}, {"t": "bamboo", "x": 1360.0}]
	},
	"ukoku_ridge": {
		"puddles": [[160.0, 110.0], [640.0, 150.0], [1520.0, 220.0], [2180.0, 240.0], [2920.0, 240.0]],
		"props": [
			{"t": "torii", "x": 95.0}, {"t": "pine", "x": 260.0}, {"t": "bamboo", "x": 570.0},
			{"t": "mound", "x": 750.0}, {"t": "mound", "x": 1125.0, "y": 156.0}, {"t": "lantern", "x": 1055.0, "y": 156.0},
			{"t": "sakura", "x": 1530.0}, {"t": "shrine", "x": 1620.0}, {"t": "lantern", "x": 1700.0},
			{"t": "altar", "x": 1790.0, "bid": "dansui"}, {"t": "bamboo", "x": 2100.0}, {"t": "bamboo", "x": 2490.0},
			{"t": "lantern", "x": 2770.0}, {"t": "pine", "x": 2850.0},
			{"t": "waterfall", "x": 3145.0}, {"t": "bladeRack", "x": 3080.0}
		],
		"front": [{"t": "bamboo", "x": 400.0}, {"t": "pine", "x": 1900.0}, {"t": "bamboo", "x": 2560.0}]
	},
	"waterfall_cave": {
		"puddles": [[240.0, 180.0], [640.0, 180.0]],
		"props": [
			{"t": "lantern", "x": 160.0}, {"t": "mound", "x": 360.0}, {"t": "lantern", "x": 710.0},
			{"t": "altar", "x": 810.0, "bid": "yoruha"}, {"t": "lantern", "x": 900.0}
		],
		"front": []
	},
	"rust_bell_hall": {
		"puddles": [[520.0, 180.0], [820.0, 220.0], [1100.0, 160.0]],
		"props": [
			{"t": "sakura", "x": 110.0}, {"t": "shrine", "x": 190.0}, {"t": "lantern", "x": 290.0},
			{"t": "torii", "x": 420.0}, {"t": "lantern", "x": 540.0}, {"t": "rustBell", "x": 910.0},
			{"t": "lantern", "x": 1280.0}, {"t": "sakura", "x": 1370.0}
		],
		"front": []
	},
	"fenglan_bamboo_ridge": {
		"puddles": [[270.0, 120.0], [960.0, 140.0], [1860.0, 130.0]],
		"props": [
			{"t": "shrine", "x": 195.0}, {"t": "bamboo", "x": 310.0}, {"t": "lantern", "x": 430.0},
			{"t": "bamboo", "x": 660.0}, {"t": "mound", "x": 920.0},
			{"t": "altar", "x": 1215.0, "y": 160.0, "bid": "chanshiyu"}, {"t": "lantern", "x": 1148.0, "y": 160.0},
			{"t": "mound", "x": 1685.0, "y": 208.0}, {"t": "bamboo", "x": 1920.0},
			{"t": "altar", "x": 2590.0, "y": 172.0, "bid": "shanlan"}, {"t": "lantern", "x": 2510.0, "y": 172.0},
			{"t": "lantern", "x": 2670.0, "y": 172.0}, {"t": "torii", "x": 3080.0}
		],
		"front": [{"t": "bamboo", "x": 600.0}, {"t": "bamboo", "x": 1460.0}, {"t": "bamboo", "x": 2320.0}]
	},
	"duanfeng_pavilion": {
		"puddles": [[640.0, 160.0], [960.0, 160.0]],
		"props": [
			{"t": "shrine", "x": 185.0}, {"t": "lantern", "x": 275.0}, {"t": "torii", "x": 415.0},
			{"t": "bamboo", "x": 480.0}, {"t": "lantern", "x": 540.0}, {"t": "lantern", "x": 1275.0},
			{"t": "bamboo", "x": 1365.0}
		],
		"front": [{"t": "bamboo", "x": 1430.0}]
	}
}

func setup(main_ref: Node2D) -> void:
	main = main_ref
	z_index = -2
	_glow_tex = _make_radial_glow()

	anim_props_layer = Node2D.new()
	anim_props_layer.z_index = 1
	add_child(anim_props_layer)

	reflection_layer = Node2D.new()
	reflection_layer.z_index = 2
	add_child(reflection_layer)

	_saku_refl = Sprite2D.new()
	_saku_refl.texture = BladeData.load_tex("res://assets/sprites/saku_sheet.png")
	_saku_refl.hframes = 11
	_saku_refl.vframes = 22
	_saku_refl.visible = false
	reflection_layer.add_child(_saku_refl)

	front_layer = Node2D.new()
	front_layer.z_index = 9 # 角色与敌人前景遮挡剪影
	front_layer.draw.connect(_draw_front_props)
	add_child(front_layer)

func _make_radial_glow() -> Texture2D:
	var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
	for y in range(64):
		for x in range(64):
			var d: float = Vector2(float(x) - 31.5, float(y) - 31.5).length() / 31.5
			var a: float = pow(maxf(0.0, 1.0 - d), 2.2)
			img.set_pixel(x, y, Color(1.0, 0.86, 0.56, a * 0.65))
	return ImageTexture.create_from_image(img)

func rebuild_for_stage(stage_id: String) -> void:
	for ch in anim_props_layer.get_children():
		ch.queue_free()
	_flame_sprites.clear()
	_waterfall_sprites.clear()
	_altar_blade_sprites.clear()
	_light_halos.clear()

	var decor: Dictionary = STAGE_DECOR.get(stage_id, {})
	var flame_tex: Texture2D = BladeData.load_tex("res://assets/vfx/pfx_scene_flame.png")
	var wf_tex: Texture2D = BladeData.load_tex("res://assets/vfx/pfx_scene_waterfall.png")
	var add_mat := CanvasItemMaterial.new()
	add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD

	for pr in decor.get("props", []):
		var t: String = String(pr["t"])
		var px: float = float(pr["x"])
		var py: float = float(pr.get("y", BladeData.GROUND_Y))
		if t == "lantern":
			if flame_tex != null:
				var fsp := Sprite2D.new()
				fsp.texture = flame_tex
				fsp.hframes = 8
				fsp.vframes = 5
				fsp.scale = Vector2(0.32, 0.32)
				fsp.position = Vector2(px, py - 24.0)
				anim_props_layer.add_child(fsp)
				_flame_sprites.append(fsp)
			var halo := Sprite2D.new()
			halo.texture = _glow_tex
			halo.material = add_mat
			halo.position = Vector2(px, py - 24.0)
			halo.scale = Vector2(1.35, 1.35)
			anim_props_layer.add_child(halo)
			_light_halos.append({"sp": halo, "base": 1.35, "ph": randf() * TAU})
		elif t == "house":
			if flame_tex != null:
				var fsp := Sprite2D.new()
				fsp.texture = flame_tex
				fsp.hframes = 8
				fsp.vframes = 5
				fsp.scale = Vector2(0.46, 0.42)
				fsp.position = Vector2(px - 24.0, py - 15.0)
				anim_props_layer.add_child(fsp)
				_flame_sprites.append(fsp)
			var halo := Sprite2D.new()
			halo.texture = _glow_tex
			halo.material = add_mat
			halo.position = Vector2(px - 24.0, py - 16.0)
			halo.scale = Vector2(2.2, 1.7)
			halo.modulate = Color(1.0, 0.64, 0.34, 0.90)
			anim_props_layer.add_child(halo)
			_light_halos.append({"sp": halo, "base": 2.2, "ph": randf() * TAU})
		elif t == "waterfall" and wf_tex != null:
			var wsp := Sprite2D.new()
			wsp.texture = wf_tex
			wsp.hframes = 5
			wsp.vframes = 4
			wsp.scale = Vector2(1.55, 1.85)
			wsp.position = Vector2(px, py - 102.0)
			anim_props_layer.add_child(wsp)
			_waterfall_sprites.append(wsp)
		elif t == "altar":
			var bid: String = String(pr.get("bid", ""))
			if not bid.is_empty() and BladeData.BLADES.has(bid):
				var bsp := Sprite2D.new()
				bsp.texture = BladeData.load_tex(String(BladeData.BLADES[bid]["icon"]))
				bsp.scale = Vector2(0.65, 0.65)
				bsp.position = Vector2(px, py - 30.0)
				anim_props_layer.add_child(bsp)
				_altar_blade_sprites[bid] = {"sp": bsp, "base_y": py - 30.0}

	queue_redraw()
	front_layer.queue_redraw()

func update_props(elapsed: float) -> void:
	for i in range(_flame_sprites.size()):
		_flame_sprites[i].frame = int(elapsed * 10.0 + float(i) * 5.0) % 40
	for wsp in _waterfall_sprites:
		wsp.frame = int(elapsed * 12.0) % 20
	for item in _light_halos:
		var fl: float = 1.0 + sin(elapsed * 5.4 + float(item["ph"])) * 0.08
		var sp: Sprite2D = item["sp"]
		var bs: float = float(item["base"])
		sp.scale = Vector2(bs * fl, bs * fl * 0.9)
	for bid in _altar_blade_sprites.keys():
		var info: Dictionary = _altar_blade_sprites[bid]
		var sp: Sprite2D = info["sp"]
		var owned: bool = bool(main.saku.owned_blades.get(bid, false))
		sp.visible = not owned
		if sp.visible:
			sp.position.y = float(info["base_y"]) + sin(elapsed * 3.8) * 3.5

	# 水洼实时角色倒影
	var p = main.saku
	if _is_over_puddle(p.global_position.x) and p.global_position.y >= BladeData.GROUND_Y - 26.0:
		_saku_refl.visible = true
		_saku_refl.frame = p.sprite.frame
		_saku_refl.flip_h = p.sprite.flip_h
		_saku_refl.scale = Vector2(1.0, -0.46)
		_saku_refl.position = Vector2(p.global_position.x, BladeData.GROUND_Y + 12.0)
		_saku_refl.modulate = Color(0.55, 0.72, 0.82, 0.28)
	else:
		_saku_refl.visible = false

	queue_redraw()

func _is_over_puddle(x: float) -> bool:
	var decor: Dictionary = STAGE_DECOR.get(main.current_stage_id, {})
	for pd in decor.get("puddles", []):
		if x >= float(pd[0]) and x <= float(pd[0]) + float(pd[1]):
			return true
	return false

func _draw() -> void:
	if main == null or main.current_stage.is_empty():
		return
	var st: Dictionary = main.current_stage
	var st_id: String = main.current_stage_id
	var w: float = float(st["width"])
	var gy: float = BladeData.GROUND_Y

	# 1. 环境色调氛围薄雾
	var amb: Color = st.get("ambient", Color(0, 0, 0, 0))
	if amb.a > 0.01:
		draw_rect(Rect2(0, 0, w, 340), amb)

	# 2. 精细像素风地面砖石 / 青苔石阶（绝非单调纯色块！）
	var gcol: Color = st.get("ground_color", Color("#2a2c36"))
	var tcol: Color = st.get("trim_color", Color("#525866"))
	draw_rect(Rect2(0, gy, w, 96), gcol.darkened(0.28))
	draw_rect(Rect2(0, gy, w, 14), gcol)
	draw_rect(Rect2(0, gy, w, 3), tcol)
	draw_rect(Rect2(0, gy + 3, w, 1), Color(1, 1, 1, 0.20))

	var tx := 0.0
	var idx := 0
	while tx < w:
		var bw: float = 28.0 if (idx % 3 != 0) else 20.0
		var shade: Color = gcol.lightened(0.08) if (idx % 2 == 0) else gcol.darkened(0.10)
		draw_rect(Rect2(tx + 1.0, gy + 4.0, bw - 2.0, 9.0), shade)
		draw_rect(Rect2(tx + 1.0, gy + 15.0, bw - 2.0, 12.0), gcol.darkened(0.18 if idx % 2 == 0 else 0.24))
		# 晴天竹林添翠绿青苔点缀
		if st_id in ["fenglan_bamboo_ridge", "duanfeng_pavilion"] and idx % 2 == 0:
			draw_rect(Rect2(tx + 3.0, gy, 8.0, 3.0), Color("#7cc474", 0.72))
		tx += bw
		idx += 1

	# 3. 地面反光水洼
	var decor: Dictionary = STAGE_DECOR.get(st_id, {})
	for pd in decor.get("puddles", []):
		var px: float = float(pd[0])
		var pw: float = float(pd[1])
		draw_rect(Rect2(px, gy + 1.0, pw, 6.0), Color(0.32, 0.48, 0.58, 0.42))
		draw_line(Vector2(px + 6.0, gy + 3.0), Vector2(px + pw - 6.0, gy + 3.0), Color(0.82, 0.94, 0.98, 0.35), 1.0)

	# 4. 背景建筑与自然景物（神社、鸟居、铁匠铺、石灯笼、樱花树、青松、翠竹、巨钟、刀冢、刀台）
	for pr in decor.get("props", []):
		_draw_prop(self, pr, false)

	# 5. 高精细单向可跃上平台（屋檐瓦片 / 木梁栈台 / 崖壁青石阶）
	for pl in st.get("platforms", []):
		var rx: float = float(pl["x"])
		var ry: float = float(pl["y"])
		var rw: float = float(pl["w"])
		var pcol: Color = pl["col"]
		# 支撑木柱 / 石托
		draw_rect(Rect2(rx + 8.0, ry + 7.0, 4.0, 16.0), pcol.darkened(0.45))
		draw_rect(Rect2(rx + rw - 12.0, ry + 7.0, 4.0, 16.0), pcol.darkened(0.45))
		# 平台主体与下沿暗影
		draw_rect(Rect2(rx - 2.0, ry + 5.0, rw + 4.0, 4.0), pcol.darkened(0.38))
		draw_rect(Rect2(rx - 3.0, ry, rw + 6.0, 6.0), pcol)
		draw_rect(Rect2(rx - 3.0, ry, rw + 6.0, 2.0), pcol.lightened(0.32))
		# 瓦片/木板缝隙纹理
		var sx: float = rx + 12.0
		while sx < rx + rw - 6.0:
			draw_line(Vector2(sx, ry + 1.0), Vector2(sx, ry + 6.0), Color(0, 0, 0, 0.35), 1.0)
			sx += 14.0

	# 5.5 晴天竹林光柱与场景收集物（刀魄光球 / 小铃遗落胁差 / 雨中信封）
	if st_id in ["fenglan_bamboo_ridge", "duanfeng_pavilion"]:
		var sun_x := 220.0
		while sun_x < w:
			var sa: float = 0.045 + 0.015 * sin(main.elapsed * 0.9 + sun_x * 0.01)
			draw_colored_polygon(PackedVector2Array([
				Vector2(sun_x, 0.0), Vector2(sun_x + 48.0, 0.0),
				Vector2(sun_x - 36.0, gy), Vector2(sun_x - 92.0, gy)
			]), Color(0.96, 1.0, 0.86, sa))
			sun_x += 340.0

	var bob: float = sin(main.elapsed * 4.2) * 3.0
	for it in st.get("interactables", []):
		var ik: String = String(it["kind"])
		var ix: float = float(it["x"])
		var iy: float = float(it["y"])
		if ik == "hiddenSoul" and not bool(main.flags.get("gotHiddenSoul", false)):
			draw_circle(Vector2(ix, iy - 28.0 + bob), 9.0, Color(0.88, 0.30, 0.22, 0.30))
			draw_circle(Vector2(ix, iy - 28.0 + bob), 4.5, Color("#ff6a52"))
			draw_circle(Vector2(ix, iy - 28.0 + bob), 2.0, Color("#fff5e6"))
		elif ik == "hiddenSoulCh2" and not bool(main.flags.get("gotHiddenSoulCh2", false)):
			draw_circle(Vector2(ix, iy - 28.0 + bob), 9.0, Color(0.42, 0.78, 0.95, 0.32))
			draw_circle(Vector2(ix, iy - 28.0 + bob), 4.5, Color("#7ec4eb"))
			draw_circle(Vector2(ix, iy - 28.0 + bob), 2.0, Color("#edf9ff"))
		elif ik == "xiaolingBlade" and not bool(main.flags.get("pickedXiaolingBlade", false)):
			draw_line(Vector2(ix - 8, iy - 2), Vector2(ix + 10, iy - 12), Color("#dfe4ec"), 2.2)
			draw_circle(Vector2(ix + 1, iy - 8 + bob * 0.4), 5.0, Color(1.0, 0.92, 0.65, 0.35))
		elif ik == "letterLantern" and not bool(main.flags.get("pickedLetter", false)):
			draw_rect(Rect2(ix - 5, iy - 20 + bob * 0.4, 10, 7), Color("#f5ebd6"))
			draw_circle(Vector2(ix, iy - 16.5 + bob * 0.4), 1.8, Color("#c23529"))

	# 6. Boss 竞技场结界光幕
	if main.boss_active and st.has("arena_min_x"):
		var wall_x: float = float(st["arena_min_x"])
		var pulse: float = 0.55 + 0.35 * sin(main.elapsed * 6.0)
		var wc := Color("#6cb8e6", pulse) if st_id == "duanfeng_pavilion" else Color("#e0533c", pulse)
		draw_rect(Rect2(wall_x - 2.0, gy - 140.0, 3.0, 140.0), wc)

func _draw_front_props() -> void:
	if main == null:
		return
	var decor: Dictionary = STAGE_DECOR.get(main.current_stage_id, {})
	for pr in decor.get("front", []):
		_draw_prop(front_layer, pr, true)

func _draw_prop(c: CanvasItem, pr: Dictionary, is_front: bool) -> void:
	var t: String = String(pr["t"])
	var x: float = float(pr["x"])
	var y: float = float(pr.get("y", BladeData.GROUND_Y))
	var alpha: float = 0.72 if is_front else 1.0

	if t == "torii":
		# 朱红明神鸟居（双柱、贯木、弯曲笠木与金扁额）
		c.draw_rect(Rect2(x - 24, y - 58, 6, 58), Color("#9e221b", alpha))
		c.draw_rect(Rect2(x + 18, y - 58, 6, 58), Color("#9e221b", alpha))
		c.draw_rect(Rect2(x - 26, y - 6, 10, 6), Color("#1d1e26", alpha))
		c.draw_rect(Rect2(x + 16, y - 6, 10, 6), Color("#1d1e26", alpha))
		c.draw_rect(Rect2(x - 32, y - 48, 64, 5), Color("#b82b22", alpha))
		c.draw_rect(Rect2(x - 36, y - 62, 72, 6), Color("#c9342a", alpha))
		c.draw_rect(Rect2(x - 38, y - 65, 76, 3), Color("#181920", alpha))
		c.draw_rect(Rect2(x - 5, y - 56, 10, 10), Color("#1a1c24", alpha))
		c.draw_rect(Rect2(x - 3, y - 54, 6, 6), Color("#d6b667", alpha))
	elif t == "shrine":
		# 精细和风木祠（石坛阶、双朱柱、飞檐翘角、注连绳纸垂与金铃）
		c.draw_rect(Rect2(x - 24, y - 5, 48, 5), Color("#464b54", alpha))
		c.draw_rect(Rect2(x - 19, y - 10, 38, 5), Color("#5c636e", alpha))
		c.draw_rect(Rect2(x - 13, y - 34, 26, 24), Color("#2c1e18", alpha))
		c.draw_rect(Rect2(x - 15, y - 35, 3, 25), Color("#8c241d", alpha))
		c.draw_rect(Rect2(x + 12, y - 35, 3, 25), Color("#8c241d", alpha))
		c.draw_rect(Rect2(x - 7, y - 27, 14, 17), Color("#151217", alpha))
		c.draw_circle(Vector2(x, y - 24), 2.5, Color("#d6b667", alpha))
		# 翘角瓦顶
		c.draw_colored_polygon(PackedVector2Array([
			Vector2(x - 27, y - 35), Vector2(x - 17, y - 46),
			Vector2(x + 17, y - 46), Vector2(x + 27, y - 35)
		]), Color("#323642", alpha))
		c.draw_rect(Rect2(x - 24, y - 37, 48, 3), Color("#9e221b", alpha))
		c.draw_rect(Rect2(x - 18, y - 48, 36, 3), Color("#d6b667", 0.85 * alpha))
		c.draw_line(Vector2(x - 12, y - 31), Vector2(x + 12, y - 31), Color("#d6c294", alpha), 1.8)
		for sx in [-7.0, 0.0, 7.0]:
			c.draw_rect(Rect2(x + sx - 1.2, y - 30, 2.4, 5.0), Color("#f5f0e6", alpha))
	elif t == "house":
		# 火取锻炉与铁砧（与实景像素街屋自然融合，暖红炉火由 pfx_scene_flame 实时跃动！）
		# 砖砌锻炉（左）
		c.draw_rect(Rect2(x - 38, y - 14, 28, 14), Color("#3b373d", alpha))
		c.draw_rect(Rect2(x - 36, y - 12, 24, 3), Color("#58525a", alpha))
		c.draw_rect(Rect2(x - 32, y - 15, 16, 5), Color("#d94c26", 0.90 * alpha))
		c.draw_rect(Rect2(x - 29, y - 14, 10, 3), Color("#ffcb66", 0.92 * alpha))
		# 淬火木桶与黑铁砧（右）
		c.draw_rect(Rect2(x + 16, y - 12, 14, 12), Color("#4a3324", alpha))
		c.draw_rect(Rect2(x + 16, y - 10, 14, 2), Color("#262228", alpha))
		c.draw_rect(Rect2(x + 16, y - 4, 14, 2), Color("#262228", alpha))
		c.draw_rect(Rect2(x + 36, y - 9, 10, 9), Color("#3d2a1e", alpha))
		c.draw_rect(Rect2(x + 33, y - 14, 16, 5), Color("#5b636e", alpha))
		c.draw_rect(Rect2(x + 31, y - 16, 20, 3), Color("#8a94a3", alpha))
		# 木制刀架（置刀）
		c.draw_rect(Rect2(x - 56, y - 20, 3, 20), Color("#3d2a1e", alpha))
		c.draw_rect(Rect2(x - 44, y - 20, 3, 20), Color("#3d2a1e", alpha))
		c.draw_line(Vector2(x - 60, y - 15), Vector2(x - 40, y - 15), Color("#cfd6df", alpha), 2.0)
		c.draw_line(Vector2(x - 60, y - 9), Vector2(x - 40, y - 9), Color("#9e221b", alpha), 2.0)
	elif t == "lantern":
		# 和风石灯笼（动态火苗由 anim_props_layer 驱动）
		c.draw_rect(Rect2(x - 6, y - 5, 12, 5), Color("#464c54", alpha))
		c.draw_rect(Rect2(x - 2.5, y - 20, 5, 15), Color("#58606a", alpha))
		c.draw_rect(Rect2(x - 5, y - 29, 10, 9), Color("#363b42", alpha))
		c.draw_rect(Rect2(x - 3, y - 27, 6, 5), Color("#ffd97a", 0.90 * alpha))
		c.draw_rect(Rect2(x - 9, y - 33, 18, 4), Color("#4a5159", alpha))
		c.draw_rect(Rect2(x - 4, y - 36, 8, 3), Color("#636c75", alpha))
	elif t == "sakura":
		# 樱花古树
		c.draw_rect(Rect2(x - 5, y - 54, 10, 54), Color("#362622", alpha))
		c.draw_rect(Rect2(x - 18, y - 44, 16, 5), Color("#362622", alpha))
		c.draw_rect(Rect2(x + 4, y - 48, 18, 5), Color("#362622", alpha))
		for pt in [Vector2(-18, -58), Vector2(0, -68), Vector2(20, -56), Vector2(-6, -50), Vector2(12, -62)]:
			c.draw_circle(Vector2(x, y) + pt, 17.0, Color("#d48aa4", 0.90 * alpha))
			c.draw_circle(Vector2(x, y) + pt + Vector2(-3, -3), 11.0, Color("#f7c8d8", 0.85 * alpha))
	elif t == "pine":
		# 苍松
		c.draw_rect(Rect2(x - 4, y - 56, 8, 56), Color("#32251d", alpha))
		for layer_i in range(3):
			var ly: float = y - 34.0 - float(layer_i) * 18.0
			var lw: float = 30.0 - float(layer_i) * 6.0
			c.draw_colored_polygon(PackedVector2Array([
				Vector2(x - lw, ly), Vector2(x, ly - 22.0), Vector2(x + lw, ly)
			]), Color("#233b2e" if not is_front else "#16241d", alpha))
	elif t == "bamboo":
		# 晴竹丛（节节分明 + 细长竹叶）
		var col_s := Color("#36593b", alpha) if is_front else Color("#4f7d52", alpha)
		var col_l := Color("#5d8c56", alpha) if is_front else Color("#7eb572", alpha)
		for b_off in [-8.0, 0.0, 9.0]:
			var h_val: float = 110.0 + (22.0 if b_off == 0.0 else 0.0)
			c.draw_rect(Rect2(x + b_off, y - h_val, 3.5, h_val), col_s)
			var jy: float = y - 18.0
			while jy > y - h_val:
				c.draw_rect(Rect2(x + b_off - 0.5, jy, 4.5, 1.5), col_l)
				jy -= 18.0
			c.draw_line(Vector2(x + b_off + 2, y - h_val + 14), Vector2(x + b_off + 14, y - h_val + 8), col_l, 2.0)
			c.draw_line(Vector2(x + b_off, y - h_val + 26), Vector2(x + b_off - 12, y - h_val + 20), col_l, 2.0)
	elif t == "mound":
		# 苔石刀冢与系朱布插地断刀
		c.draw_rect(Rect2(x - 11, y - 5, 22, 5), Color("#3f444d", alpha))
		c.draw_colored_polygon(PackedVector2Array([
			Vector2(x - 7, y - 5), Vector2(x - 5, y - 26), Vector2(x + 5, y - 24), Vector2(x + 7, y - 5)
		]), Color("#5b626e", alpha))
		c.draw_rect(Rect2(x - 5, y - 25, 6, 3), Color("#4b6e4e", 0.78 * alpha))
		c.draw_line(Vector2(x + 4, y - 5), Vector2(x + 8, y - 35), Color("#d6dce4", alpha), 2.0)
		c.draw_line(Vector2(x + 4, y - 31), Vector2(x + 12, y - 30), Color("#a8241d", alpha), 2.2)
		var sway: float = sin(main.elapsed * 3.8 + x) * 4.0
		c.draw_line(Vector2(x + 8, y - 33), Vector2(x + 16 + sway, y - 26), Color("#c23529", 0.88 * alpha), 2.0)
	elif t == "altar":
		var bid: String = String(pr.get("bid", ""))
		var acol := Color("#7ec4eb") if bid == "shanlan" else (Color("#b6f25c") if bid == "chanshiyu" else (Color("#a67db8") if bid == "yoruha" else Color("#9ec9d6")))
		c.draw_rect(Rect2(x - 20, y - 8, 40, 8), Color("#3d424c", alpha))
		c.draw_rect(Rect2(x - 14, y - 14, 28, 6), Color("#58606c", alpha))
		if not main.saku.owned_blades.get(bid, false):
			var glow_a: float = 0.25 + 0.15 * sin(main.elapsed * 4.5)
			c.draw_circle(Vector2(x, y - 28.0), 18.0, Color(acol.r, acol.g, acol.b, glow_a))
	elif t == "bladeRack":
		c.draw_rect(Rect2(x - 14, y - 24, 3, 24), Color("#3d2b22", alpha))
		c.draw_rect(Rect2(x + 11, y - 24, 3, 24), Color("#3d2b22", alpha))
		c.draw_rect(Rect2(x - 16, y - 18, 32, 3), Color("#523a2d", alpha))
		c.draw_rect(Rect2(x - 16, y - 8, 32, 3), Color("#523a2d", alpha))
	elif t == "sign":
		c.draw_rect(Rect2(x - 2, y - 26, 4, 26), Color("#4a3628", alpha))
		c.draw_rect(Rect2(x - 14, y - 32, 28, 16), Color("#7a5c44", alpha))
		c.draw_rect(Rect2(x - 12, y - 30, 24, 12), Color("#d8ccb4", alpha))
	elif t == "rustBell":
		# 锈钟堂巨型悬空裂纹铜钟
		c.draw_rect(Rect2(x - 3, y - 150, 6, 48), Color("#262228", alpha))
		c.draw_colored_polygon(PackedVector2Array([
			Vector2(x - 24, y - 102), Vector2(x + 24, y - 102),
			Vector2(x + 34, y - 54), Vector2(x - 34, y - 54)
		]), Color("#3d3538", alpha))
		c.draw_rect(Rect2(x - 36, y - 56, 72, 6), Color("#59494a", alpha))
		# 裂纹红光
		c.draw_line(Vector2(x - 6, y - 94), Vector2(x + 4, y - 74), Color("#e0533c", 0.85), 2.0)
		c.draw_line(Vector2(x + 4, y - 74), Vector2(x - 2, y - 58), Color("#e0533c", 0.85), 2.0)
