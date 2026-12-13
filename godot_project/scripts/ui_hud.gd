extends CanvasLayer
## 《霜见刀谭》Godot 4 高清和纸水墨 UI/UX 系统（1280×720 矢量清晰汉字）
## 含：标题页、序章、局内 HUD、世界坐标投影标签/伤害字/书法字印、Boss 血条、刀语浮条、
##     和纸立绘对话框、火取锻铺、全境舆图驿传 & 十二刀谱、暂停、死亡与双章结局界面

const VfxManagerScript := preload("res://scripts/vfx_manager.gd")

var main: Node2D
var root: Control

# 顶层屏幕容器
var title_layer: Control
var title_fx: Control
var title_embers: Array[Dictionary] = []
var prologue_layer: Control
var hud_layer: Control
var world_text_layer: Control
var dialogue_layer: Control
var shop_layer: Control
var map_layer: Control
var pause_layer: Control
var controls_layer: Control
var death_layer: Control
var ending_layer: Control
var setsuna_overlay: ColorRect
var setsuna_mat: ShaderMaterial
var setsuna_strength := 0.0
var flash_rect: ColorRect
var flash_timer := 0.0
var flash_max := 0.09
var iai_bars_top: ColorRect
var iai_bars_bot: ColorRect
var iai_bar_prog := 0.0
var iai_kanji_lbl: Label
var iai_kanji_timer := 0.0

# 序章控件
var pro_bg: TextureRect
var pro_step: Label
var pro_text: Label
var pro_zoom_t := 0.0

# HUD 控件
var hp_bar: ProgressBar
var hp_trail_bar: ProgressBar
var hp_trail_val := 100.0
var hp_num: Label
var ki_bar: ProgressBar
var ki_num: Label
var fy_label: Label
var fy_boxes: Array[PanelContainer] = []
var fy_fills: Array[ColorRect] = []
var stance_lbl: Label
var blade_box: HBoxContainer
var med_lbl: Label
var art_lbl: Label
var lv_lbl: Label
var wallet_lbl: Label
var map_btn: Button
var zone_lbl: Label
var obj_lbl: Label
var tut_panel: PanelContainer
var tut_lbl: Label
var toast_panel: PanelContainer
var toast_lbl: Label
var toast_timer := 0.0
var interact_badge: PanelContainer
var interact_badge_lbl: Label

# Boss 血条与刀语
var boss_panel: PanelContainer
var boss_seal: Label
var boss_name_lbl: Label
var boss_hp_lbl: Label
var boss_bar: ProgressBar
var boss_trail_bar: ProgressBar
var boss_trail_val := 300.0

var voice_panel: PanelContainer
var voice_speaker: Label
var voice_body: Label
var voice_timer := 0.0

# 对话框
var dlg_panel: PanelContainer
var dlg_portrait: TextureRect
var dlg_portrait_box: PanelContainer
var dlg_seal: Label
var dlg_speaker: Label
var dlg_title: Label
var dlg_text: Label
var dlg_choices_box: VBoxContainer
var dlg_hint: Label

# 商店 / 舆图 / 死亡 / 结局
var shop_wallet: Label
var shop_list: VBoxContainer
var shop_msg: Label

var map_tab := "map"
var map_content: Control
var map_btn_world: Button
var map_btn_codex: Button

var death_quote: Label
var end_seal: Label
var end_title: Label
var end_sub: Label
var end_body: Label
var end_stats: Label
var end_btn_ch2: Button

var pause_shake_btn: Button
var pause_flash_btn: Button
var pause_mute_btn: Button
var title_mute_btn: Button

# 世界空间投影文字池（高清不模糊！）
var floating_texts: Array[Dictionary] = []
var _wt_labels: Array[Label] = []

func setup(main_ref: Node2D) -> void:
	main = main_ref
	layer = 20

	root = Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.theme = BladeData.get_ui_theme()
	add_child(root)

	# 刹那 GLSL 褪色留朱滤镜 + 居合受击白闪 + 居合电影上下黑边 + 居合巨幅书法字印
	setsuna_overlay = ColorRect.new()
	setsuna_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	setsuna_overlay.color = Color.WHITE
	setsuna_mat = VfxManagerScript.create_setsuna_material()
	setsuna_overlay.material = setsuna_mat
	setsuna_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	setsuna_overlay.visible = false
	root.add_child(setsuna_overlay)

	flash_rect = ColorRect.new()
	flash_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	flash_rect.color = Color(1, 1, 1, 0)
	flash_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	flash_rect.visible = false
	root.add_child(flash_rect)

	iai_bars_top = ColorRect.new()
	iai_bars_top.set_anchors_preset(Control.PRESET_TOP_WIDE)
	iai_bars_top.offset_bottom = 0.0
	iai_bars_top.color = Color(0.03, 0.03, 0.05, 0.94)
	iai_bars_top.mouse_filter = Control.MOUSE_FILTER_IGNORE
	iai_bars_top.visible = false
	root.add_child(iai_bars_top)

	iai_bars_bot = ColorRect.new()
	iai_bars_bot.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	iai_bars_bot.offset_top = 0.0
	iai_bars_bot.color = Color(0.03, 0.03, 0.05, 0.94)
	iai_bars_bot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	iai_bars_bot.visible = false
	root.add_child(iai_bars_bot)

	world_text_layer = Control.new()
	world_text_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	world_text_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(world_text_layer)

	# 精美和纸描金 [E] 世界交互浮标
	interact_badge = PanelContainer.new()
	interact_badge.mouse_filter = Control.MOUSE_FILTER_IGNORE
	interact_badge.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.06, 0.07, 0.11, 0.94), Color("#d6b667"), 2, 14, 5))
	interact_badge.visible = false
	interact_badge_lbl = _lbl("", 15, Color("#fff3d1"), HORIZONTAL_ALIGNMENT_CENTER)
	interact_badge.add_child(interact_badge_lbl)
	world_text_layer.add_child(interact_badge)

	# 居合 3 层居中巨幅书法字印
	iai_kanji_lbl = _lbl("", 66, Color("#e0533c"), HORIZONTAL_ALIGNMENT_CENTER)
	iai_kanji_lbl.set_anchors_preset(Control.PRESET_CENTER)
	iai_kanji_lbl.offset_left = -360.0
	iai_kanji_lbl.offset_right = 360.0
	iai_kanji_lbl.offset_top = -140.0
	iai_kanji_lbl.offset_bottom = -20.0
	iai_kanji_lbl.add_theme_constant_override("outline_size", 8)
	iai_kanji_lbl.add_theme_color_override("font_outline_color", Color(0.04, 0.04, 0.07, 0.96))
	iai_kanji_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	iai_kanji_lbl.visible = false
	root.add_child(iai_kanji_lbl)

	_build_hud()
	_build_title()
	_build_prologue()
	_build_dialogue()
	_build_shop()
	_build_map()
	_build_pause()
	_build_controls()
	_build_death()
	_build_ending()

	set_screen("title")

func _lbl(text: String, sz: int = 16, col: Color = Color("#f2ece0"), align: HorizontalAlignment = HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := Label.new()
	l.text = text
	l.horizontal_alignment = align
	l.add_theme_font_size_override("font_size", sz)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.85))
	l.add_theme_constant_override("shadow_offset_x", 1)
	l.add_theme_constant_override("shadow_offset_y", 2)
	return l

func _make_bar(fill_col: Color, bg_col: Color, h: float = 14.0) -> ProgressBar:
	var pb := ProgressBar.new()
	pb.show_percentage = false
	pb.custom_minimum_size = Vector2(180, h)
	var bg := StyleBoxFlat.new()
	bg.bg_color = bg_col
	bg.border_color = Color("#8f8776")
	bg.set_border_width_all(1)
	var fg := StyleBoxFlat.new()
	fg.bg_color = fill_col
	pb.add_theme_stylebox_override("background", bg)
	pb.add_theme_stylebox_override("fill", fg)
	return pb

