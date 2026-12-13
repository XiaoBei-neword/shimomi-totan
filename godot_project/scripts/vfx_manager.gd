extends Node2D
## 《霜见刀谭》Godot 4 次世代水墨/浮世绘战斗特效与 pixelfx-godot 多帧序列管理器
## 完整复刻并超越 WebGL 版：毛笔渐细弯月刀光、全屏撕裂居合一闪线、重力弹跳墨点/火花/樱瓣/紫蛾粒子、
## 双层冲击环、角色残影、浮世绘三层浪墙、蜿蜒墨染丝带、17 套 pixelfx-godot 多帧动画表与刹那 GLSL 留朱着色器

const PFX_SPECS := {
	"pfx_cangfeng_iai":      {"file": "res://assets/vfx/pfx_cangfeng_iai.png",      "cols": 3, "rows": 5, "fw": 208, "fh": 104, "ox": 104, "oy": 84,  "frames": 14},
	"pfx_cangfeng_cross":    {"file": "res://assets/vfx/pfx_cangfeng_cross.png",    "cols": 4, "rows": 4, "fw": 164, "fh": 108, "ox": 44,  "oy": 92,  "frames": 14},
	"pfx_dansui_wave":       {"file": "res://assets/vfx/pfx_dansui_wave.png",       "cols": 5, "rows": 8, "fw": 224, "fh": 104, "ox": 112, "oy": 86,  "frames": 39},
	"pfx_yoruha_burst":      {"file": "res://assets/vfx/pfx_yoruha_burst.png",      "cols": 7, "rows": 7, "fw": 280, "fh": 248, "ox": 140, "oy": 206, "frames": 47},
	"pfx_hit_spark":         {"file": "res://assets/vfx/pfx_hit_spark.png",         "cols": 3, "rows": 4, "fw": 136, "fh": 80,  "ox": 44,  "oy": 64,  "frames": 11},
	"pfx_crit_hit":          {"file": "res://assets/vfx/pfx_crit_hit.png",          "cols": 4, "rows": 4, "fw": 216, "fh": 136, "ox": 84,  "oy": 106, "frames": 15},
	"pfx_parry_clang":       {"file": "res://assets/vfx/pfx_parry_clang.png",       "cols": 4, "rows": 5, "fw": 200, "fh": 112, "ox": 100, "oy": 96,  "frames": 17},
	"pfx_heal_bloom":        {"file": "res://assets/vfx/pfx_heal_bloom.png",        "cols": 6, "rows": 4, "fw": 80,  "fh": 104, "ox": 40,  "oy": 92,  "frames": 24},
	"pfx_shanlan_wind_aura": {"file": "res://assets/vfx/pfx_shanlan_wind_aura.png", "cols": 5, "rows": 5, "fw": 112, "fh": 104, "ox": 56,  "oy": 92,  "frames": 24},
	"pfx_shanlan_tornado":   {"file": "res://assets/vfx/pfx_shanlan_tornado.png",   "cols": 5, "rows": 4, "fw": 196, "fh": 168, "ox": 98,  "oy": 152, "frames": 20},
	"pfx_shanlan_cleave":    {"file": "res://assets/vfx/pfx_shanlan_cleave.png",    "cols": 4, "rows": 6, "fw": 208, "fh": 116, "ox": 68,  "oy": 96,  "frames": 24},
	"pfx_shanlan_sweep":     {"file": "res://assets/vfx/pfx_shanlan_sweep.png",     "cols": 3, "rows": 7, "fw": 216, "fh": 84,  "ox": 104, "oy": 70,  "frames": 19},
	"pfx_shanlan_slash":     {"file": "res://assets/vfx/pfx_shanlan_slash.png",     "cols": 4, "rows": 4, "fw": 136, "fh": 104, "ox": 44,  "oy": 92,  "frames": 13},
	"pfx_chanshiyu_flurry":  {"file": "res://assets/vfx/pfx_chanshiyu_flurry.png",  "cols": 4, "rows": 4, "fw": 148, "fh": 104, "ox": 36,  "oy": 86,  "frames": 16},
	"pfx_chanshiyu_pulse":   {"file": "res://assets/vfx/pfx_chanshiyu_pulse.png",   "cols": 3, "rows": 5, "fw": 200, "fh": 112, "ox": 100, "oy": 96,  "frames": 15}
}

const MAX_PARTICLES := 280

var main: Node2D
var particles: Array[Dictionary] = []
var slash_arcs: Array[Dictionary] = []
var rings: Array[Dictionary] = []
var ink_cuts: Array[Dictionary] = []
var sprite_layer: Node2D
var behind_layer: Node2D
var _tornado_tex: Texture2D
var _gale_wave_tex: Texture2D
var _saku_tex: Texture2D

