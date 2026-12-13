extends Node2D
## 《霜见刀谭》Godot 4 完整版主场景控制器
## 串联：6 大连通横版关卡（第一章 4 关 + 第二章晴天武侠竹林 2 关）、2.6x Nearest 像素镜头、
##       NPC 与地标交互 [E]、敌人/三阶段 Boss 战、投射物与 pixelfx-godot 多帧特效、天气粒子与全套高清和纸 UI/UX

const StoryManagerScript := preload("res://scripts/story_manager.gd")
const SakuScript := preload("res://scripts/saku_controller.gd")
const EnemyScript := preload("res://scripts/combat_actor.gd")
const UiHudScript := preload("res://scripts/ui_hud.gd")

var story
var saku: Node2D
var ui: CanvasLayer
var cam: Camera2D

var bg_sprite: Sprite2D
var world_draw: Node2D
var npc_layer: Node2D
var enemy_layer: Node2D
var fx_layer: Node2D

var screen := "title" # title, prologue, play, pause, death, ending
var prologue_idx := 0
var shop_open := false
var map_open := false

var current_stage_id := "hiiragi_town"
var current_stage: Dictionary = {}
var respawn_stage := "hiiragi_town"
var respawn_x := 190.0

var copper := 30
var souls := 0
var fame := 0
var flags := {}
var settings := {"shake": true, "flash": true}
var telemetry := {"kills": 0, "perfect_dodges": 0, "draw_slashes": 0, "deaths": 0}

var enemies: Array = []
var projectiles: Array[Dictionary] = []
var ink_cuts: Array[Dictionary] = []
var weather_pts: Array[Dictionary] = []
var npc_sprites: Array[Sprite2D] = []
var near_interactable: Dictionary = {}

var boss_active := false
var hitstop_timer := 0.0
var iai_freeze_timer := 0.0
var setsuna_timer := 0.0
var shake_mag := 0.0
var portal_cd := 0.0
var elapsed := 0.0
var _tornado_tex: Texture2D
var _gale_wave_tex: Texture2D
var _f11_down := false
var _choice_down := {}

func _ready() -> void:
	_tornado_tex = BladeData.load_tex("res://assets/vfx/pfx_shanlan_tornado.png")
	_gale_wave_tex = BladeData.load_tex("res://assets/vfx/vfx_shanlan_wave.png")

	bg_sprite = Sprite2D.new()
	bg_sprite.centered = false
	bg_sprite.z_index = -10
	bg_sprite.texture_repeat = CanvasItem.TEXTURE_REPEAT_MIRROR
	bg_sprite.region_enabled = true
	add_child(bg_sprite)

	world_draw = Node2D.new()
	world_draw.z_index = -2
	world_draw.draw.connect(_draw_world_layer)
	add_child(world_draw)

	npc_layer = Node2D.new()
	npc_layer.z_index = 2
	add_child(npc_layer)

	enemy_layer = Node2D.new()
	enemy_layer.z_index = 4
	add_child(enemy_layer)

	saku = Node2D.new()
	saku.set_script(SakuScript)
	saku.main = self
	saku.z_index = 6
	add_child(saku)

	cam = Camera2D.new()
	cam.zoom = Vector2(2.6, 2.6)
	cam.limit_top = 0
	cam.limit_bottom = 320
	cam.position_smoothing_enabled = true
	cam.position_smoothing_speed = 9.0
	add_child(cam)

	fx_layer = Node2D.new()
	fx_layer.z_index = 10
	fx_layer.draw.connect(_draw_fx_layer)
	add_child(fx_layer)

	story = StoryManagerScript.new(self)
	ui = CanvasLayer.new()
	ui.set_script(UiHudScript)
	add_child(ui)
	ui.setup(self)

	load_stage("hiiragi_town", 190.0)
	set_screen("title")

func set_screen(scr: String) -> void:
	screen = scr
	ui.set_screen(scr)

func start_chapter_one() -> void:
	_reset_run_state()
	prologue_idx = 0
	set_screen("prologue")
	ui.show_prologue(0)

func advance_prologue() -> void:
	prologue_idx += 1
	if prologue_idx >= BladeData.PROLOGUE_SCREENS.size():
		finish_prologue()
	else:
		ui.show_prologue(prologue_idx)

func finish_prologue() -> void:
	load_stage("hiiragi_town", 160.0)
	set_screen("play")
	show_toast("第一章《蚀月孤刃》：向右寻找火取刀匠【千代】交谈 [E]。", 3.4)
	story.trigger_blade_voice("sheathe", "cangfeng")

func start_chapter_two(carry_over: bool) -> void:
	if not carry_over:
		_reset_run_state()
		copper = 80
		souls = 2
		fame = 10
		saku.owned_blades["dansui"] = true
		saku.owned_blades["yoruha"] = true
		flags["gotDansui"] = true
		flags["gotYoruha"] = true
		flags["gotRustKey"] = true
		flags["inscriptionResolved"] = true
		flags["bossDefeated"] = true
	flags["chapter2Unlocked"] = true
	saku.hp = saku.max_hp
	saku.ki = saku.max_ki
	saku.meds = maxi(saku.meds, 2)
	load_stage("fenglan_bamboo_ridge", 210.0)
	set_screen("play")
	show_toast("第二章《风岚听蝉》：向右拜访【青岚师父】[E]，求得蝉时雨与山岚指引！", 3.8)

func return_to_title() -> void:
	shop_open = false
	map_open = false
	boss_active = false
	story.active = false
	set_screen("title")

func _reset_run_state() -> void:
	copper = 30
	souls = 0
	fame = 0
	flags = {}
	telemetry = {"kills": 0, "perfect_dodges": 0, "draw_slashes": 0, "deaths": 0}
	boss_active = false
	setsuna_timer = 0.0
	iai_freeze_timer = 0.0
	hitstop_timer = 0.0
	saku.reset_full()