func _build_title() -> void:
	title_layer = Control.new()
	title_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_child(title_layer)

	var bg := TextureRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.texture = BladeData.load_tex("res://assets/backgrounds/title_eclipse.jpg")
	bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	title_layer.add_child(bg)

	var shade := ColorRect.new()
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.color = Color(0.04, 0.05, 0.08, 0.50)
	title_layer.add_child(shade)

	# 标题页动态细雨与蚀月火烬漂浮层
	title_fx = Control.new()
	title_fx.set_anchors_preset(Control.PRESET_FULL_RECT)
	title_fx.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title_fx.draw.connect(_draw_title_fx)
	title_layer.add_child(title_fx)
	title_embers.clear()
	for i in range(44):
		title_embers.append({
			"x": randf() * 1280.0, "y": randf() * 720.0,
			"vx": randf_range(-28.0, -8.0), "vy": randf_range(-42.0, -14.0) if i < 22 else randf_range(260.0, 420.0),
			"ember": i < 22, "sz": randf_range(2.2, 4.5), "ph": randf() * TAU
		})

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	title_layer.add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(560, 0)
	panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.06, 0.07, 0.11, 0.90), Color("#d6b667"), 2, 36, 30))
	center.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 14)
	panel.add_child(vb)

	var seal := _lbl(" 霜 ", 22, Color("#fff5e6"), HORIZONTAL_ALIGNMENT_CENTER)
	var seal_box := PanelContainer.new()
	seal_box.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	seal_box.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#a8241d"), Color("#d6b667"), 2, 10, 4))
	seal_box.add_child(seal)
	vb.add_child(seal_box)

	vb.add_child(_lbl("霜  见  刀  谭", 52, Color("#f7f1e3"), HORIZONTAL_ALIGNMENT_CENTER))
	vb.add_child(_lbl("SHIMOMI TOTAN  ·  GODOT 4 完整版", 15, Color("#d6b667"), HORIZONTAL_ALIGNMENT_CENTER))
	var tag := _lbl("蚀月之下，收刀积势，拔刀决死。\n第一章《蚀月孤刃》& 第二章《风岚听蝉》完整可玩", 17, Color("#dcd4c4"), HORIZONTAL_ALIGNMENT_CENTER)
	vb.add_child(tag)

	var sep := ColorRect.new()
	sep.custom_minimum_size = Vector2(0, 2)
	sep.color = Color(0.84, 0.71, 0.40, 0.45)
	vb.add_child(sep)

	var b1 := Button.new()
	b1.text = "开始第一章 · 蚀月孤刃（含序章与完整支线）"
	b1.add_theme_font_size_override("font_size", 19)
	b1.pressed.connect(func(): SfxSynth.play_ui_click(); main.start_chapter_one())
	vb.add_child(b1)

	var b2 := Button.new()
	b2.text = "直入第二章 ·《风岚听蝉》（晴天武侠竹林 · 蝉时雨 / 山岚）"
	b2.add_theme_font_size_override("font_size", 19)
	b2.add_theme_stylebox_override("normal", BladeData.make_btn_style(Color(0.11, 0.22, 0.19, 0.95), Color("#7ec4eb"), 2))
	b2.pressed.connect(func(): SfxSynth.play_ui_click(); main.start_chapter_two(false))
	vb.add_child(b2)

	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 12)
	vb.add_child(row)

	var bc := Button.new()
	bc.text = "操作指南"
	bc.pressed.connect(func(): SfxSynth.play_ui_click(); controls_layer.visible = true)
	row.add_child(bc)

	var bf := Button.new()
	bf.text = "全屏切换 (F11)"
	bf.pressed.connect(func(): SfxSynth.play_ui_click(); main.toggle_fullscreen())
	row.add_child(bf)

	title_mute_btn = Button.new()
	title_mute_btn.text = "音效：开启 (N)"
	title_mute_btn.pressed.connect(func(): main.toggle_mute())
	row.add_child(title_mute_btn)

func _build_prologue() -> void:
	prologue_layer = Control.new()
	prologue_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	prologue_layer.visible = false
	root.add_child(prologue_layer)

	pro_bg = TextureRect.new()
	pro_bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	pro_bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	pro_bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	prologue_layer.add_child(pro_bg)

	var shade := ColorRect.new()
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.color = Color(0.04, 0.05, 0.08, 0.68)
	prologue_layer.add_child(shade)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	prologue_layer.add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(760, 0)
	panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.06, 0.07, 0.11, 0.92), Color("#d6b667"), 2, 36, 28))
	center.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 18)
	panel.add_child(vb)

	pro_step = _lbl("序 · 壹 / 叁", 18, Color("#d6b667"), HORIZONTAL_ALIGNMENT_CENTER)
	vb.add_child(pro_step)
	pro_text = _lbl("", 22, Color("#f7f1e3"), HORIZONTAL_ALIGNMENT_CENTER)
	pro_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vb.add_child(pro_text)

	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 18)
	vb.add_child(row)

	var bnext := Button.new()
	bnext.text = "继续 [空格 / E]"
	bnext.add_theme_font_size_override("font_size", 18)
	bnext.pressed.connect(func(): SfxSynth.play_ui_click(); main.advance_prologue())
	row.add_child(bnext)

	var bskip := Button.new()
	bskip.text = "跳过序章"
	bskip.add_theme_font_size_override("font_size", 18)
	bskip.pressed.connect(func(): SfxSynth.play_ui_click(); main.finish_prologue())
	row.add_child(bskip)

func _build_hud() -> void:
	hud_layer = Control.new()
	hud_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_layer.visible = false
	root.add_child(hud_layer)

	# 左上：血气、锋意/岚风、佩刀栏与刀技冷却
	var left_panel := PanelContainer.new()
	left_panel.position = Vector2(18, 16)
	left_panel.custom_minimum_size = Vector2(360, 0)
	left_panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.06, 0.07, 0.11, 0.88), Color("#cfc4b0"), 2, 14, 10))
	hud_layer.add_child(left_panel)

	var lvb := VBoxContainer.new()
	lvb.add_theme_constant_override("separation", 7)
	left_panel.add_child(lvb)

	var r1 := HBoxContainer.new()
	r1.add_theme_constant_override("separation", 8)
	r1.add_child(_lbl("命", 16, Color("#e86350")))
	var hp_wrap := Control.new()
	hp_wrap.custom_minimum_size = Vector2(180, 16)
	hp_wrap.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hp_trail_bar = _make_bar(Color("#f2c86b"), Color("#1a1c24"), 16.0)
	hp_trail_bar.set_anchors_preset(Control.PRESET_FULL_RECT)
	hp_wrap.add_child(hp_trail_bar)
	hp_bar = _make_bar(Color("#c9382c"), Color(0, 0, 0, 0), 16.0)
	hp_bar.set_anchors_preset(Control.PRESET_FULL_RECT)
	var hp_bg_clear := StyleBoxFlat.new()
	hp_bg_clear.bg_color = Color(0, 0, 0, 0)
	hp_bar.add_theme_stylebox_override("background", hp_bg_clear)
	hp_wrap.add_child(hp_bar)
	r1.add_child(hp_wrap)
	hp_num = _lbl("100/100", 15, Color("#f2ece0"), HORIZONTAL_ALIGNMENT_RIGHT)
	hp_num.custom_minimum_size = Vector2(68, 0)
	r1.add_child(hp_num)
	lvb.add_child(r1)

	var r2 := HBoxContainer.new()
	r2.add_theme_constant_override("separation", 8)
	r2.add_child(_lbl("气", 16, Color("#7ec4eb")))
	ki_bar = _make_bar(Color("#5c9bc4"), Color("#1a1c24"), 14.0)
	ki_bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	r2.add_child(ki_bar)
	ki_num = _lbl("100/100", 15, Color("#d4eaf7"), HORIZONTAL_ALIGNMENT_RIGHT)
	ki_num.custom_minimum_size = Vector2(68, 0)
	r2.add_child(ki_num)
	lvb.add_child(r2)

	var r3 := HBoxContainer.new()
	r3.add_theme_constant_override("separation", 8)
	fy_label = _lbl("锋意", 15, Color("#d6b667"))
	r3.add_child(fy_label)
	fy_boxes.clear()
	fy_fills.clear()
	for i in range(3):
		var box := PanelContainer.new()
		box.custom_minimum_size = Vector2(32, 14)
		box.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#191c25"), Color("#6d675c"), 1, 1, 1))
		var holder := Control.new()
		holder.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		holder.size_flags_vertical = Control.SIZE_EXPAND_FILL
		var fill := ColorRect.new()
		fill.anchor_top = 0.0
		fill.anchor_bottom = 1.0
		fill.anchor_left = 0.0
		fill.anchor_right = 0.0
		fill.color = Color("#e0533c")
		holder.add_child(fill)
		box.add_child(holder)
		r3.add_child(box)
		fy_boxes.append(box)
		fy_fills.append(fill)
	var spc := Control.new()
	spc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	r3.add_child(spc)
	stance_lbl = _lbl("拔刀", 14, Color("#f2ece0"))
	r3.add_child(stance_lbl)
	lvb.add_child(r3)

	blade_box = HBoxContainer.new()
	blade_box.add_theme_constant_override("separation", 5)
	lvb.add_child(blade_box)

	var r4 := HBoxContainer.new()
	art_lbl = _lbl("刀技[I] 燕返 · 就绪", 14, Color("#e8dcc4"))
	art_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	r4.add_child(art_lbl)
	med_lbl = _lbl("药[R] 2/3", 14, Color("#9ce88f"))
	r4.add_child(med_lbl)
	lv_lbl = _lbl("  Lv1", 14, Color("#d6b667"))
	r4.add_child(lv_lbl)
	lvb.add_child(r4)

	# 右上：货币、舆图按钮与当前主线目标
	var right_vb := VBoxContainer.new()
	right_vb.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	right_vb.offset_left = -396.0
	right_vb.offset_right = -18.0
	right_vb.offset_top = 16.0
	right_vb.offset_bottom = 170.0
	right_vb.add_theme_constant_override("separation", 8)
	hud_layer.add_child(right_vb)

	var w_panel := PanelContainer.new()
	w_panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.06, 0.07, 0.11, 0.88), Color("#cfc4b0"), 2, 12, 8))
	right_vb.add_child(w_panel)
	var whb := HBoxContainer.new()
	whb.add_theme_constant_override("separation", 10)
	w_panel.add_child(whb)
	wallet_lbl = _lbl("铜钱 30   刀魄 0   名望 0", 15, Color("#f2ece0"))
	wallet_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	whb.add_child(wallet_lbl)
	map_btn = Button.new()
	map_btn.text = "舆图[M] · 刀谱 1/12"
	map_btn.add_theme_font_size_override("font_size", 14)
	map_btn.pressed.connect(func(): SfxSynth.play_ui_click(); main.toggle_map("map"))
	whb.add_child(map_btn)

	var z_panel := PanelContainer.new()
	z_panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.06, 0.07, 0.11, 0.86), Color("#d6b667"), 2, 14, 9))
	right_vb.add_child(z_panel)
	var zvb := VBoxContainer.new()
	zvb.add_theme_constant_override("separation", 4)
	z_panel.add_child(zvb)
	zone_lbl = _lbl("柊町 · 焦土长街", 18, Color("#f7f1e3"), HORIZONTAL_ALIGNMENT_RIGHT)
	zvb.add_child(zone_lbl)
	obj_lbl = _lbl("向右与火取刀匠千代交谈", 14, Color("#d6c8a8"), HORIZONTAL_ALIGNMENT_RIGHT)
	obj_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	zvb.add_child(obj_lbl)

	# 顶部中央情境教学指引条（不弹大窗，随佩刀与进度自动隐去）
	tut_panel = PanelContainer.new()
	tut_panel.set_anchors_preset(Control.PRESET_CENTER_TOP)
	tut_panel.offset_left = -260.0
	tut_panel.offset_right = 260.0
	tut_panel.offset_top = 18.0
	tut_panel.offset_bottom = 52.0
	tut_panel.visible = false
	tut_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tut_panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.06, 0.08, 0.12, 0.84), Color(0.84, 0.71, 0.40, 0.65), 1, 14, 5))
	hud_layer.add_child(tut_panel)
	tut_lbl = _lbl("", 14, Color("#f2e4c2"), HORIZONTAL_ALIGNMENT_CENTER)
	tut_panel.add_child(tut_lbl)

	# 顶部中央刀语浮条（位于左右 HUD 之间，绝不遮挡地面角色与居中居合大字！）
	voice_panel = PanelContainer.new()
	voice_panel.set_anchors_preset(Control.PRESET_CENTER_TOP)
	voice_panel.offset_left = -225.0
	voice_panel.offset_right = 225.0
	voice_panel.offset_top = 18.0
	voice_panel.offset_bottom = 94.0
	voice_panel.visible = false
	voice_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_layer.add_child(voice_panel)
	var vvb := VBoxContainer.new()
	voice_panel.add_child(vvb)
	voice_speaker = _lbl("", 14, Color("#d6b667"), HORIZONTAL_ALIGNMENT_CENTER)
	voice_body = _lbl("", 17, Color("#f7f1e3"), HORIZONTAL_ALIGNMENT_CENTER)
	voice_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vvb.add_child(voice_speaker)
	vvb.add_child(voice_body)

	# 底部 Boss 血条
	boss_panel = PanelContainer.new()
	boss_panel.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	boss_panel.offset_left = -340.0
	boss_panel.offset_right = 340.0
	boss_panel.offset_top = -108.0
	boss_panel.offset_bottom = -42.0
	boss_panel.visible = false
	boss_panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.06, 0.07, 0.11, 0.94), Color("#c9382c"), 2, 16, 10))
	hud_layer.add_child(boss_panel)
	var bvb := VBoxContainer.new()
	bvb.add_theme_constant_override("separation", 6)
	boss_panel.add_child(bvb)
	var bhd := HBoxContainer.new()
	boss_seal = _lbl(" 壹 ", 15, Color("#fff5e6"))
	bhd.add_child(boss_seal)
	boss_name_lbl = _lbl("灰烬奉行 · 十文字", 18, Color("#f7f1e3"))
	boss_name_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bhd.add_child(boss_name_lbl)
	boss_hp_lbl = _lbl("300 / 300", 16, Color("#e8dcc4"), HORIZONTAL_ALIGNMENT_RIGHT)
	bhd.add_child(boss_hp_lbl)
	bvb.add_child(bhd)
	var boss_wrap := Control.new()
	boss_wrap.custom_minimum_size = Vector2(0, 15)
	boss_wrap.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	boss_trail_bar = _make_bar(Color("#f2c86b"), Color("#1b1d26"), 15.0)
	boss_trail_bar.set_anchors_preset(Control.PRESET_FULL_RECT)
	boss_wrap.add_child(boss_trail_bar)
	boss_bar = _make_bar(Color("#d93c2e"), Color(0, 0, 0, 0), 15.0)
	boss_bar.set_anchors_preset(Control.PRESET_FULL_RECT)
	var b_clear := StyleBoxFlat.new()
	b_clear.bg_color = Color(0, 0, 0, 0)
	boss_bar.add_theme_stylebox_override("background", b_clear)
	boss_wrap.add_child(boss_bar)
	bvb.add_child(boss_wrap)

	# 底部居中提示 Toast + 键位栏
	toast_panel = PanelContainer.new()
	toast_panel.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	toast_panel.offset_left = -330.0
	toast_panel.offset_right = 330.0
	toast_panel.offset_top = -152.0
	toast_panel.offset_bottom = -114.0
	toast_panel.visible = false
	toast_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toast_panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.07, 0.08, 0.12, 0.92), Color("#d6b667"), 2, 16, 6))
	hud_layer.add_child(toast_panel)
	toast_lbl = _lbl("", 16, Color("#fff3d4"), HORIZONTAL_ALIGNMENT_CENTER)
	toast_panel.add_child(toast_lbl)

	var keys_panel := PanelContainer.new()
	keys_panel.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	keys_panel.offset_left = -540.0
	keys_panel.offset_right = 540.0
	keys_panel.offset_top = -36.0
	keys_panel.offset_bottom = -8.0
	keys_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	keys_panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.05, 0.06, 0.09, 0.84), Color(0.75, 0.70, 0.60, 0.45), 1, 14, 4))
	hud_layer.add_child(keys_panel)
	keys_panel.add_child(_lbl("[A/D] 疾跑 · [W/空格] 跳跃(可取消后摇) · [W+J] 上斩 · [J] 斩/拔刀 · [U] 收刀/蓄风 · [K] 重斩/长按蓄风 · [L] 刹那 · [I] 刀技 · [E] 交互 · [1-7/Q] 换刀 · [M] 舆图 · [Esc] 暂停", 13, Color("#dcd4c4"), HORIZONTAL_ALIGNMENT_CENTER))