func setup(main_ref: Node2D) -> void:
	main = main_ref
	z_index = 12
	_tornado_tex = BladeData.load_tex("res://assets/vfx/pfx_shanlan_tornado.png")
	_gale_wave_tex = BladeData.load_tex("res://assets/vfx/vfx_shanlan_wave.png")
	_saku_tex = BladeData.load_tex("res://assets/sprites/saku_sheet.png")

	behind_layer = Node2D.new()
	behind_layer.z_index = -7 # 置于人物之后（如樱满月 / 残影）
	add_child(behind_layer)

	sprite_layer = Node2D.new()
	sprite_layer.z_index = 2
	add_child(sprite_layer)

func clear_all() -> void:
	particles.clear()
	slash_arcs.clear()
	rings.clear()
	ink_cuts.clear()
	for ch in sprite_layer.get_children():
		ch.queue_free()
	for ch in behind_layer.get_children():
		ch.queue_free()

# 刹那 GLSL 屏幕褪色留朱/留刃色着色器（世界褪为冷墨灰阶，仅留朱红与当前佩刀刃光！）
static func create_setsuna_material() -> ShaderMaterial:
	var sh := Shader.new()
	sh.code = """
shader_type canvas_item;
uniform sampler2D SCREEN_TEXTURE : hint_screen_texture, filter_linear_mipmap;
uniform float strength : hint_range(0.0, 1.0) = 0.0;
uniform vec3 accent_color = vec3(0.88, 0.30, 0.24);

void fragment() {
	vec4 col = texture(SCREEN_TEXTURE, SCREEN_UV);
	float gray = dot(col.rgb, vec3(0.299, 0.587, 0.114));
	float red_boost = clamp((col.r - max(col.g, col.b)) * 2.8, 0.0, 1.0);
	float accent_match = clamp(1.0 - distance(normalize(col.rgb + vec3(0.001)), normalize(accent_color + vec3(0.001))) * 1.4, 0.0, 1.0);
	float keep = clamp(max(red_boost, accent_match * smoothstep(0.18, 0.55, max(col.r, max(col.g, col.b)))), 0.0, 1.0);
	vec3 cold_mono = vec3(gray * 0.86, gray * 0.90, gray * 1.03);
	vec3 kept = mix(cold_mono, col.rgb * 1.12, keep);
	vec2 uv_c = SCREEN_UV - vec2(0.5);
	float vig = 1.0 - dot(uv_c, uv_c) * 0.65 * strength;
	COLOR = vec4(mix(col.rgb, kept * vig, strength), 1.0);
}
"""
	var mat := ShaderMaterial.new()
	mat.shader = sh
	mat.set_shader_parameter("strength", 0.0)
	mat.set_shader_parameter("accent_color", Vector3(0.88, 0.30, 0.24))
	return mat

# ================= 生成器 API =================

func spawn_pfx(key: String, pos: Vector2, dir: int = 1, dur: float = 0.45, sc: float = 1.0, sf: int = 0, ef: int = -1, behind: bool = false, tint: Color = Color.WHITE, rot: float = 0.0) -> void:
	if not PFX_SPECS.has(key):
		return
	var spec: Dictionary = PFX_SPECS[key]
	var tex: Texture2D = BladeData.load_tex(String(spec["file"]))
	if tex == null:
		return
	var total: int = int(spec["frames"])
	var start_f: int = clampi(sf, 0, total - 1)
	var end_f: int = clampi(ef if ef >= 0 else (total - 1), start_f, total - 1)

	var sp := Sprite2D.new()
	sp.texture = tex
	sp.hframes = int(spec["cols"])
	sp.vframes = int(spec["rows"])
	sp.frame = start_f
	# 精确对齐 pixelfx-godot 原点 pivot（脚底/挥击中心点）
	var fw: float = float(spec["fw"])
	var fh: float = float(spec["fh"])
	var ox: float = float(spec["ox"])
	var oy: float = float(spec["oy"])
	sp.offset = Vector2(fw * 0.5 - ox, fh * 0.5 - oy)
	sp.global_position = pos
	sp.scale = Vector2(float(dir) * sc, sc)
	sp.rotation = rot
	sp.modulate = tint
	(behind_layer if behind else sprite_layer).add_child(sp)

	var tw := sp.create_tween()
	tw.tween_method(func(v: float):
		if is_instance_valid(sp):
			sp.frame = clampi(int(round(v)), start_f, end_f)
	, float(start_f), float(end_f), dur)
	tw.tween_callback(sp.queue_free)

