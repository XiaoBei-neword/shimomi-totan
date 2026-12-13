extends Node2D
## 《霜见刀谭》Godot 4 敌人与三阶段 Boss 实体（灰烬足轻 / 弓取 / 铁伞僧 / 听风护岗僧 / 十文字 / 青岚师父）

var main: Node2D
var enemy_type := "ashigaru"
var unique_id := ""
var display_name := "灰烬足轻"
var is_boss := false
var is_elite := false
var has_shield := false
var is_ranged := false

var hp := 40
var max_hp := 40
var speed := 64.0
var dmg := 12
var windup_dur := 0.45
var attack_range := 42.0
var detect_range := 220.0
var copper_drop := 6
var soul_drop := 0

var vel := Vector2.ZERO
var facing := -1
var on_ground := true
var half_w := 10.0
var body_h := 32.0

var state := "idle" # idle, chase, windup, attack, recover, hurt, stagger, guardBroken, dying
var state_timer := 0.0
var state_max := 0.3
var ai_cd := 0.55
var attack_type := "basic"
var has_hit_swing := false
var iai_active := false
var unblockable := false
var phase := 1
var marked := false
var mark_timer := 0.0
var sakura_marks := 0
var flash_timer := 0.0
var dying := false
var dead := false
var anim_time := 0.0

var sprite: Sprite2D
var sheet_kind := "grunt"

func setup(main_ref: Node2D, spec: Dictionary) -> void:
	main = main_ref
	enemy_type = String(spec.get("type", "ashigaru"))
	unique_id = String(spec.get("unique_id", ""))
	var cfg: Dictionary = BladeData.ENEMIES.get(enemy_type, BladeData.ENEMIES["ashigaru"])
	display_name = String(cfg.get("name", "灰烬足轻"))
	max_hp = int(cfg.get("hp", 40))
	hp = max_hp
	speed = float(cfg.get("speed", 64.0))
	dmg = int(cfg.get("dmg", 12))
	windup_dur = float(cfg.get("windup", 0.45))
	attack_range = float(cfg.get("range", 42.0))
	detect_range = float(cfg.get("detect", 220.0))
	copper_drop = int(cfg.get("copper", 6))
	soul_drop = int(cfg.get("souls", 0))
	is_boss = bool(cfg.get("is_boss", false))
	is_elite = bool(cfg.get("elite", false))
	has_shield = bool(cfg.get("shield", false))
	is_ranged = bool(cfg.get("ranged", false))
	sheet_kind = String(cfg.get("sheet", "grunt"))

	half_w = 18.0 if is_boss else (14.0 if is_elite else 10.0)
	body_h = 50.0 if is_boss else (42.0 if is_elite else 32.0)
	global_position = Vector2(float(spec.get("x", 400.0)), float(spec.get("y", BladeData.GROUND_Y)))
	ai_cd = randf_range(0.35, 0.80)

	sprite = Sprite2D.new()
	if sheet_kind == "boss_master":
		sprite.texture = BladeData.load_tex("res://assets/sprites/boss_master_sheet.png")
		sprite.hframes = 6
		sprite.vframes = 7
		sprite.position = Vector2(0, -34)
	elif sheet_kind == "boss_tenmonji":
		sprite.texture = BladeData.load_tex("res://assets/sprites/boss_tenmonji_sheet.png")
		sprite.hframes = 6
		sprite.vframes = 7
		sprite.position = Vector2(0, -34)
	elif sheet_kind == "monk":
		sprite.texture = BladeData.load_tex("res://assets/sprites/enemy_monk_sheet.png")
		sprite.hframes = 6
		sprite.vframes = 7
		sprite.position = Vector2(0, -26)
	else:
		sprite.texture = BladeData.load_tex("res://assets/sprites/enemy_grunt_sheet.png")
		sprite.hframes = 6
		sprite.vframes = 6
		sprite.position = Vector2(0, -24)
	add_child(sprite)