func _build_dialogue() -> void:
	dialogue_layer = Control.new()
	dialogue_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	dialogue_layer.visible = false
	root.add_child(dialogue_layer)

	# 点击空白可快进/继续
	var click_bg := Button.new()
	click_bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	click_bg.flat = true
	click_bg.modulate = Color(1, 1, 1, 0)
	click_bg.pressed.connect(func(): main.story.advance())
	dialogue_layer.add_child(click_bg)

	dlg_panel = PanelContainer.new()
	dlg_panel.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	dlg_panel.offset_left = -460.0
	dlg_panel.offset_right = 460.0
	dlg_panel.offset_top = -292.0
	dlg_panel.offset_bottom = -46.0
	dlg_panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#f3ede0"), Color("#1a1b24"), 3, 24, 18))
	dialogue_layer.add_child(dlg_panel)

	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 20)
	dlg_panel.add_child(hb)

	dlg_portrait_box = PanelContainer.new()
	dlg_portrait_box.custom_minimum_size = Vector2(138, 138)
	dlg_portrait_box.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	dlg_portrait_box.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#14161f"), Color("#2c2e3a"), 2, 4, 4))
	hb.add_child(dlg_portrait_box)

	dlg_portrait = TextureRect.new()
	dlg_portrait.custom_minimum_size = Vector2(128, 128)
	dlg_portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	dlg_portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	dlg_portrait_box.add_child(dlg_portrait)

	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 10)
	hb.add_child(vb)

	var head := HBoxContainer.new()
	head.add_theme_constant_override("separation", 10)
	vb.add_child(head)

	var seal_bg := PanelContainer.new()
	seal_bg.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#a8241d"), Color("#d6b667"), 1, 8, 2))
	dlg_seal = Label.new()
	dlg_seal.add_theme_font_size_override("font_size", 18)
	dlg_seal.add_theme_color_override("font_color", Color("#fff5e6"))
	seal_bg.add_child(dlg_seal)
	head.add_child(seal_bg)

	dlg_speaker = Label.new()
	dlg_speaker.add_theme_font_size_override("font_size", 22)
	dlg_speaker.add_theme_color_override("font_color", Color("#14161f"))
	head.add_child(dlg_speaker)

	var spc := Control.new()
	spc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(spc)

	dlg_title = Label.new()
	dlg_title.add_theme_font_size_override("font_size", 15)
	dlg_title.add_theme_color_override("font_color", Color("#7c352d"))
	head.add_child(dlg_title)

	var line := ColorRect.new()
	line.custom_minimum_size = Vector2(0, 2)
	line.color = Color("#1a1b24")
	vb.add_child(line)

	dlg_text = Label.new()
	dlg_text.add_theme_font_size_override("font_size", 19)
	dlg_text.add_theme_color_override("font_color", Color("#14161f"))
	dlg_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	dlg_text.custom_minimum_size = Vector2(0, 68)
	vb.add_child(dlg_text)

	dlg_choices_box = VBoxContainer.new()
	dlg_choices_box.add_theme_constant_override("separation", 8)
	vb.add_child(dlg_choices_box)

	dlg_hint = Label.new()
	dlg_hint.text = "[E / 空格 / 点击] 继续"
	dlg_hint.add_theme_font_size_override("font_size", 14)
	dlg_hint.add_theme_color_override("font_color", Color("#5c564a"))
	vb.add_child(dlg_hint)

func _build_shop() -> void:
	shop_layer = Control.new()
	shop_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	shop_layer.visible = false
	root.add_child(shop_layer)

	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.03, 0.04, 0.06, 0.74)
	shop_layer.add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	shop_layer.add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(780, 560)
	panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#f3ede0"), Color("#1a1b24"), 3, 24, 20))
	center.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 12)
	panel.add_child(vb)

	var top := HBoxContainer.new()
	var t_lbl := Label.new()
	t_lbl.text = "火取锻铺 · 药石补给与名刀淬炼"
	t_lbl.add_theme_font_size_override("font_size", 24)
	t_lbl.add_theme_color_override("font_color", Color("#14161f"))
	t_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(t_lbl)
	var bclose := Button.new()
	bclose.text = "关闭 [Esc]"
	bclose.pressed.connect(func(): SfxSynth.play_ui_click(); main.close_shop())
	top.add_child(bclose)
	vb.add_child(top)

	shop_wallet = Label.new()
	shop_wallet.add_theme_font_size_override("font_size", 16)
	shop_wallet.add_theme_color_override("font_color", Color("#7c352d"))
	vb.add_child(shop_wallet)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(scroll)
	shop_list = VBoxContainer.new()
	shop_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	shop_list.add_theme_constant_override("separation", 8)
	scroll.add_child(shop_list)

	shop_msg = Label.new()
	shop_msg.add_theme_font_size_override("font_size", 16)
	shop_msg.add_theme_color_override("font_color", Color("#2a5e34"))
	vb.add_child(shop_msg)