func spawn_static_vfx(tex_path: String, pos: Vector2, dur: float, sc: float = 1.0, dir: int = 1, spin: float = 0.0, tint: Color = Color.WHITE, behind: bool = false, grow_to: float = -1.0, rot: float = 0.0) -> void:
	var tex: Texture2D = BladeData.load_tex(tex_path)
	if tex == null:
		return
	var sp := Sprite2D.new()
	sp.texture = tex
	sp.global_position = pos
	sp.scale = Vector2(float(dir) * sc, sc)
	sp.rotation = rot
	sp.modulate = tint
	(behind_layer if behind else sprite_layer).add_child(sp)

	var tw := sp.create_tween()
	tw.set_parallel(true)
	tw.tween_property(sp, "modulate:a", 0.0, dur)
	if grow_to > 0.0:
		tw.tween_property(sp, "scale", Vector2(float(dir) * grow_to, grow_to), dur)
	if spin != 0.0:
		tw.tween_property(sp, "rotation", rot + spin * dur, dur)
	tw.chain().tween_callback(sp.queue_free)

func spawn_afterimage(pos: Vector2, frame_idx: int, dir: int, tint: Color, dur: float = 0.28) -> void:
	if _saku_tex == null:
		return
	var sp := Sprite2D.new()
	sp.texture = _saku_tex
	sp.hframes = 11
	sp.vframes = 22
	sp.frame = frame_idx
	sp.flip_h = dir < 0
	sp.global_position = pos + Vector2(0, -26)
	sp.modulate = Color(minf(1.0, tint.r * 1.15 + 0.12), minf(1.0, tint.g * 1.15 + 0.12), minf(1.0, tint.b * 1.15 + 0.12), 0.88)
	behind_layer.add_child(sp)
	var tw := sp.create_tween()
	tw.tween_property(sp, "modulate:a", 0.0, dur)
	tw.tween_callback(sp.queue_free)

func spawn_blade_slash_arc(bid: String, pos: Vector2, dir: int, radius: float = 52.0, arc_span: float = PI * 0.95, angle_off: float = 0.0, dur: float = 0.24) -> void:
	var c_pri := Color("#ebe5d5")
	var c_edge := Color("#0d0d12")
	var c_glow := Color("#e0533c")
	match bid:
		"dansui":
			c_pri = Color("#699bb0"); c_edge = Color("#1e3148"); c_glow = Color("#d8f3fc")
		"yoruha":
			c_pri = Color("#a67db8"); c_edge = Color("#1c1126"); c_glow = Color("#e8cef5")
		"chanshiyu":
			c_pri = Color("#b6f25c"); c_edge = Color("#243b18"); c_glow = Color("#fff7b8")
		"shanlan":
			c_pri = Color("#7ec4eb"); c_edge = Color("#182f47"); c_glow = Color("#edf9ff")
		"moran":
			c_pri = Color("#14161e"); c_edge = Color("#f2ece0"); c_glow = Color("#9ea6b5")
		"sakura":
			c_pri = Color("#f7b8cc"); c_edge = Color("#542138"); c_glow = Color("#fff0f6")
	var base_a: float = (0.0 if dir >= 0 else PI) + angle_off * float(dir)
	spawn_slash_arc({
		"kind": "arc", "x": pos.x, "y": pos.y, "angle": base_a,
		"arc": arc_span, "radius": radius, "c_pri": c_pri, "c_edge": c_edge, "c_glow": c_glow, "dur": dur
	})

func spawn_slash_arc(opts: Dictionary) -> void:
	var dur: float = float(opts.get("dur", 0.24))
	slash_arcs.append({
		"kind": String(opts.get("kind", "arc")),
		"x": float(opts.get("x", 0.0)),
		"y": float(opts.get("y", 0.0)),
		"angle": float(opts.get("angle", 0.0)),
		"arc": float(opts.get("arc", PI * 0.95)),
		"radius": float(opts.get("radius", 48.0)),
		"c_pri": opts.get("c_pri", Color("#ebe5d5")),
		"c_edge": opts.get("c_edge", Color("#0d0d12")),
		"c_glow": opts.get("c_glow", Color("#e0533c")),
		"life": dur,
		"max": dur
	})

func spawn_ring(pos: Vector2, max_r: float = 48.0, col: Color = Color("#ebe5d5"), dur: float = 0.28) -> void:
	rings.append({"pos": pos, "r": 6.0, "max_r": max_r, "col": col, "life": dur, "max": dur})