func step(dt: float, enemy_dt: float) -> void:
	if dead:
		return
	anim_time += enemy_dt
	if flash_timer > 0.0:
		flash_timer = maxf(0.0, flash_timer - dt)
	if mark_timer > 0.0:
		mark_timer -= dt
		if mark_timer <= 0.0:
			marked = false

	if dying:
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 600.0 * dt)
		_apply_physics(dt)
		_sync_sprite()
		if state_timer <= 0.0:
			dead = true
			visible = false
		return

	if enemy_type == "dummy":
		vel.x = move_toward(vel.x, 0.0, 500.0 * dt)
		_apply_physics(dt)
		_sync_sprite()
		return

	if is_boss:
		_step_boss(enemy_dt)
	else:
		_step_mob(enemy_dt)

	_apply_physics(enemy_dt)
	_sync_sprite()

func _apply_physics(dt: float) -> void:
	global_position.x += vel.x * dt
	var min_x: float = 26.0
	var max_x: float = float(main.current_stage.get("width", 2000.0)) - 26.0
	if main.boss_active and main.current_stage.has("arena_min_x"):
		min_x = float(main.current_stage["arena_min_x"]) + 14.0
		max_x = float(main.current_stage["arena_max_x"]) - 14.0
	global_position.x = clampf(global_position.x, min_x, max_x)

	if not on_ground or vel.y < 0.0:
		vel.y = minf(440.0, vel.y + 920.0 * dt)
		var prev_y: float = global_position.y
		global_position.y += vel.y * dt
		if vel.y >= 0.0:
			for pl in main.current_stage.get("platforms", []):
				var px: float = float(pl["x"])
				var py: float = float(pl["y"])
				var pw: float = float(pl["w"])
				if global_position.x >= px - 8.0 and global_position.x <= px + pw + 8.0:
					if prev_y <= py + 4.0 and global_position.y >= py:
						global_position.y = py
						vel.y = 0.0
						on_ground = true
						return
		if global_position.y >= BladeData.GROUND_Y:
			global_position.y = BladeData.GROUND_Y
			vel.y = 0.0
			on_ground = true
	else:
		# 走出平台边缘时自然下落
		if global_position.y < BladeData.GROUND_Y - 2.0:
			var supported := false
			for pl in main.current_stage.get("platforms", []):
				var px: float = float(pl["x"])
				var py: float = float(pl["y"])
				var pw: float = float(pl["w"])
				if absf(global_position.y - py) < 5.0 and global_position.x >= px - 8.0 and global_position.x <= px + pw + 8.0:
					supported = true
					break
			if not supported:
				on_ground = false