func load_stage(stage_id: String, px: float) -> void:
	current_stage_id = stage_id
	current_stage = BladeData.STAGES[stage_id]
	boss_active = false
	projectiles.clear()
	ink_cuts.clear()
	portal_cd = 0.45

	var tex: Texture2D = BladeData.load_tex(String(current_stage["bg"]))
	bg_sprite.texture = tex
	if tex != null:
		var sc: float = 310.0 / maxf(1.0, float(tex.get_height()))
		bg_sprite.scale = Vector2(sc, sc)
		bg_sprite.region_rect = Rect2(0.0, 0.0, float(tex.get_width()) * 10.0, float(tex.get_height()))
		bg_sprite.position = Vector2(-240.0, 0.0)

	saku.global_position = Vector2(px, BladeData.GROUND_Y)
	saku.vel = Vector2.ZERO
	saku.on_ground = true
	saku.uppercut_ready = true

	cam.limit_left = 0
	cam.limit_right = int(float(current_stage["width"]))
	cam.position = Vector2(px, 196.0)
	cam.reset_smoothing()

	if stage_id in ["hiiragi_town", "rust_bell_hall", "fenglan_bamboo_ridge", "duanfeng_pavilion"]:
		set_respawn(stage_id, float(current_stage["shrine_x"]))

	refresh_stage_npcs()
	_spawn_stage_enemies()
	_init_weather(String(current_stage.get("weather", "drizzle")))
	world_draw.queue_redraw()

func refresh_stage_npcs() -> void:
	for ch in npc_layer.get_children():
		ch.queue_free()
	npc_sprites.clear()
	for npc in current_stage.get("npcs", []):
		var hflag: String = String(npc.get("hide_flag", ""))
		if not hflag.is_empty() and bool(flags.get(hflag, false)):
			continue
		var sp := Sprite2D.new()
		sp.texture = BladeData.load_tex(String(npc["sheet"]))
		sp.hframes = 6
		sp.vframes = 1
		sp.flip_h = true
		sp.position = Vector2(float(npc["x"]), BladeData.GROUND_Y - 20.0)
		npc_layer.add_child(sp)
		npc_sprites.append(sp)

func _spawn_stage_enemies() -> void:
	for ch in enemy_layer.get_children():
		ch.queue_free()
	enemies.clear()
	for sp in current_stage.get("spawns", []):
		var uid: String = String(sp.get("unique_id", ""))
		if uid == "ridge_monk" and bool(flags.get("defeatedMonk", false)):
			continue
		if uid == "bamboo_guardian" and bool(flags.get("defeatedBambooGuardian", false)):
			continue
		_create_enemy(sp)

func respawn_current_stage_enemies() -> void:
	if current_stage_id not in ["rust_bell_hall", "duanfeng_pavilion"]:
		_spawn_stage_enemies()

func _create_enemy(spec: Dictionary) -> Node2D:
	var en := Node2D.new()
	en.set_script(EnemyScript)
	enemy_layer.add_child(en)
	en.setup(self, spec)
	enemies.append(en)
	return en

func spawn_clone(x_pos: float) -> void:
	_create_enemy({"type": "clone", "x": x_pos, "y": BladeData.GROUND_Y})

func begin_boss_fight(boss_type: String) -> void:
	boss_active = true
	for ch in enemy_layer.get_children():
		ch.queue_free()
	enemies.clear()
	_create_enemy({"type": boss_type, "x": 1080.0, "y": BladeData.GROUND_Y})
	SfxSynth.play_boss_phase()
	add_shake(7.0)
	if boss_type == "bossMaster":
		story.trigger_blade_voice("bossMasterP1")
	else:
		story.trigger_blade_voice("bossP1")

func get_active_boss():
	for en in enemies:
		if en.is_boss:
			return en
	return null

func _init_weather(mode: String) -> void:
	weather_pts.clear()
	if mode == "bamboo_sunny":
		for i in range(28):
			weather_pts.append({"kind": "leaf", "x": randf() * float(current_stage["width"]), "y": randf() * 260.0,
				"vx": randf_range(-34.0, -18.0), "vy": randf_range(12.0, 24.0),
				"col": Color("#6ba668") if i % 3 == 0 else (Color("#9cd48e") if i % 3 == 1 else Color("#e4f5cf"))})
	elif mode == "rain" or mode == "drizzle":
		var cnt: int = 75 if mode == "rain" else 35
		for i in range(cnt):
			weather_pts.append({"kind": "rain", "x": randf() * float(current_stage["width"]), "y": randf() * 260.0,
				"vx": -28.0, "vy": 260.0 if mode == "rain" else 190.0, "col": Color(0.65, 0.80, 0.88, 0.42)})
	else:
		for i in range(36):
			weather_pts.append({"kind": "ash", "x": randf() * float(current_stage["width"]), "y": randf() * 260.0,
				"vx": randf_range(-18.0, -6.0), "vy": randf_range(-20.0, -8.0),
				"col": Color("#8b4da8") if mode == "cave" else Color("#d96b43")})