func spawn_ink_cut(p0: Vector2, p1: Vector2, delay: float, dur: float, thick: float = 2.6, shadow_w: float = 7.5) -> void:
	ink_cuts.append({"p0": p0, "p1": p1, "delay": delay, "life": dur, "max": dur, "thick": thick, "sw": shadow_w})

func _push_particle(pt: Dictionary) -> void:
	if particles.size() >= MAX_PARTICLES:
		particles.pop_front()
	particles.append(pt)

func spawn_ink_splash(pos: Vector2, dir: int, count: int, col: Color = Color("#c23529"), shape: String = "streak") -> void:
	for i in range(count):
		var a: float = (0.0 if dir >= 0 else PI) + randf_range(-0.98, 0.98)
		var spd: float = randf_range(65.0, 225.0)
		var c: Color = col if (i % 3 != 0) else Color("#0d0d12")
		_push_particle({
			"x": pos.x, "y": pos.y, "vx": cos(a) * spd, "vy": sin(a) * spd - 48.0,
			"g": 240.0, "drag": 0.90, "life": randf_range(0.24, 0.52), "max": 0.52,
			"sz": 4.2 if randf() < 0.4 else 2.6, "col": c, "shape": shape if i % 3 == 0 else "dot"
		})

func spawn_sparks(pos: Vector2, count: int, col: Color = Color("#d6b667"), shape: String = "streak") -> void:
	for i in range(count):
		var a: float = randf() * TAU
		var spd: float = randf_range(70.0, 215.0)
		_push_particle({
			"x": pos.x, "y": pos.y, "vx": cos(a) * spd, "vy": sin(a) * spd - 24.0,
			"g": -18.0 if shape == "moth" else 155.0, "drag": 0.88,
			"life": randf_range(0.18, 0.42), "max": 0.42,
			"sz": 4.5 if shape == "moth" else 3.2, "col": col, "shape": shape
		})

func spawn_sakura_petals(pos: Vector2, count: int = 10) -> void:
	for i in range(count):
		var a: float = randf() * TAU
		var spd: float = randf_range(26.0, 115.0)
		_push_particle({
			"x": pos.x + randf_range(-10.0, 10.0), "y": pos.y + randf_range(-10.0, 10.0),
			"vx": cos(a) * spd - 14.0, "vy": sin(a) * spd - 36.0,
			"g": 42.0, "drag": 0.96, "life": randf_range(0.45, 0.92), "max": 0.92,
			"sz": randf_range(2.6, 4.2), "col": Color("#ffe2ec") if i % 3 == 0 else Color("#f7b8cc"), "shape": "petal"
		})

# ================= 更新与渲染 =================

func step(dt: float) -> void:
	for i in range(particles.size() - 1, -1, -1):
		var pt: Dictionary = particles[i]
		pt["life"] = float(pt["life"]) - dt
		if float(pt["life"]) <= 0.0:
			particles.remove_at(i)
			continue
		pt["vy"] = float(pt["vy"]) + float(pt["g"]) * dt
		pt["x"] = float(pt["x"]) + float(pt["vx"]) * dt
		pt["y"] = float(pt["y"]) + float(pt["vy"]) * dt
		pt["vx"] = float(pt["vx"]) * pow(float(pt["drag"]), dt * 60.0)
		if float(pt["y"]) > BladeData.GROUND_Y:
			pt["y"] = BladeData.GROUND_Y
			pt["vy"] = float(pt["vy"]) * -0.25
			pt["vx"] = float(pt["vx"]) * 0.6

	for i in range(slash_arcs.size() - 1, -1, -1):
		slash_arcs[i]["life"] = float(slash_arcs[i]["life"]) - dt
		if float(slash_arcs[i]["life"]) <= 0.0:
			slash_arcs.remove_at(i)

	for i in range(rings.size() - 1, -1, -1):
		var rg: Dictionary = rings[i]
		rg["life"] = float(rg["life"]) - dt
		if float(rg["life"]) <= 0.0:
			rings.remove_at(i)
			continue
		var prog: float = 1.0 - clampf(float(rg["life"]) / maxf(0.01, float(rg["max"])), 0.0, 1.0)
		rg["r"] = 6.0 + (float(rg["max_r"]) - 6.0) * prog

	for i in range(ink_cuts.size() - 1, -1, -1):
		var ic: Dictionary = ink_cuts[i]
		if float(ic["delay"]) > 0.0:
			ic["delay"] = float(ic["delay"]) - dt
		else:
			ic["life"] = float(ic["life"]) - dt
			if float(ic["life"]) <= 0.0:
				ink_cuts.remove_at(i)

	queue_redraw()

