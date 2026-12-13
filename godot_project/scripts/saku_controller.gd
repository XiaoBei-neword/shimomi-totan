extends CharacterBody2D
## 《霜见刀谭》Godot 4 主角“朔”控制器
## 实装：动量急刹 / 4 段 18 帧连斩 + 平 A 冷却 / W+J 上斩伪二段跳 /
##       蝉时雨（Nano Banana 翠竹音环残响与竹雨特效）/
##       山岚（野太刀无鞘蓄风 U→J/I/K 三向派招 + 长按 K 耗气蓄力重斩）/
##       墨染（零屏震直墨痕）/ 樱花斩（1/3/5 段连续飞旋位移）

signal blade_voice_requested(blade_id: String, text: String)
signal hud_changed(state: Dictionary)

const GRAVITY := 950.0
const JUMP_VEL := -328.0
const UPPERCUT_VY := -348.0
const BASE_SPEED := 156.0
const GROUND_ACCEL := 1580.0
const SKID_DECEL := 2450.0
const FENGYI_INTERVAL := 1.2

# saku_sheet.png (1056x1408 -> 11 cols x 22 rows, 96x64 cell)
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
	"heavy_slash": [17, 6, 18.0, false],
	"roll": [19, 6, 26.0, false],
	"hurt": [20, 3, 14.0, false],
	"death": [21, 5, 8.0, false],
}

var sprite: Sprite2D
var smear_sprite: Sprite2D
var glint_sprite: Sprite2D
var wind_aura_sprite: Sprite2D
var fx_layer: Node2D
var facing := 1
var blade_id := "cangfeng"
var _q_was_down := false
var _i_was_down := false
var _k_was_down := false
var sheathed := false
var fengyi := 0
var fengyi_prog := 0.0
var ki := 100.0
var max_ki := 100.0
var shanlan_charging := false
var shanlan_charge_t := 0.0
var shanlan_charge_ratio := 0.0
var state := "idle"
var state_timer := 0.0
var state_max := 0.2
var combo_step := 0
var attack_stage := 1
var attack_cd := 0.0
var uppercut_ready := true
var anim_time := 0.0
var sakura_queue: Array[Vector2] = []
var sakura_seg_start := Vector2.ZERO
var sakura_seg_target := Vector2.ZERO
var sakura_seg_t := 0.0
var sakura_seg_dur := 0.085
var ink_cuts: Array[Dictionary] = []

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

func _physics_process(delta: float) -> void:
	anim_time += delta
	if attack_cd > 0.0:
		attack_cd = maxf(0.0, attack_cd - delta)
	if not shanlan_charging:
		ki = minf(max_ki, ki + 16.0 * delta)

	_handle_blade_switch()
	_update_sheathe_charge(delta)
	_update_ink_cuts(delta)

	if shanlan_charging:
		_step_shanlan_charge(delta)
	elif state == "sakura_dash":
		_step_sakura_dash(delta)
	elif state in ["attack", "uppercut", "draw", "heavy", "dodge"]:
		state_timer -= delta
		var prog := clampf(1.0 - state_timer / maxf(0.01, state_max), 0.0, 1.0)
		if state == "uppercut":
			velocity.y += GRAVITY * delta
		elif state != "dodge":
			velocity.x = move_toward(velocity.x, 0.0, 900.0 * delta)
			velocity.y += GRAVITY * delta
		move_and_slide()
		if is_on_floor():
			uppercut_ready = true
		# 后摇取消：连按 J 绝不打断攻击，但起跳/刀技/闪避/收刀/重斩可取消后摇并清空强制攻击间隔！
		if state != "dodge" and prog >= 0.44:
			if Input.is_action_just_pressed("dodge"):
				attack_cd = 0.0
				state = "dodge"
				state_timer = 0.22
				state_max = 0.22
				velocity = Vector2(facing * 320.0, 0.0)
				_sync_sprite_frame()
				_sync_sheathe_glint()
				_emit_hud()
				return
			if is_on_floor() and Input.is_action_just_pressed("jump"):
				attack_cd = 0.0
				state = "idle"
				velocity.y = JUMP_VEL
				_sync_sprite_frame()
				_sync_sheathe_glint()
				_emit_hud()
				return
			var i_now := Input.is_physical_key_pressed(KEY_I)
			if i_now and not _i_was_down:
				_i_was_down = i_now
				attack_cd = 0.0
				_perform_skill()
				_sync_sprite_frame()
				_sync_sheathe_glint()
				_emit_hud()
				return
			_i_was_down = i_now
		if state_timer <= 0.0:
			state = "idle"
	else:
		_step_free_motion(delta)

	_sync_sprite_frame()
	_sync_sheathe_glint()
	_emit_hud()