func _process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	elapsed += dt

	# 全局 F11 全屏 & N 静音
	var f11: bool = Input.is_physical_key_pressed(KEY_F11)
	if f11 and not _f11_down:
		toggle_fullscreen()
	_f11_down = f11
	if Input.is_action_just_pressed("mute_audio"):
		toggle_mute()

	if screen == "prologue":
		if Input.is_action_just_pressed("interact") or Input.is_action_just_pressed("jump"):
			SfxSynth.play_ui_click()
			advance_prologue()
		ui.update_hud(dt)
		return

	if screen == "pause":
		if Input.is_action_just_pressed("pause_game"):
			toggle_pause()
		ui.update_hud(dt)
		return

	if screen != "play":
		ui.update_hud(dt)
		return

	# 弹窗期间的快捷键
	if shop_open:
		if Input.is_action_just_pressed("pause_game"):
			close_shop()
		ui.update_hud(dt)
		return
	if map_open:
		if Input.is_action_just_pressed("toggle_map") or Input.is_action_just_pressed("pause_game"):
			close_map()
		ui.update_hud(dt)
		return

	if story.active:
		story.update(dt)
		if Input.is_action_just_pressed("interact") or Input.is_action_just_pressed("jump"):
			story.advance()
		for k_idx in range(3):
			var kc: int = KEY_1 + k_idx
			var down: bool = Input.is_physical_key_pressed(kc)
			if down and not bool(_choice_down.get(kc, false)):
				story.pick_choice(k_idx)
			_choice_down[kc] = down
		saku.step(dt, false)
		ui.update_hud(dt)
		return

	if Input.is_action_just_pressed("pause_game"):
		toggle_pause()
		return
	if Input.is_action_just_pressed("toggle_map"):
		toggle_map("map")
		return

	# 顿帧 / 3 层居合冻结 / 刹那子弹时间
	if hitstop_timer > 0.0:
		hitstop_timer -= dt
		ui.update_hud(dt)
		return
	if iai_freeze_timer > 0.0:
		iai_freeze_timer -= dt
		ui.update_hud(dt)
		return

	var is_setsuna: bool = setsuna_timer > 0.0
	if is_setsuna:
		setsuna_timer = maxf(0.0, setsuna_timer - dt)
	var enemy_dt: float = dt * (0.25 if is_setsuna else 1.0)

	# 主角交互 [E]
	_find_nearest_interactable()
	if not near_interactable.is_empty() and Input.is_action_just_pressed("interact"):
		_trigger_interactable(near_interactable)
		ui.update_hud(dt)
		return

	saku.step(dt, true)
	for en in enemies:
		en.step(dt, enemy_dt)
	_update_projectiles(dt, enemy_dt)
	_update_ink_cuts(dt)
	_update_weather(enemy_dt)
	_check_portals_and_triggers(dt)

	# NPC 待机呼吸动画
	for nsp in npc_sprites:
		nsp.frame = int(elapsed * 6.0) % 6

	# 视差背景 & 相机跟随 + 屏震
	var cam_target := Vector2(saku.global_position.x, minf(202.0, saku.global_position.y - 38.0))
	if shake_mag > 0.1:
		shake_mag = move_toward(shake_mag, 0.0, 28.0 * dt)
		cam_target += Vector2(randf_range(-shake_mag, shake_mag), randf_range(-shake_mag, shake_mag))
	cam.position = cam_target
	if bg_sprite.texture != null:
		bg_sprite.position.x = cam.get_screen_center_position().x * 0.48 - 320.0

	world_draw.queue_redraw()
	fx_layer.queue_redraw()
	ui.update_hud(dt)

# ================= 战斗、命中、投射物与 Boss 结算 =================

func hit_enemies_in_front(reach: float, height_win: float, dmg: int, guard_break: bool, knockback: float, heavy: bool) -> int:
	var hits := 0
	for en in enemies:
		if en.dead or en.dying:
			continue
		var dx: float = (en.global_position.x - saku.global_position.x) * float(saku.facing)
		var dy: float = absf((en.global_position.y - en.body_h * 0.5) - (saku.global_position.y - 18.0))
		if dx >= -14.0 and dx <= reach + en.half_w and dy <= height_win:
			var final_d: int = dmg
			# 夜刃背刺 +50%
			if saku.blade_id == "yoruha" and en.enemy_type != "dummy" and (saku.global_position.x - en.global_position.x) * float(en.facing) < -4.0:
				final_d = int(round(float(final_d) * 1.5))
			en.take_damage(final_d, saku.global_position.x, guard_break, knockback, heavy)
			hits += 1
	return hits

func hit_enemies_around(radius: float, dmg: int, guard_break: bool, knockback: float) -> int:
	var hits := 0
	for en in enemies:
		if en.dead or en.dying:
			continue
		if en.global_position.distance_to(saku.global_position) <= radius + en.half_w:
			en.take_damage(dmg, saku.global_position.x, guard_break, knockback, true)
			hits += 1
	return hits

func find_imminent_threat():
	for en in enemies:
		if en.dead or en.dying or en.enemy_type == "dummy":
			continue
		var dist: float = absf(saku.global_position.x - en.global_position.x)
		var r: float = 128.0 if en.is_boss else 78.0
		if dist <= r and absf(saku.global_position.y - en.global_position.y) <= 64.0:
			if (en.state == "windup" and en.state_timer <= 0.22) or (en.state == "attack" and not en.has_hit_swing):
				return en
	for pr in projectiles:
		if String(pr["owner"]) == "enemy":
			if Vector2(float(pr["x"]), float(pr["y"])).distance_to(saku.global_position + Vector2(0, -18)) <= 58.0:
				return pr
	return null

func trigger_setsuna(threat) -> void:
	setsuna_timer = 0.90
	telemetry["perfect_dodges"] = int(telemetry["perfect_dodges"]) + 1
	SfxSynth.play_perfect_dodge()
	add_shake(4.5)
	spawn_calligraphy("刹  那", saku.global_position + Vector2(0, -56), Color("#e0533c"))
	if threat is Node2D:
		if saku.blade_id == "yoruha":
			threat.marked = true
			threat.mark_timer = 6.0
			spawn_calligraphy("夜标", threat.global_position + Vector2(0, -54), Color("#d7bde2"))
		if threat.is_boss and (threat.iai_active or threat.unblockable):
			threat.enter_stagger(2.0)
			show_toast("看破 %s 必杀！2 秒破绽——反手重击或居合！" % threat.display_name, 2.4)

func trigger_iai_freeze(bid: String) -> void:
	iai_freeze_timer = 0.34
	setsuna_timer = maxf(setsuna_timer, 0.85)
	var b: Dictionary = BladeData.BLADES.get(bid, BladeData.BLADES["cangfeng"])
	if not bool(b.get("no_shake", false)):
		add_shake(8.0)
	var word := "山岚破！" if bid == "shanlan" else ("蝉时雨！" if bid == "chanshiyu" else "居  合 · 斬")
	spawn_calligraphy(word, saku.global_position + Vector2(0, -64), b["smear_color"])