func _build_map() -> void:
	map_layer = Control.new()
	map_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	map_layer.visible = false
	root.add_child(map_layer)

	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.03, 0.04, 0.06, 0.78)
	map_layer.add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	map_layer.add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(960, 600)
	panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#f3ede0"), Color("#1a1b24"), 3, 24, 18))
	center.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 12)
	panel.add_child(vb)

	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 10)
	var t_lbl := Label.new()
	t_lbl.text = "霜见国 · 全境舆图与十二名刀录"
	t_lbl.add_theme_font_size_override("font_size", 24)
	t_lbl.add_theme_color_override("font_color", Color("#14161f"))
	t_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(t_lbl)

	map_btn_world = Button.new()
	map_btn_world.text = "全境舆图（驿传前往）"
	map_btn_world.pressed.connect(func(): SfxSynth.play_ui_click(); map_tab = "map"; render_map())
	top.add_child(map_btn_world)

	map_btn_codex = Button.new()
	map_btn_codex.text = "十二刀谱"
	map_btn_codex.pressed.connect(func(): SfxSynth.play_ui_click(); map_tab = "codex"; render_map())
	top.add_child(map_btn_codex)

	var bclose := Button.new()
	bclose.text = "关闭 [M / Esc]"
	bclose.pressed.connect(func(): SfxSynth.play_ui_click(); main.close_map())
	top.add_child(bclose)
	vb.add_child(top)

	map_content = Control.new()
	map_content.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(map_content)

func _build_pause() -> void:
	pause_layer = Control.new()
	pause_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	pause_layer.visible = false
	root.add_child(pause_layer)

	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.03, 0.04, 0.06, 0.72)
	pause_layer.add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	pause_layer.add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(400, 0)
	panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color(0.07, 0.08, 0.12, 0.96), Color("#d6b667"), 2, 28, 24))
	center.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	panel.add_child(vb)
	vb.add_child(_lbl("暂  停", 28, Color("#f7f1e3"), HORIZONTAL_ALIGNMENT_CENTER))

	var b_res := Button.new(); b_res.text = "继续游戏 [Esc]"
	b_res.pressed.connect(func(): SfxSynth.play_ui_click(); main.toggle_pause())
	vb.add_child(b_res)

	var b_ctrl := Button.new(); b_ctrl.text = "查看完整操作"
	b_ctrl.pressed.connect(func(): SfxSynth.play_ui_click(); controls_layer.visible = true)
	vb.add_child(b_ctrl)

	var b_fs := Button.new(); b_fs.text = "全屏切换 (F11)"
	b_fs.pressed.connect(func(): SfxSynth.play_ui_click(); main.toggle_fullscreen())
	vb.add_child(b_fs)

	pause_shake_btn = Button.new(); pause_shake_btn.text = "屏震：开启"
	pause_shake_btn.pressed.connect(func():
		SfxSynth.play_ui_click()
		main.settings["shake"] = not bool(main.settings["shake"])
		sync_settings_labels()
	)
	vb.add_child(pause_shake_btn)

	pause_flash_btn = Button.new(); pause_flash_btn.text = "受击闪白：开启"
	pause_flash_btn.pressed.connect(func():
		SfxSynth.play_ui_click()
		main.settings["flash"] = not bool(main.settings["flash"])
		sync_settings_labels()
	)
	vb.add_child(pause_flash_btn)

	pause_mute_btn = Button.new(); pause_mute_btn.text = "音效：开启 (N)"
	pause_mute_btn.pressed.connect(func(): main.toggle_mute())
	vb.add_child(pause_mute_btn)

	var b_rst := Button.new(); b_rst.text = "返回标题重开"
	b_rst.pressed.connect(func(): SfxSynth.play_ui_click(); main.return_to_title())
	vb.add_child(b_rst)

func _build_controls() -> void:
	controls_layer = Control.new()
	controls_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	controls_layer.visible = false
	root.add_child(controls_layer)

	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.03, 0.04, 0.06, 0.80)
	controls_layer.add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	controls_layer.add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(680, 0)
	panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#f3ede0"), Color("#1a1b24"), 3, 28, 22))
	center.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 12)
	panel.add_child(vb)

	var ttl := Label.new()
	ttl.text = "《霜见刀谭》操作与核心机制"
	ttl.add_theme_font_size_override("font_size", 24)
	ttl.add_theme_color_override("font_color", Color("#14161f"))
	vb.add_child(ttl)

	var body := Label.new()
	body.add_theme_font_size_override("font_size", 16)
	body.add_theme_color_override("font_color", Color("#1e202b"))
	body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.text = (
		"· A / D 或 ← / →：疾跑与急刹（收刀/蓄风移速 +10%）\n" +
		"· W / 空格：跳跃（支持下穿平台 S+空格）；在出刀后摇或攻击间隔内起跳可取消后摇与间隔\n" +
		"· W + J：上斩突进（伪二段跳，挑空轻敌，落地或完美闪避刷新）\n" +
		"· J：拔刀态四段连斩（连按绝不打断挥刀）；收刀态打出【拔刀斩】（3 层触发无敌居合）\n" +
		"· U：常规佩刀收刀积锋意；野太刀【山岚】为苍蓝「聚岚蓄风」，可接 J 裂风波 / I 龙卷聚怪 / K 崩岳斩\n" +
		"· K：破防重斩（破铁伞盾）；野太刀【山岚】可长按 K 持续耗气蓄力重斩\n" +
		"· L：闪避（受击前 0.2s 内触发 0.9s【刹那】子弹时间，看破 Boss 必杀可打出 2 秒破绽）\n" +
		"· I：专属刀技（可取消平 A 后摇与间隔）  ·  E：NPC 对话 / 神社 / 请刀 / 过门\n" +
		"· R：喝金疮药（+40 命）  ·  1–7 / Q：换刀  ·  M：全境舆图驿传 & 十二刀谱  ·  Esc：暂停"
	)
	vb.add_child(body)

	var b_ok := Button.new()
	b_ok.text = "明白了"
	b_ok.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	b_ok.pressed.connect(func(): SfxSynth.play_ui_click(); controls_layer.visible = false)
	vb.add_child(b_ok)

func _build_death() -> void:
	death_layer = Control.new()
	death_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	death_layer.visible = false
	root.add_child(death_layer)

	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.08, 0.02, 0.02, 0.84)
	death_layer.add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	death_layer.add_child(center)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 18)
	center.add_child(vb)

	vb.add_child(_lbl("死", 96, Color("#d93829"), HORIZONTAL_ALIGNMENT_CENTER))
	death_quote = _lbl("……手松了。", 22, Color("#f2ece0"), HORIZONTAL_ALIGNMENT_CENTER)
	vb.add_child(death_quote)
	vb.add_child(_lbl("佩刀、货币与剧情抉择皆会保留，将回最近神社重整。", 16, Color("#c9bda6"), HORIZONTAL_ALIGNMENT_CENTER))

	var br := Button.new()
	br.text = "回最近神社重整"
	br.add_theme_font_size_override("font_size", 20)
	br.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	br.pressed.connect(func(): SfxSynth.play_ui_click(); main.respawn_after_death())
	vb.add_child(br)

func _build_ending() -> void:
	ending_layer = Control.new()
	ending_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	ending_layer.visible = false
	root.add_child(ending_layer)

	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.04, 0.05, 0.08, 0.88)
	ending_layer.add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	ending_layer.add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(720, 0)
	panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#f3ede0"), Color("#1a1b24"), 3, 34, 26))
	center.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 14)
	panel.add_child(vb)

	end_seal = _lbl("第一章完", 16, Color("#a8241d"), HORIZONTAL_ALIGNMENT_CENTER)
	vb.add_child(end_seal)
	end_title = Label.new()
	end_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	end_title.add_theme_font_size_override("font_size", 32)
	end_title.add_theme_color_override("font_color", Color("#14161f"))
	vb.add_child(end_title)
	end_sub = Label.new()
	end_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	end_sub.add_theme_font_size_override("font_size", 17)
	end_sub.add_theme_color_override("font_color", Color("#7c352d"))
	vb.add_child(end_sub)
	end_body = Label.new()
	end_body.add_theme_font_size_override("font_size", 18)
	end_body.add_theme_color_override("font_color", Color("#1e202b"))
	end_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vb.add_child(end_body)
	end_stats = Label.new()
	end_stats.add_theme_font_size_override("font_size", 15)
	end_stats.add_theme_color_override("font_color", Color("#4a4842"))
	vb.add_child(end_stats)

	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 16)
	vb.add_child(row)

	end_btn_ch2 = Button.new()
	end_btn_ch2.text = "无缝继承 · 踏入第二章《风岚听蝉》"
	end_btn_ch2.add_theme_font_size_override("font_size", 18)
	end_btn_ch2.pressed.connect(func(): SfxSynth.play_ui_click(); main.start_chapter_two(true))
	row.add_child(end_btn_ch2)

	var b_home := Button.new()
	b_home.text = "返回标题"
	b_home.add_theme_font_size_override("font_size", 18)
	b_home.pressed.connect(func(): SfxSynth.play_ui_click(); main.return_to_title())
	row.add_child(b_home)

# ================= 公共刷新与显示接口 =================