func _handle_blade_switch() -> void:
	var keys := {
		KEY_1: "cangfeng", KEY_2: "dansui", KEY_3: "yoruha",
		KEY_4: "chanshiyu", KEY_5: "shanlan", KEY_6: "moran", KEY_7: "sakura"
	}
	for k in keys:
		if Input.is_physical_key_pressed(k) and blade_id != keys[k]:
			blade_id = keys[k]
			combo_step = 0
			shanlan_charging = false
			shanlan_charge_ratio = 0.0
			emit_signal("blade_voice_requested", blade_id, BladeData.BLADES[blade_id].get("voice_sheathe", ""))
			return
	var q_down := Input.is_physical_key_pressed(KEY_Q)
	if q_down and not _q_was_down:
		var idx := BladeData.BLADE_ORDER.find(blade_id)
		blade_id = BladeData.BLADE_ORDER[(idx + 1) % BladeData.BLADE_ORDER.size()]
		combo_step = 0
		shanlan_charging = false
		shanlan_charge_ratio = 0.0
		emit_signal("blade_voice_requested", blade_id, BladeData.BLADES[blade_id].get("voice_sheathe", ""))
	_q_was_down = q_down

func _update_sheathe_charge(delta: float) -> void:
	if not sheathed or fengyi >= 3:
		return
	var b: Dictionary = BladeData.BLADES[blade_id]
	var interval := FENGYI_INTERVAL / float(b.get("fengyi_mult", 1.0))
	fengyi_prog += delta
	if fengyi_prog >= interval:
		fengyi_prog -= interval
		fengyi += 1

func _step_shanlan_charge(delta: float) -> void:
	var k_down := Input.is_physical_key_pressed(KEY_K)
	var drain := 24.0 * delta
	if k_down and ki > 1.0 and shanlan_charge_t < 1.35:
		ki = maxf(0.0, ki - drain)
		shanlan_charge_t += delta
		shanlan_charge_ratio = clampf(shanlan_charge_t / 1.35, 0.0, 1.0)
		velocity.x = move_toward(velocity.x, 0.0, 1400.0 * delta)
		velocity.y += GRAVITY * delta
		move_and_slide()
		state = "sheathed_idle"
	else:
		_release_shanlan_heavy()

func _release_shanlan_heavy() -> void:
	var ratio := shanlan_charge_ratio
	var wind_stacks := fengyi if sheathed else 0
	if wind_stacks > 0:
		fengyi = 0
		fengyi_prog = 0.0
		sheathed = false
	shanlan_charging = false
	shanlan_charge_t = 0.0
	shanlan_charge_ratio = 0.0
	state = "heavy"
	state_timer = 0.36
	state_max = 0.36
	velocity.x = facing * (135.0 + ratio * 110.0)
	var sc := 0.95 + ratio * 0.55 + wind_stacks * 0.14
	_spawn_pixel_vfx("res://assets/vfx/vfx_shanlan_cleave.png", global_position + Vector2(36 * facing, -22), 0.38, sc)
	if ratio >= 0.45 or wind_stacks >= 1:
		_spawn_pixel_vfx("res://assets/vfx/vfx_shanlan_wave.png", global_position + Vector2(72 * facing, -20), 0.42, 0.95 + ratio * 0.3)
	if wind_stacks > 0:
		emit_signal("blade_voice_requested", "shanlan", "山岚崩岳！聚风 %d 层 · 蓄风 %d%%！" % [wind_stacks, int(ratio * 100.0)])