func damage_player(raw_dmg: int, attacker, unblockable: bool) -> void:
	if saku.state in ["dying", "dead"] or saku.invuln_timer > 0.0:
		return
	if saku.counter_active and not unblockable:
		saku.trigger_reverse_wave(attacker)
		return
	var final_d: int = int(round(float(raw_dmg) * (1.25 if saku.sheathed else 1.0)))
	saku.hp = maxi(0, saku.hp - final_d)
	saku.invuln_timer = 0.55
	saku.flash_timer = 0.14
	saku.shanlan_charging = false
	saku.shanlan_charge_ratio = 0.0
	SfxSynth.play_hurt()
	add_shake(5.5)
	spawn_dmg_num(saku.global_position + Vector2(0, -48), "-%d" % final_d, Color("#ff4c3b"))

	if saku.hp <= 0:
		saku.state = "dying"
		saku.state_timer = 0.72
		saku.state_max = 0.72
	else:
		saku.state = "hurt"
		saku.state_timer = 0.24
		saku.state_max = 0.24
		if attacker is Node2D:
			saku.vel.x = (1.0 if saku.global_position.x >= attacker.global_position.x else -1.0) * 145.0

func on_enemy_killed(en) -> void:
	if en.enemy_type != "clone":
		telemetry["kills"] = int(telemetry["kills"]) + 1
	if en.copper_drop > 0:
		add_copper(en.copper_drop)
	if en.soul_drop > 0:
		add_soul(en.soul_drop)

	if en.unique_id == "ridge_monk":
		flags["defeatedMonk"] = true
		flags["gotRustKey"] = true
		add_soul(1)
		show_toast("击破铁伞僧！获得【锈钥】与 1 枚刀魄！可开启东端瀑布暗洞！", 3.6)
	elif en.unique_id == "bamboo_guardian":
		flags["defeatedBambooGuardian"] = true
		add_soul(1)
		show_toast("击破听风护岗僧！获得 1 枚刀魄与 25 铜钱！", 3.2)
	elif en.enemy_type == "boss":
		boss_active = false
		flags["bossDefeated"] = true
		show_toast("已击败【灰烬奉行 · 十文字】！获得 2 刀魄、80 铜钱——上前做出终局抉择 [E]！", 4.0)
	elif en.enemy_type == "bossMaster":
		boss_active = false
		flags["bossMasterDefeated"] = true
		show_toast("问风试刃胜出！获得 2 刀魄、100 铜钱——上前向青岚师父礼毕抉择 [E]！", 4.0)
	elif randf() < 0.28:
		story.trigger_blade_voice("kill")

func on_player_death() -> void:
	telemetry["deaths"] = int(telemetry["deaths"]) + 1
	boss_active = false
	var b: Dictionary = saku.get_blade()
	ui.show_death(String(b["voices"].get("death", "……手松了。")))

func respawn_after_death() -> void:
	saku.hp = saku.max_hp
	saku.ki = saku.max_ki
	saku.fengyi = 0
	saku.fengyi_prog = 0.0
	saku.sheathed = false
	saku.state = "idle"
	saku.invuln_timer = 0.8
	setsuna_timer = 0.0
	iai_freeze_timer = 0.0
	boss_active = false
	load_stage(respawn_stage, respawn_x)
	set_screen("play")
	show_toast("已在最近神社重整，佩刀、货币与抉择尽数保留。", 2.6)

# ================= 投射物、特效与地图交互 =================

func spawn_projectile(pr: Dictionary) -> void:
	projectiles.append(pr)