func _draw() -> void:
	if main == null:
		return
	var elapsed: float = main.elapsed

	# 1. 敌人前摇金红星芒预警 + 弓取和弓与瞄准红线
	for en in main.enemies:
		if en.dead or en.dying or en.enemy_type == "dummy":
			continue
		if en.state == "windup":
			var gx: float = en.global_position.x + float(en.facing) * (14.0 if en.is_boss else 6.0)
			var gy: float = en.global_position.y - (46.0 if en.is_boss else 28.0)
			var danger: bool = en.unblockable or en.iai_active
			_draw_impact_star(Vector2(gx, gy), 18.0 if danger else 13.0, Color("#e0533c") if danger else Color("#ffd878"), 0.96)
			if en.is_ranged:
				var aim_dir: Vector2 = ((main.saku.global_position + Vector2(0, -18)) - Vector2(en.global_position.x, en.global_position.y - 20)).normalized()
				draw_line(Vector2(en.global_position.x, en.global_position.y - 20), Vector2(en.global_position.x, en.global_position.y - 20) + aim_dir * 195.0, Color(0.92, 0.30, 0.24, 0.72), 1.5)
		if en.marked:
			draw_arc(en.global_position + Vector2(0, -18), 14.0, 0.0, TAU, 20, Color("#a67db8"), 1.8)
			_draw_impact_star(en.global_position + Vector2(0, -34), 7.5, Color("#d7bde2"), 0.92)
		if en.sakura_marks > 0:
			for sm_i in range(en.sakura_marks):
				var sx: float = en.global_position.x + (float(sm_i) - 0.5 * float(en.sakura_marks - 1)) * 9.0
				draw_circle(Vector2(sx, en.global_position.y - en.body_h - 6.0), 3.4, Color("#f7b8cc"))
				draw_circle(Vector2(sx, en.global_position.y - en.body_h - 6.0), 1.6, Color("#fff5f8"))
		if en.state == "stagger" or en.state == "guardBroken":
			var sr: float = 16.0 if en.is_boss else 11.0
			var scy: float = en.global_position.y - en.body_h - 4.0
			draw_arc(Vector2(en.global_position.x, scy), sr, 0.0, TAU, 20, Color(1.0, 0.85, 0.45, 0.72), 1.5)
			for si in range(3):
				var sa: float = elapsed * 5.0 + float(si) * (TAU / 3.0)
				draw_circle(Vector2(en.global_position.x + cos(sa) * sr, scy + sin(sa) * 4.0), 2.2, Color("#fff2b2"))

	# 2. 玩家反击架式光环 & 重斩蓄力星芒 & 山岚脚下蓄力条
	var p = main.saku
	if p.counter_active:
		draw_arc(p.global_position + Vector2(0, -17), 18.0 + sin(elapsed * 20.0) * 1.5, 0.0, TAU, 24, Color("#9ec9d6"), 2.2)
	if p.state == "heavy_windup":
		_draw_impact_star(p.global_position + Vector2(-float(p.facing) * 4.0, -28.0), 10.0, p.get_blade()["smear_color"], 0.90)
	if p.shanlan_charging:
		var bw := 38.0
		var bx: float = p.global_position.x - bw * 0.5
		var by: float = p.global_position.y + 5.0
		draw_rect(Rect2(bx - 1, by - 1, bw + 2, 5), Color(0.05, 0.06, 0.08, 0.92))
		draw_rect(Rect2(bx, by, maxf(2.0, bw * p.shanlan_charge_ratio), 3), Color("#edf9ff") if p.shanlan_charge_ratio >= 0.85 else Color("#6cb8e6"))

	# 3. 投射物（20 帧苍蓝龙卷、浮世绘三层浪墙、蜿蜒墨染丝带、骤雨声波环、刀雨/风柱光柱、弓箭与竹针）
	for pr in main.projectiles:
		var kind: String = String(pr["kind"])
		var pos := Vector2(float(pr["x"]), float(pr["y"]))
		if kind == "windVortex" and _tornado_tex != null:
			var fidx: int = int(elapsed * 14.0) % 20
			var c: int = fidx % 5
			var r: int = int(fidx / 5)
			var src := Rect2(c * 196.0, r * 168.0, 196.0, 168.0)
			var dst := Rect2(pos.x - 74.0, pos.y - 114.0, 148.0, 126.0)
			draw_texture_rect_region(_tornado_tex, dst, src, Color(1, 1, 1, minf(1.0, float(pr["life"]) * 2.5)))
		elif kind == "galeWave" and _gale_wave_tex != null:
			var scx: float = float(pr.get("facing", 1))
			var dst := Rect2(pos.x - 36.0 * scx, pos.y - 32.0, 72.0 * scx, 64.0)
			draw_texture_rect(_gale_wave_tex, dst, false, Color(1, 1, 1, minf(1.0, float(pr["life"]) * 2.5)))
		elif kind == "waterWave" or kind == "waveWall":
			_draw_ukiyoe_wave(pos, float(pr["radius"]), 1 if float(pr["vx"]) >= 0.0 else -1, elapsed)
		elif kind == "inkRibbon":
			_draw_ink_ribbon(pr, elapsed)
		elif kind == "sonicPulse":
			var a: float = clampf(float(pr["life"]) / maxf(0.01, float(pr["max_life"])), 0.0, 1.0)
			draw_arc(pos, float(pr["cur_r"]), 0.0, TAU, 36, Color(0.71, 0.95, 0.36, a * 0.95), 3.4 * a + 1.0)
			draw_arc(pos, maxf(4.0, float(pr["cur_r"]) * 0.82), 0.0, TAU, 30, Color(1.0, 0.96, 0.66, a * 0.86), 1.8)
		elif kind == "bladeRain":
			var rad: float = float(pr["radius"])
			if not bool(pr["exploded"]):
				var prog: float = 1.0 - clampf(float(pr["timer"]) / maxf(0.01, float(pr["max_timer"])), 0.0, 1.0)
				draw_rect(Rect2(pos.x - rad * 0.4, 0.0, rad * 0.8, pos.y), Color(0.72, 0.20, 0.15, 0.14 + prog * 0.28))
				draw_rect(Rect2(pos.x - rad, pos.y - 4.0, rad * 2.0, 6.0), Color(0.88, 0.32, 0.24, 0.55 + prog * 0.42))
			else:
				draw_rect(Rect2(pos.x - 2.5, pos.y - 62.0, 5.0, 62.0), Color("#f2ece0"))
				draw_rect(Rect2(pos.x - 10.0, pos.y - 48.0, 20.0, 3.5), Color("#e0533c"))
				_draw_impact_star(pos + Vector2(0, -6), 18.0, Color("#e0533c"), 0.9)
		elif kind == "galePillar":
			if not bool(pr["exploded"]):
				var rad: float = float(pr["radius"])
				var prog: float = 1.0 - clampf(float(pr["timer"]) / maxf(0.01, float(pr["max_timer"])), 0.0, 1.0)
				draw_rect(Rect2(pos.x - rad, pos.y - 4.0, rad * 2.0, 5.0), Color(0.42, 0.72, 0.90, 0.48 + prog * 0.5))
		elif kind == "arrow" or kind == "cicadaNeedle":
			var vdir: Vector2 = Vector2(float(pr["vx"]), float(pr["vy"])).normalized()
			var col := Color("#b6f25c") if kind == "cicadaNeedle" else Color("#f2ece0")
			draw_line(pos - vdir * 12.0, pos + vdir * 9.0, col, 2.2)
			draw_circle(pos + vdir * 9.0, 2.5, Color("#fff7b8") if kind == "cicadaNeedle" else Color("#e0533c"))

	# 4. 双层冲击波环
	for rg in rings:
		var a: float = clampf(float(rg["life"]) / maxf(0.01, float(rg["max"])), 0.0, 1.0)
		var c: Color = rg["col"]
		draw_arc(rg["pos"], float(rg["r"]), 0.0, TAU, 32, Color(c.r, c.g, c.b, a), 2.8)
		draw_arc(rg["pos"], maxf(2.0, float(rg["r"]) * 0.74), 0.0, TAU, 24, Color(0.95, 0.93, 0.88, a * 0.62), 1.3)

	# 5. 墨染图二式直墨痕（含柔墨底层阴影 + 宣纸白边 + 纯黑利刃核心）
	for ic in ink_cuts:
		if float(ic["delay"]) > 0.0:
			continue
		var t: float = clampf(float(ic["life"]) / maxf(0.01, float(ic["max"])), 0.0, 1.0)
		var dp: float = clampf((float(ic["max"]) - float(ic["life"])) / 0.045, 0.0, 1.0)
		var p0: Vector2 = ic["p0"]
		var p1: Vector2 = p0.lerp(ic["p1"], dp)
		var a: float = minf(1.0, t * 1.85)
		var th: float = float(ic["thick"])
		var sw: float = float(ic["sw"])
		draw_line(p0 + Vector2(2, 3), p1 + Vector2(2, 3), Color(0.08, 0.09, 0.13, a * 0.36), sw * (0.7 + 0.3 * t))
		draw_line(p0, p1, Color(0.95, 0.93, 0.88, a * 0.74), th + 1.8)
		draw_line(p0, p1, Color(0.04, 0.05, 0.07, a * 0.98), th)

	# 6. 毛笔渐细刀光与 3 层居合撕裂屏幕一闪斩线
	for s in slash_arcs:
		_draw_styled_slash(s)

	# 7. 高级物理粒子（墨点拖尾 / 火花 / 樱瓣 / 紫蛾）
	for pt in particles:
		var a: float = clampf(float(pt["life"]) / maxf(0.01, float(pt["max"])), 0.0, 1.0)
		var col: Color = pt["col"]
		col.a = a
		var pos := Vector2(float(pt["x"]), float(pt["y"]))
		var sz: float = float(pt["sz"])
		var shp: String = String(pt["shape"])
		if shp == "streak":
			var vel_v := Vector2(float(pt["vx"]), float(pt["vy"]))
			var tail: Vector2 = pos - vel_v.normalized() * clampf(vel_v.length() * 0.045, 3.0, 14.0)
			draw_line(pos, tail, col, maxf(1.2, sz * 0.55))
		elif shp == "moth":
			draw_colored_polygon(PackedVector2Array([
				pos + Vector2(-sz * 1.2, -sz * 0.4), pos, pos + Vector2(-sz * 0.8, sz * 0.6)
			]), col)
			draw_colored_polygon(PackedVector2Array([
				pos + Vector2(sz * 1.2, -sz * 0.4), pos, pos + Vector2(sz * 0.8, sz * 0.6)
			]), col)
		elif shp == "petal":
			draw_rect(Rect2(pos.x - sz * 0.7, pos.y - sz * 0.35, sz * 1.4, sz * 0.7), col)
		else:
			draw_circle(pos, sz * 0.55, col)