func _step_free_motion(delta: float) -> void:
	var b: Dictionary = BladeData.BLADES[blade_id]
	var move_x := Input.get_axis("move_left", "move_right")
	var max_spd := BASE_SPEED * float(b.get("speed_mult", 1.0)) * (1.10 if sheathed else 1.0)

	if Input.is_action_just_pressed("sheathe"):
		sheathed = not sheathed
		if sheathed:
			emit_signal("blade_voice_requested", blade_id, b.get("voice_sheathe", ""))
		return

	# 山岚 / 蝉时雨 I 键刀技（山岚 U蓄风+I = 岚涡聚怪！）
	var i_down := Input.is_physical_key_pressed(KEY_I)
	var i_pressed := i_down and not _i_was_down
	_i_was_down = i_down
	if i_pressed:
		_perform_skill()
		return

	# K 键重斩：山岚支持长按 K 耗气蓄力重斩（且可衔接 U 聚岚蓄风）
	var k_down := Input.is_physical_key_pressed(KEY_K)
	var k_pressed := k_down and not _k_was_down
	_k_was_down = k_down
	if k_pressed:
		if blade_id == "shanlan":
			shanlan_charging = true
			shanlan_charge_t = 0.0
			shanlan_charge_ratio = 0.0
			return
		elif not sheathed:
			state = "heavy"
			state_timer = 0.34
			state_max = 0.34
			velocity.x = facing * 130.0
			_spawn_pixel_vfx(b.get("vfx", "res://assets/vfx/vfx_cangfeng_slash.png"), global_position + Vector2(28 * facing, -20), 0.30, 1.15)
			return

	if Input.is_action_just_pressed("dodge"):
		state = "dodge"
		state_timer = 0.22
		state_max = 0.22
		if move_x != 0:
			facing = 1 if move_x > 0 else -1
		velocity = Vector2(facing * 320.0, 0.0)
		return

	if Input.is_action_just_pressed("attack"):
		if sheathed:
			_perform_draw_slash()
			return
		if Input.is_action_pressed("move_up") and uppercut_ready:
			_perform_uppercut()
			return
		if attack_cd <= 0.0:
			_perform_light_attack()
			return

	if is_on_floor():
		uppercut_ready = true
		if move_x != 0:
			var reversing := velocity.x * move_x < -85.0
			var acc := SKID_DECEL if reversing else GROUND_ACCEL
			velocity.x = move_toward(velocity.x, move_x * max_spd, acc * delta)
			facing = 1 if move_x > 0 else -1
			state = "skid" if reversing else "run"
		else:
			velocity.x = move_toward(velocity.x, 0.0, 1380.0 * delta)
			state = "idle"
		if Input.is_action_just_pressed("jump"):
			attack_cd = 0.0
			velocity.y = JUMP_VEL
	else:
		var apex_mult := 0.68 if absf(velocity.y) < 58.0 else 1.0
		velocity.y = minf(430.0, velocity.y + GRAVITY * apex_mult * delta)
		if move_x != 0:
			velocity.x = move_toward(velocity.x, move_x * max_spd, 1150.0 * delta)
			facing = 1 if move_x > 0 else -1

	move_and_slide()

