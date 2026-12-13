extends Node2D
## 《霜见刀谭》Godot 4 主场景控制器：柊町长街、顶部不挡角色刀语、HUD、M 键舆图与墨染直墨痕层

var saku: CharacterBody2D
var bg_sprite: Sprite2D
var npc_layer: Node2D
var current_stage_idx := 0
var fx_layer: Node2D
var hud_label: Label
var voice_panel: PanelContainer
var voice_label: Label
var voice_timer := 0.0
var map_overlay: ColorRect
var map_open := false
var _fkey_down := {}

const STAGES := [
	{"name": "第一章 · 柊町长街", "bg": "res://assets/backgrounds/bg_town.jpg", "npcs": [["res://assets/sprites/npc_chiyo_sheet.png", 280.0], ["res://assets/sprites/npc_xiaoling_sheet.png", 460.0]]},
	{"name": "第二章 · 墨染旧庵", "bg": "res://assets/backgrounds/bg_moran_hermitage.jpg", "npcs": [["res://assets/sprites/npc_painter_sheet.png", 340.0]]},
	{"name": "第二章 · 赤炭炉城", "bg": "res://assets/backgrounds/bg_akaro_forge.jpg", "npcs": [["res://assets/sprites/npc_elder_sheet.png", 360.0]]},
	{"name": "第二章 · 白鹭渡（炎镜）", "bg": "res://assets/backgrounds/bg_shirasagi_ferry.jpg", "npcs": [["res://assets/sprites/npc_ferryman_sheet.png", 300.0], ["res://assets/sprites/boss_enkyo_sheet.png", 520.0]]}
]

func _ready() -> void:
	# 1. 远景像素浮世绘背景
	bg_sprite = Sprite2D.new()
	bg_sprite.centered = false
	bg_sprite.scale = Vector2(0.55, 0.55)
	add_child(bg_sprite)

	# 2. 地面静态碰撞体
	var floor_body := StaticBody2D.new()
	var col := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = Vector2(2200, 56)
	col.shape = rect
	col.position = Vector2(900, 332)
	floor_body.add_child(col)
	add_child(floor_body)

	# 3. 场景 NPC 挂载层
	npc_layer = Node2D.new()
	add_child(npc_layer)
	_switch_stage(0)

	# 4. 主角“朔” + 相机
	var saku_script := load("res://scripts/saku_controller.gd")
	saku = CharacterBody2D.new()
	saku.set_script(saku_script)
	saku.position = Vector2(180, 304)
	var scol := CollisionShape2D.new()
	var scaps := RectangleShape2D.new()
	scaps.size = Vector2(18, 32)
	scol.shape = scaps
	scol.position = Vector2(0, -16)
	saku.add_child(scol)
	var cam := Camera2D.new()
	cam.limit_left = 0
	cam.limit_top = 0
	cam.limit_right = 1400
	cam.limit_bottom = 360
	saku.add_child(cam)
	add_child(saku)

	# 5. 墨染直墨痕绘制层
	fx_layer = Node2D.new()
	fx_layer.draw.connect(_draw_ink_cuts)
	add_child(fx_layer)
	saku.fx_layer = fx_layer

	# 6. HUD + 顶部天幕不遮挡角色刀语 + M 键全境舆图
	_build_ui()
	saku.blade_voice_requested.connect(_on_blade_voice)
	saku.hud_changed.connect(_on_hud_changed)

func _switch_stage(idx: int) -> void:
	current_stage_idx = clampi(idx, 0, STAGES.size() - 1)
	var st: Dictionary = STAGES[current_stage_idx]
	var tex := BladeData.load_tex(st["bg"])
	bg_sprite.texture = tex
	if tex:
		var sx := 360.0 / maxf(1.0, float(tex.get_height()))
		bg_sprite.scale = Vector2(sx, sx)
	for ch in npc_layer.get_children():
		ch.queue_free()
	for entry in st["npcs"]:
		var is_boss: bool = String(entry[0]).contains("boss_enkyo")
		_spawn_npc(entry[0], Vector2(float(entry[1]), 272.0 if is_boss else 282.0), is_boss)

func _spawn_npc(tex_path: String, pos: Vector2, is_boss: bool = false) -> void:
	var sp := Sprite2D.new()
	sp.texture = BladeData.load_tex(tex_path)
	sp.hframes = 6
	sp.vframes = 7 if is_boss else 1
	sp.position = pos
	if is_boss:
		sp.flip_h = true
	npc_layer.add_child(sp)

