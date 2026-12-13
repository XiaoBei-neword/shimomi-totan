extends CharacterBody2D
## 《霜见刀谭》Godot 4 主角“朔”控制器
## 实装：动量急刹 / 4 段 18 帧连斩 + 平 A 冷却 / W+J 上斩伪二段跳 /
##       11.墨染（零屏震、留痕、直线上斩、极速攒墨、图二交错直墨拔刀斩）/
##       12.樱花斩（灵活飞旋、1/3/5 段连续飞旋位移拔刀斩）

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
	"roll": [19, 6, 26.0, false],
	"hurt": [20, 3, 14.0, false],
	"death": [21, 5, 8.0, false],
}

var sprite: Sprite2D
var smear_sprite: Sprite2D
var glint_sprite: Sprite2D
var fx_layer: Node2D
var facing := 1
var blade_id := "cangfeng"
var _q_was_down := false
var sheathed := false
var fengyi := 0
var fengyi_prog := 0.0
var state := "idle"
var state_timer := 0.0
var state_max := 0.2
var combo_step := 0
var attack_stage := 1
var attack_cd := 0.0       # 平 A 冷却：防无限狂按 J
var uppercut_ready := true # W+J 伪二段跳上斩标记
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

	# 独立中性灰阶刀光遮罩层：按当前佩刀 smear_color 动态染色，彻底修复全刀红白藏锋色问题！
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

func _physics_process(delta: float) -> void:
	anim_time += delta
	if attack_cd > 0.0:
		attack_cd = maxf(0.0, attack_cd - delta)

	_handle_blade_switch()
	_update_sheathe_charge(delta)
	_update_ink_cuts(delta)

	if state == "sakura_dash":
		_step_sakura_dash(delta)
	elif state in ["attack", "uppercut", "draw", "dodge"]:
		state_timer -= delta
		if state == "uppercut":
			velocity.y += GRAVITY * delta
		elif state != "dodge":
			velocity.x = move_toward(velocity.x, 0.0, 900.0 * delta)
			velocity.y += GRAVITY * delta
		move_and_slide()
		if is_on_floor():
			uppercut_ready = true
		if state_timer <= 0.0:
			if state == "attack" and attack_stage < 4:
				attack_cd = maxf(attack_cd, 0.14)
			state = "idle"
	else:
		_step_free_motion(delta)

	_sync_sprite_frame()
	_sync_sheathe_glint()
	_emit_hud()

func _handle_blade_switch() -> void:
	var keys := {
		KEY_1: "cangfeng", KEY_2: "dansui", KEY_3: "yoruha", KEY_4: "zhulong", KEY_5: "bailu",
		KEY_6: "chanshiyu", KEY_7: "wugou", KEY_8: "egui", KEY_9: "moran", KEY_0: "sakura"
	}
	for k in keys:
		if Input.is_physical_key_pressed(k) and blade_id != keys[k]:
			blade_id = keys[k]
			combo_step = 0
			emit_signal("blade_voice_requested", blade_id, BladeData.BLADES[blade_id].get("voice_sheathe", ""))
			return
	var q_down := Input.is_physical_key_pressed(KEY_Q)
	if q_down and not _q_was_down:
		var idx := BladeData.BLADE_ORDER.find(blade_id)
		blade_id = BladeData.BLADE_ORDER[(idx + 1) % BladeData.BLADE_ORDER.size()]
		combo_step = 0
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

func _step_free_motion(delta: float) -> void:
	var b: Dictionary = BladeData.BLADES[blade_id]
	var move_x := Input.get_axis("move_left", "move_right")
	var max_spd := BASE_SPEED * float(b.get("speed_mult", 1.0)) * (1.10 if sheathed else 1.0)

	if Input.is_action_just_pressed("sheathe"):
		sheathed = not sheathed
		if sheathed:
			emit_signal("blade_voice_requested", blade_id, b.get("voice_sheathe", ""))
		return

	if Input.is_action_just_pressed("dodge"):
		state = "dodge"
		state_timer = 0.22
		state_max = 0.22
		if move_x != 0:
			facing = 1 if move_x > 0 else -1
		velocity = Vector2(facing * 320.0, 0.0)
		return

	# 优先判定 W + J 伪二段跳上斩突进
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
			velocity.y = JUMP_VEL
	else:
		var apex_mult := 0.68 if absf(velocity.y) < 58.0 else 1.0
		velocity.y = minf(430.0, velocity.y + GRAVITY * apex_mult * delta)
		if move_x != 0:
			velocity.x = move_toward(velocity.x, move_x * max_spd, 1150.0 * delta)
			facing = 1 if move_x > 0 else -1

	move_and_slide()

