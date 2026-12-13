extends Node2D
## 《霜见刀谭》Godot 4 主角“朔”完整动作战斗控制器
## 含：HP/气/锋意/金疮药、4段18帧连斩（防连按J打断 + 强制段间间隔 + 起跳/刀技/闪避/收刀/重斩取消）、
##     W+J上斩伪二段跳、S+Space下穿单向平台、完美闪避「刹那」子弹时间、3层「居合」、
##     7把可玩佩刀完整差异化机制（蝉时雨翠竹金露疾斩 + 山岚苍蓝24帧蓄风/20帧龙卷聚怪/长按K耗气重斩）

const GRAVITY := 950.0
const JUMP_VEL := -328.0
const UPPERCUT_VY := -348.0
const BASE_SPEED := 156.0
const GROUND_ACCEL := 1580.0
const SKID_DECEL := 2450.0
const FENGYI_INTERVAL := 1.2

const CLIP_ROWS := {
	"idle": [0, 11, 9.0, true],
	"run_start": [1, 2, 18.0, false],
	"run_stop": [2, 2, 16.0, false],
	"walk": [3, 8, 11.0, true],
	"run": [4, 6, 14.0, true],
	"skid": [5, 3, 16.0, false],
	"jump": [6, 3, 16.0, false],
	"apex": [7, 2, 10.0, true],
	"fall": [8, 2, 12.0, true],
	"land": [9, 2, 18.0, false],
	"uppercut": [10, 5, 18.0, false],
	"atk1": [11, 4, 20.0, false],
	"atk2": [12, 3, 20.0, false],
	"atk3": [13, 3, 18.0, false],
	"atk4": [14, 8, 20.0, false],
	"sheathed_idle": [15, 6, 8.0, true],
	"draw_slash": [16, 6, 20.0, false],
	"heavy_windup": [17, 3, 8.0, false],
	"heavy_slash": [18, 3, 14.0, false],
	"roll": [19, 6, 26.0, false],
	"hurt": [20, 3, 14.0, false],
	"death": [21, 5, 8.0, false]
}

var main: Node2D
var sprite: Sprite2D
var smear_sprite: Sprite2D
var glint_sprite: Sprite2D
var wind_aura_sprite: Sprite2D

var vel := Vector2.ZERO
var facing := 1
var on_ground := true
var coyote_timer := 0.0
var drop_through_timer := 0.0
var half_w := 9.0

var hp := 100
var max_hp := 100
var ki := 100.0
var max_ki := 100.0
var ki_delay := 0.0
var meds := 2

var blade_id := "cangfeng"
var owned_blades := {"cangfeng": true}
var blade_levels := {"cangfeng": 1, "dansui": 1, "yoruha": 1, "chanshiyu": 1, "shanlan": 1, "moran": 1, "sakura": 1}
var art_cd := {}

var sheathed := false
var fengyi := 0
var fengyi_prog := 0.0
var state := "idle"
var state_timer := 0.0
var state_max := 0.2
var combo_step := 0
var combo_reset_timer := 0.0
var attack_stage := 1
var atk4_second_done := false
var attack_cd := 0.0
var draw_cancel_window := 0.0
var dodge_cd := 0.0
var invuln_timer := 0.0
var setsuna_cd := 0.0
var uppercut_ready := true
var uppercut_hits := {}
var flash_timer := 0.0
var anim_time := 0.0

var counter_active := false
var counter_triggered := false
var heavy_streak := 0
var chanshiyu_hit_count := 0

var shanlan_charging := false
var shanlan_charge_t := 0.0
var shanlan_charge_ratio := 0.0
var shanlan_wind_stacks := 0
var shanlan_charge_tier := 0

var sakura_queue: Array[Vector2] = []
var sakura_seg_start := Vector2.ZERO
var sakura_seg_target := Vector2.ZERO
var sakura_seg_t := 0.0
var sakura_seg_dmg := 18
var sakura_is_iai := false

var _q_was_down := false
var _k_was_down := false
var _i_was_down := false
var _num_down := {}

func _ready() -> void:
	sprite = Sprite2D.new()
	sprite.texture = BladeData.load_tex("res://assets/sprites/saku_sheet.png")
	sprite.hframes = 11
	sprite.vframes = 22
	sprite.position = Vector2(0, -26)
	add_child(sprite)

	smear_sprite = Sprite2D.new()
	smear_sprite.texture = BladeData.load_tex("res://assets/sprites/saku_smear_sheet.png")
	smear_sprite.hframes = 11
	smear_sprite.vframes = 22
	smear_sprite.position = Vector2(0, -26)
	add_child(smear_sprite)

	glint_sprite = Sprite2D.new()
	glint_sprite.texture = BladeData.load_tex("res://assets/vfx/vfx_sheathe_glint.png")
	glint_sprite.visible = false
	add_child(glint_sprite)

	wind_aura_sprite = Sprite2D.new()
	wind_aura_sprite.texture = BladeData.load_tex("res://assets/vfx/pfx_shanlan_wind_aura.png")
	wind_aura_sprite.hframes = 5
	wind_aura_sprite.vframes = 5
	wind_aura_sprite.offset = Vector2(0, -40)
	wind_aura_sprite.visible = false
	add_child(wind_aura_sprite)

func reset_full() -> void:
	max_hp = BladeData.PLAYER_MAX_HP
	hp = max_hp
	max_ki = BladeData.PLAYER_MAX_KI
	ki = max_ki
	ki_delay = 0.0
	meds = 2
	blade_id = "cangfeng"
	owned_blades = {"cangfeng": true}
	blade_levels = {"cangfeng": 1, "dansui": 1, "yoruha": 1, "chanshiyu": 1, "shanlan": 1, "moran": 1, "sakura": 1}
	art_cd = {}
	sheathed = false
	fengyi = 0
	fengyi_prog = 0.0
	state = "idle"
	state_timer = 0.0
	attack_cd = 0.0
	draw_cancel_window = 0.0
	dodge_cd = 0.0
	invuln_timer = 0.0
	setsuna_cd = 0.0
	shanlan_charging = false
	shanlan_charge_ratio = 0.0
	counter_active = false
	vel = Vector2.ZERO
	facing = 1

func get_blade() -> Dictionary:
	return BladeData.BLADES.get(blade_id, BladeData.BLADES["cangfeng"])

func get_level_mult() -> float:
	var b: Dictionary = get_blade()
	var lv: int = int(blade_levels.get(blade_id, 1))
	var arr: Array = b.get("level_mult", [1.0, 1.0, 1.18, 1.36])
	return float(arr[clampi(lv, 1, arr.size() - 1)])

func switch_blade(bid: String) -> void:
	if not owned_blades.get(bid, false) or blade_id == bid:
		return
	if state in ["hurt", "dying", "dead", "dodge"] or shanlan_charging:
		return
	blade_id = bid
	combo_step = 0
	counter_active = false
	shanlan_charging = false
	shanlan_charge_ratio = 0.0
	SfxSynth.play_sheathe()
	var b: Dictionary = get_blade()
	main.show_toast("换佩【%s】· %s" % [String(b["name"]), String(b["art_name"])], 1.8)