func _draw_ink_cuts() -> void:
	for ic in saku.ink_cuts:
		if ic["delay"] > 0.0:
			continue
		var t: float = clampf(ic["life"] / ic["max"], 0.0, 1.0)
		var draw_p := clampf((ic["max"] - ic["life"]) / 0.045, 0.0, 1.0)
		var p0: Vector2 = ic["p0"]
		var p1: Vector2 = p0.lerp(ic["p1"], draw_p)
		var a := minf(1.0, t * 1.8)
		fx_layer.draw_line(p0 + Vector2(2, 3), p1 + Vector2(2, 3), Color(0.08, 0.09, 0.12, a * 0.35), 7.5)
		fx_layer.draw_line(p0, p1, Color(0.95, 0.93, 0.88, a * 0.72), 4.0)
		fx_layer.draw_line(p0, p1, Color(0.04, 0.05, 0.07, a * 0.96), 2.4)

func _build_ui() -> void:
	var canvas := CanvasLayer.new()
	add_child(canvas)

	hud_label = Label.new()
	hud_label.position = Vector2(12, 10)
	hud_label.add_theme_font_size_override("font_size", 11)
	canvas.add_child(hud_label)

	# 刀语置于画面顶部夜空（y=10），完全不遮挡地面角色
	voice_panel = PanelContainer.new()
	voice_panel.position = Vector2(200, 8)
	voice_panel.custom_minimum_size = Vector2(240, 26)
	voice_panel.visible = false
	voice_label = Label.new()
	voice_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	voice_label.add_theme_font_size_override("font_size", 11)
	voice_panel.add_child(voice_label)
	canvas.add_child(voice_panel)

	# M 键全境舆图面板（含未解锁区域与 12 刀总谱）
	map_overlay = ColorRect.new()
	map_overlay.color = Color(0.06, 0.07, 0.10, 0.92)
	map_overlay.size = Vector2(640, 360)
	map_overlay.visible = false
	var title := Label.new()
	title.text = "霜见国 · 全境舆图（按 M 关闭） | 1-5 切换佩刀（藏锋/断水/夜刃/墨染/樱花斩，全 12 把名刀）"
	title.position = Vector2(16, 12)
	title.add_theme_font_size_override("font_size", 12)
	map_overlay.add_child(title)
	for reg in BladeData.REGIONS:
		var tag := Label.new()
		var mark := "【当前】" if reg["current"] else ("【已开放】" if reg["unlocked"] else "【未解锁】")
		tag.text = "%s %s\n%s" % [mark, reg["name"], reg["hint"]]
		tag.position = Vector2(reg["pos"].x * 520.0, reg["pos"].y * 280.0 + 30.0)
		tag.add_theme_font_size_override("font_size", 9)
		tag.modulate = Color(1.0, 0.85, 0.45) if reg["unlocked"] else Color(0.65, 0.68, 0.74)
		map_overlay.add_child(tag)
	canvas.add_child(map_overlay)

func _process(delta: float) -> void:
	var fkeys := {KEY_F1: 0, KEY_F2: 1, KEY_F3: 2, KEY_F4: 3}
	for fk in fkeys:
		var down := Input.is_physical_key_pressed(fk)
		if down and not _fkey_down.get(fk, false):
			_switch_stage(fkeys[fk])
		_fkey_down[fk] = down
	if Input.is_action_just_pressed("toggle_map"):
		map_open = not map_open
		map_overlay.visible = map_open
	if voice_timer > 0.0:
		voice_timer -= delta
		if voice_timer <= 0.0:
			voice_panel.visible = false

func _on_blade_voice(bid: String, text: String) -> void:
	var b: Dictionary = BladeData.BLADES[bid]
	voice_label.text = "【%s】 %s" % [b["name"], text]
	voice_panel.visible = true
	voice_timer = 2.6

func _on_hud_changed(st: Dictionary) -> void:
	var b: Dictionary = BladeData.BLADES[st["blade_id"]]
	var cd_txt := (" 平A冷却 %.2fs" % st["attack_cd"]) if st["attack_cd"] > 0.0 else ""
	var st_name: String = STAGES[current_stage_idx]["name"]
	hud_label.text = "%s | 佩刀：%s | %s：%d/3 | %s%s | [1-0/Q]换刀 [F1-F4]切章 [U]收刀 [W+J]上斩 [M]舆图" % [
		st_name, b["name"], b["resource"], st["fengyi"], ("收刀蓄势" if st["sheathed"] else "拔刀"), cd_txt
	]