func _step_mob(dt: float) -> void:
	var p: Node2D = main.saku
	var dx: float = p.global_position.x - global_position.x
	var dy: float = absf(p.global_position.y - global_position.y)
	var dist: float = absf(dx)
	if ai_cd > 0.0:
		ai_cd -= dt

	if state in ["hurt", "guardBroken", "recover"]:
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 520.0 * dt)
		if state_timer <= 0.0:
			state = "idle"
		return

	if state == "windup":
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 620.0 * dt)
		if state_timer <= 0.0:
			state = "attack"
			state_timer = 0.22
			state_max = 0.22
			has_hit_swing = false
			if is_ranged:
				var aim: Vector2 = ((p.global_position + Vector2(0, -18)) - (global_position + Vector2(0, -20))).normalized()
				main.spawn_projectile({
					"owner": "enemy", "kind": "arrow",
					"x": global_position.x + facing * 12.0, "y": global_position.y - 20.0,
					"vx": aim.x * 235.0, "vy": aim.y * 235.0,
					"dmg": dmg, "radius": 8.0, "life": 2.2
				})
				SfxSynth.play_slash("yoruha", false)
			else:
				vel.x = facing * (125.0 if is_elite else 95.0)
				SfxSynth.play_slash("cangfeng", is_elite)
		return

	if state == "attack":
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 480.0 * dt)
		if not is_ranged and not has_hit_swing:
			var prog: float = 1.0 - clampf(state_timer / maxf(0.01, state_max), 0.0, 1.0)
			if prog >= 0.25 and prog <= 0.75:
				if absf(p.global_position.x - (global_position.x + facing * 22.0)) <= attack_range * 0.72 and dy <= 38.0:
					has_hit_swing = true
					main.damage_player(dmg, self, false)
		if state_timer <= 0.0:
			state = "recover"
			state_timer = 0.52
			state_max = 0.52
			ai_cd = randf_range(0.45, 0.85)
		return

	if dist > detect_range or dy > 110.0:
		state = "idle"
		vel.x = move_toward(vel.x, 0.0, 420.0 * dt)
		return

	facing = 1 if dx >= 0.0 else -1
	if is_ranged:
		if dist < 95.0:
			vel.x = -facing * speed * 0.9
			state = "chase"
		elif dist <= attack_range and ai_cd <= 0.0:
			state = "windup"
			state_timer = windup_dur
			state_max = windup_dur
			vel.x = 0.0
		else:
			vel.x = move_toward(vel.x, 0.0, 420.0 * dt)
			state = "idle"
	else:
		if dist <= attack_range and ai_cd <= 0.0:
			state = "windup"
			state_timer = windup_dur
			state_max = windup_dur
			vel.x = 0.0
		else:
			vel.x = facing * speed
			state = "chase"

func _step_boss(dt: float) -> void:
	var p: Node2D = main.saku
	var dx: float = p.global_position.x - global_position.x
	var dist: float = absf(dx)
	if ai_cd > 0.0:
		ai_cd -= dt

	# 阶段转换检定
	var ratio: float = float(hp) / maxf(1.0, float(max_hp))
	if phase == 1 and ratio <= 0.65:
		_trigger_phase(2)
		return
	elif phase == 2 and ratio <= 0.32:
		_trigger_phase(3)
		return

	if state in ["stagger", "hurt", "recover"]:
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 620.0 * dt)
		if state_timer <= 0.0:
			state = "idle"
		return

	if state == "windup":
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 700.0 * dt)
		if state_timer <= 0.0:
			state = "attack"
			has_hit_swing = false
			_execute_boss_attack()
		return

	if state == "attack":
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 460.0 * dt)
		if not has_hit_swing and attack_type in ["iai", "cross", "thrust", "cleave"]:
			var reach: float = 82.0 if attack_type in ["iai", "thrust"] else 64.0
			if absf(p.global_position.x - global_position.x) <= reach and absf(p.global_position.y - global_position.y) <= 44.0:
				has_hit_swing = true
				main.damage_player(dmg + (6 if attack_type == "thrust" else 0), self, unblockable)
		if state_timer <= 0.0:
			iai_active = false
			unblockable = false
			state = "recover"
			state_timer = 0.42 if phase < 3 else 0.32
			state_max = state_timer
			ai_cd = 0.55 if phase < 3 else 0.38
		return

	facing = 1 if dx >= 0.0 else -1
	if ai_cd <= 0.0:
		var r: float = randf()
		if enemy_type == "bossMaster":
			if phase == 3 and r < 0.32:
				attack_type = "pillar"
				windup_dur = 0.60
			elif phase >= 2 and r < 0.58:
				attack_type = "needles"
				windup_dur = 0.48
			elif dist > 100.0 or r < 0.78:
				attack_type = "iai" if phase < 3 else "thrust"
				iai_active = true
				unblockable = (attack_type == "thrust")
				windup_dur = 0.52
			else:
				attack_type = "cleave"
				windup_dur = 0.44
		else:
			if phase == 3 and r < 0.34:
				attack_type = "rain"
				windup_dur = 0.64
			elif phase == 3 and r < 0.62:
				attack_type = "thrust"
				iai_active = true
				unblockable = true
				windup_dur = 0.56
			elif dist > 96.0 or r < 0.55:
				attack_type = "iai"
				iai_active = true
				unblockable = false
				windup_dur = 0.54
			else:
				attack_type = "cross"
				windup_dur = 0.44
		state = "windup"
		state_timer = windup_dur
		state_max = windup_dur
		vel.x = 0.0
	else:
		if dist > 62.0:
			vel.x = facing * speed * (1.16 if phase == 3 else 1.0)
			state = "chase"
		else:
			vel.x = move_toward(vel.x, 0.0, 500.0 * dt)
			state = "idle"