func step(dt: float, allow_input: bool) -> void:
	anim_time += dt
	if flash_timer > 0.0: flash_timer = maxf(0.0, flash_timer - dt)
	if attack_cd > 0.0: attack_cd = maxf(0.0, attack_cd - dt)
	if draw_cancel_window > 0.0: draw_cancel_window = maxf(0.0, draw_cancel_window - dt)
	if dodge_cd > 0.0: dodge_cd = maxf(0.0, dodge_cd - dt)
	if invuln_timer > 0.0: invuln_timer = maxf(0.0, invuln_timer - dt)
	if setsuna_cd > 0.0: setsuna_cd = maxf(0.0, setsuna_cd - dt)
	if drop_through_timer > 0.0: drop_through_timer = maxf(0.0, drop_through_timer - dt)
	if combo_reset_timer > 0.0:
		combo_reset_timer -= dt
		if combo_reset_timer <= 0.0:
			combo_step = 0
	for k in art_cd.keys():
		if float(art_cd[k]) > 0.0:
			art_cd[k] = maxf(0.0, float(art_cd[k]) - dt)

	if on_ground:
		coyote_timer = 0.11
	else:
		coyote_timer = maxf(0.0, coyote_timer - dt)

	if ki_delay > 0.0:
		ki_delay = maxf(0.0, ki_delay - dt)
	elif not shanlan_charging and ki < max_ki:
		ki = minf(max_ki, ki + BladeData.KI_REGEN_RATE * dt)

	if sheathed and fengyi < 3 and state not in ["hurt", "dying", "dead"]:
		var b: Dictionary = get_blade()
		var interval: float = FENGYI_INTERVAL / float(b.get("fengyi_mult", 1.0))
		fengyi_prog += dt
		if fengyi_prog >= interval:
			fengyi_prog -= interval
			fengyi += 1
			var tick_col: Color = b["smear_color"]
			if blade_id == "shanlan":
				SfxSynth.play_shanlan_gather(fengyi)
				main.vfx.spawn_ring(global_position + Vector2(0, -18), 26.0 + float(fengyi) * 8.0, Color("#7ec4eb"), 0.28)
				main.vfx.spawn_sparks(global_position + Vector2(0, -18), 6 + fengyi * 2, Color("#edf9ff"))
			else:
				SfxSynth.play_fengyi_tick(fengyi)
				main.vfx.spawn_ring(global_position + Vector2(float(facing) * 2.0, -14.0), 18.0 + float(fengyi) * 6.0, tick_col, 0.24)
				main.vfx.spawn_sparks(global_position + Vector2(float(facing) * 2.0, -14.0), 5 + fengyi * 2, Color("#f2ece0") if blade_id == "moran" else tick_col)
				if fengyi >= 3:
					main.spawn_calligraphy("满势", global_position + Vector2(0, -52), Color("#ffd878") if blade_id == "cangfeng" else tick_col)

	if not allow_input:
		vel.x = move_toward(vel.x, 0.0, 1200.0 * dt)
		_apply_physics(dt, false)
		_sync_sprite()
		_sync_aura()
		return

	_handle_hotkeys()

	if state == "dying":
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 600.0 * dt)
		_apply_physics(dt, false)
		_sync_sprite()
		_sync_aura()
		if state_timer <= 0.0:
			state = "dead"
			main.on_player_death()
		return

	if shanlan_charging:
		_step_shanlan_charge(dt)
	elif state == "sakura_dash":
		_step_sakura_dash(dt)
	elif state == "dodge":
		state_timer -= dt
		vel.y = 0.0
		_apply_physics(dt, false)
		if state_timer <= 0.0:
			state = "idle"
			vel.x *= 0.42
	elif state == "counter":
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 900.0 * dt)
		_apply_physics(dt, false)
		if state_timer <= 0.0:
			counter_active = false
			state = "idle"
			if not counter_triggered:
				var ref_ki: float = ceil(float(BladeData.BLADES["dansui"]["art_cost"]) * 0.5)
				ki = minf(max_ki, ki + ref_ki)
				main.show_toast("逆浪未受击，返还 %d 点气力。" % int(ref_ki), 1.4)
	elif state == "heavy_windup":
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 900.0 * dt)
		_apply_physics(dt, false)
		if Input.is_action_just_pressed("dodge"):
			_start_dodge(Input.get_axis("move_left", "move_right"))
		elif state_timer <= 0.0:
			_finish_heavy_slash()
	elif state == "uppercut":
		state_timer -= dt
		var mx: float = Input.get_axis("move_left", "move_right")
		if mx != 0.0:
			vel.x = clampf(vel.x + mx * 520.0 * dt, -180.0, 180.0)
		var landed: bool = _apply_physics(dt, false)
		_check_uppercut_hits()
		if Input.is_action_just_pressed("dodge"):
			_start_dodge(mx)
		elif landed:
			uppercut_ready = true
			state = "idle"
			SfxSynth.play_land()
		elif state_timer <= 0.0:
			state = "idle"
	elif state in ["attack", "heavy", "draw", "art", "hurt", "med"]:
		state_timer -= dt
		vel.x = move_toward(vel.x, 0.0, 920.0 * dt)
		var landed_a: bool = _apply_physics(dt, false)
		if landed_a:
			uppercut_ready = true
		var prog: float = 1.0 - clampf(state_timer / maxf(0.01, state_max), 0.0, 1.0)
		if state == "attack" and attack_stage == 4 and not atk4_second_done and prog >= 0.28:
			_perform_atk4_second_hit()

		# 后摇取消：连按 J 绝不打断攻击！但起跳/刀技/闪避/W+J上斩/收刀/重斩可取消后摇并清空强制间隔
		if state not in ["hurt", "med"]:
			var mx: float = Input.get_axis("move_left", "move_right")
			if Input.is_action_just_pressed("dodge"):
				_start_dodge(mx)
				_sync_sprite(); _sync_aura(); return
			var i_now: bool = Input.is_action_just_pressed("blade_art")
			if i_now and ((state == "draw" and blade_id in ["cangfeng", "moran"]) or draw_cancel_window > 0.0 or (state != "art" and prog >= 0.36)):
				if _perform_blade_art(true):
					draw_cancel_window = 0.0
					_sync_sprite(); _sync_aura(); return
			if prog >= 0.44 and state != "art":
				if Input.is_action_pressed("move_up") and not sheathed and uppercut_ready and Input.is_action_just_pressed("attack"):
					if mx != 0.0: facing = 1 if mx > 0.0 else -1
					_perform_uppercut()
					_sync_sprite(); _sync_aura(); return
				if (on_ground or coyote_timer > 0.0) and Input.is_action_just_pressed("jump"):
					state = "idle"
					state_timer = 0.0
					attack_cd = 0.0
					vel.y = JUMP_VEL
					on_ground = false
					coyote_timer = 0.0
					if mx != 0.0: facing = 1 if mx > 0.0 else -1
					SfxSynth.play_jump()
					_sync_sprite(); _sync_aura(); return
				if Input.is_action_just_pressed("sheathe"):
					_toggle_sheathe(true)
					_sync_sprite(); _sync_aura(); return
				if prog >= 0.48 and Input.is_action_just_pressed("heavy"):
					_start_heavy_slash(true)
					_sync_sprite(); _sync_aura(); return
		if state_timer <= 0.0:
			state = "idle"
	else:
		_step_free_motion(dt)

	_sync_sprite()
	_sync_aura()

func _handle_hotkeys() -> void:
	var key_map := {
		KEY_1: "cangfeng", KEY_2: "dansui", KEY_3: "yoruha",
		KEY_4: "chanshiyu", KEY_5: "shanlan", KEY_6: "moran", KEY_7: "sakura"
	}
	for k in key_map:
		var down: bool = Input.is_physical_key_pressed(k)
		if down and not bool(_num_down.get(k, false)):
			switch_blade(String(key_map[k]))
		_num_down[k] = down
	var q_down: bool = Input.is_physical_key_pressed(KEY_Q)
	if q_down and not _q_was_down:
		var owned: Array[String] = []
		for bid in BladeData.BLADE_ORDER:
			if owned_blades.get(bid, false):
				owned.append(bid)
		if owned.size() > 1:
			var idx: int = owned.find(blade_id)
			switch_blade(owned[(idx + 1) % owned.size()])
	_q_was_down = q_down

	if Input.is_action_just_pressed("medicine") and state in ["idle", "move"]:
		if meds <= 0:
			main.show_toast("金疮药已尽，可在千代或师父处购置。", 1.6)
		elif hp >= max_hp:
			main.show_toast("气血已满，无须饮药。", 1.3)
		else:
			meds -= 1
			hp = mini(max_hp, hp + BladeData.MED_HEAL)
			state = "med"
			state_timer = 0.38
			state_max = 0.38
			vel.x = 0.0
			SfxSynth.play_medicine()
			main.vfx.spawn_pfx("pfx_heal_bloom", global_position + Vector2(0, 2), 1, 0.52, 0.85, 0, 22)
			main.vfx.spawn_ring(global_position + Vector2(0, -18), 44.0, Color("#9ce88f"), 0.32)
			main.spawn_dmg_num(global_position + Vector2(0, -44), "+%d 命" % BladeData.MED_HEAL, Color("#9ce88f"))

func _step_free_motion(dt: float) -> void:
	var b: Dictionary = get_blade()
	var mx: float = Input.get_axis("move_left", "move_right")
	var max_spd: float = BASE_SPEED * float(b.get("speed_mult", 1.0)) * (1.10 if sheathed else 1.0)

	if Input.is_action_just_pressed("dodge"):
		_start_dodge(mx); return
	if Input.is_action_just_pressed("sheathe"):
		_toggle_sheathe(false); return
	if Input.is_action_just_pressed("blade_art"):
		if _perform_blade_art(false): return
	if Input.is_action_just_pressed("heavy"):
		_start_heavy_slash(false); return

	if Input.is_action_just_pressed("attack"):
		if sheathed:
			if mx != 0.0: facing = 1 if mx > 0.0 else -1
			_perform_draw_slash(); return
		if Input.is_action_pressed("move_up") and uppercut_ready:
			if mx != 0.0: facing = 1 if mx > 0.0 else -1
			_perform_uppercut(); return
		if attack_cd <= 0.0:
			if mx != 0.0: facing = 1 if mx > 0.0 else -1
			_perform_light_attack(); return

	if on_ground:
		uppercut_ready = true
		if mx != 0.0:
			var rev: bool = vel.x * mx < -85.0
			vel.x = move_toward(vel.x, mx * max_spd, (SKID_DECEL if rev else GROUND_ACCEL) * dt)
			facing = 1 if mx > 0.0 else -1
			state = "skid" if rev else "move"
		else:
			vel.x = move_toward(vel.x, 0.0, 1380.0 * dt)
			state = "move" if absf(vel.x) > 10.0 else "idle"
	else:
		if mx != 0.0:
			vel.x = move_toward(vel.x, mx * max_spd, 1150.0 * dt)
			facing = 1 if mx > 0.0 else -1
		state = "move"

	if Input.is_action_just_pressed("jump"):
		if Input.is_action_pressed("move_down") and on_ground and global_position.y < BladeData.GROUND_Y - 2.0:
			drop_through_timer = 0.24
			on_ground = false
			global_position.y += 4.0
		elif coyote_timer > 0.0:
			vel.y = JUMP_VEL
			on_ground = false
			coyote_timer = 0.0
			attack_cd = 0.0 # 起跳取消强制平 A 间隔！
			SfxSynth.play_jump()
	if Input.is_action_just_released("jump") and vel.y < -80.0:
		vel.y *= 0.46

	var landed: bool = _apply_physics(dt, true)
	if landed:
		uppercut_ready = true
		SfxSynth.play_land()