func set_screen(scr: String) -> void:
	title_layer.visible = (scr == "title")
	prologue_layer.visible = (scr == "prologue")
	hud_layer.visible = (scr == "play" or scr == "pause")
	world_text_layer.visible = (scr == "play")
	pause_layer.visible = (scr == "pause")
	death_layer.visible = (scr == "death")
	ending_layer.visible = (scr == "ending")
	if scr != "play":
		dialogue_layer.visible = false
		shop_layer.visible = false
		map_layer.visible = false

func show_prologue(idx: int) -> void:
	var item: Dictionary = BladeData.PROLOGUE_SCREENS[clampi(idx, 0, BladeData.PROLOGUE_SCREENS.size() - 1)]
	pro_bg.texture = BladeData.load_tex(String(item["bg"]))
	pro_bg.pivot_offset = Vector2(640.0, 360.0)
	pro_bg.scale = Vector2(1.0, 1.0)
	pro_zoom_t = 0.0
	pro_step.text = String(item["step"])
	pro_text.text = String(item["text"])

func trigger_screen_flash(dur: float = 0.09, col: Color = Color(1.0, 0.98, 0.94, 0.72)) -> void:
	if not bool(main.settings.get("flash", true)):
		return
	flash_max = maxf(0.02, dur)
	flash_timer = flash_max
	flash_rect.color = col
	flash_rect.visible = true

func show_iai_kanji(word: String, col: Color) -> void:
	iai_kanji_lbl.text = word
	iai_kanji_lbl.add_theme_color_override("font_color", col)
	iai_kanji_lbl.modulate = Color(1, 1, 1, 1)
	iai_kanji_lbl.pivot_offset = Vector2(360.0, 60.0)
	iai_kanji_lbl.scale = Vector2(1.32, 1.32)
	iai_kanji_lbl.visible = true
	iai_kanji_timer = 0.88

func _draw_title_fx() -> void:
	for em in title_embers:
		var pos := Vector2(float(em["x"]), float(em["y"]))
		if bool(em["ember"]):
			var fl: float = 0.55 + 0.45 * sin(main.elapsed * 4.2 + float(em["ph"]))
			var sz: float = float(em["sz"])
			title_fx.draw_circle(pos, sz * 1.9, Color(0.88, 0.30, 0.22, 0.18 * fl))
			title_fx.draw_circle(pos, sz * 0.72, Color(1.0, 0.82, 0.48, 0.82 * fl))
		else:
			title_fx.draw_line(pos, pos + Vector2(-5.0, 26.0), Color(0.75, 0.84, 0.92, 0.22), 1.3)

func show_toast(msg: String, dur: float = 2.4) -> void:
	toast_lbl.text = msg
	toast_panel.visible = true
	toast_timer = dur

func show_blade_voice(bid: String, text: String) -> void:
	var b: Dictionary = BladeData.BLADES.get(bid, BladeData.BLADES["cangfeng"])
	voice_speaker.text = "【%s · 刀语】" % String(b["name"])
	voice_body.text = text
	var border_col: Color = b["smear_color"]
	var bg_col := Color(0.06, 0.08, 0.12, 0.94)
	if bid == "chanshiyu":
		bg_col = Color(0.09, 0.14, 0.07, 0.95)
	elif bid == "shanlan":
		bg_col = Color(0.06, 0.10, 0.18, 0.96)
	elif bid == "moran":
		bg_col = Color(0.10, 0.11, 0.14, 0.95)
	voice_panel.add_theme_stylebox_override("panel", BladeData.make_panel_style(bg_col, border_col, 2, 16, 8))
	voice_panel.visible = true
	voice_timer = 3.2

func show_dialogue_line(line: Dictionary, visible_text: String, done_typing: bool) -> void:
	dialogue_layer.visible = true
	dlg_seal.text = String(line.get("seal", "言"))
	dlg_speaker.text = String(line.get("speaker", ""))
	dlg_title.text = String(line.get("title", ""))
	dlg_text.text = visible_text
	var port_path: String = String(line.get("portrait", ""))
	if port_path.is_empty():
		dlg_portrait_box.visible = false
	else:
		dlg_portrait.texture = BladeData.load_tex(port_path)
		dlg_portrait_box.visible = (dlg_portrait.texture != null)

	for ch in dlg_choices_box.get_children():
		ch.queue_free()
	var choices: Array = line.get("choices", [])
	if done_typing and choices.size() > 0:
		dlg_hint.text = "按数字键 1 / 2 / 3 或鼠标点击抉择"
		for i in range(choices.size()):
			var btn := Button.new()
			btn.text = "%d. %s" % [i + 1, String(choices[i]["label"])]
			btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
			btn.add_theme_font_size_override("font_size", 17)
			var idx: int = i
			btn.pressed.connect(func(): main.story.pick_choice(idx))
			dlg_choices_box.add_child(btn)
	else:
		dlg_hint.text = "[E / 空格 / 点击] " + ("继续" if done_typing else "快进")

func hide_dialogue() -> void:
	dialogue_layer.visible = false

func open_shop() -> void:
	shop_layer.visible = true
	shop_msg.text = ""
	render_shop()

func close_shop() -> void:
	shop_layer.visible = false

func _disc_copper(base_price: int) -> int:
	if main.fame >= BladeData.FAME_DISCOUNT_THRESHOLD:
		return maxi(0, int(round(float(base_price) * BladeData.FAME_DISCOUNT_RATE)))
	return base_price

func render_shop() -> void:
	var has_disc: bool = main.fame >= BladeData.FAME_DISCOUNT_THRESHOLD
	shop_wallet.text = "铜钱：%d   |   刀魄：%d   |   名望：%d%s" % [
		main.copper, main.souls, main.fame, ("   （名望 ≥ 20 享九折礼遇！）" if has_disc else "")
	]
	for ch in shop_list.get_children():
		ch.queue_free()

	# 1. 金疮药
	var med_cost: int = _disc_copper(BladeData.MED_PRICE)
	var med_full: bool = main.saku.meds >= BladeData.MED_MAX
	_add_shop_row("金疮药（当前 %d/%d）" % [main.saku.meds, BladeData.MED_MAX],
		"饮用回复 40 HP，按 R 键使用。",
		"已满" if med_full else ("购入 · %d 铜钱" % med_cost),
		med_full or main.copper < med_cost,
		func():
			main.copper -= med_cost
			main.saku.meds += 1
			SfxSynth.play_ui_click()
			shop_msg.text = "购得金疮药一瓶。"
			render_shop()
	)

	# 2. 佩刀锻造
	for bid in BladeData.BLADE_ORDER:
		if not main.saku.owned_blades.get(bid, false):
			continue
		var b: Dictionary = BladeData.BLADES[bid]
		var lv: int = int(main.saku.blade_levels.get(bid, 1))
		if lv >= 3:
			_add_shop_row("%s · Lv3（已臻圆满）" % String(b["name"]), String(b["passive_desc"]), "已满级", true, func(): pass)
			continue
		var next_lv: int = lv + 1
		var spec: Dictionary = BladeData.UPGRADE_COST[next_lv]
		var base_c: int = int(spec["copper"])
		var note := ""
		if bid == "dansui" and main.flags.get("rescuedApprentice", false):
			base_c = maxi(0, base_c - 20)
			note = "（救学徒优惠 -20）"
		elif (bid == "chanshiyu" or bid == "shanlan") and main.flags.get("masterGuidedShanlan", false):
			base_c = maxi(0, base_c - 15)
			note = "（青岚师父砥砺优惠 -15）"
		var fin_c: int = _disc_copper(base_c)
		var need_s: int = int(spec["soul"])
		var can: bool = main.copper >= fin_c and main.souls >= need_s
		var target_bid: String = bid
		_add_shop_row(
			"%s（Lv%d → Lv%d）" % [String(b["name"]), lv, next_lv],
			"伤害提升至 ×%.2f%s" % [float(b["level_mult"][next_lv]), note],
			"%d 刀魄 + %d 铜钱" % [need_s, fin_c],
			not can,
			func():
				main.copper -= fin_c
				main.souls -= need_s
				main.saku.blade_levels[target_bid] = next_lv
				SfxSynth.play_boss_phase()
				shop_msg.text = "炉火淬铁！【%s】已晋升至 Lv%d！" % [String(b["name"]), next_lv]
				render_shop()
		)

	# 3. 情报
	for item in BladeData.INTEL_ITEMS:
		var iid: String = String(item["id"])
		var bought: bool = bool(main.flags.get("intel_" + iid, false))
		var icost: int = _disc_copper(BladeData.INTEL_PRICE)
		_add_shop_row(String(item["name"]), String(item["text"]) if bought else String(item["desc"]),
			"已听闻" if bought else ("打听 · %d 铜钱" % icost),
			bought or main.copper < icost,
			func():
				main.copper -= icost
				main.flags["intel_" + iid] = true
				SfxSynth.play_ui_click()
				shop_msg.text = "已记下情报。"
				render_shop()
		)

func _add_shop_row(title: String, desc: String, btn_txt: String, disabled: bool, cb: Callable) -> void:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#ebe3d2"), Color("#8c8270"), 1, 14, 8))
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 12)
	card.add_child(hb)
	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var l1 := Label.new()
	l1.text = title
	l1.add_theme_font_size_override("font_size", 17)
	l1.add_theme_color_override("font_color", Color("#14161f"))
	var l2 := Label.new()
	l2.text = desc
	l2.add_theme_font_size_override("font_size", 14)
	l2.add_theme_color_override("font_color", Color("#4a453c"))
	l2.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vb.add_child(l1)
	vb.add_child(l2)
	hb.add_child(vb)
	var btn := Button.new()
	btn.text = btn_txt
	btn.disabled = disabled
	btn.pressed.connect(cb)
	hb.add_child(btn)
	shop_list.add_child(card)