func _execute_boss_attack() -> void:
	var p: Node2D = main.saku
	if attack_type == "iai" or attack_type == "thrust":
		state_timer = 0.28
		state_max = 0.28
		vel.x = facing * (340.0 if attack_type == "thrust" else 285.0)
		SfxSynth.play_draw(3)
		main.add_shake(5.0)
		if enemy_type == "bossMaster":
			main.vfx.spawn_pfx("pfx_shanlan_sweep", global_position + Vector2(facing * 20, -10), facing, 0.45, 0.95, 1, 13)
			main.vfx.spawn_blade_slash_arc("shanlan", global_position + Vector2(facing * 18, -24), facing, 64.0, PI * 1.1, 0.0, 0.28)
		else:
			main.vfx.spawn_pfx("pfx_cangfeng_iai", global_position + Vector2(facing * 14, -4), facing, 0.42, 0.85, 1, 11)
			main.vfx.spawn_blade_slash_arc("cangfeng", global_position + Vector2(facing * 16, -24), facing, 68.0, PI * 1.2, 0.0, 0.30)
	elif attack_type == "needles":
		state_timer = 0.28
		state_max = 0.28
		SfxSynth.play_chanshiyu_pulse()
		for k in range(-2, 3):
			var ang: float = (0.0 if facing > 0 else PI) + float(k) * 0.14
			main.spawn_projectile({
				"owner": "enemy", "kind": "cicadaNeedle",
				"x": global_position.x + facing * 14.0, "y": global_position.y - 26.0,
				"vx": cos(ang) * 240.0, "vy": sin(ang) * 240.0,
				"dmg": 12, "radius": 8.0, "life": 2.0
			})
	elif attack_type == "pillar":
		state_timer = 0.34
		state_max = 0.34
		SfxSynth.play_shanlan_cleave(0.8)
		for k in range(3):
			var px: float = clampf(p.global_position.x + float(k - 1) * 78.0, 440.0, 1360.0)
			main.spawn_projectile({
				"owner": "enemy", "kind": "galePillar",
				"x": px, "y": BladeData.GROUND_Y, "vx": 0.0, "vy": 0.0,
				"radius": 28.0, "dmg": 18, "timer": 0.55 + float(k) * 0.14, "max_timer": 0.55 + float(k) * 0.14,
				"life": 0.95 + float(k) * 0.14, "exploded": false
			})
	elif attack_type == "rain":
		state_timer = 0.34
		state_max = 0.34
		SfxSynth.play_boss_phase()
		for k in range(4):
			var rx: float = clampf(p.global_position.x + float(k - 1.5) * 68.0, 450.0, 1350.0)
			main.spawn_projectile({
				"owner": "enemy", "kind": "bladeRain",
				"x": rx, "y": BladeData.GROUND_Y, "vx": 0.0, "vy": 0.0,
				"radius": 22.0, "dmg": 16, "timer": 0.62 + float(k) * 0.12, "max_timer": 0.62 + float(k) * 0.12,
				"life": 0.96 + float(k) * 0.12, "exploded": false
			})
	else:
		state_timer = 0.24
		state_max = 0.24
		vel.x = facing * 155.0
		SfxSynth.play_slash("shanlan" if enemy_type == "bossMaster" else "cangfeng", true)
		if enemy_type == "bossMaster":
			main.vfx.spawn_pfx("pfx_shanlan_slash", global_position + Vector2(facing * 14, -14), facing, 0.36, 1.0, 1, 11)
		else:
			main.vfx.spawn_pfx("pfx_cangfeng_cross", global_position + Vector2(facing * 12, -12), facing, 0.38, 0.92, 1, 11)