func _apply_physics(dt: float, allow_plat: bool) -> bool:
	var was_ground: bool = on_ground
	global_position.x += vel.x * dt
	var min_x: float = 24.0
	var max_x: float = float(main.current_stage.get("width", 2000.0)) - 24.0
	if main.boss_active and main.current_stage.has("arena_min_x"):
		min_x = float(main.current_stage["arena_min_x"]) + 12.0
		max_x = float(main.current_stage["arena_max_x"]) - 12.0
	global_position.x = clampf(global_position.x, min_x, max_x)

	var apex_mult: float = 0.68 if (not on_ground and absf(vel.y) < 58.0) else 1.0
	vel.y = minf(430.0, vel.y + GRAVITY * apex_mult * dt)
	var prev_y: float = global_position.y
	global_position.y += vel.y * dt
	on_ground = false

	if allow_plat and drop_through_timer <= 0.0 and vel.y >= 0.0:
		for pl in main.current_stage.get("platforms", []):
			var px: float = float(pl["x"])
			var py: float = float(pl["y"])
			var pw: float = float(pl["w"])
			if global_position.x >= px - 6.0 and global_position.x <= px + pw + 6.0:
				if prev_y <= py + 5.0 and global_position.y >= py:
					global_position.y = py
					vel.y = 0.0
					on_ground = true
					break

	if global_position.y >= BladeData.GROUND_Y:
		global_position.y = BladeData.GROUND_Y
		vel.y = 0.0
		on_ground = true

	return (not was_ground) and on_ground

func _toggle_sheathe(from_cancel: bool) -> void:
	if state not in ["idle", "move", "skid"] and not from_cancel:
		return
	sheathed = not sheathed
	state = "idle"
	state_timer = 0.0
	attack_cd = 0.0
	combo_step = 0
	if sheathed:
		if blade_id == "shanlan":
			SfxSynth.play_shanlan_gather(1)
		else:
			SfxSynth.play_sheathe()
		if randf() < 0.45:
			main.story.trigger_blade_voice("sheathe")
	else:
		SfxSynth.play_draw(0)

func _start_dodge(mx: float) -> void:
	if dodge_cd > 0.0 or state in ["hurt", "dying", "dead", "dodge", "med"]:
		return
	shanlan_charging = false
	shanlan_charge_ratio = 0.0
	counter_active = false
	state = "dodge"
	state_timer = 0.22
	state_max = 0.22
	attack_cd = 0.0
	dodge_cd = 0.78
	invuln_timer = maxf(invuln_timer, 0.24)
	if mx != 0.0:
		facing = 1 if mx > 0.0 else -1
	vel = Vector2(float(facing) * 335.0, 0.0)
	SfxSynth.play_slash("yoruha", false)
	main.vfx.spawn_afterimage(global_position, sprite.frame, facing, get_blade()["smear_color"], 0.24)
	main.vfx.spawn_sparks(global_position + Vector2(0, -4), 6, Color("#dcd4c4"))

	# 刹那完美闪避检定（受击前 0.20s 内闪避触发 0.9s 子弹时间！）
	if setsuna_cd <= 0.0:
		var threat = main.find_imminent_threat()
		if threat != null:
			_trigger_setsuna(threat)

func _trigger_setsuna(threat) -> void:
	setsuna_cd = 3.5
	invuln_timer = maxf(invuln_timer, 0.45)
	uppercut_ready = true
	main.trigger_setsuna(threat)

func _perform_uppercut() -> void:
	sheathed = false
	uppercut_ready = false
	uppercut_hits = {}
	state = "uppercut"
	state_timer = 0.28
	state_max = 0.28
	attack_cd = 0.0
	on_ground = false
	coyote_timer = 0.0
	vel = Vector2(float(facing) * 118.0, UPPERCUT_VY)
	combo_step = 0
	SfxSynth.play_jump()
	SfxSynth.play_slash(blade_id, false, 2)
	main.vfx.spawn_afterimage(global_position, 10 * 11 + 1, facing, get_blade()["smear_color"], 0.24)
	if blade_id == "moran":
		main.vfx.spawn_ink_cut(global_position + Vector2(4 * facing, 4), global_position + Vector2(26 * facing, -96), 0.0, 0.82, 3.0, 8.0)
	elif blade_id == "chanshiyu":
		main.vfx.spawn_pfx("pfx_chanshiyu_flurry", global_position + Vector2(8 * facing, -12), facing, 0.28, 0.82, 1, 10)
	elif blade_id == "shanlan":
		main.vfx.spawn_pfx("pfx_shanlan_slash", global_position + Vector2(10 * facing, -12), facing, 0.32, 0.95, 1, 10)
	else:
		main.vfx.spawn_blade_slash_arc(blade_id, global_position + Vector2(10 * facing, -26), facing, 46.0, PI * 0.88, -0.85, 0.24)
		if blade_id == "sakura":
			main.vfx.spawn_sakura_petals(global_position + Vector2(8 * facing, -22), 8)

func _check_uppercut_hits() -> void:
	var dmg: int = int(round(16.0 * get_level_mult()))
	var reach: float = float(get_blade()["light_range"]) + 6.0
	for en in main.enemies:
		if en.dead or en.dying or uppercut_hits.has(en):
			continue
		var dx: float = (en.global_position.x - global_position.x) * float(facing)
		var dy: float = (en.global_position.y - en.body_h * 0.5) - (global_position.y - 20.0)
		if dx >= -16.0 and dx <= reach + en.half_w and dy >= -48.0 and dy <= 28.0:
			uppercut_hits[en] = true
			if not en.is_boss and en.enemy_type != "dummy" and not en.is_elite:
				en.vel.y = -185.0
				en.on_ground = false
			en.take_damage(dmg, global_position.x, false, 65.0, false, false, false, blade_id == "sakura")