func open_map(tab: String = "map") -> void:
	map_tab = tab
	map_layer.visible = true
	render_map()

func close_map() -> void:
	map_layer.visible = false

func render_map() -> void:
	for ch in map_content.get_children():
		ch.queue_free()

	if map_tab == "map":
		var board := PanelContainer.new()
		board.set_anchors_preset(Control.PRESET_FULL_RECT)
		board.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#e8dec8"), Color("#524a3e"), 2, 22, 18))
		map_content.add_child(board)

		# 古舆图水墨连线底图
		var map_canvas := Control.new()
		map_canvas.set_anchors_preset(Control.PRESET_FULL_RECT)
		map_canvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
		map_canvas.draw.connect(func():
			var sz: Vector2 = map_canvas.size
			if sz.x < 100.0: return
			var ink := Color(0.28, 0.24, 0.19, 0.42)
			var red_ink := Color(0.68, 0.19, 0.16, 0.55)
			# 下排第一章主路（柊町 — 雨哭岭 — 瀑布洞）
			map_canvas.draw_line(Vector2(sz.x * 0.16, sz.y * 0.82), Vector2(sz.x * 0.84, sz.y * 0.82), red_ink, 3.0)
			# 中排（锈钟堂 — 风岚竹岗 — 断风亭）
			map_canvas.draw_line(Vector2(sz.x * 0.16, sz.y * 0.52), Vector2(sz.x * 0.84, sz.y * 0.52), red_ink, 3.0)
			# 纵向连线（柊町 ↑ 锈钟堂；雨哭岭 ↑ 风岚竹岗；锈钟堂 ↑ 后续区域）
			map_canvas.draw_line(Vector2(sz.x * 0.16, sz.y * 0.82), Vector2(sz.x * 0.16, sz.y * 0.20), ink, 2.5)
			map_canvas.draw_line(Vector2(sz.x * 0.50, sz.y * 0.82), Vector2(sz.x * 0.50, sz.y * 0.20), ink, 2.5)
			map_canvas.draw_line(Vector2(sz.x * 0.84, sz.y * 0.52), Vector2(sz.x * 0.84, sz.y * 0.20), ink, 2.5)
		)
		board.add_child(map_canvas)

		var outer_vb := VBoxContainer.new()
		outer_vb.add_theme_constant_override("separation", 14)
		board.add_child(outer_vb)

		var region_blades := {
			"hiiragi_town": "cangfeng", "ukoku_ridge": "dansui", "waterfall_cave": "yoruha",
			"fenglan_bamboo_ridge": "shanlan", "duanfeng_pavilion": "chanshiyu"
		}
		var rows := [
			{"title": "后续章节 · 迷雾封印区域（待开放）", "ids": ["akaro_forge_city", "shirasagi_ferry", "mufeng_keep"]},
			{"title": "第二章《风岚听蝉》晴天武侠竹林 & 第一章终幕", "ids": ["rust_bell_hall", "fenglan_bamboo_ridge", "duanfeng_pavilion"]},
			{"title": "第一章《蚀月孤刃》探索区域", "ids": ["hiiragi_town", "ukoku_ridge", "waterfall_cave"]}
		]
		var reg_by_id := {}
		for reg in BladeData.REGIONS:
			reg_by_id[String(reg["id"])] = reg

		for rdef in rows:
			var r_lbl := Label.new()
			r_lbl.text = "— " + String(rdef["title"]) + " —"
			r_lbl.add_theme_font_size_override("font_size", 15)
			r_lbl.add_theme_color_override("font_color", Color("#5c5243"))
			outer_vb.add_child(r_lbl)

			var hb := HBoxContainer.new()
			hb.add_theme_constant_override("separation", 16)
			hb.size_flags_vertical = Control.SIZE_EXPAND_FILL
			outer_vb.add_child(hb)

			for rid in rdef["ids"]:
				var reg: Dictionary = reg_by_id[String(rid)]
				var lock_flag: String = String(reg.get("lock_flag", ""))
				var is_open: bool = bool(reg["playable"]) and (lock_flag.is_empty() or bool(main.flags.get(lock_flag, false)))
				var is_cur: bool = String(reg["stage"]) == main.current_stage_id
				var btn := Button.new()
				btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				btn.size_flags_vertical = Control.SIZE_EXPAND_FILL
				btn.clip_contents = true
				btn.disabled = not is_open or is_cur
				if is_cur:
					btn.add_theme_stylebox_override("disabled", BladeData.make_btn_style(Color(0.64, 0.16, 0.14, 0.98), Color("#ffd878"), 2))
				elif is_open:
					btn.add_theme_stylebox_override("normal", BladeData.make_btn_style(Color(0.11, 0.18, 0.24, 0.96), Color("#7ec4eb"), 2))
				else:
					btn.add_theme_stylebox_override("disabled", BladeData.make_btn_style(Color(0.32, 0.33, 0.36, 0.90), Color("#7c7970"), 1))

				var cvb := VBoxContainer.new()
				cvb.set_anchors_preset(Control.PRESET_FULL_RECT)
				cvb.alignment = BoxContainer.ALIGNMENT_CENTER
				cvb.mouse_filter = Control.MOUSE_FILTER_IGNORE
				cvb.add_theme_constant_override("separation", 3)
				btn.add_child(cvb)

				var hdr := HBoxContainer.new()
				hdr.alignment = BoxContainer.ALIGNMENT_CENTER
				hdr.mouse_filter = Control.MOUSE_FILTER_IGNORE
				hdr.add_theme_constant_override("separation", 6)
				var bkey: String = String(region_blades.get(String(rid), ""))
				if not bkey.is_empty() and BladeData.BLADES.has(bkey):
					var bicon := TextureRect.new()
					bicon.texture = BladeData.load_tex(String(BladeData.BLADES[bkey]["icon"]))
					bicon.custom_minimum_size = Vector2(44, 18)
					bicon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
					bicon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
					bicon.mouse_filter = Control.MOUSE_FILTER_IGNORE
					hdr.add_child(bicon)
				var l_name := _lbl(String(reg["name"]), 15, Color("#fff7e2") if is_cur else (Color("#f2ece0") if is_open else Color("#e2ddd2")), HORIZONTAL_ALIGNMENT_CENTER)
				l_name.mouse_filter = Control.MOUSE_FILTER_IGNORE
				hdr.add_child(l_name)
				cvb.add_child(hdr)

				var status := "【当前所在】" if is_cur else ("【点击驿传前往】" if is_open else "【未解锁】")
				var l_st := _lbl(status, 13, Color("#ffd878") if is_cur else (Color("#8fd4f5") if is_open else Color("#d2ccc0")), HORIZONTAL_ALIGNMENT_CENTER)
				l_st.mouse_filter = Control.MOUSE_FILTER_IGNORE
				cvb.add_child(l_st)

				var l_hint := _lbl(String(reg["hint"]), 12, Color("#f0e8d8") if (is_cur or is_open) else Color("#ccc6ba"), HORIZONTAL_ALIGNMENT_CENTER)
				l_hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
				l_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
				cvb.add_child(l_hint)

				var st_id: String = String(reg["stage"])
				btn.pressed.connect(func():
					SfxSynth.play_ui_click()
					main.close_map()
					main.load_stage(st_id, float(BladeData.STAGES[st_id]["shrine_x"]))
					main.show_toast("已驿传抵达【%s】" % String(BladeData.STAGES[st_id]["name"]), 2.2)
				)
				hb.add_child(btn)
	else:
		var scroll := ScrollContainer.new()
		scroll.set_anchors_preset(Control.PRESET_FULL_RECT)
		map_content.add_child(scroll)
		var grid := GridContainer.new()
		grid.columns = 3
		grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		grid.add_theme_constant_override("h_separation", 10)
		grid.add_theme_constant_override("v_separation", 10)
		scroll.add_child(grid)

		for c in BladeData.BLADE_CODEX:
			var bid: String = String(c["id"])
			var owned: bool = bool(main.saku.owned_blades.get(bid, false))
			var is_trial: bool = bool(c.get("trial", false))
			var card := PanelContainer.new()
			card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			var border_c: Color = Color("#a8241d") if owned else Color("#8f8776")
			card.add_theme_stylebox_override("panel", BladeData.make_panel_style(Color("#ebe3d2"), border_c, 2 if owned else 1, 10, 8))
			var vb := VBoxContainer.new()
			vb.add_theme_constant_override("separation", 4)
			card.add_child(vb)

			var top := HBoxContainer.new()
			var icon := TextureRect.new()
			icon.texture = BladeData.load_tex(String(c["icon"]))
			icon.custom_minimum_size = Vector2(46, 32)
			icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			top.add_child(icon)
			var nm := Label.new()
			nm.text = "%02d. %s" % [int(c["num"]), String(c["name"])]
			nm.add_theme_font_size_override("font_size", 17)
			nm.add_theme_color_override("font_color", Color("#14161f"))
			top.add_child(nm)
			vb.add_child(top)

			var l_ch := Label.new()
			l_ch.text = "%s · %s" % [String(c["chapter"]), String(c["role"])]
			l_ch.add_theme_font_size_override("font_size", 13)
			l_ch.add_theme_color_override("font_color", Color("#7c352d"))
			vb.add_child(l_ch)

			var l_h := Label.new()
			l_h.text = String(c["hint"])
			l_h.add_theme_font_size_override("font_size", 13)
			l_h.add_theme_color_override("font_color", Color("#3b3730"))
			l_h.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			vb.add_child(l_h)

			if owned:
				var eq := Button.new()
				eq.text = "已装备" if main.saku.blade_id == bid else "立即佩刀"
				eq.disabled = (main.saku.blade_id == bid)
				eq.pressed.connect(func(): SfxSynth.play_ui_click(); main.saku.switch_blade(bid); render_map())
				vb.add_child(eq)
			elif is_trial:
				var tr := Button.new()
				tr.text = "先行试刃解锁"
				tr.pressed.connect(func(): SfxSynth.play_ui_click(); main.grant_blade(bid); render_map())
				vb.add_child(tr)
			grid.add_child(card)