func _trigger_phase(new_p: int) -> void:
	phase = new_p
	state = "recover"
	state_timer = 0.85
	state_max = 0.85
	iai_active = false
	unblockable = false
	vel.x = 0.0
	SfxSynth.play_boss_phase()
	main.add_shake(8.0)
	var p_col := Color("#7ec4eb") if (enemy_type == "bossMaster" and new_p == 3) else (Color("#b6f25c") if enemy_type == "bossMaster" else Color("#e0533c"))
	main.vfx.spawn_ring(global_position + Vector2(0, -28), 96.0, p_col, 0.45)
	main.vfx.spawn_sparks(global_position + Vector2(0, -28), 18, p_col)

	if enemy_type == "bossMaster":
		if new_p == 2:
			main.spawn_calligraphy("贰 · 听蝉骤雨", global_position + Vector2(0, -64), Color("#d8f77c"))
			main.spawn_clone(clampf(global_position.x - 110.0, 450.0, 1350.0))
			main.spawn_clone(clampf(global_position.x + 110.0, 450.0, 1350.0))
			main.show_toast("青岚师父：「且接二式【听蝉骤雨】——用骤雨震针，或以山岚卷影！」", 3.4)
			main.story.trigger_blade_voice("bossMasterP2")
		else:
			main.spawn_calligraphy("叁 · 晴岗断风", global_position + Vector2(0, -64), Color("#7ec4eb"))
			main.show_toast("青岚师父：「最后一重【断风真意】——亮出蓄满的山岚来破我吧！」", 3.6)
			main.story.trigger_blade_voice("bossMasterP3")
	else:
		if new_p == 2:
			main.spawn_calligraphy("贰 · 灰烬分身", global_position + Vector2(0, -64), Color("#e0533c"))
			main.spawn_clone(clampf(global_position.x - 110.0, 450.0, 1350.0))
			main.spawn_clone(clampf(global_position.x + 110.0, 450.0, 1350.0))
			main.show_toast("十文字：「灰烬之中，谁是真身？」", 3.2)
			main.story.trigger_blade_voice("bossP2")
		else:
			main.spawn_calligraphy("叁 · 蚀月刀雨", global_position + Vector2(0, -64), Color("#e0533c"))
			main.show_toast("十文字：「万刀归寂——接下这蚀月刀雨！」", 3.4)
			main.story.trigger_blade_voice("bossP3")