func _perform_light_attack() -> void:
	var b: Dictionary = get_blade()
	var step: int = combo_step % 4
	attack_stage = step + 1
	combo_step = (combo_step + 1) % 4
	combo_reset_timer = 1.15 if blade_id == "shanlan" else 0.74
	state = "attack"
	atk4_second_done = false

	var base_durs := [0.20, 0.15, 0.17, 0.40]
	var spd: float = float(b.get("light_speed", 1.0))
	var dur: float = base_durs[step] / maxf(0.4, spd)
	var step_cd: float = float(b.get("combo_end_cd", 0.38)) if step == 3 else float(b.get("light_step_cd", 0.08))
	state_timer = dur
	state_max = dur
	attack_cd = dur + step_cd # 严格覆盖整段挥刀 + 强制间隔（绝不被连按 J 打断！）
	ki_delay = maxf(ki_delay, 0.45)

	var step_vxs := [92.0, 108.0, 134.0, 210.0]
	var step_vx: float = float(step_vxs[step]) * (0.75 if blade_id == "shanlan" else 1.0)
	vel.x = float(facing) * (step_vx if on_ground else step_vx * 0.55)
	if not on_ground and vel.y > 0.0:
		vel.y = 18.0

	var dmg_arr: Array = b["light_dmg"]
	var dmg: int = int(round(float(dmg_arr[step]) * get_level_mult()))
	SfxSynth.play_slash(blade_id, step >= 2, step)

	if blade_id == "moran":
		main.vfx.spawn_ink_cut(global_position + Vector2(-12 * facing, -20), global_position + Vector2(46 * facing, -12), 0.0, 0.85)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_moran_ribbon.png", global_position + Vector2(22 * facing, -18), 0.24, 0.9, facing)
	elif blade_id == "sakura":
		main.vfx.spawn_blade_slash_arc("sakura", global_position + Vector2(10 * facing, -18), facing, 48.0 + float(step) * 3.0, PI * 0.86, [-0.25, 0.28, -0.1, 0.0][step], 0.20)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_sakura_slash.png", global_position + Vector2(22 * facing, -18), 0.24, 0.9, facing)
		main.vfx.spawn_sakura_petals(global_position + Vector2(16 * facing, -18), 5 + step * 2)
		if step >= 2:
			main.vfx.spawn_static_vfx("res://assets/vfx/vfx_sakura_vortex.png", global_position + Vector2(24 * facing, -18), 0.30, 0.85, facing, 11.0 * facing)
	elif blade_id == "chanshiyu":
		if step == 3:
			main.vfx.spawn_pfx("pfx_chanshiyu_flurry", global_position + Vector2(8 * facing, -12), facing, 0.38, 0.92, 1, 14)
		else:
			main.vfx.spawn_blade_slash_arc("chanshiyu", global_position + Vector2(10 * facing, -18), facing, 46.0 + float(step) * 3.0, PI * 0.84, [-0.28, 0.28, -0.08, 0.0][step], 0.18)
			main.vfx.spawn_static_vfx("res://assets/vfx/vfx_chanshiyu_slash.png", global_position + Vector2(24 * facing, -18), 0.20, 0.86, facing, 0.0, Color("#dff98a"))
	elif blade_id == "shanlan":
		if step == 3:
			main.vfx.spawn_pfx("pfx_shanlan_cleave", global_position + Vector2(18 * facing, -16), facing, 0.56, 0.90, 3, 16)
		elif step == 1:
			main.vfx.spawn_pfx("pfx_shanlan_sweep", global_position + Vector2(10 * facing, -10), facing, 0.36, 0.82, 1, 11)
		else:
			main.vfx.spawn_pfx("pfx_shanlan_slash", global_position + Vector2(12 * facing, -14), facing, 0.34, 0.95, 1, 11)
	else:
		var ang_offs := [-0.30, 0.30, -0.10, 0.0]
		main.vfx.spawn_blade_slash_arc(blade_id, global_position + Vector2(10 * facing, -18), facing, float(b["light_range"]) * (1.06 if step >= 2 else 0.92), PI * (1.12 if step == 3 else 0.84), float(ang_offs[step]), 0.22 if step >= 2 else 0.17)
		main.vfx.spawn_static_vfx(String(b["vfx"]), global_position + Vector2(22 * facing, -18), 0.22, 0.88 if step < 3 else 1.05, facing)

	if step == 3:
		main.vfx.spawn_afterimage(global_position, 14 * 11 + 2, facing, b["smear_color"], 0.26)

	var hits: int = main.hit_enemies_in_front(float(b["light_range"]), 40.0, dmg if step < 3 else int(round(dmg * 0.52)), false, 130.0 if step == 2 else 82.0, step >= 2, false, false, blade_id == "sakura")
	if hits > 0:
		_on_hit_success(step >= 2)

func _perform_atk4_second_hit() -> void:
	atk4_second_done = true
	var b: Dictionary = get_blade()
	var dmg: int = int(round(float(b["light_dmg"][3]) * 0.68 * get_level_mult()))
	SfxSynth.play_slash(blade_id, true, 3)
	if not bool(b.get("no_shake", false)):
		main.add_shake(4.0)
	if blade_id == "moran":
		main.vfx.spawn_ink_cut(global_position + Vector2(-8 * facing, -38), global_position + Vector2(48 * facing, -2), 0.0, 0.90)
	else:
		main.vfx.spawn_blade_slash_arc(blade_id, global_position + Vector2(14 * facing, -18), facing, float(b["light_range"]) + 10.0, PI * 1.05, 0.22, 0.24)
		main.vfx.spawn_ring(global_position + Vector2(18 * facing, -18), 44.0, b["smear_color"], 0.24)
	main.hit_enemies_in_front(float(b["light_range"]) + 12.0, 44.0, dmg, false, 200.0, true, false, false, blade_id == "sakura")

func _on_hit_success(heavy: bool) -> void:
	var b: Dictionary = get_blade()
	if not bool(b.get("no_shake", false)):
		main.add_shake(4.0 if heavy else 2.0)
	main.hitstop_timer = maxf(main.hitstop_timer, 0.08 if heavy else 0.045)
	if blade_id == "chanshiyu":
		chanshiyu_hit_count += 1
		if chanshiyu_hit_count >= 4:
			chanshiyu_hit_count = 0
			ki = minf(max_ki, ki + 10.0)
			SfxSynth.play_chanshiyu_echo(3)
			main.spawn_calligraphy("余响 +10气", global_position + Vector2(0, -52), Color("#fff5a8"))