func _update_projectiles(dt: float, enemy_dt: float) -> void:
	for i in range(projectiles.size() - 1, -1, -1):
		var pr: Dictionary = projectiles[i]
		var step_dt: float = enemy_dt if String(pr["owner"]) == "enemy" else dt
		pr["life"] = float(pr["life"]) - step_dt
		var kind: String = String(pr["kind"])

		if kind == "windVortex":
			var mt: float = float(pr.get("move_time", 0.0))
			if mt > 0.0:
				pr["move_time"] = mt - step_dt
				pr["x"] = clampf(float(pr["x"]) + float(pr["vx"]) * step_dt, 36.0, float(current_stage["width"]) - 36.0)
			var px: float = float(pr["x"])
			var py: float = float(pr["y"])
			var pull_r: float = float(pr.get("pull_radius", 165.0))
			for en in enemies:
				if en.dead or en.dying or en.enemy_type == "dummy": continue
				var dx: float = px - en.global_position.x
				if absf(dx) <= pull_r:
					var str_val: float = 120.0 if en.is_boss else 340.0
					en.global_position.x = clampf(en.global_position.x + signf(dx) * minf(absf(dx) * 8.0, str_val) * step_dt, 28.0, float(current_stage["width"]) - 28.0)
					if not en.is_boss and absf(dx) < 44.0 and en.on_ground:
						en.vel.y = -125.0
						en.on_ground = false
			pr["tick_timer"] = float(pr.get("tick_timer", 0.0)) - step_dt
			if float(pr["tick_timer"]) <= 0.0:
				pr["tick_timer"] = 0.34
				for en in enemies:
					if en.dead or en.dying: continue
					if absf(en.global_position.x - px) <= float(pr["radius"]) + en.half_w + 18.0 and absf(en.global_position.y - py) <= 64.0:
						en.take_damage(int(pr["dmg"]), px, false, 18.0, false)
			if float(pr["life"]) <= 0.0:
				projectiles.remove_at(i)
			continue

		if kind == "galePillar" or kind == "bladeRain":
			pr["timer"] = float(pr["timer"]) - step_dt
			if not bool(pr["exploded"]) and float(pr["timer"]) <= 0.0:
				pr["exploded"] = true
				var px: float = float(pr["x"])
				var py: float = float(pr["y"])
				var rad: float = float(pr["radius"])
				if kind == "galePillar":
					SfxSynth.play_shanlan_cleave(0.75)
					spawn_sheet_vfx("res://assets/vfx/pfx_shanlan_tornado.png", 5, 4, 0, 12, Vector2(px, py - 52.0), 0.48, 0.72, 1)
				else:
					SfxSynth.play_hit(true)
				if String(pr["owner"]) == "enemy":
					if absf(saku.global_position.x - px) <= rad + saku.half_w and saku.global_position.y >= py - 92.0:
						damage_player(int(pr["dmg"]), null, false)
				else:
					for en in enemies:
						if en.dead or en.dying: continue
						if absf(en.global_position.x - px) <= rad + en.half_w + 16.0 and en.global_position.y >= py - 110.0:
							if not en.is_boss and en.enemy_type != "dummy":
								en.vel.y = -205.0; en.on_ground = false
							en.take_damage(int(pr["dmg"]), px, true, 165.0, true)
			if float(pr["life"]) <= 0.0:
				projectiles.remove_at(i)
			continue

		if kind == "sonicPulse":
			var prog: float = 1.0 - clampf(float(pr["life"]) / maxf(0.01, float(pr["max_life"])), 0.0, 1.0)
			pr["cur_r"] = 24.0 + (float(pr["max_r"]) - 24.0) * prog
			var ppos := Vector2(float(pr["x"]), float(pr["y"]))
			for j in range(projectiles.size() - 1, -1, -1):
				if String(projectiles[j]["owner"]) == "enemy" and String(projectiles[j]["kind"]) in ["arrow", "cicadaNeedle"]:
					if Vector2(float(projectiles[j]["x"]), float(projectiles[j]["y"])).distance_to(ppos) <= float(pr["cur_r"]) + 18.0:
						projectiles.remove_at(j)
						if j < i: i -= 1
			var hit_map: Dictionary = pr.get("hit_map", {})
			pr["hit_map"] = hit_map
			for en in enemies:
				if en.dead or en.dying or hit_map.has(en): continue
				if (en.global_position + Vector2(0, -en.body_h * 0.5)).distance_to(ppos) <= float(pr["cur_r"]) + en.half_w:
					hit_map[en] = true
					if en.state == "windup" and not en.is_boss:
						en.state = "hurt"; en.state_timer = 0.35
						spawn_calligraphy("断拍", en.global_position + Vector2(0, -48), Color("#fff5a8"))
					en.take_damage(int(pr["dmg"]), ppos.x, false, 60.0, false)
			if float(pr["life"]) <= 0.0:
				projectiles.remove_at(i)
			continue

		if kind == "sonicSlash":
			pr["timer"] = float(pr["timer"]) - step_dt
			if not bool(pr["exploded"]) and float(pr["timer"]) <= 0.0:
				pr["exploded"] = true
				SfxSynth.play_chanshiyu_echo(int(pr.get("echo_idx", 0)))
				var ppos := Vector2(float(pr["x"]), float(pr["y"]))
				spawn_static_vfx("res://assets/vfx/vfx_chanshiyu_echo.png", ppos, 0.26, 0.90, 1, 0.0, Color("#eaff9c"))
				for en in enemies:
					if en.dead or en.dying: continue
					if (en.global_position + Vector2(0, -en.body_h * 0.5)).distance_to(ppos) <= 46.0 + en.half_w:
						en.take_damage(int(pr["dmg"]), ppos.x, false, 25.0, false)
			if float(pr["life"]) <= 0.0:
				projectiles.remove_at(i)
			continue

		# 常规飞行投射物
		pr["x"] = float(pr["x"]) + float(pr["vx"]) * step_dt
		pr["y"] = float(pr["y"]) + float(pr["vy"]) * step_dt
		var pos := Vector2(float(pr["x"]), float(pr["y"]))
		if pos.x < 0.0 or pos.x > float(current_stage["width"]) or pos.y > BladeData.GROUND_Y + 8.0 or float(pr["life"]) <= 0.0:
			projectiles.remove_at(i)
			continue

		if String(pr["owner"]) == "enemy":
			if absf(saku.global_position.x - pos.x) <= float(pr["radius"]) + saku.half_w and absf((saku.global_position.y - 20.0) - pos.y) <= 24.0:
				damage_player(int(pr["dmg"]), null, false)
				projectiles.remove_at(i)
		else:
			var hm: Dictionary = pr.get("hit_map", {})
			pr["hit_map"] = hm
			for en in enemies:
				if en.dead or en.dying or hm.has(en): continue
				if absf(en.global_position.x - pos.x) <= float(pr["radius"]) + en.half_w + 6.0 and absf((en.global_position.y - en.body_h * 0.5) - pos.y) <= en.body_h * 0.6 + float(pr["radius"]):
					hm[en] = true
					en.take_damage(int(pr["dmg"]), pos.x - float(pr["vx"]) * 0.1, bool(pr.get("guard_break", false)), 175.0, true)
					if not bool(pr.get("piercing", false)):
						projectiles.remove_at(i)
						break

func _find_nearest_interactable() -> void:
	near_interactable = {}
	var best_d := 9999.0
	var ppos: Vector2 = saku.global_position
	for npc in current_stage.get("npcs", []):
		var hflag: String = String(npc.get("hide_flag", ""))
		if not hflag.is_empty() and bool(flags.get(hflag, false)):
			continue
		var d: float = absf(ppos.x - float(npc["x"])) + absf(ppos.y - BladeData.GROUND_Y)
		if d < 54.0 and d < best_d:
			best_d = d
			near_interactable = {"kind": String(npc["interact"]), "label": "与 %s 交谈" % String(npc["name"]), "x": float(npc["x"]), "y": BladeData.GROUND_Y}
	for it in current_stage.get("interactables", []):
		var rflag: String = String(it.get("req_flag", ""))
		if not rflag.is_empty() and not bool(flags.get(rflag, false)):
			continue
		var d: float = ppos.distance_to(Vector2(float(it["x"]), float(it["y"])))
		if d < float(it["r"]) and d < best_d:
			best_d = d
			near_interactable = it