func show_death(quote: String) -> void:
	death_quote.text = quote
	set_screen("death")

func show_ending(choice: String, is_ch2: bool) -> void:
	set_screen("ending")
	end_btn_ch2.visible = not is_ch2
	var kills: int = int(main.telemetry.get("kills", 0))
	var dodges: int = int(main.telemetry.get("perfect_dodges", 0))
	var draws: int = int(main.telemetry.get("draw_slashes", 0))
	var deaths: int = int(main.telemetry.get("deaths", 0))
	end_stats.text = "战绩统计：击破 %d 敌  ·  刹那完美闪避 %d 次  ·  拔刀斩 %d 次  ·  名望 %d  ·  重整 %d 次" % [kills, dodges, draws, main.fame, deaths]

	if not is_ch2:
		end_seal.text = "第一章 · 蚀月孤刃 · 完"
		if choice == "cang":
			end_title.text = "终局收束 · 藏锋止杀"
			end_sub.text = "「刀留在鞘里，人留在人间。」"
			end_body.text = "你收刀归鞘，将重伤的十文字押离锈钟堂。无锋未铸，世间刀铭仍在——而蚀月的风，正吹向东方的晴日竹岗。"
		elif choice == "duan":
			end_title.text = "终局收束 · 断铭绝执"
			end_sub.text = "「雨落三千，此后再无旧债。」"
			end_body.text = "你一刀震碎镇町刀铭，万刀的执念随灰烬散尽。从此人不再为铁器而战，你亦独自启程前往东方竹岗。"
		else:
			end_title.text = "终局收束 · 夜行代奉"
			end_sub.text = "「若必须有人背负恶名，便由我来握这柄无锋。」"
			end_body.text = "你披上灰烬残袍，带走无锋残胚。夜刃在暗处低笑，而远方风岚竹岗的隐师正等着检验你的刀。"
	else:
		end_seal.text = "第二章 · 风岚听蝉 · 完"
		if choice == "chanshiyu":
			end_title.text = "晴岚收束 · 听蝉守静"
			end_sub.text = "「疾雨落尽，心如晴竹。」"
			end_body.text = "青岚师父抱拳颔首。你以【蝉时雨】的清响守住了风岚竹岗，将快与静融为一炉，静候第三章风云再起。"
		elif choice == "shanlan":
			end_title.text = "晴岚收束 · 驭岚破阵"
			end_sub.text = "「野太刀不归鞘，山风所向皆坦途。」"
			end_body.text = "苍蓝山岚席卷云海八角亭！你扛起七尺野太刀【山岚】辞别师父，准备正面劈开幕府刀狩之局。"
		else:
			end_title.text = "晴岚收束 · 孤刃问天"
			end_sub.text = "「快慢由心，重轻自我。」"
			end_body.text = "你合掌谢过师父，既不拘于蝉声之疾，亦不囿于山岚之沉——十二刀铭的归宿，终将由你亲手写下。"

func sync_settings_labels() -> void:
	var m_txt := "音效：静音 (N)" if SfxSynth.muted else "音效：开启 (N)"
	if title_mute_btn: title_mute_btn.text = m_txt
	if pause_mute_btn: pause_mute_btn.text = m_txt
	if pause_shake_btn: pause_shake_btn.text = "屏震：开启" if bool(main.settings["shake"]) else "屏震：关闭"
	if pause_flash_btn: pause_flash_btn.text = "受击闪白：开启" if bool(main.settings["flash"]) else "受击闪白：关闭"

func add_floating_text(world_pos: Vector2, text: String, col: Color, sz: int = 18, dur: float = 0.75, rise: float = 28.0) -> void:
	floating_texts.append({"pos": world_pos, "text": text, "col": col, "sz": sz, "life": dur, "max": dur, "rise": rise})

func update_hud(delta: float) -> void:
	# 1. 标题页蚀月火烬与雨丝动态演化
	if title_layer.visible and title_fx != null:
		for em in title_embers:
			em["x"] = float(em["x"]) + float(em["vx"]) * delta
			em["y"] = float(em["y"]) + float(em["vy"]) * delta
			if float(em["x"]) < -16.0: em["x"] = 1296.0
			if float(em["y"]) < -16.0: em["y"] = 736.0
			if float(em["y"]) > 736.0: em["y"] = -16.0
		title_fx.queue_redraw()

	# 2. 序章 Ken Burns 缓慢拉镜
	if prologue_layer.visible and pro_bg != null:
		pro_zoom_t = minf(1.0, pro_zoom_t + delta * 0.08)
		var sc: float = 1.0 + pro_zoom_t * 0.07
		pro_bg.scale = Vector2(sc, sc)

	if toast_timer > 0.0:
		toast_timer -= delta
		if toast_timer <= 0.0:
			toast_panel.visible = false
	if voice_timer > 0.0:
		voice_timer -= delta
		if voice_timer <= 0.0:
			voice_panel.visible = false

	# 3. 刹那 GLSL 着色器强度平滑过渡 + 闪白衰减 + 居合黑边与书法大字
	var target_s: float = 0.88 if main.setsuna_timer > 0.0 else 0.0
	setsuna_strength = move_toward(setsuna_strength, target_s, delta * (7.0 if target_s > setsuna_strength else 4.5))
	setsuna_overlay.visible = setsuna_strength > 0.01
	if setsuna_overlay.visible and setsuna_mat != null:
		setsuna_mat.set_shader_parameter("strength", setsuna_strength)
		var bc: Color = main.saku.get_blade()["smear_color"]
		setsuna_mat.set_shader_parameter("accent_color", Vector3(bc.r, bc.g, bc.b))

	if flash_timer > 0.0:
		flash_timer = maxf(0.0, flash_timer - delta)
		var fa: float = clampf(flash_timer / maxf(0.01, flash_max), 0.0, 1.0)
		flash_rect.color.a = fa * 0.68
		flash_rect.visible = flash_timer > 0.0
	else:
		flash_rect.visible = false

	var show_iai: bool = main.iai_freeze_timer > 0.0
	iai_bar_prog = move_toward(iai_bar_prog, 1.0 if show_iai else 0.0, delta * 9.0)
	var bar_h: float = 82.0 * iai_bar_prog
	iai_bars_top.visible = bar_h > 1.0
	iai_bars_bot.visible = bar_h > 1.0
	iai_bars_top.offset_bottom = bar_h
	iai_bars_bot.offset_top = -bar_h

	if iai_kanji_timer > 0.0:
		iai_kanji_timer = maxf(0.0, iai_kanji_timer - delta)
		var ksc: float = move_toward(iai_kanji_lbl.scale.x, 1.0, delta * 2.8)
		iai_kanji_lbl.scale = Vector2(ksc, ksc)
		iai_kanji_lbl.modulate.a = clampf(iai_kanji_timer * 2.4, 0.0, 1.0)
		iai_kanji_lbl.visible = iai_kanji_timer > 0.0
	else:
		iai_kanji_lbl.visible = false

	if not hud_layer.visible:
		return

	var p = main.saku
	var b: Dictionary = p.get_blade()
	hp_bar.max_value = p.max_hp
	hp_bar.value = p.hp
	hp_trail_bar.max_value = p.max_hp
	if hp_trail_val > float(p.hp):
		hp_trail_val = move_toward(hp_trail_val, float(p.hp), 42.0 * delta)
	else:
		hp_trail_val = float(p.hp)
	hp_trail_bar.value = hp_trail_val
	hp_num.text = "%d/%d" % [p.hp, p.max_hp]
	ki_bar.max_value = p.max_ki
	ki_bar.value = p.ki
	ki_num.text = "%d/%d" % [int(p.ki), int(p.max_ki)]
	fy_label.text = String(b["resource"])

	# 锋意 / 岚风 / 墨水 3 格实时蓄力进度条 + 满层金边脉动
	var pip_col: Color = Color("#f2ece0") if p.blade_id == "moran" else b["smear_color"]
	var interval: float = 1.2 / float(b.get("fengyi_mult", 1.0))
	var sub_prog: float = clampf(p.fengyi_prog / maxf(0.1, interval), 0.0, 1.0) if p.sheathed else 0.0
	var full_pulse: bool = p.fengyi >= 3
	for i in range(3):
		var fill: ColorRect = fy_fills[i]
		var box: PanelContainer = fy_boxes[i]
		if i < p.fengyi:
			fill.anchor_right = 1.0
			fill.color = pip_col
		elif i == p.fengyi and p.sheathed:
			fill.anchor_right = sub_prog
			fill.color = Color(pip_col.r, pip_col.g, pip_col.b, 0.65)
		else:
			fill.anchor_right = 0.0
		var b_col: Color = Color("#ffd878") if full_pulse else (pip_col if i < p.fengyi else Color("#5e5a50"))
		var sb: StyleBoxFlat = box.get_theme_stylebox("panel") as StyleBoxFlat
		if sb != null:
			sb.border_color = b_col
			sb.set_border_width_all(2 if full_pulse else 1)

	if p.blade_id == "shanlan":
		if p.shanlan_charging:
			stance_lbl.text = "耗气蓄风 %d%%" % int(p.shanlan_charge_ratio * 100.0)
			stance_lbl.add_theme_color_override("font_color", Color("#edf9ff"))
		elif p.sheathed:
			stance_lbl.text = "聚岚蓄风 (J/I/K)"
			stance_lbl.add_theme_color_override("font_color", Color("#7ec4eb"))
		else:
			stance_lbl.text = "野太刀 · 扛岚"
			stance_lbl.add_theme_color_override("font_color", Color("#c4e4f5"))
	else:
		stance_lbl.text = ("满势 · 居合就绪!" if p.fengyi >= 3 else "收刀蓄势") if p.sheathed else "拔刀"
		stance_lbl.add_theme_color_override("font_color", Color("#ffd878") if p.sheathed else Color("#f2ece0"))

	# 顶部中央情境教学轻提示（无弹窗遮挡）
	var tut_msg := ""
	if not main.boss_active and not main.story.active:
		if p.blade_id == "shanlan" and int(main.telemetry.get("draw_slashes", 0)) < 6:
			tut_msg = "【山岚】按 [U] 蓄风可接 [J] 裂风 / [I] 苍蓝龙卷聚怪 / 长按 [K] 耗气崩岳"
		elif main.current_stage_id == "hiiragi_town" and int(main.telemetry.get("draw_slashes", 0)) == 0:
			tut_msg = "【居合秘诀】按 [U] 收刀蓄满 3 层锋意 → 按 [J] 施展 360° 无敌居合斩（接 [I] 派生燕返）"
		elif main.current_stage_id == "ukoku_ridge" and int(main.telemetry.get("perfect_dodges", 0)) == 0:
			tut_msg = "【刹那】敌亮金红预警瞬间按 [L] 闪避触发子弹时间；铁伞僧需用 [K] 重斩破防"
	tut_panel.visible = not tut_msg.is_empty() and not voice_panel.visible
	if tut_panel.visible:
		tut_lbl.text = tut_msg

	# 动态佩刀槽位按钮（支持点击切换！）
	var owned_count := 0
	var sig_key := ""
	for bid in BladeData.BLADE_ORDER:
		if p.owned_blades.get(bid, false):
			owned_count += 1
			sig_key += bid + ("*" if p.blade_id == bid else "") + ","
	if String(blade_box.get_meta("sig", "")) != sig_key:
		blade_box.set_meta("sig", sig_key)
		for ch in blade_box.get_children():
			ch.queue_free()
		for bid in BladeData.BLADE_ORDER:
			if not p.owned_blades.get(bid, false):
				continue
			var bd: Dictionary = BladeData.BLADES[bid]
			var btn := Button.new()
			btn.text = "%d%s" % [int(bd["slot"]), String(bd["name"])]
			btn.add_theme_font_size_override("font_size", 13)
			var active: bool = (p.blade_id == bid)
			if active:
				btn.add_theme_stylebox_override("normal", BladeData.make_btn_style(Color(bd["hex_primary"]), Color("#ffffff"), 2))
				btn.add_theme_color_override("font_color", Color("#11131a"))
			else:
				btn.add_theme_stylebox_override("normal", BladeData.make_btn_style(Color(0.10, 0.11, 0.15, 0.90), Color("#6a6860"), 1))
			var tbid: String = bid
			btn.pressed.connect(func(): main.saku.switch_blade(tbid))
			blade_box.add_child(btn)

	var cd_rem: float = float(p.art_cd.get(p.blade_id, 0.0))
	art_lbl.text = "刀技[I] %s · %s" % [String(b["art_name"]), ("就绪" if cd_rem <= 0.05 else ("%.1fs" % cd_rem))]
	med_lbl.text = "药[R] %d/%d" % [p.meds, BladeData.MED_MAX]
	lv_lbl.text = "  Lv%d" % int(p.blade_levels.get(p.blade_id, 1))

	wallet_lbl.text = "铜钱 %d   刀魄 %d   名望 %d" % [main.copper, main.souls, main.fame]
	map_btn.text = "舆图[M] · 刀谱 %d/12" % owned_count
	zone_lbl.text = String(main.current_stage.get("name", ""))
	obj_lbl.text = main.get_current_objective()

	var boss = main.get_active_boss()
	if boss != null and not boss.dead and not boss.dying:
		boss_panel.visible = true
		var seals := ["", " 壹 ", " 贰 ", " 叁 "]
		boss_seal.text = seals[clampi(boss.phase, 1, 3)]
		boss_name_lbl.text = boss.display_name
		boss_hp_lbl.text = "%d / %d" % [boss.hp, boss.max_hp]
		boss_bar.max_value = boss.max_hp
		boss_bar.value = boss.hp
		boss_trail_bar.max_value = boss.max_hp
		if boss_trail_val > float(boss.hp):
			boss_trail_val = move_toward(boss_trail_val, float(boss.hp), 68.0 * delta)
		else:
			boss_trail_val = float(boss.hp)
		boss_trail_bar.value = boss_trail_val
	else:
		boss_panel.visible = false
		boss_trail_val = 999.0

	_update_world_texts(delta)