func _perform_draw_slash() -> void:
	var stacks: int = fengyi
	fengyi = 0
	fengyi_prog = 0.0
	sheathed = false
	attack_cd = 0.0
	main.telemetry["draw_slashes"] = int(main.telemetry.get("draw_slashes", 0)) + 1

	var b: Dictionary = get_blade()
	var base_dmg: float = 18.0 + 14.0 * float(stacks)
	if stacks >= 3:
		base_dmg *= float(b.get("full_draw_bonus", 1.0))
	if main.flags.get("keptInscription", false):
		base_dmg *= 1.10
	var dmg: int = int(round(base_dmg * get_level_mult()))
	var is_iai: bool = stacks >= 3

	SfxSynth.play_draw(stacks)
	if is_iai:
		invuln_timer = maxf(invuln_timer, 0.75)
		main.trigger_iai_freeze(blade_id)
		main.story.trigger_blade_voice("iai")
	else:
		main.hitstop_timer = maxf(main.hitstop_timer, 0.065)
		if not bool(b.get("no_shake", false)):
			main.add_shake(4.5 if stacks >= 2 else 3.0)

	if blade_id == "shanlan":
		# 野太刀 U蓄风 + J：裂风突斩
		state = "draw"
		state_timer = 0.34
		state_max = 0.34
		vel.x = float(facing) * (175.0 + float(stacks) * 35.0)
		main.vfx.spawn_pfx("pfx_shanlan_sweep", global_position + Vector2(10 * facing, -10), facing, 0.50, 1.18 if is_iai else 0.92, 1, 14)
		main.vfx.spawn_blade_slash_arc("shanlan", global_position + Vector2(12 * facing, -20), facing, 88.0 if is_iai else 68.0, PI * 1.15, 0.0, 0.34)
		main.vfx.spawn_ring(global_position + Vector2(12 * facing, -20), 76.0 if is_iai else 48.0, Color("#7ec4eb"), 0.32)
		main.vfx.spawn_sparks(global_position + Vector2(14 * facing, -20), 22 if is_iai else 10, Color("#edf9ff"))
		main.vfx.spawn_afterimage(global_position, 16 * 11 + 1, facing, Color("#7ec4eb"), 0.30)
		main.hit_enemies_in_front(float(b["draw_range"]) * 0.78, 66.0, int(round(dmg * 0.65)), true, 185.0, true, is_iai)
		var cnt: int = 3 if stacks >= 3 else (2 if stacks == 2 else 1)
		for i in range(cnt):
			main.spawn_projectile({
				"owner": "player", "kind": "galeWave",
				"x": global_position.x + float(facing) * (26.0 + float(i) * 24.0), "y": global_position.y - 22.0,
				"vx": float(facing) * (310.0 + float(i) * 24.0), "vy": 0.0, "facing": facing,
				"dmg": int(round(float(dmg) * (0.48 if cnt == 3 else 0.64))),
				"radius": 26.0, "life": 0.78, "piercing": true, "guard_break": true
			})
	elif blade_id == "chanshiyu":
		state = "draw"
		state_timer = 0.30
		state_max = 0.30
		vel.x = float(facing) * (150.0 + float(stacks) * 24.0)
		SfxSynth.play_chanshiyu_pulse()
		main.vfx.spawn_pfx("pfx_chanshiyu_flurry", global_position + Vector2(12 * facing, -12), facing, 0.48, 1.24 if is_iai else 0.96, 1, 15)
		main.vfx.spawn_blade_slash_arc("chanshiyu", global_position + Vector2(14 * facing, -18), facing, 82.0 if is_iai else 62.0, PI * 1.15, 0.0, 0.30)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_chanshiyu_rain.png", global_position + Vector2(28 * facing, -42), 0.56, 1.25 if is_iai else 0.98, facing, 0.0, Color("#eaff9c"))
		main.vfx.spawn_ring(global_position + Vector2(10 * facing, -18), 72.0 if is_iai else 46.0, Color("#b6f25c"), 0.30)
		main.vfx.spawn_sparks(global_position + Vector2(18 * facing, -20), 20 if is_iai else 10, Color("#fff5a8"))
		main.vfx.spawn_afterimage(global_position, 16 * 11 + 1, facing, Color("#b6f25c"), 0.28)
		main.hit_enemies_in_front(float(b["draw_range"]), 62.0, int(round(dmg * 0.55)), is_iai, 75.0, true, is_iai)
		var ecnt: int = 7 if stacks >= 3 else (5 if stacks == 2 else 3)
		for i in range(ecnt):
			var ex: float = clampf(global_position.x + float(facing) * (44.0 + float(i % 4) * 34.0), 30.0, float(main.current_stage["width"]) - 30.0)
			main.spawn_projectile({
				"owner": "player", "kind": "sonicSlash",
				"x": ex, "y": global_position.y - 24.0 + float((i % 3) - 1) * 14.0,
				"vx": 0.0, "vy": 0.0, "echo_idx": i,
				"dmg": maxi(9, int(round(dmg * 0.28))), "timer": 0.07 + float(i) * 0.06,
				"life": 0.25 + float(i) * 0.06, "exploded": false
			})
	elif blade_id == "moran":
		state = "draw"
		state_timer = 0.30
		state_max = 0.30
		draw_cancel_window = 0.55
		vel.x = float(facing) * 145.0
		var ox: Vector2 = global_position + Vector2(42 * facing, -24)
		var pat := [
			[Vector2(-42, -26), Vector2(148, -8)], [Vector2(-38, 10), Vector2(62, -16)],
			[Vector2(-28, -42), Vector2(26, 28)], [Vector2(-34, -22), Vector2(112, 54)],
			[Vector2(14, -40), Vector2(42, 24)], [Vector2(-22, 18), Vector2(52, -32)],
			[Vector2(-46, -8), Vector2(186, 10)], [Vector2(-14, -46), Vector2(54, 22)],
			[Vector2(32, -36), Vector2(-20, 26)], [Vector2(-18, -14), Vector2(128, -32)]
		]
		var n: int = 10 if stacks >= 3 else (6 if stacks == 2 else 3)
		for i in range(n):
			main.vfx.spawn_ink_cut(ox + Vector2(pat[i][0].x * facing, pat[i][0].y), ox + Vector2(pat[i][1].x * facing, pat[i][1].y), float(i) * 0.024, 0.98, 3.2 if is_iai else 2.5, 9.0 if is_iai else 7.0)
		var tier: int = 3 if stacks >= 3 else (2 if stacks == 2 else 1)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_moran_emblem%d.png" % tier, ox + Vector2(12 * facing, 0), 0.90, 1.25 if is_iai else 1.05, 1, 0.0, Color.WHITE, false, 1.45 if is_iai else 1.18)
		main.vfx.spawn_ring(ox, 82.0 if is_iai else 50.0, Color("#f2ece0"), 0.34)
		main.vfx.spawn_sparks(ox, 20 if is_iai else 10, Color("#f2ece0"))
		main.vfx.spawn_afterimage(global_position, 16 * 11 + 1, facing, Color("#1a1d28"), 0.32)
		main.hit_enemies_in_front(float(b["draw_range"]) + 36.0, 68.0, dmg, is_iai, 70.0, true, is_iai)
	elif blade_id == "sakura":
		var segs: int = 5 if stacks >= 3 else (3 if stacks == 2 else 1)
		sakura_queue.clear()
		var p: Vector2 = global_position
		if segs == 1:
			sakura_queue.append(p + Vector2(108 * facing, 0))
		elif segs == 3:
			sakura_queue.append(p + Vector2(78 * facing, -56))
			sakura_queue.append(p + Vector2(145 * facing, 0))
			sakura_queue.append(p + Vector2(88 * facing, -26))
		else:
			sakura_queue.append(p + Vector2(86 * facing, -62))
			sakura_queue.append(p + Vector2(162 * facing, -12))
			sakura_queue.append(p + Vector2(42 * facing, -70))
			sakura_queue.append(p + Vector2(138 * facing, -38))
			sakura_queue.append(p + Vector2(188 * facing, 0))
			main.vfx.spawn_static_vfx("res://assets/vfx/vfx_sakura_moon.png", p + Vector2(85 * facing, -76), 1.55, 1.45, 1, 0.0, Color.WHITE, true, 1.65)
			main.vfx.spawn_sakura_petals(p + Vector2(40 * facing, -30), 28)
		sakura_seg_dmg = maxi(10, int(round(float(dmg) / (2.3 if segs == 5 else (1.6 if segs == 3 else 1.0)))))
		sakura_is_iai = is_iai
		state = "sakura_dash"
		sakura_seg_t = 1.0
	elif blade_id == "cangfeng":
		# 藏锋：360° 墨朱旋斩 + 3层居合全屏黑红飓环 + 0.55s 派生燕返窗口！
		state = "draw"
		state_timer = 0.34 if is_iai else 0.28
		state_max = state_timer
		draw_cancel_window = 0.55
		vel.x = float(facing) * (215.0 if is_iai else 175.0)
		main.vfx.spawn_pfx("pfx_cangfeng_iai", global_position + Vector2(0, 0), facing, 0.52, 1.18 if is_iai else 0.86, 1, 12)
		main.vfx.spawn_blade_slash_arc("cangfeng", global_position + Vector2(0, -18), facing, 94.0 if is_iai else 68.0, TAU, 0.0, 0.42 if is_iai else 0.28)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_cangfeng_slash.png", global_position + Vector2(22 * facing, -20), 0.36, 1.42 if is_iai else 1.12, facing, 0.0, Color.WHITE, false, 1.68 if is_iai else 1.28)
		main.vfx.spawn_ring(global_position + Vector2(0, -18), 98.0 if is_iai else 58.0, Color("#e0533c") if is_iai else Color("#ebe5d5"), 0.38)
		main.vfx.spawn_ink_splash(global_position + Vector2(0, -20), facing, 34 if is_iai else 14, Color("#c23529"))
		main.vfx.spawn_afterimage(global_position, 16 * 11 + 1, facing, Color("#e0533c"), 0.36)
		main.hit_enemies_around(float(b["draw_range"]) + (36.0 if is_iai else 6.0), dmg, true, 210.0 if is_iai else 160.0, is_iai)
	elif blade_id == "dansui":
		# 断水：宽扇形海浪水刃 + 3层浮世绘巨浪墙推进！
		state = "draw"
		state_timer = 0.34 if is_iai else 0.28
		state_max = state_timer
		vel.x = float(facing) * 165.0
		main.vfx.spawn_pfx("pfx_dansui_wave", global_position + Vector2(facing * 36.0, 4), facing, 0.62, 1.14 if is_iai else 0.88, 8, 28)
		main.vfx.spawn_blade_slash_arc("dansui", global_position + Vector2(facing * 14.0, -20), facing, 90.0 if is_iai else 66.0, PI * 1.18, 0.0, 0.38)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_dansui_wave.png", global_position + Vector2(facing * 34.0, -22), 0.42, 1.38 if is_iai else 1.08, facing, 0.0, Color.WHITE, false, 1.56 if is_iai else 1.22)
		main.vfx.spawn_ring(global_position + Vector2(facing * 18.0, -18), 78.0 if is_iai else 50.0, Color("#9ec9d6"), 0.34)
		main.vfx.spawn_ink_splash(global_position + Vector2(facing * 24.0, -20), facing, 24 if is_iai else 12, Color("#9ec9d6"))
		main.vfx.spawn_afterimage(global_position, 16 * 11 + 1, facing, Color("#699bb0"), 0.32)
		if is_iai:
			main.spawn_projectile({
				"owner": "player", "kind": "waveWall",
				"x": global_position.x + facing * 28.0, "y": global_position.y - 24.0,
				"vx": float(facing) * 295.0, "vy": 0.0, "facing": facing,
				"dmg": int(round(dmg * 0.78)), "radius": 34.0, "life": 0.92, "piercing": true, "guard_break": true
			})
		main.hit_enemies_in_front(float(b["draw_range"]) + 16.0, 68.0, dmg, true, 245.0, true, is_iai)
	elif blade_id == "yoruha":
		# 夜刃：瞬步穿身残影斩（3层留 3 道紫影 + 3 发暗紫爆裂 + 紫蛾粒子 + 必暴击！）
		state = "draw"
		state_timer = 0.28
		state_max = 0.28
		invuln_timer = maxf(invuln_timer, 0.36)
		var min_x: float = 26.0
		var max_x: float = float(main.current_stage.get("width", 2000.0)) - 26.0
		if main.boss_active and main.current_stage.has("arena_min_x"):
			min_x = float(main.current_stage["arena_min_x"]) + 14.0
			max_x = float(main.current_stage["arena_max_x"]) - 14.0
		var start_x: float = global_position.x
		var blink_dist: float = 104.0 if is_iai else (74.0 if stacks == 2 else 56.0)
		var end_x: float = clampf(start_x + float(facing) * blink_dist, min_x, max_x)
		var ghosts: int = 3 if is_iai else 1
		for gi in range(ghosts):
			var u: float = float(gi) / float(maxi(1, ghosts))
			var gx: float = lerpf(start_x, end_x, u)
			main.vfx.spawn_afterimage(Vector2(gx, global_position.y), 16 * 11 + 1, facing, Color("#a67db8"), 0.42 if is_iai else 0.30)
			main.vfx.spawn_pfx("pfx_yoruha_burst", Vector2(gx + facing * 12.0, global_position.y - 4.0), facing, 0.48, 0.48 if is_iai else 0.38, 6, 30)
			main.vfx.spawn_sparks(Vector2(gx, global_position.y - 20.0), 10 if is_iai else 6, Color("#d7bde2"), "moth")
		main.vfx.spawn_blade_slash_arc("yoruha", Vector2((start_x + end_x) * 0.5, global_position.y - 20.0), facing, 76.0 if is_iai else 56.0, PI * 1.15, 0.0, 0.32)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_yoruha_burst.png", Vector2(end_x, global_position.y - 20.0), 0.36, 1.32 if is_iai else 1.0, facing)
		main.vfx.spawn_ring(Vector2(end_x, global_position.y - 20.0), 74.0 if is_iai else 46.0, Color("#d7bde2"), 0.32)
		var lo_x: float = minf(start_x, end_x) - 24.0
		var hi_x: float = maxf(start_x, end_x) + 28.0
		for en in main.enemies:
			if en.dead or en.dying: continue
			if en.global_position.x >= lo_x and en.global_position.x <= hi_x and absf(en.global_position.y - global_position.y) <= 56.0:
				en.take_damage(dmg, end_x + float(facing) * 20.0, is_iai, 130.0, true, is_iai, true, false)
				if is_iai and not en.dying and not en.dead:
					en.marked = true
					en.mark_timer = 5.0
		global_position.x = end_x
		vel.x = float(facing) * 85.0