func take_damage(amount: int, from_x: float, guard_break: bool = false, knockback: float = 85.0, is_heavy: bool = false, is_iai: bool = false, force_crit: bool = false, from_sakura: bool = false) -> void:
	if dying or dead:
		return
	var dir: int = 1 if global_position.x >= from_x else -1
	var hit_pos: Vector2 = global_position + Vector2(0, -body_h * 0.52)

	if enemy_type == "dummy":
		flash_timer = 0.10
		SfxSynth.play_hit(is_heavy or is_iai)
		if is_iai or is_heavy:
			main.vfx.spawn_pfx("pfx_crit_hit", hit_pos, dir, 0.34, 0.65 if is_iai else 0.52, 0, 12)
		else:
			main.vfx.spawn_pfx("pfx_hit_spark", hit_pos, dir, 0.26, 0.52, 0, 9)
		main.vfx.spawn_sparks(hit_pos, 10 if is_iai else 5, Color("#ffd878"))
		main.spawn_dmg_num(global_position + Vector2(0, -44), "-%d" % amount, Color("#ffe6a3") if is_iai else Color("#f2ece0"))
		return

	# 正面铁伞格挡（重斩 / 居合 / 背后攻击破防）
	var hit_from_front: bool = (from_x - global_position.x) * float(facing) > -4.0
	if has_shield and state != "guardBroken" and hit_from_front:
		if guard_break:
			state = "guardBroken"
			state_timer = 1.9
			state_max = 1.9
			SfxSynth.play_hit(true)
			main.vfx.spawn_pfx("pfx_parry_clang", hit_pos + Vector2(facing * 8.0, 0), facing, 0.42, 0.80, 0, 14)
			main.vfx.spawn_ring(hit_pos, 58.0, Color("#ffd878"), 0.34)
			main.vfx.spawn_sparks(hit_pos, 16, Color("#ffd878"))
			main.spawn_calligraphy("破防！", global_position + Vector2(0, -54), Color("#ffd878"))
			main.add_shake(5.0)
		else:
			SfxSynth.play_guard()
			vel.x = dir * 45.0
			main.vfx.spawn_pfx("pfx_parry_clang", hit_pos + Vector2(facing * 10.0, 0), facing, 0.34, 0.56, 0, 13)
			main.vfx.spawn_sparks(hit_pos + Vector2(facing * 8.0, 0), 10, Color("#ffd878"))
			main.spawn_dmg_num(global_position + Vector2(0, -44), "格挡（用K重斩）", Color("#d6b667"))
			return

	var final_dmg: int = amount
	var was_crit := false
	if marked or force_crit:
		final_dmg = int(round(float(final_dmg) * 1.5))
		was_crit = true
		if marked:
			marked = false
			mark_timer = 0.0
		main.spawn_dmg_num(global_position + Vector2(0, -58), "暴击 -%d" % final_dmg, Color("#d7bde2"))
	else:
		main.spawn_dmg_num(global_position + Vector2(0, -46), "-%d" % final_dmg, Color("#ffe6a3") if (is_heavy or is_iai) else Color("#f2ece0"))

	hp -= final_dmg
	flash_timer = 0.11
	SfxSynth.play_hit(is_heavy or is_iai or was_crit)

	# pixelfx-godot 刀击火花 + 朱墨血点飞溅
	if is_iai or was_crit:
		main.vfx.spawn_pfx("pfx_crit_hit", hit_pos, dir, 0.38, 0.78 if is_iai else 0.62, 0, 12)
		main.vfx.spawn_ink_splash(hit_pos, dir, 18 if is_iai else 12, Color("#c23529"))
	elif is_heavy:
		main.vfx.spawn_pfx("pfx_crit_hit", hit_pos, dir, 0.32, 0.52, 0, 11)
		main.vfx.spawn_ink_splash(hit_pos, dir, 9, Color("#c23529"))
	else:
		main.vfx.spawn_pfx("pfx_hit_spark", hit_pos, dir, 0.24, 0.52, 0, 9)
		main.vfx.spawn_ink_splash(hit_pos, dir, 5, Color("#c23529"))

	# 樱花斩双樱铭引爆机制
	if from_sakura and hp > 0:
		sakura_marks += 1
		if sakura_marks >= 2:
			sakura_marks = 0
			var bloom_d: int = int(round(18.0 * main.saku.get_level_mult()))
			hp -= bloom_d
			main.saku.ki = minf(main.saku.max_ki, main.saku.ki + 8.0)
			main.vfx.spawn_ring(hit_pos, 46.0, Color("#f7b8cc"), 0.30)
			main.vfx.spawn_sakura_petals(hit_pos, 14)
			main.spawn_calligraphy("双樱绽", global_position + Vector2(0, -60), Color("#ffd7e6"))
			main.spawn_dmg_num(global_position + Vector2(0, -52), "-%d" % bloom_d, Color("#ffd7e6"))

	if hp <= 0:
		hp = 0
		dying = true
		state = "dying"
		state_timer = 0.65
		state_max = 0.65
		vel.x = dir * 70.0
		main.vfx.spawn_ink_splash(hit_pos, dir, 16, Color("#c23529"))
		main.on_enemy_killed(self)
		return

	if not is_boss and state != "guardBroken":
		state = "hurt"
		state_timer = 0.24
		state_max = 0.24
		vel.x = dir * knockback
	elif state == "stagger":
		vel.x = dir * (knockback * 0.25)