func _draw_brush_crescent(cx: float, cy: float, radius: float, center_ang: float, arc_span: float, max_thick: float, col: Color) -> void:
	if max_thick <= 0.4 or col.a <= 0.01:
		return
	var segs := 16
	var start_a: float = center_ang - arc_span * 0.5
	var outer: Array[Vector2] = []
	var inner: Array[Vector2] = []
	for i in range(segs + 1):
		var u: float = float(i) / float(segs)
		var a: float = start_a + arc_span * u
		var taper: float = pow(sin(u * PI), 0.72) * (0.7 + 0.45 * u)
		var ht: float = max_thick * taper * 0.5
		var r_out: float = radius + ht
		var r_in: float = maxf(2.0, radius - ht)
		outer.append(Vector2(cx + cos(a) * r_out, cy + sin(a) * r_out))
		inner.append(Vector2(cx + cos(a) * r_in, cy + sin(a) * r_in))
	var pts := PackedVector2Array()
	for v in outer:
		pts.append(v)
	for i in range(inner.size() - 1, -1, -1):
		pts.append(inner[i])
	if pts.size() >= 3:
		draw_colored_polygon(pts, col)

func _draw_impact_star(pos: Vector2, sz: float, col: Color, alpha: float) -> void:
	if sz <= 1.0:
		return
	var w: float = sz * 0.14
	var c := Color(col.r, col.g, col.b, alpha)
	draw_colored_polygon(PackedVector2Array([
		pos + Vector2(-sz, 0), pos + Vector2(0, -w), pos + Vector2(sz, 0), pos + Vector2(0, w)
	]), c)
	draw_colored_polygon(PackedVector2Array([
		pos + Vector2(0, -sz * 0.85), pos + Vector2(w, 0), pos + Vector2(0, sz * 0.85), pos + Vector2(-w, 0)
	]), c)
	draw_circle(pos, maxf(2.0, sz * 0.16), Color(0.97, 0.95, 0.91, alpha))