func _step_sakura_dash(dt: float) -> void:
	if sakura_seg_t >= 1.0:
		if sakura_queue.is_empty():
			state = "idle"
			vel = Vector2(float(facing) * 40.0, -30.0)
			return
		sakura_seg_start = global_position
		var raw_t: Vector2 = sakura_queue.pop_front()
		var min_x: float = 26.0
		var max_x: float = float(main.current_stage.get("width", 2000.0)) - 26.0
		if main.boss_active and main.current_stage.has("arena_min_x"):
			min_x = float(main.current_stage["arena_min_x"]) + 14.0
			max_x = float(main.current_stage["arena_max_x"]) - 14.0
		sakura_seg_target = Vector2(clampf(raw_t.x, min_x, max_x), minf(BladeData.GROUND_Y, raw_t.y))
		facing = 1 if sakura_seg_target.x >= sakura_seg_start.x else -1
		sakura_seg_t = 0.0
		SfxSynth.play_slash("sakura", false)
		main.vfx.spawn_afterimage(global_position, 19 * 11 + 2, facing, Color("#f7b8cc"), 0.34)
		main.vfx.spawn_sakura_petals(global_position + Vector2(0, -18), 10)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_sakura_vortex.png", global_position + Vector2(0, -18), 0.30, 1.0, facing, 14.0 * facing)
	sakura_seg_t = minf(1.0, sakura_seg_t + dt / 0.09)
	global_position = sakura_seg_start.lerp(sakura_seg_target, 1.0 - pow(1.0 - sakura_seg_t, 2.0))
	if sakura_seg_t >= 1.0:
		main.vfx.spawn_blade_slash_arc("sakura", global_position + Vector2(0, -18), facing, 60.0, PI * 1.3, 0.0, 0.26)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_sakura_slash.png", global_position + Vector2(0, -18), 0.26, 1.05, facing)
		main.vfx.spawn_ring(global_position + Vector2(0, -18), 52.0, Color("#f7b8cc"), 0.28)
		main.hit_enemies_around(58.0, sakura_seg_dmg, sakura_is_iai, 85.0, sakura_is_iai, true)

func _start_heavy_slash(from_cancel: bool) -> void:
	if blade_id == "shanlan":
		if state not in ["idle", "move", "skid"] and not from_cancel:
			return
		shanlan_wind_stacks = fengyi if sheathed else 0
		sheathed = false
		fengyi = 0
		fengyi_prog = 0.0
		attack_cd = 0.0
		shanlan_charging = true
		shanlan_charge_t = 0.0
		shanlan_charge_ratio = 0.0
		shanlan_charge_tier = 0
		ki_delay = maxf(ki_delay, 0.8)
		SfxSynth.play_shanlan_gather(1 + shanlan_wind_stacks)
		if shanlan_wind_stacks > 0:
			main.spawn_calligraphy("蓄岚×%d" % shanlan_wind_stacks, global_position + Vector2(0, -52), Color("#7ec4eb"))
		return

	if sheathed:
		main.show_toast("收刀态无法重斩：按 J 拔刀斩，或 U 拔刀。", 1.4)
		return
	if state not in ["idle", "move", "skid"] and not from_cancel:
		return
	attack_cd = 0.0
	state = "heavy_windup"
	state_timer = 0.48
	state_max = 0.48
	vel.x *= 0.3
	SfxSynth.play_sheathe()

func _step_shanlan_charge(dt: float) -> void:
	var k_down: bool = Input.is_action_pressed("heavy")
	var mx: float = Input.get_axis("move_left", "move_right")
	if mx != 0.0:
		facing = 1 if mx > 0.0 else -1
	if Input.is_action_just_pressed("dodge"):
		_start_dodge(mx)
		return
	vel.x = move_toward(vel.x, 0.0, 1400.0 * dt)
	_apply_physics(dt, false)
	shanlan_charge_t += dt
	var drain: float = 24.0 * dt
	if k_down and ki >= 1.0 and shanlan_charge_ratio < 1.0:
		var spent: float = minf(ki, drain)
		ki = maxf(0.0, ki - spent)
		ki_delay = BladeData.KI_REGEN_DELAY
		shanlan_charge_ratio = minf(1.0, shanlan_charge_ratio + spent / 38.0)
		var nt: int = 3 if shanlan_charge_ratio >= 0.95 else (2 if shanlan_charge_ratio >= 0.50 else (1 if shanlan_charge_ratio >= 0.20 else 0))
		if nt > shanlan_charge_tier:
			shanlan_charge_tier = nt
			SfxSynth.play_shanlan_gather(nt)
	elif shanlan_charge_t >= 0.16:
		_release_shanlan_heavy()

func _release_shanlan_heavy() -> void:
	var power: float = clampf(shanlan_charge_ratio, 0.0, 1.0)
	var ws: int = shanlan_wind_stacks
	var mult: float = get_level_mult()
	shanlan_charging = false
	shanlan_charge_t = 0.0
	shanlan_charge_ratio = 0.0
	shanlan_wind_stacks = 0
	state = "heavy"
	state_timer = 0.42
	state_max = 0.42
	vel.x = float(facing) * (140.0 + power * 125.0)

	var is_slam: bool = ws >= 2 or power >= 0.78
	var dmg: int = int(round((26.0 + power * 52.0 + float(ws) * 16.0) * mult))
	var reach: float = 76.0 + power * 60.0 + float(ws) * 14.0
	SfxSynth.play_shanlan_cleave(minf(1.0, power + float(ws) * 0.25))
	main.add_shake(8.0 if is_slam else 4.5)
	main.vfx.spawn_pfx("pfx_shanlan_cleave", global_position + Vector2(facing * (14.0 + power * 12.0), -14), facing, 0.76, 0.92 + power * 0.45 + float(ws) * 0.12, 3, 21)
	main.vfx.spawn_blade_slash_arc("shanlan", global_position + Vector2(facing * 18.0, -20), facing, 72.0 + power * 36.0, PI * 1.15, 0.0, 0.36)
	main.vfx.spawn_ring(global_position + Vector2(facing * 24.0, -16), 72.0 + power * 38.0, Color("#7ec4eb"), 0.36)
	main.vfx.spawn_sparks(global_position + Vector2(facing * 24.0, -18), 16 + ws * 6, Color("#edf9ff"))

	if ws > 0:
		main.spawn_calligraphy("山岚崩岳" if is_slam else "风坠斩", global_position + Vector2(0, -58), Color("#edf9ff"))
		var pillars: int = clampi(ws, 1, 3)
		for i in range(pillars):
			var px: float = clampf(global_position.x + float(facing) * (68.0 + float(i) * 58.0), 32.0, float(main.current_stage["width"]) - 32.0)
			main.spawn_projectile({
				"owner": "player", "kind": "galePillar", "x": px, "y": BladeData.GROUND_Y,
				"vx": 0.0, "vy": 0.0, "radius": 30.0, "dmg": int(round((20.0 + power * 24.0) * mult)),
				"timer": 0.10 + float(i) * 0.10, "max_timer": 0.10 + float(i) * 0.10,
				"life": 0.46 + float(i) * 0.10, "exploded": false
			})
	elif power >= 0.45:
		main.spawn_calligraphy("满气裂岚" if power >= 0.85 else "蓄风重斩", global_position + Vector2(0, -54), Color("#7ec4eb"))
		main.spawn_projectile({
			"owner": "player", "kind": "galeWave",
			"x": global_position.x + float(facing) * 32.0, "y": global_position.y - 22.0,
			"vx": float(facing) * (290.0 + power * 90.0), "vy": 0.0, "facing": facing,
			"dmg": int(round((16.0 + power * 24.0) * mult)), "radius": 28.0, "life": 0.75, "piercing": true, "guard_break": true
		})

	main.hit_enemies_in_front(reach, 64.0, dmg, true, 180.0 + power * 140.0, true)