func _trigger_interactable(it: Dictionary) -> void:
	var k: String = String(it["kind"])
	SfxSynth.play_ui_click()
	match k:
		"npc_chiyo": story.talk_chiyo()
		"npc_xiaoling": story.talk_xiaoling()
		"npc_tokuro": story.talk_tokuro()
		"npc_master": story.talk_master()
		"event_apprentice": story.event_apprentice()
		"shrine": story.interact_shrine()
		"mound": story.interact_mound(int(it.get("lore_idx", 0)))
		"sign": story.interact_sign()
		"northGate": story.interact_north_gate()
		"dansuiAltar": story.interact_dansui_altar()
		"waterfallLock": story.interact_waterfall_lock()
		"yoruhaAltar": story.interact_yoruha_altar()
		"bossAftermath": story.start_ch1_ending_choice()
		"chanshiyuAltar": story.interact_chanshiyu_altar()
		"shanlanAltar": story.interact_shanlan_altar()
		"duanfengGate": story.interact_duanfeng_gate()
		"masterAftermath": story.start_ch2_ending_choice()
		"xiaolingBlade":
			if not bool(flags.get("pickedXiaolingBlade", false)):
				flags["pickedXiaolingBlade"] = true
				show_toast("拾得【无铭胁差】！可返柊町还给小铃或自己留用。", 3.0)
			else:
				show_toast("泥坡上空无一物。", 1.5)
		"hiddenSoul":
			if not bool(flags.get("gotHiddenSoul", false)):
				flags["gotHiddenSoul"] = true
				add_soul(1)
				show_toast("于悬崖隐蔽古祠拾得 1 枚【刀魄】！", 2.8)
			else:
				show_toast("古祠的刀魄已被你取走。", 1.5)
		"hiddenSoulCh2":
			if not bool(flags.get("gotHiddenSoulCh2", false)):
				flags["gotHiddenSoulCh2"] = true
				add_soul(1)
				show_toast("于晴岚石阶拾得 1 枚隐匿【刀魄】！", 2.8)
			else:
				show_toast("石阶上的刀魄已被你取走。", 1.5)
		"letterLantern":
			if not bool(flags.get("pickedLetter", false)):
				flags["pickedLetter"] = true
				show_toast("自石灯笼取出一封【雨中的信】！可返柊町交给藤九郎。", 3.0)
			else:
				show_toast("石灯笼内已空。", 1.5)

func _check_portals_and_triggers(dt: float) -> void:
	if portal_cd > 0.0:
		portal_cd -= dt
	elif not boss_active:
		for pt in current_stage.get("portals", []):
			var rflag: String = String(pt.get("req_flag", ""))
			if not rflag.is_empty() and not bool(flags.get(rflag, false)):
				continue
			if absf(saku.global_position.x - float(pt["x"])) <= 30.0:
				load_stage(String(pt["to_map"]), float(pt["to_x"]))
				return

	# Boss 进场触发
	if current_stage.has("boss_type") and not boss_active:
		var bt: String = String(current_stage["boss_type"])
		var done_flag := "bossMasterDefeated" if bt == "bossMaster" else "bossDefeated"
		if not bool(flags.get(done_flag, false)) and saku.global_position.x >= float(current_stage["boss_trigger_x"]):
			if bt == "bossMaster":
				story.start_master_intro()
			else:
				story.start_tenmonji_intro()

# ================= 辅助方法（奖励、特效、绘制、UI控制） =================

func grant_blade(bid: String) -> void:
	saku.owned_blades[bid] = true
	saku.switch_blade(bid)
	SfxSynth.play_boss_phase()

func add_copper(n: int) -> void: copper = clampi(copper + n, 0, 999)
func add_soul(n: int) -> void: souls = clampi(souls + n, 0, 99)
func add_fame(n: int) -> void: fame = clampi(fame + n, 0, 100)
func set_respawn(st: String, rx: float) -> void: respawn_stage = st; respawn_x = rx
func add_shake(mag: float) -> void:
	if bool(settings["shake"]):
		shake_mag = maxf(shake_mag, mag)

func show_toast(msg: String, dur: float = 2.4) -> void: ui.show_toast(msg, dur)
func spawn_dmg_num(wpos: Vector2, text: String, col: Color) -> void: ui.add_floating_text(wpos, text, col, 18, 0.72, 26.0)
func spawn_calligraphy(text: String, wpos: Vector2, col: Color) -> void: ui.add_floating_text(wpos, text, col, 28, 0.85, 16.0)

func open_shop() -> void: shop_open = true; ui.open_shop()
func close_shop() -> void: shop_open = false; ui.close_shop()
func toggle_map(tab: String = "map") -> void:
	if map_open: close_map()
	else: map_open = true; ui.open_map(tab)
func close_map() -> void: map_open = false; ui.close_map()
func toggle_pause() -> void:
	if screen == "play": set_screen("pause")
	elif screen == "pause": set_screen("play")

func toggle_fullscreen() -> void:
	var mode: int = DisplayServer.window_get_mode()
	if mode == DisplayServer.WINDOW_MODE_FULLSCREEN or mode == DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
	else:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)

func toggle_mute() -> void:
	SfxSynth.toggle_mute()
	ui.sync_settings_labels()

func finish_chapter_one(choice: String) -> void:
	flags["endingChoice"] = choice
	flags["chapter2Unlocked"] = true
	SfxSynth.play_boss_phase()
	ui.show_ending(choice, false)

func finish_chapter_two(choice: String) -> void:
	flags["ch2EndingChoice"] = choice
	SfxSynth.play_boss_phase()
	ui.show_ending(choice, true)