func _perform_light_attack() -> void:
	var b: Dictionary = BladeData.BLADES[blade_id]
	var step := combo_step % 4
	attack_stage = step + 1
	combo_step = (combo_step + 1) % 4
	var durs := [0.20, 0.15, 0.17, 0.40]
	var dur: float = durs[step]
	state = "attack"
	state_timer = dur
	state_max = dur
	attack_cd = (dur + float(b.get("combo_end_cd", 0.42))) if step == 3 else maxf(0.08, dur * 0.52)
	velocity.x = facing * [92.0, 108.0, 134.0, 210.0][step]

	var tint: Color = b.get("smear_color", Color.WHITE)
	if blade_id == "moran":
		# 墨染普攻留存原地无伤害墨痕
		_add_ink_cut(global_position + Vector2(-12 * facing, -20), global_position + Vector2(44 * facing, -12), 0.0, 0.85)
		_spawn_pixel_vfx("res://assets/vfx/vfx_moran_ribbon.png", global_position + Vector2(22 * facing, -18), 0.24, 0.9)
	elif blade_id == "sakura":
		_spawn_pixel_vfx("res://assets/vfx/vfx_sakura_slash.png", global_position + Vector2(22 * facing, -18), 0.24, 0.9)
		if step >= 2:
			_spawn_pixel_vfx("res://assets/vfx/vfx_sakura_vortex.png", global_position + Vector2(24 * facing, -18), 0.30, 0.85, 11.0 * facing)
	else:
		var use_tint := Color.WHITE if blade_id in ["cangfeng", "dansui", "yoruha"] else tint
		_spawn_pixel_vfx(b.get("vfx", "res://assets/vfx/vfx_cangfeng_slash.png"), global_position + Vector2(22 * facing, -18), 0.22, 0.85, 0.0, use_tint)

func _perform_uppercut() -> void:
	uppercut_ready = false
	state = "uppercut"
	state_timer = 0.28
	state_max = 0.28
	velocity = Vector2(facing * 118.0, UPPERCUT_VY)
	if blade_id == "moran":
		# 墨染上斩：笔直一条墨线
		_add_ink_cut(global_position + Vector2(4 * facing, 4), global_position + Vector2(26 * facing, -96), 0.0, 0.82)
	elif blade_id == "sakura":
		_spawn_pixel_vfx("res://assets/vfx/vfx_sakura_vortex.png", global_position + Vector2(8 * facing, -24), 0.34, 1.0, 12.0 * facing)

func _perform_draw_slash() -> void:
	var stacks := fengyi
	fengyi = 0
	fengyi_prog = 0.0
	sheathed = false

	if blade_id == "moran":
		state = "draw"
		state_timer = 0.30
		state_max = 0.30
		# 图二：交错直墨痕依次出现但几乎同时（零屏震）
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
		# 樱花斩：1 / 3 / 5 段连续飞旋位移拔刀斩！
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
		var use_tint: Color = Color.WHITE if blade_id in ["cangfeng", "dansui", "yoruha"] else b.get("smear_color", Color.WHITE)
		_spawn_pixel_vfx(b.get("vfx", "res://assets/vfx/vfx_cangfeng_slash.png"), global_position + Vector2(26 * facing, -20), 0.34, 1.25, 0.0, use_tint)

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
	elif state in ["dodge", "sakura_dash"]:
		clip = "roll"
	elif not is_on_floor():
		clip = "jump" if velocity.y < -65.0 else ("fall" if velocity.y > 65.0 else "apex")
	elif state == "skid":
		clip = "skid"
	elif absf(velocity.x) > 16.0:
		clip = "walk" if sheathed else "run"
	elif sheathed:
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
	glint_sprite.visible = sheathed
	if sheathed:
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
		"blade_id": blade_id, "sheathed": sheathed, "fengyi": fengyi, "attack_cd": attack_cd
	})