func _perform_skill() -> void:
	if ki < 20.0:
		return
	ki = maxf(0.0, ki - 25.0)
	if blade_id == "shanlan":
		var wind_stacks := fengyi if sheathed else 0
		if sheathed:
			sheathed = false
			fengyi = 0
			fengyi_prog = 0.0
		state = "draw"
		state_timer = 0.32
		state_max = 0.32
		var sc := 0.72 + wind_stacks * 0.12
		_spawn_sheet_vfx("res://assets/vfx/pfx_shanlan_tornado.png", 5, 4, 0, 19, global_position + Vector2(68 * facing, -62), 1.35, sc)
		if wind_stacks > 0:
			emit_signal("blade_voice_requested", "shanlan", "岚涡聚怪！风卷八方（消耗 %d 层岚风）" % wind_stacks)
		else:
			emit_signal("blade_voice_requested", "shanlan", "风卷岚涡！U 键蓄风后施展可强力聚怪。")
	elif blade_id == "chanshiyu":
		state = "attack"
		state_timer = 0.24
		state_max = 0.24
		_spawn_sheet_vfx("res://assets/vfx/pfx_chanshiyu_pulse.png", 3, 5, 0, 14, global_position + Vector2(10 * facing, -24), 0.60, 1.0)
		_spawn_pixel_vfx("res://assets/vfx/vfx_chanshiyu_rain.png", global_position + Vector2(36 * facing, -36), 0.55, 1.05, 0.0, Color("#eaff9c"))
	else:
		state = "attack"
		state_timer = 0.28
		state_max = 0.28
		var b: Dictionary = BladeData.BLADES[blade_id]
		_spawn_pixel_vfx(b.get("vfx", "res://assets/vfx/vfx_cangfeng_slash.png"), global_position + Vector2(28 * facing, -20), 0.30, 1.1)

func _perform_light_attack() -> void:
	var b: Dictionary = BladeData.BLADES[blade_id]
	var step := combo_step % 4
	attack_stage = step + 1
	combo_step = (combo_step + 1) % 4
	var durs := [0.20, 0.15, 0.17, 0.40]
	var spd := float(b.get("light_speed", 1.0))
	var dur: float = durs[step] / maxf(0.4, spd)
	var step_cd := float(b.get("combo_end_cd", 0.42)) if step == 3 else float(b.get("light_step_cd", 0.08))
	state = "attack"
	state_timer = dur
	state_max = dur
	attack_cd = dur + step_cd
	velocity.x = facing * [92.0, 108.0, 134.0, 210.0][step] * (0.75 if blade_id == "shanlan" else 1.0)

	if blade_id == "moran":
		_add_ink_cut(global_position + Vector2(-12 * facing, -20), global_position + Vector2(44 * facing, -12), 0.0, 0.85)
		_spawn_pixel_vfx("res://assets/vfx/vfx_moran_ribbon.png", global_position + Vector2(22 * facing, -18), 0.24, 0.9)
	elif blade_id == "sakura":
		_spawn_pixel_vfx("res://assets/vfx/vfx_sakura_slash.png", global_position + Vector2(22 * facing, -18), 0.24, 0.9)
		if step >= 2:
			_spawn_pixel_vfx("res://assets/vfx/vfx_sakura_vortex.png", global_position + Vector2(24 * facing, -18), 0.30, 0.85, 11.0 * facing)
	elif blade_id == "chanshiyu":
		if step == 3:
			_spawn_sheet_vfx("res://assets/vfx/pfx_chanshiyu_flurry.png", 4, 4, 1, 14, global_position + Vector2(8 * facing, -20), 0.38, 0.92)
		else:
			_spawn_pixel_vfx("res://assets/vfx/vfx_chanshiyu_slash.png", global_position + Vector2(24 * facing, -18), 0.20, 0.90, 0.0, Color("#dff98a"))
	elif blade_id == "shanlan":
		if step == 3:
			_spawn_sheet_vfx("res://assets/vfx/pfx_shanlan_cleave.png", 4, 6, 3, 16, global_position + Vector2(16 * facing, -26), 0.56, 0.88)
		elif step == 1:
			_spawn_sheet_vfx("res://assets/vfx/pfx_shanlan_sweep.png", 3, 7, 1, 11, global_position + Vector2(10 * facing, -18), 0.36, 0.82)
		else:
			_spawn_sheet_vfx("res://assets/vfx/pfx_shanlan_slash.png", 4, 4, 1, 11, global_position + Vector2(14 * facing, -22), 0.34, 0.95)
	else:
		_spawn_pixel_vfx(b.get("vfx", "res://assets/vfx/vfx_cangfeng_slash.png"), global_position + Vector2(22 * facing, -18), 0.22, 0.85)