func get_current_objective() -> String:
	if current_stage_id == "fenglan_bamboo_ridge" or current_stage_id == "duanfeng_pavilion":
		if not bool(flags.get("masterGuidedChanshiyu", false)):
			return "向右拜访【青岚师父】[E]，求得蝉时雨指引"
		if not saku.owned_blades.get("chanshiyu", false):
			return "向东登【听蝉风铃竹台】请出第六铭【蝉时雨】"
		if not bool(flags.get("masterGuidedShanlan", false)):
			return "返回西侧复命【青岚师父】，求得野太刀【山岚】指引"
		if not saku.owned_blades.get("shanlan", false):
			return "向东登【风岚巨石岗】请出第九铭野太刀【山岚】"
		if not bool(flags.get("bossMasterDefeated", false)):
			return "赴东端【断风亭 · 听竹台】与青岚师父问风试刃！"
		return "向青岚师父抱拳礼毕，决定第二章归宿 [E]"
	if not bool(flags.get("metChiyo", false)):
		return "向右与火取刀匠【千代】交谈 [E]"
	if not bool(flags.get("gotDansui", false)):
		return "向东前往【雨哭岭】，寻回【断水】与刀铭残片"
	if not bool(flags.get("inscriptionResolved", false)):
		return "返回柊町与【千代】商议刀铭去留（或东寻铁伞僧拿夜刃）"
	if not bool(flags.get("bossDefeated", false)):
		return "由柊町北鸟居入【锈钟堂】，决战灰烬奉行十文字！"
	return "面对裂钟下的十文字，做出第一章终局三选一 [E]"

func add_ink_cut(p0: Vector2, p1: Vector2, delay: float, dur: float) -> void:
	ink_cuts.append({"p0": p0, "p1": p1, "delay": delay, "life": dur, "max": dur})

func _update_ink_cuts(dt: float) -> void:
	for i in range(ink_cuts.size() - 1, -1, -1):
		if float(ink_cuts[i]["delay"]) > 0.0:
			ink_cuts[i]["delay"] = float(ink_cuts[i]["delay"]) - dt
		else:
			ink_cuts[i]["life"] = float(ink_cuts[i]["life"]) - dt
			if float(ink_cuts[i]["life"]) <= 0.0:
				ink_cuts.remove_at(i)

func _update_weather(dt: float) -> void:
	var w: float = float(current_stage.get("width", 2000.0))
	for wp in weather_pts:
		wp["x"] = float(wp["x"]) + float(wp["vx"]) * dt
		wp["y"] = float(wp["y"]) + float(wp["vy"]) * dt
		if float(wp["x"]) < -10.0: wp["x"] = w + 8.0
		if float(wp["y"]) > BladeData.GROUND_Y + 6.0: wp["y"] = -8.0
		if float(wp["y"]) < -12.0: wp["y"] = BladeData.GROUND_Y

func spawn_static_vfx(tex_path: String, pos: Vector2, dur: float, sc: float = 1.0, dir: int = 1, spin: float = 0.0, tint: Color = Color.WHITE) -> void:
	var sp := Sprite2D.new()
	sp.texture = BladeData.load_tex(tex_path)
	sp.global_position = pos
	sp.scale = Vector2(float(dir) * sc, sc)
	sp.modulate = tint
	fx_layer.add_child(sp)
	var tw := create_tween()
	tw.set_parallel(true)
	tw.tween_property(sp, "modulate:a", 0.0, dur)
	if spin != 0.0:
		tw.tween_property(sp, "rotation", spin * dur, dur)
	tw.chain().tween_callback(sp.queue_free)

func spawn_sheet_vfx(tex_path: String, cols: int, rows: int, sf: int, ef: int, pos: Vector2, dur: float, sc: float = 1.0, dir: int = 1) -> void:
	var sp := Sprite2D.new()
	sp.texture = BladeData.load_tex(tex_path)
	sp.hframes = cols
	sp.vframes = rows
	sp.frame = sf
	sp.global_position = pos
	sp.scale = Vector2(float(dir) * sc, sc)
	fx_layer.add_child(sp)
	var tw := create_tween()
	tw.tween_method(func(v: float): sp.frame = clampi(int(round(v)), sf, ef), float(sf), float(ef), dur)
	tw.tween_callback(sp.queue_free)

func _draw_world_layer() -> void:
	var w: float = float(current_stage.get("width", 2000.0))
	var amb: Color = current_stage.get("ambient", Color(0, 0, 0, 0))
	if amb.a > 0.01:
		world_draw.draw_rect(Rect2(0, 0, w, 340), amb)
	# 地面石阶与上沿高光边
	var gcol: Color = current_stage.get("ground_color", Color("#2a2c36"))
	var tcol: Color = current_stage.get("trim_color", Color("#525866"))
	world_draw.draw_rect(Rect2(0, BladeData.GROUND_Y, w, 90), gcol)
	world_draw.draw_rect(Rect2(0, BladeData.GROUND_Y, w, 4), tcol)
	# 单向可跃上木台 / 石阶
	for pl in current_stage.get("platforms", []):
		var r := Rect2(float(pl["x"]), float(pl["y"]), float(pl["w"]), 7.0)
		world_draw.draw_rect(r, pl["col"])
		world_draw.draw_rect(Rect2(r.position.x, r.position.y, r.size.x, 2.0), Color(0.92, 0.90, 0.82, 0.72))
	# 交互地标可视化（神社朱红鸟居 / 供刀石台光柱 / 刀冢石碑）
	var bob: float = sin(elapsed * 4.0) * 3.0
	for it in current_stage.get("interactables", []):
		var ix: float = float(it["x"])
		var iy: float = float(it["y"])
		var k: String = String(it["kind"])
		if k == "shrine":
			world_draw.draw_rect(Rect2(ix - 18, iy - 38, 4, 38), Color("#a8241d"))
			world_draw.draw_rect(Rect2(ix + 14, iy - 38, 4, 38), Color("#a8241d"))
			world_draw.draw_rect(Rect2(ix - 24, iy - 42, 48, 5), Color("#c9382c"))
		elif k in ["dansuiAltar", "yoruhaAltar", "chanshiyuAltar", "shanlanAltar"]:
			var acol := Color("#7ec4eb") if k == "shanlanAltar" else (Color("#b6f25c") if k == "chanshiyuAltar" else (Color("#a67db8") if k == "yoruhaAltar" else Color("#9ec9d6")))
			world_draw.draw_rect(Rect2(ix - 16, iy - 10, 32, 10), Color("#383d46"))
			world_draw.draw_circle(Vector2(ix, iy - 28.0 + bob), 5.0, acol)
			world_draw.draw_line(Vector2(ix - 14, iy - 28.0 + bob), Vector2(ix + 14, iy - 28.0 + bob), Color.WHITE, 2.0)
		elif k in ["mound", "hiddenSoul", "hiddenSoulCh2"]:
			world_draw.draw_rect(Rect2(ix - 6, iy - 22, 12, 22), Color("#585e68"))
			if k != "mound":
				world_draw.draw_circle(Vector2(ix, iy - 30.0 + bob), 4.0, Color("#e0533c"))
		elif k in ["northGate", "duanfengGate", "waterfallLock"]:
			world_draw.draw_rect(Rect2(ix - 22, iy - 52, 5, 52), Color("#a8241d"))
			world_draw.draw_rect(Rect2(ix + 17, iy - 52, 5, 52), Color("#a8241d"))
			world_draw.draw_rect(Rect2(ix - 28, iy - 56, 56, 6), Color("#c9382c"))