func _finish_heavy_slash() -> void:
	var b: Dictionary = get_blade()
	state = "heavy"
	state_timer = 0.24
	state_max = 0.24
	vel.x = float(facing) * 140.0
	SfxSynth.play_slash(blade_id, true)
	if not bool(b.get("no_shake", false)):
		main.add_shake(4.0)
	main.vfx.spawn_blade_slash_arc(blade_id, global_position + Vector2(14 * facing, -20), facing, float(b["heavy_range"]) + 10.0, PI * 1.05, 0.0, 0.28)
	main.vfx.spawn_static_vfx(String(b["vfx"]), global_position + Vector2(28 * facing, -20), 0.30, 1.18, facing)
	main.vfx.spawn_ring(global_position + Vector2(24 * facing, -18), 48.0, b["smear_color"], 0.26)
	if blade_id == "dansui":
		main.vfx.spawn_pfx("pfx_dansui_wave", global_position + Vector2(facing * 32.0, 4), facing, 0.48, 0.72, 10, 26)
	elif blade_id == "sakura":
		main.vfx.spawn_sakura_petals(global_position + Vector2(22 * facing, -20), 12)
	var dmg: int = int(round(24.0 * get_level_mult()))
	var hits: int = main.hit_enemies_in_front(float(b["heavy_range"]), 48.0, dmg, true, 220.0 if blade_id == "dansui" else 145.0, true, false, false, blade_id == "sakura")
	if blade_id == "dansui" and hits > 0:
		heavy_streak += 1
		if heavy_streak >= 3:
			heavy_streak = 0
			main.spawn_projectile({
				"owner": "player", "kind": "waterWave",
				"x": global_position.x + facing * 24.0, "y": global_position.y - 22.0,
				"vx": float(facing) * 270.0, "vy": 0.0, "facing": facing,
				"dmg": int(round(28.0 * get_level_mult())), "radius": 24.0, "life": 0.75, "piercing": true, "guard_break": true
			})

func _perform_blade_art(from_cancel: bool) -> bool:
	var b: Dictionary = get_blade()
	if sheathed and blade_id != "shanlan":
		main.show_toast("收刀态不可直接放刀技：按 U 拔刀或 J 拔刀斩。", 1.4)
		return false
	if state not in ["idle", "move", "skid"] and not from_cancel:
		return false
	var cd_rem: float = float(art_cd.get(blade_id, 0.0))
	if cd_rem > 0.0:
		main.show_toast("%s 冷却中（%.1fs）" % [String(b["art_name"]), cd_rem], 1.0)
		return false
	var cost: float = float(b["art_cost"])
	if ki < cost:
		main.show_toast("气力不足（需 %d 气）" % int(cost), 1.1)
		return false

	ki -= cost
	ki_delay = BladeData.KI_REGEN_DELAY
	art_cd[blade_id] = float(b["art_cd"])
	attack_cd = 0.0 # 刀技取消攻击间隔与后摇！
	var mult: float = get_level_mult()

	if blade_id == "cangfeng":
		state = "art"
		state_timer = 0.30
		state_max = 0.30
		vel.x = float(facing) * 165.0
		SfxSynth.play_slash("cangfeng", true)
		main.spawn_calligraphy("燕返", global_position + Vector2(0, -54), Color("#ebe5d5"))
		main.vfx.spawn_pfx("pfx_cangfeng_cross", global_position + Vector2(10 * facing, -6), facing, 0.42, 0.96, 1, 12)
		main.vfx.spawn_blade_slash_arc("cangfeng", global_position + Vector2(18 * facing, -20), facing, 68.0, PI * 0.95, -0.35, 0.26)
		main.vfx.spawn_blade_slash_arc("cangfeng", global_position + Vector2(18 * facing, -20), facing, 68.0, PI * 0.95, 0.35, 0.28)
		main.vfx.spawn_afterimage(global_position, 14 * 11 + 2, facing, Color("#e0533c"), 0.28)
		main.vfx.spawn_ink_splash(global_position + Vector2(24 * facing, -20), facing, 14, Color("#c23529"))
		main.hit_enemies_in_front(76.0, 56.0, int(round(36.0 * mult)), false, 180.0, true)
	elif blade_id == "dansui":
		state = "counter"
		state_timer = 0.60
		state_max = 0.60
		vel.x = 0.0
		counter_active = true
		counter_triggered = false
		SfxSynth.play_sheathe()
		main.vfx.spawn_ring(global_position + Vector2(0, -18), 36.0, Color("#9ec9d6"), 0.28)
		main.spawn_calligraphy("逆浪架式", global_position + Vector2(0, -54), Color("#9ec9d6"))
	elif blade_id == "yoruha":
		state = "art"
		state_timer = 0.28
		state_max = 0.28
		invuln_timer = maxf(invuln_timer, 0.32)
		SfxSynth.play_slash("yoruha", true)
		main.spawn_calligraphy("无月", global_position + Vector2(0, -54), Color("#d7bde2"))
		var min_x: float = 26.0
		var max_x: float = float(main.current_stage["width"]) - 26.0
		if main.boss_active and main.current_stage.has("arena_min_x"):
			min_x = float(main.current_stage["arena_min_x"]) + 14.0
			max_x = float(main.current_stage["arena_max_x"]) - 14.0
		var start_x: float = global_position.x
		var end_x: float = clampf(start_x + float(facing) * 124.0, min_x, max_x)
		for gi in range(3):
			var gx: float = lerpf(start_x, end_x, float(gi) / 3.0)
			main.vfx.spawn_afterimage(Vector2(gx, global_position.y), 19 * 11 + 2, facing, Color("#a67db8"), 0.34)
			main.vfx.spawn_sparks(Vector2(gx, global_position.y - 20.0), 8, Color("#d7bde2"), "moth")
		main.vfx.spawn_pfx("pfx_yoruha_burst", Vector2(end_x, global_position.y - 4.0), facing, 0.44, 0.46, 6, 28)
		for en in main.enemies:
			if en.dead or en.dying: continue
			if en.global_position.x >= minf(start_x, end_x) - 18.0 and en.global_position.x <= maxf(start_x, end_x) + 18.0 and absf(en.global_position.y - global_position.y) <= 46.0:
				var was_marked: bool = en.marked
				en.take_damage(int(round(24.0 * mult)), start_x, false, 80.0, true)
				if was_marked:
					art_cd["yoruha"] = 0.0
					main.show_toast("无月击破夜标！冷却立即刷新！", 1.5)
		global_position.x = end_x
	elif blade_id == "chanshiyu":
		state = "art"
		state_timer = 0.24
		state_max = 0.24
		SfxSynth.play_chanshiyu_pulse()
		main.spawn_calligraphy("骤雨", global_position + Vector2(0, -54), Color("#fff5a8"))
		main.vfx.spawn_pfx("pfx_chanshiyu_pulse", global_position + Vector2(0, -6), 1, 0.62, 1.05, 0, 14)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_chanshiyu_rain.png", global_position + Vector2(24 * facing, -44), 0.56, 1.15, facing, 0.0, Color("#eaff9c"))
		main.spawn_projectile({
			"owner": "player", "kind": "sonicPulse",
			"x": global_position.x, "y": global_position.y - 20.0,
			"vx": 0.0, "vy": 0.0, "cur_r": 24.0, "max_r": 240.0,
			"dmg": int(round(18.0 * mult)), "life": 0.42, "max_life": 0.42
		})
	elif blade_id == "shanlan":
		var ws: int = maxi(1, fengyi) if sheathed else fengyi
		var from_wind: bool = sheathed or ws > 0
		sheathed = false
		fengyi = 0
		fengyi_prog = 0.0
		state = "art"
		state_timer = 0.30
		state_max = 0.30
		if from_wind:
			SfxSynth.play_shanlan_vortex()
			main.spawn_calligraphy("大岚聚众" if ws >= 3 else "岚涡聚怪", global_position + Vector2(0, -56), Color("#edf9ff"))
			main.vfx.spawn_ring(global_position + Vector2(facing * 36.0, -18), 64.0, Color("#7ec4eb"), 0.34)
			var dur: float = 2.0 + float(ws) * 0.55
			main.spawn_projectile({
				"owner": "player", "kind": "windVortex",
				"x": global_position.x + float(facing) * 44.0, "y": BladeData.GROUND_Y,
				"vx": float(facing) * 210.0, "vy": 0.0, "move_time": 0.22,
				"radius": 34.0 + float(ws) * 6.0, "pull_radius": 160.0 + float(ws) * 35.0,
				"dmg": int(round((8.0 + float(ws) * 3.0) * mult)),
				"tick_timer": 0.08, "life": dur, "max_life": dur
			})
		else:
			vel = Vector2(float(facing) * 150.0, -205.0)
			on_ground = false
			SfxSynth.play_shanlan_cleave(0.65)
			main.spawn_calligraphy("断崖风", global_position + Vector2(0, -56), Color("#7ec4eb"))
			main.vfx.spawn_pfx("pfx_shanlan_cleave", global_position + Vector2(14 * facing, -14), facing, 0.60, 1.02, 3, 18)
			main.vfx.spawn_blade_slash_arc("shanlan", global_position + Vector2(16 * facing, -22), facing, 80.0, PI * 1.1, 0.0, 0.32)
			main.hit_enemies_in_front(94.0, 64.0, int(round(30.0 * mult)), true, 220.0, true)
	elif blade_id == "moran":
		state = "art"
		state_timer = 0.24
		state_max = 0.24
		SfxSynth.play_slash("moran", false)
		main.spawn_calligraphy("游墨丝带", global_position + Vector2(0, -52), Color("#f2ece0"))
		for i in range(-1, 2):
			main.spawn_projectile({
				"owner": "player", "kind": "inkRibbon", "phase": float(i) * 1.8,
				"x": global_position.x + float(facing) * 18.0, "y": global_position.y - 18.0 + float(i) * 11.0,
				"vx": float(facing) * 270.0, "vy": float(i) * 12.0,
				"dmg": int(round(14.0 * mult)), "radius": 16.0, "life": 0.62, "piercing": true
			})
	elif blade_id == "sakura":
		state = "art"
		state_timer = 0.25
		state_max = 0.25
		invuln_timer = maxf(invuln_timer, 0.25)
		SfxSynth.play_slash("sakura", true)
		main.spawn_calligraphy("花吹雪", global_position + Vector2(0, -52), Color("#ffd7e6"))
		var min_x: float = 26.0
		var max_x: float = float(main.current_stage["width"]) - 26.0
		if main.boss_active and main.current_stage.has("arena_min_x"):
			min_x = float(main.current_stage["arena_min_x"]) + 14.0
			max_x = float(main.current_stage["arena_max_x"]) - 14.0
		var start_x: float = global_position.x
		var end_x: float = clampf(start_x + float(facing) * 116.0, min_x, max_x)
		for gi in range(3):
			main.vfx.spawn_afterimage(Vector2(lerpf(start_x, end_x, float(gi) / 3.0), global_position.y), 19 * 11 + 2, facing, Color("#f7b8cc"), 0.34)
		main.vfx.spawn_sakura_petals(Vector2((start_x + end_x) * 0.5, global_position.y - 20.0), 18)
		main.vfx.spawn_static_vfx("res://assets/vfx/vfx_sakura_vortex.png", (global_position + Vector2(end_x, global_position.y)) * 0.5 + Vector2(0, -18), 0.38, 1.15, facing, 12.0 * facing)
		main.hit_enemies_in_front(120.0, 50.0, int(round(28.0 * mult)), false, 90.0, true, false, false, true)
		global_position.x = end_x
	return true