func _perform_uppercut() -> void:
	uppercut_ready = false
	state = "uppercut"
	state_timer = 0.28
	state_max = 0.28
	velocity = Vector2(facing * 118.0, UPPERCUT_VY)
	if blade_id == "moran":
		_add_ink_cut(global_position + Vector2(4 * facing, 4), global_position + Vector2(26 * facing, -96), 0.0, 0.82)
	elif blade_id == "sakura":
		_spawn_pixel_vfx("res://assets/vfx/vfx_sakura_vortex.png", global_position + Vector2(8 * facing, -24), 0.34, 1.0, 12.0 * facing)
	elif blade_id == "chanshiyu":
		_spawn_pixel_vfx("res://assets/vfx/vfx_chanshiyu_echo.png", global_position + Vector2(10 * facing, -32), 0.32, 0.95)
	elif blade_id == "shanlan":
		_spawn_pixel_vfx("res://assets/vfx/vfx_shanlan_wave.png", global_position + Vector2(16 * facing, -30), 0.30, 0.95)

func _perform_draw_slash() -> void:
	var stacks := fengyi
	fengyi = 0
	fengyi_prog = 0.0
	sheathed = false

	if blade_id == "shanlan":
		# 野太刀 U蓄风 + J：裂风突斩（连续 1/2/3 道疾风斩波）
		state = "draw"
		state_timer = 0.34
		state_max = 0.34
		velocity.x = facing * (170.0 + stacks * 40.0)
		var count := maxi(1, stacks)
		for i in range(count):
			_spawn_pixel_vfx("res://assets/vfx/vfx_shanlan_wave.png", global_position + Vector2((38 + i * 32) * facing, -20), 0.38, 1.05 + stacks * 0.12)
		if stacks >= 3:
			_spawn_pixel_vfx("res://assets/vfx/vfx_shanlan_cleave.png", global_position + Vector2(56 * facing, -24), 0.44, 1.35)
		emit_signal("blade_voice_requested", "shanlan", "裂风突斩！放出 %d 道山岚风刃！" % count)
	elif blade_id == "chanshiyu":
		state = "draw"
		state_timer = 0.30
		state_max = 0.30
		_spawn_pixel_vfx("res://assets/vfx/vfx_chanshiyu_slash.png", global_position + Vector2(28 * facing, -20), 0.32, 1.2)
		_spawn_pixel_vfx("res://assets/vfx/vfx_chanshiyu_pulse.png", global_position + Vector2(36 * facing, -20), 0.48, 1.15 + stacks * 0.15)
		if stacks >= 2:
			_spawn_pixel_vfx("res://assets/vfx/vfx_chanshiyu_rain.png", global_position + Vector2(44 * facing, -34), 0.56, 1.2)
	elif blade_id == "moran":
		state = "draw"
		state_timer = 0.30
		state_max = 0.30
		var ox := global_position + Vector2(42 * facing, -24)
		var pattern := [
			[Vector2(-42, -26), Vector2(148, -8)],
			[Vector2(-38, 10), Vector2(62, -16)],
			[Vector2(-28, -42), Vector2(26, 28)],
			[Vector2(-34, -22), Vector2(112, 54)],
			[Vector2(14, -40), Vector2(42, 24)],
			[Vector2(-22, 18), Vector2(52, -32)],
			[Vector2(-46, -8), Vector2(186, 10)],
			[Vector2(-14, -46), Vector2(54, 22)],
			[Vector2(32, -36), Vector2(-20, 26)],
			[Vector2(-18, -14), Vector2(128, -32)]
		]
		var n := 10 if stacks >= 3 else (6 if stacks == 2 else 3)
		for i in range(n):
			var p0 := ox + Vector2(pattern[i][0].x * facing, pattern[i][0].y)
			var p1 := ox + Vector2(pattern[i][1].x * facing, pattern[i][1].y)
			_add_ink_cut(p0, p1, i * 0.024, 1.0 if stacks >= 3 else 0.8)
		var tier := 3 if stacks >= 3 else (2 if stacks == 2 else 1)
		_spawn_pixel_vfx("res://assets/vfx/vfx_moran_emblem%d.png" % tier, ox + Vector2(12 * facing, 0), 0.85, 1.1)
	elif blade_id == "sakura":
		var segs := 5 if stacks >= 3 else (3 if stacks == 2 else 1)
		sakura_queue.clear()
		var p := global_position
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
			_spawn_pixel_vfx("res://assets/vfx/vfx_sakura_moon.png", p + Vector2(85 * facing, -76), 1.45, 1.35)
		state = "sakura_dash"
		sakura_seg_t = 1.0
	else:
		state = "draw"
		state_timer = 0.30
		state_max = 0.30
		var b: Dictionary = BladeData.BLADES[blade_id]
		_spawn_pixel_vfx(b.get("vfx", "res://assets/vfx/vfx_cangfeng_slash.png"), global_position + Vector2(26 * facing, -20), 0.34, 1.25)