func _draw_fx_layer() -> void:
	# 墨染直墨痕
	for ic in ink_cuts:
		if float(ic["delay"]) > 0.0: continue
		var t: float = clampf(float(ic["life"]) / float(ic["max"]), 0.0, 1.0)
		var dp: float = clampf((float(ic["max"]) - float(ic["life"])) / 0.045, 0.0, 1.0)
		var p0: Vector2 = ic["p0"]
		var p1: Vector2 = p0.lerp(ic["p1"], dp)
		var a: float = minf(1.0, t * 1.8)
		fx_layer.draw_line(p0, p1, Color(0.95, 0.93, 0.88, a * 0.75), 4.0)
		fx_layer.draw_line(p0, p1, Color(0.04, 0.05, 0.07, a * 0.96), 2.4)

	# 山岚长按 K 脚下像素蓄力槽
	if saku.shanlan_charging:
		var bw := 36.0
		var bx: float = saku.global_position.x - bw * 0.5
		var by: float = saku.global_position.y + 5.0
		fx_layer.draw_rect(Rect2(bx - 1, by - 1, bw + 2, 5), Color(0.05, 0.06, 0.08, 0.9))
		fx_layer.draw_rect(Rect2(bx, by, maxf(2.0, bw * saku.shanlan_charge_ratio), 3), Color("#edf9ff") if saku.shanlan_charge_ratio >= 0.85 else Color("#6cb8e6"))

	# 投射物（含 20 帧苍蓝山岚龙卷、裂风波、骤雨声波环、刀雨/风柱预警、弓箭与竹针）
	for pr in projectiles:
		var kind: String = String(pr["kind"])
		var pos := Vector2(float(pr["x"]), float(pr["y"]))
		if kind == "windVortex" and _tornado_tex != null:
			var fidx: int = int(elapsed * 14.0) % 20
			var c: int = fidx % 5
			var r: int = int(fidx / 5)
			var src := Rect2(c * 196.0, r * 168.0, 196.0, 168.0)
			var dst := Rect2(pos.x - 74.0, pos.y - 114.0, 148.0, 126.0)
			fx_layer.draw_texture_rect_region(_tornado_tex, dst, src, Color(1, 1, 1, minf(1.0, float(pr["life"]) * 2.5)))
		elif kind == "galeWave" and _gale_wave_tex != null:
			var scx: float = float(pr.get("facing", 1))
			var dst := Rect2(pos.x - 36.0 * scx, pos.y - 32.0, 72.0 * scx, 64.0)
			fx_layer.draw_texture_rect(_gale_wave_tex, dst, false, Color(1, 1, 1, minf(1.0, float(pr["life"]) * 2.5)))
		elif kind == "waterWave":
			fx_layer.draw_arc(pos, float(pr["radius"]), -1.1, 1.1, 14, Color("#9ec9d6"), 4.0)
		elif kind == "sonicPulse":
			var a: float = clampf(float(pr["life"]) / maxf(0.01, float(pr["max_life"])), 0.0, 1.0)
			fx_layer.draw_arc(pos, float(pr["cur_r"]), 0.0, TAU, 36, Color(0.71, 0.95, 0.36, a * 0.95), 3.0)
			fx_layer.draw_arc(pos, maxf(4.0, float(pr["cur_r"]) * 0.82), 0.0, TAU, 30, Color(1.0, 0.96, 0.66, a * 0.85), 1.6)
		elif kind == "galePillar" or kind == "bladeRain":
			if not bool(pr["exploded"]):
				var rad: float = float(pr["radius"])
				var wc := Color("#6cb8e6") if kind == "galePillar" else Color("#e0533c")
				fx_layer.draw_rect(Rect2(pos.x - rad, pos.y - 4.0, rad * 2.0, 5.0), wc)
		elif kind == "arrow" or kind == "cicadaNeedle":
			var vdir: Vector2 = Vector2(float(pr["vx"]), float(pr["vy"])).normalized()
			var col := Color("#b6f25c") if kind == "cicadaNeedle" else Color("#f2ece0")
			fx_layer.draw_line(pos - vdir * 10.0, pos + vdir * 8.0, col, 2.2)
		elif kind == "inkRibbon":
			var vdir: Vector2 = Vector2(float(pr["vx"]), float(pr["vy"])).normalized()
			fx_layer.draw_line(pos - vdir * 26.0, pos, Color("#f2ece0"), 4.2)
			fx_layer.draw_line(pos - vdir * 26.0, pos, Color("#0b0c12"), 2.4)

	# 天气粒子（晴天漂浮竹叶 / 雨丝 / 灰烬）
	for wp in weather_pts:
		var pos := Vector2(float(wp["x"]), float(wp["y"]))
		var k: String = String(wp["kind"])
		if k == "rain":
			fx_layer.draw_line(pos, pos + Vector2(-3.0, 14.0), wp["col"], 1.2)
		elif k == "leaf":
			fx_layer.draw_rect(Rect2(pos.x, pos.y, 4.0, 2.0), wp["col"])
		else:
			fx_layer.draw_rect(Rect2(pos.x, pos.y, 2.2, 2.2), wp["col"])