func _draw_styled_slash(s: Dictionary) -> void:
	var t: float = clampf(float(s["life"]) / maxf(0.01, float(s["max"])), 0.0, 1.0)
	var fade: float = minf(1.0, t * 1.45)
	var x: float = float(s["x"])
	var y: float = float(s["y"])
	var kind: String = String(s["kind"])
	var c_pri: Color = s["c_pri"]
	var c_edge: Color = s["c_edge"]
	var c_glow: Color = s["c_glow"]

	if kind == "iaiLine":
		var len_x := 520.0
		var slope := 44.0
		draw_colored_polygon(PackedVector2Array([
			Vector2(x - len_x, y - slope - 9.0 * t), Vector2(x + len_x, y + slope - 2.0 * t),
			Vector2(x + len_x, y + slope + 2.0 * t), Vector2(x - len_x, y - slope + 9.0 * t)
		]), Color(c_glow.r, c_glow.g, c_glow.b, fade * 0.78))
		draw_colored_polygon(PackedVector2Array([
			Vector2(x - len_x, y - slope - 3.0 * t), Vector2(x + len_x, y + slope - 0.8 * t),
			Vector2(x + len_x, y + slope + 0.8 * t), Vector2(x - len_x, y - slope + 3.0 * t)
		]), Color(0.97, 0.95, 0.91, fade))
		_draw_impact_star(Vector2(x, y), 48.0 * t, c_glow, fade)
		return

	var r: float = float(s["radius"])
	var ang: float = float(s["angle"])
	var arc: float = float(s["arc"])
	if arc >= PI * 1.95:
		_draw_brush_crescent(x, y, r, ang, PI * 1.88, 18.0 * t, Color(c_edge.r, c_edge.g, c_edge.b, fade * 0.92))
		_draw_brush_crescent(x, y, r - 1.0, ang + 0.15, PI * 1.72, 11.0 * t, Color(c_pri.r, c_pri.g, c_pri.b, fade))
		_draw_brush_crescent(x, y, r + 3.0, ang - 0.10, PI * 1.35, 5.2 * t, Color(c_glow.r, c_glow.g, c_glow.b, fade * 0.95))
		return

	_draw_brush_crescent(x, y, r, ang, arc * 1.04, 17.0 * t, Color(c_edge.r, c_edge.g, c_edge.b, fade * 0.88))
	_draw_brush_crescent(x, y, r + 1.0, ang, arc * 0.96, 10.5 * t, Color(c_pri.r, c_pri.g, c_pri.b, fade))
	_draw_brush_crescent(x, y, r + 3.5, ang + 0.08, arc * 0.72, 4.2 * t, Color(c_glow.r, c_glow.g, c_glow.b, fade * 0.95))