func _get_wt_label(idx: int) -> Label:
	while _wt_labels.size() <= idx:
		var l := _lbl("", 15, Color("#f2ece0"), HORIZONTAL_ALIGNMENT_CENTER)
		l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		world_text_layer.add_child(l)
		_wt_labels.append(l)
	var lb: Label = _wt_labels[idx]
	lb.visible = true
	return lb

func _world_to_screen(wpos: Vector2) -> Vector2:
	return main.get_viewport().get_canvas_transform() * wpos

func _update_world_texts(delta: float) -> void:
	if not world_text_layer.visible:
		return
	var idx := 0
	var st: Dictionary = main.current_stage

	# 1. NPC 头顶高清铭牌
	for npc in st.get("npcs", []):
		var hflag: String = String(npc.get("hide_flag", ""))
		if not hflag.is_empty() and bool(main.flags.get(hflag, false)):
			continue
		var spos: Vector2 = _world_to_screen(Vector2(float(npc["x"]), BladeData.GROUND_Y - 50.0))
		var l: Label = _get_wt_label(idx); idx += 1
		l.text = "%s\n%s" % [String(npc["name"]), String(npc["title"])]
		l.add_theme_font_size_override("font_size", 14)
		l.add_theme_color_override("font_color", Color("#f7f1e3"))
		l.position = spos - Vector2(70, 32)
		l.custom_minimum_size = Vector2(140, 0)

	# 2. 传送口提示
	for pt in st.get("portals", []):
		var rflag: String = String(pt.get("req_flag", ""))
		if not rflag.is_empty() and not bool(main.flags.get(rflag, false)):
			continue
		var spos: Vector2 = _world_to_screen(Vector2(float(pt["x"]), BladeData.GROUND_Y - 62.0))
		var l: Label = _get_wt_label(idx); idx += 1
		l.text = String(pt["label"])
		l.add_theme_font_size_override("font_size", 14)
		l.add_theme_color_override("font_color", Color("#ffd878"))
		l.position = spos - Vector2(90, 16)
		l.custom_minimum_size = Vector2(180, 0)

	# 3. 敌人预警叹号与精简血量
	for en in main.enemies:
		if en.dead or en.dying or en.enemy_type == "dummy":
			continue
		if en.state == "windup":
			var spos: Vector2 = _world_to_screen(en.global_position + Vector2(0, -en.body_h - 14.0))
			var l: Label = _get_wt_label(idx); idx += 1
			l.text = "！危！" if en.unblockable else "！"
			l.add_theme_font_size_override("font_size", 22 if en.unblockable else 18)
			l.add_theme_color_override("font_color", Color("#ff4c3b") if en.unblockable else Color("#ffd878"))
			l.position = spos - Vector2(40, 22)
			l.custom_minimum_size = Vector2(80, 0)
		elif not en.is_boss and en.hp < en.max_hp:
			var spos: Vector2 = _world_to_screen(en.global_position + Vector2(0, -en.body_h - 12.0))
			var l: Label = _get_wt_label(idx); idx += 1
			l.text = "%s %d/%d" % [en.display_name, en.hp, en.max_hp]
			l.add_theme_font_size_override("font_size", 13)
			l.add_theme_color_override("font_color", Color("#ff8a7a"))
			l.position = spos - Vector2(60, 14)
			l.custom_minimum_size = Vector2(120, 0)

	# 4. 最近可交互提示 [E]（和纸描金圆角浮标 + 轻盈上下呼吸动效）
	if not main.near_interactable.is_empty() and not main.story.active:
		var it: Dictionary = main.near_interactable
		var bob_y: float = sin(main.elapsed * 4.5) * 4.0
		var spos: Vector2 = _world_to_screen(Vector2(float(it["x"]), float(it["y"]) - 72.0))
		interact_badge.visible = true
		interact_badge_lbl.text = "[ E ]  " + String(it["label"])
		interact_badge.reset_size()
		interact_badge.position = spos - Vector2(interact_badge.size.x * 0.5, interact_badge.size.y + 4.0) + Vector2(0.0, bob_y)
	else:
		interact_badge.visible = false

	# 5. 飘字（伤害数字 & 书法大字）
	for i in range(floating_texts.size() - 1, -1, -1):
		var ft: Dictionary = floating_texts[i]
		ft["life"] = float(ft["life"]) - delta
		ft["pos"] = ft["pos"] + Vector2(0.0, -float(ft["rise"]) * delta)
		if float(ft["life"]) <= 0.0:
			floating_texts.remove_at(i)
			continue
		var spos: Vector2 = _world_to_screen(ft["pos"])
		var l: Label = _get_wt_label(idx); idx += 1
		l.text = String(ft["text"])
		l.add_theme_font_size_override("font_size", int(ft["sz"]))
		var c: Color = ft["col"]
		c.a = clampf(float(ft["life"]) / maxf(0.01, float(ft["max"])) * 1.8, 0.0, 1.0)
		l.add_theme_color_override("font_color", c)
		l.position = spos - Vector2(100, 16)
		l.custom_minimum_size = Vector2(200, 0)

	for j in range(idx, _wt_labels.size()):
		_wt_labels[j].visible = false