func trigger_reverse_wave(attacker) -> void:
	counter_active = false
	counter_triggered = true
	state = "attack"
	state_timer = 0.22
	state_max = 0.22
	invuln_timer = maxf(invuln_timer, 0.45)
	if attacker != null:
		facing = 1 if attacker.global_position.x >= global_position.x else -1
	SfxSynth.play_draw(3)
	main.add_shake(7.0)
	main.vfx.spawn_pfx("pfx_parry_clang", global_position + Vector2(facing * 12.0, -14), facing, 0.42, 0.90, 0, 14)
	main.vfx.spawn_pfx("pfx_dansui_wave", global_position + Vector2(facing * 32.0, 4), facing, 0.56, 0.95, 8, 28)
	main.vfx.spawn_ring(global_position + Vector2(0, -20), 68.0, Color("#9ec9d6"), 0.34)
	main.spawn_calligraphy("逆浪反击！", global_position + Vector2(0, -58), Color("#9ec9d6"))
	main.spawn_projectile({
		"owner": "player", "kind": "waveWall",
		"x": global_position.x + facing * 22.0, "y": global_position.y - 22.0,
		"vx": float(facing) * 320.0, "vy": 0.0, "facing": facing,
		"dmg": int(round(50.0 * get_level_mult())), "radius": 32.0, "life": 0.90, "piercing": true, "guard_break": true
	})

func _sync_sprite() -> void:
	var clip := "idle"
	if state == "dying" or state == "dead": clip = "death"
	elif state == "hurt": clip = "hurt"
	elif state == "attack": clip = "atk%d" % clampi(attack_stage, 1, 4)
	elif state == "uppercut": clip = "uppercut"
	elif state == "draw": clip = "draw_slash"
	elif state == "heavy_windup" or shanlan_charging: clip = "heavy_windup"
	elif state == "heavy": clip = "heavy_slash"
	elif state == "art": clip = "atk4"
	elif state in ["dodge", "sakura_dash"]: clip = "roll"
	elif state == "counter": clip = "sheathed_idle"
	elif not on_ground:
		clip = "jump" if vel.y < -65.0 else ("fall" if vel.y > 65.0 else "apex")
	elif state == "skid": clip = "skid"
	elif absf(vel.x) > 16.0: clip = "walk" if sheathed else "run"
	elif sheathed: clip = "sheathed_idle"

	var info: Array = CLIP_ROWS[clip]
	var row: int = int(info[0])
	var cnt: int = int(info[1])
	var fps: float = float(info[2])
	var loop: bool = bool(info[3])
	var col := 0
	if shanlan_charging:
		col = mini(cnt - 1, int(shanlan_charge_ratio * float(cnt)))
	elif loop:
		col = int(anim_time * fps) % cnt
	else:
		var prog: float = clampf(1.0 - state_timer / maxf(0.01, state_max), 0.0, 0.999)
		col = mini(cnt - 1, int(prog * float(cnt)))
	sprite.frame = row * 11 + col
	sprite.flip_h = facing < 0
	sprite.modulate = Color(1.0, 0.65, 0.65, 1.0) if state == "hurt" else (Color(1.0, 1.0, 1.0, 0.72) if (invuln_timer > 0.0 and int(anim_time * 24.0) % 2 == 0) else Color.WHITE)

	var b: Dictionary = get_blade()
	smear_sprite.frame = sprite.frame
	smear_sprite.flip_h = sprite.flip_h
	smear_sprite.visible = state not in ["dying", "dead", "hurt"] and not (blade_id == "moran" and state == "uppercut")
	smear_sprite.modulate = b["smear_color"]

func _sync_aura() -> void:
	var is_sl_wind: bool = (blade_id == "shanlan") and (sheathed or shanlan_charging) and state not in ["dying", "dead"]
	wind_aura_sprite.visible = is_sl_wind
	if is_sl_wind:
		var tier: float = (0.5 + shanlan_charge_ratio * 2.5) if shanlan_charging else float(fengyi)
		wind_aura_sprite.frame = int(anim_time * (12.0 + tier * 3.5)) % 24
		wind_aura_sprite.position = Vector2(0, 2)
		var sc: float = (0.80 + shanlan_charge_ratio * 0.42) if shanlan_charging else (0.76 + float(fengyi) * 0.12)
		wind_aura_sprite.scale = Vector2(float(facing) * sc, sc)
		wind_aura_sprite.modulate = Color(1, 1, 1, 0.95 if (fengyi >= 3 or shanlan_charging) else 0.88)

	glint_sprite.visible = sheathed and not is_sl_wind and state not in ["dying", "dead"]
	if glint_sprite.visible:
		var b: Dictionary = get_blade()
		glint_sprite.position = Vector2(float(facing) * 2.0, -13.0)
		var pulse: float = 0.55 + 0.45 * sin(anim_time * (11.0 if fengyi >= 3 else 6.5))
		var sc: float = (0.72 + pulse * 0.24) if fengyi >= 3 else (0.48 + float(fengyi) * 0.1 + pulse * 0.12)
		glint_sprite.scale = Vector2(sc, sc)
		var col: Color = Color("#f2ece0") if blade_id == "moran" else b["smear_color"]
		glint_sprite.modulate = Color(col.r, col.g, col.b, 0.92 if fengyi >= 3 else (0.45 + pulse * 0.35))