func _draw_ukiyoe_wave(pos: Vector2, r: float, dir: int, time: float) -> void:
	var bob: float = sin(time * 24.0) * 2.0
	var base_a: float = 0.0 if dir > 0 else PI
	_draw_brush_crescent(pos.x - float(dir) * 6.0, pos.y + bob, r, base_a, 2.25, 16.0, Color("#273e5c", 0.88))
	_draw_brush_crescent(pos.x - float(dir) * 3.0, pos.y + bob, r, base_a, 2.10, 11.0, Color("#699bb0", 0.95))
	_draw_brush_crescent(pos.x + float(dir) * 1.0, pos.y + bob - 2.0, r + 2.0, base_a - 0.15 * float(dir), 1.55, 5.0, Color("#ebe5d5", 0.95))
	for i in range(-2, 3):
		var fx: float = pos.x + float(dir) * (r * 0.85) + sin(time * 18.0 + float(i)) * 3.0
		var fy: float = pos.y + float(i) * (r * 0.34)
		draw_circle(Vector2(fx, fy), 2.2, Color("#f2ece0", 0.88))

func _draw_ink_ribbon(pr: Dictionary, time: float) -> void:
	var dir: float = 1.0 if float(pr["vx"]) >= 0.0 else -1.0
	var px0: float = float(pr["x"])
	var py0: float = float(pr["y"])
	var ph: float = float(pr.get("phase", 0.0))
	var rlen := 48.0
	var pts: Array[Vector2] = []
	for i in range(9):
		var u: float = float(i) / 8.0
		var wx: float = px0 - dir * u * rlen
		var wy: float = py0 + sin(time * 18.0 - u * 5.2 + ph) * (4.5 + u * 4.5)
		pts.append(Vector2(wx, wy))
	for i in range(pts.size() - 1):
		var u: float = float(i) / 8.0
		var w: float = maxf(1.2, (1.0 - u) * 7.0)
		draw_line(pts[i], pts[i + 1], Color(0.96, 0.94, 0.89, (1.0 - u * 0.7) * 0.85), w + 3.0)
		draw_line(pts[i], pts[i + 1], Color(0.04, 0.05, 0.07, (1.0 - u * 0.5) * 0.98), w)
	draw_circle(Vector2(px0 + dir * 2.0, py0), 2.6, Color("#f5f0e4"))
	draw_circle(Vector2(px0 + dir * 2.0, py0), 1.5, Color("#0b0c12"))