func _step_sakura_dash(delta: float) -> void:
	if sakura_seg_t >= 1.0:
		if sakura_queue.is_empty():
			state = "idle"
			velocity = Vector2(facing * 40.0, -30.0)
			return
		sakura_seg_start = global_position
		sakura_seg_target = sakura_queue.pop_front()
		facing = 1 if sakura_seg_target.x >= sakura_seg_start.x else -1
		sakura_seg_t = 0.0
		_spawn_pixel_vfx("res://assets/vfx/vfx_sakura_vortex.png", global_position + Vector2(0, -18), 0.32, 1.0, 14.0 * facing)
	sakura_seg_t = minf(1.0, sakura_seg_t + delta / sakura_seg_dur)
	var ease_t := 1.0 - pow(1.0 - sakura_seg_t, 2.0)
	global_position = sakura_seg_start.lerp(sakura_seg_target, ease_t)
	if sakura_seg_t >= 1.0:
		_spawn_pixel_vfx("res://assets/vfx/vfx_sakura_slash.png", global_position + Vector2(0, -18), 0.26, 1.05)

func _add_ink_cut(p0: Vector2, p1: Vector2, delay: float, dur: float) -> void:
	ink_cuts.append({"p0": p0, "p1": p1, "delay": delay, "life": dur, "max": dur})

func _update_ink_cuts(delta: float) -> void:
	for i in range(ink_cuts.size() - 1, -1, -1):
		var ic := ink_cuts[i]
		if ic["delay"] > 0.0:
			ic["delay"] -= delta
		else:
			ic["life"] -= delta
			if ic["life"] <= 0.0:
				ink_cuts.remove_at(i)
	if fx_layer:
		fx_layer.queue_redraw()

func _spawn_sheet_vfx(tex_path: String, cols: int, rows: int, sf: int, ef: int, pos: Vector2, dur: float, sc: float = 1.0) -> void:
	if not fx_layer:
		return
	var sp := Sprite2D.new()
	sp.texture = BladeData.load_tex(tex_path)
	sp.hframes = cols
	sp.vframes = rows
	sp.frame = sf
	sp.global_position = pos
	sp.scale = Vector2(facing * sc, sc)
	fx_layer.add_child(sp)
	var tw := create_tween()
	tw.tween_method(func(v: float): sp.frame = clampi(int(round(v)), sf, ef), float(sf), float(ef), dur)
	tw.tween_callback(sp.queue_free)

func _spawn_pixel_vfx(tex_path: String, pos: Vector2, dur: float, sc: float = 1.0, spin: float = 0.0, tint: Color = Color.WHITE) -> void:
	if not fx_layer:
		return
	var sp := Sprite2D.new()
	sp.texture = BladeData.load_tex(tex_path)
	sp.global_position = pos
	sp.scale = Vector2(facing * sc, sc)
	sp.modulate = tint
	fx_layer.add_child(sp)
	var tw := create_tween()
	tw.set_parallel(true)
	tw.tween_property(sp, "modulate:a", 0.0, dur)
	if spin != 0.0:
		tw.tween_property(sp, "rotation", spin * dur, dur)
	tw.chain().tween_callback(sp.queue_free)