func enter_stagger(dur: float) -> void:
	state = "stagger"
	state_timer = dur
	state_max = dur
	iai_active = false
	unblockable = false
	vel.x = 0.0
	main.vfx.spawn_pfx("pfx_parry_clang", global_position + Vector2(0, -34), facing, 0.42, 0.85, 0, 14)
	main.vfx.spawn_ring(global_position + Vector2(0, -34), 68.0, Color("#ffd878"), 0.36)
	main.spawn_calligraphy("破绽！", global_position + Vector2(0, -64), Color("#ffd878"))

func _sync_sprite() -> void:
	if sprite == null:
		return
	var row := 0
	var cnt := 4
	var fps := 7.0
	var loop := true
	if sheet_kind == "grunt":
		if dying: row = 5; cnt = 5; fps = 9.0; loop = false
		elif state == "hurt": row = 4; cnt = 3; fps = 14.0; loop = false
		elif state == "attack": row = 3; cnt = 4; fps = 18.0; loop = false
		elif state == "windup": row = 2; cnt = 3; fps = 10.0; loop = false
		elif absf(vel.x) > 10.0: row = 1; cnt = 6; fps = 12.0; loop = true
		else: row = 0; cnt = 4; fps = 7.0; loop = true
	elif sheet_kind == "monk":
		if dying: row = 6; cnt = 5; fps = 8.0; loop = false
		elif state == "hurt": row = 5; cnt = 3; fps = 14.0; loop = false
		elif state == "guardBroken": row = 4; cnt = 3; fps = 7.0; loop = true
		elif state == "attack": row = 3; cnt = 4; fps = 14.0; loop = false
		elif state == "windup": row = 2; cnt = 3; fps = 8.0; loop = false
		elif absf(vel.x) > 10.0: row = 1; cnt = 6; fps = 9.0; loop = true
		else: row = 0; cnt = 4; fps = 6.0; loop = true
	else:
		if dying: row = 6; cnt = 5; fps = 7.0; loop = false
		elif state == "hurt": row = 5; cnt = 3; fps = 14.0; loop = false
		elif state == "stagger": row = 4; cnt = 3; fps = 7.0; loop = true
		elif state == "attack": row = 3; cnt = 5; fps = 16.0; loop = false
		elif state == "windup": row = 2; cnt = 4; fps = 10.0; loop = false
		elif absf(vel.x) > 10.0: row = 1; cnt = 6; fps = 12.0; loop = true
		else: row = 0; cnt = 6; fps = 7.0; loop = true

	var col := 0
	if loop:
		col = int(anim_time * fps) % cnt
	else:
		var prog: float = clampf(1.0 - state_timer / maxf(0.01, state_max), 0.0, 0.999)
		col = mini(cnt - 1, int(prog * float(cnt)))
	sprite.frame = row * 6 + col
	sprite.flip_h = facing < 0

	var mod := Color.WHITE
	if enemy_type == "clone":
		mod = Color(0.58, 0.72, 0.65, 0.56)
	elif enemy_type == "archer":
		mod = Color(0.86, 0.92, 1.0, 1.0)
	elif enemy_type == "bambooGuardian":
		mod = Color(0.78, 0.92, 0.80, 1.0)
	if flash_timer > 0.0 and main.settings.get("flash", true):
		mod = Color(2.2, 2.2, 2.2, mod.a)
	if dying:
		mod.a = clampf(state_timer * 2.2, 0.0, 1.0)
	sprite.modulate = mod
