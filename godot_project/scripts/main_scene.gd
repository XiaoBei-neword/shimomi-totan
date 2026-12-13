extends Node2D
## 《霜见刀谭》Godot 4 主场景控制器：第一章柊町 & 第二章晴天武侠竹林（风岚竹岗 / 断风亭）、顶部刀语、HUD 与 M 键舆图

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
	{"name": "第二章 · 风岚竹岗（晴天竹林）", "bg": "res://assets/backgrounds/bg_fenglan_bamboo.jpg", "npcs": [["res://assets/sprites/npc_master_sheet.png", 360.0]]},
	{"name": "第二章 · 断风亭（青岚师父）", "bg": "res://assets/backgrounds/bg_duanfeng_pavilion.jpg", "npcs": [["res://assets/sprites/boss_master_sheet.png", 480.0]]}
]

func _ready() -> void:
	bg_sprite = Sprite2D.new()
	bg_sprite.centered = false
	bg_sprite.scale = Vector2(0.55, 0.55)
	add_child(bg_sprite)

	var floor_body := StaticBody2D.new()
	var col := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = Vector2(2200, 56)
	col.shape = rect
	col.position = Vector2(900, 332)
	floor_body.add_child(col)
	add_child(floor_body)

	npc_layer = Node2D.new()
	add_child(npc_layer)
	_switch_stage(1) # 默认展示第二章晴天风岚竹岗与青岚师父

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

	fx_layer = Node2D.new()
	fx_layer.draw.connect(_draw_ink_cuts)
	add_child(fx_layer)
	saku.fx_layer = fx_layer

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
		var is_boss: bool = String(entry[0]).contains("boss_")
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
	hud_label.add_theme_color_override("font_color", Color("#1b2620"))
	hud_label.add_theme_color_override("font_shadow_color", Color(1, 1, 1, 0.85))
	hud_label.add_theme_constant_override("shadow_offset_x", 1)
	hud_label.add_theme_constant_override("shadow_offset_y", 1)
	canvas.add_child(hud_label)

	voice_panel = PanelContainer.new()
	voice_panel.position = Vector2(180, 28)
	voice_panel.custom_minimum_size = Vector2(280, 24)
	voice_panel.visible = false
	voice_label = Label.new()
	voice_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	voice_label.add_theme_font_size_override("font_size", 11)
	voice_panel.add_child(voice_label)
	canvas.add_child(voice_panel)

	map_overlay = ColorRect.new()
	map_overlay.color = Color(0.06, 0.08, 0.08, 0.92)
	map_overlay.size = Vector2(640, 360)
	map_overlay.visible = false
	var title := Label.new()
	title.text = "霜见国 · 全境舆图（按 M 关闭） | 第二章《风岚听蝉》：风岚竹岗 / 断风亭（蝉时雨 & 山岚）"
	title.position = Vector2(16, 12)
	title.add_theme_font_size_override("font_size", 11)
	map_overlay.add_child(title)
	for reg in BladeData.REGIONS:
		var tag := Label.new()
		var mark := "【当前】" if reg["current"] else ("【已开放】" if reg["unlocked"] else "【未解锁】")
		tag.text = "%s %s\n%s" % [mark, reg["name"], reg["hint"]]
		tag.position = Vector2(reg["pos"].x * 520.0, reg["pos"].y * 280.0 + 30.0)
		tag.add_theme_font_size_override("font_size", 9)
		tag.modulate = Color(0.75, 0.98, 0.80) if reg["unlocked"] else Color(0.65, 0.68, 0.74)
		map_overlay.add_child(tag)
	canvas.add_child(map_overlay)

func _process(delta: float) -> void:
	var fkeys := {KEY_F1: 0, KEY_F2: 1, KEY_F3: 2}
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
	voice_timer = 2.8

func _on_hud_changed(st: Dictionary) -> void:
	var b: Dictionary = BladeData.BLADES[st["blade_id"]]
	var stance := "拔刀"
	if st["blade_id"] == "shanlan":
		if st.get("shanlan_charging", false):
			stance = "耗气蓄风 %d%%" % int(st.get("shanlan_charge_ratio", 0.0) * 100.0)
		elif st["sheathed"]:
			stance = "聚岚蓄风(J/I/K)"
		else:
			stance = "持野太刀"
	elif st["sheathed"]:
		stance = "收刀蓄势"
	var st_name: String = STAGES[current_stage_idx]["name"]
	hud_label.text = "%s | %s | %s:%d/3 | 气:%d | %s | [1-7/Q]换刀 [F1-F3]切境 [U]蓄势/蓄风 [长按K]重斩 [I]刀技 [M]舆图" % [
		st_name, b["name"], b["resource"], st["fengyi"], int(st.get("ki", 100.0)), stance
	]