func _sync_sprite_frame() -> void:
	var clip := "idle"
	if state == "attack":
		clip = "atk%d" % clampi(attack_stage, 1, 4)
	elif state == "uppercut":
		clip = "uppercut"
	elif state == "draw":
		clip = "draw_slash"
	elif state == "heavy":
		clip = "heavy_slash"
	elif state in ["dodge", "sakura_dash"]:
		clip = "roll"
	elif not is_on_floor():
		clip = "jump" if velocity.y < -65.0 else ("fall" if velocity.y > 65.0 else "apex")
	elif state == "skid":
		clip = "skid"
	elif absf(velocity.x) > 16.0:
		clip = "walk" if sheathed else "run"
	elif sheathed or shanlan_charging:
		clip = "sheathed_idle"

	var info: Array = CLIP_ROWS[clip]
	var row: int = info[0]
	var cnt: int = info[1]
	var fps: float = info[2]
	var loop: bool = info[3]
	var col := 0
	if loop:
		col = int(anim_time * fps) % cnt
	else:
		var prog := clampf(1.0 - state_timer / maxf(0.01, state_max), 0.0, 0.999)
		col = mini(cnt - 1, int(prog * cnt))
	sprite.frame = row * 11 + col
	sprite.flip_h = facing < 0

	var b: Dictionary = BladeData.BLADES[blade_id]
	smear_sprite.frame = sprite.frame
	smear_sprite.flip_h = sprite.flip_h
	smear_sprite.visible = not (blade_id == "moran" and state == "uppercut")
	smear_sprite.modulate = b.get("smear_color", Color.WHITE)

func _sync_sheathe_glint() -> void:
	var is_shanlan_wind := (blade_id == "shanlan") and (sheathed or shanlan_charging)
	wind_aura_sprite.visible = is_shanlan_wind
	if is_shanlan_wind:
		var tier := (0.5 + shanlan_charge_ratio * 2.5) if shanlan_charging else float(fengyi)
		wind_aura_sprite.frame = int(anim_time * (12.0 + tier * 3.5)) % 24
		wind_aura_sprite.position = Vector2(0, 2)
		var sc := (0.80 + shanlan_charge_ratio * 0.42) if shanlan_charging else (0.76 + fengyi * 0.12)
		wind_aura_sprite.scale = Vector2(facing * sc, sc)
		wind_aura_sprite.modulate = Color(1, 1, 1, 0.95 if (fengyi >= 3 or shanlan_charging) else 0.88)

	glint_sprite.visible = sheathed and not is_shanlan_wind
	if glint_sprite.visible:
		var b: Dictionary = BladeData.BLADES[blade_id]
		glint_sprite.position = Vector2(facing * 2, -13)
		var pulse := 0.55 + 0.45 * sin(anim_time * (11.0 if fengyi >= 3 else 6.5))
		var sc := (0.72 + pulse * 0.24) if fengyi >= 3 else (0.48 + fengyi * 0.1 + pulse * 0.12)
		glint_sprite.scale = Vector2(sc, sc)
		var col: Color = b.get("smear_color", Color.WHITE)
		if blade_id == "moran":
			col = Color("#f2ece0")
		glint_sprite.modulate = Color(col.r, col.g, col.b, 0.92 if fengyi >= 3 else (0.45 + pulse * 0.35))

func _emit_hud() -> void:
	emit_signal("hud_changed", {
		"blade_id": blade_id, "sheathed": sheathed, "fengyi": fengyi,
		"attack_cd": attack_cd, "ki": ki, "shanlan_charging": shanlan_charging,
		"shanlan_charge_ratio": shanlan_charge_ratio
	})
