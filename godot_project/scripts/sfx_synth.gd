extends Node
## 《霜见刀谭》Godot 4 程序化 PCM 音效合成器（Autoload: SfxSynth）
## 零外部音频依赖：离线合成挥刀、蝉时雨五声音阶竹韵、山岚苍风呼啸、拔刀居合、刹那、命中、受击、弹反、Boss 阶段与 UI 点击音

const SAMPLE_RATE := 22050
var muted := false
var _streams := {}
var _players: Array[AudioStreamPlayer] = []
var _next_p := 0

func _ready() -> void:
	for i in range(12):
		var p := AudioStreamPlayer.new()
		p.volume_db = -6.0
		add_child(p)
		_players.append(p)
	_bake_all()

func toggle_mute() -> bool:
	muted = not muted
	return muted

func _play_key(key: String, pitch: float = 1.0, db: float = -6.0) -> void:
	if muted or not _streams.has(key):
		return
	var p: AudioStreamPlayer = _players[_next_p]
	_next_p = (_next_p + 1) % _players.size()
	p.stop()
	p.stream = _streams[key]
	p.pitch_scale = clampf(pitch, 0.5, 2.0)
	p.volume_db = db
	p.play()

func _make_wav(samples: PackedFloat32Array) -> AudioStreamWAV:
	var bytes := PackedByteArray()
	bytes.resize(samples.size() * 2)
	for i in range(samples.size()):
		var v: int = clampi(int(samples[i] * 32767.0), -32768, 32767)
		bytes[i * 2] = v & 0xFF
		bytes[i * 2 + 1] = (v >> 8) & 0xFF
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = SAMPLE_RATE
	wav.stereo = false
	wav.data = bytes
	return wav

func _bake_all() -> void:
	# 1. 标准挥刀（噪声扫频）
	_streams["slash"] = _bake_noise_sweep(0.14, 1600.0, 420.0, 0.45)
	_streams["slash_heavy"] = _bake_noise_sweep(0.24, 920.0, 180.0, 0.58)
	# 2. 蝉时雨五声音阶竹韵清响
	_streams["chanshiyu_0"] = _bake_chime(0.22, 659.25, 1318.5, 0.42) # E5
	_streams["chanshiyu_1"] = _bake_chime(0.22, 783.99, 1567.98, 0.42) # G5
	_streams["chanshiyu_2"] = _bake_chime(0.24, 880.0, 1760.0, 0.44) # A5
	_streams["chanshiyu_3"] = _bake_chime(0.32, 1174.66, 2349.32, 0.48) # D6
	_streams["chanshiyu_pulse"] = _bake_pulse_bell(0.55, 587.33, 1174.66)
	# 3. 山岚低沉苍风呼啸 / 龙卷 / 崩岳重劈
	_streams["shanlan_gather"] = _bake_wind_whoosh(0.34, 210.0, 520.0, 0.48)
	_streams["shanlan_vortex"] = _bake_wind_whoosh(0.62, 160.0, 680.0, 0.56)
	_streams["shanlan_cleave"] = _bake_heavy_boom(0.38, 170.0, 46.0)
	# 4. 拔刀 / 3层居合 / 收刀 / 锋意
	_streams["sheathe"] = _bake_chime(0.12, 1280.0, 2100.0, 0.30)
	_streams["fengyi"] = _bake_chime(0.18, 987.77, 1975.5, 0.34)
	_streams["draw"] = _bake_heavy_boom(0.30, 320.0, 90.0)
	_streams["iai"] = _bake_heavy_boom(0.58, 440.0, 52.0)
	# 5. 命中 / 格挡 / 受击 / 刹那 / 跳跃 / 药 / Boss 阶段 / UI
	_streams["hit_light"] = _bake_noise_sweep(0.09, 900.0, 220.0, 0.55)
	_streams["hit_heavy"] = _bake_heavy_boom(0.22, 220.0, 60.0)
	_streams["guard"] = _bake_chime(0.20, 1480.0, 2960.0, 0.50)
	_streams["hurt"] = _bake_heavy_boom(0.20, 150.0, 48.0)
	_streams["setsuna"] = _bake_pulse_bell(0.50, 880.0, 1320.0)
	_streams["jump"] = _bake_tone_sweep(0.11, 220.0, 480.0, 0.28)
	_streams["land"] = _bake_noise_sweep(0.07, 360.0, 110.0, 0.25)
	_streams["medicine"] = _bake_chime(0.32, 523.25, 783.99, 0.38)
	_streams["boss_phase"] = _bake_heavy_boom(0.68, 180.0, 38.0)
	_streams["ui_click"] = _bake_chime(0.08, 1046.5, 1567.98, 0.25)

func _bake_noise_sweep(dur: float, f0: float, f1: float, amp: float) -> AudioStreamWAV:
	var n: int = int(SAMPLE_RATE * dur)
	var buf := PackedFloat32Array()
	buf.resize(n)
	var lp := 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = 42
	for i in range(n):
		var u: float = float(i) / maxf(1.0, float(n))
		var env: float = sin(minf(1.0, u * 6.0) * PI * 0.5) * pow(1.0 - u, 1.5)
		var f: float = lerpf(f0, f1, u)
		var a: float = clampf(TAU * f / float(SAMPLE_RATE), 0.02, 0.95)
		lp += a * (rng.randf_range(-1.0, 1.0) - lp)
		buf[i] = lp * env * amp
	return _make_wav(buf)

func _bake_tone_sweep(dur: float, f0: float, f1: float, amp: float) -> AudioStreamWAV:
	var n: int = int(SAMPLE_RATE * dur)
	var buf := PackedFloat32Array()
	buf.resize(n)
	var ph := 0.0
	for i in range(n):
		var u: float = float(i) / maxf(1.0, float(n))
		var f: float = lerpf(f0, f1, u)
		ph += TAU * f / float(SAMPLE_RATE)
		buf[i] = sin(ph) * (1.0 - u) * amp
	return _make_wav(buf)

func _bake_chime(dur: float, f1: float, f2: float, amp: float) -> AudioStreamWAV:
	var n: int = int(SAMPLE_RATE * dur)
	var buf := PackedFloat32Array()
	buf.resize(n)
	for i in range(n):
		var t: float = float(i) / float(SAMPLE_RATE)
		var u: float = float(i) / maxf(1.0, float(n))
		var env: float = exp(-u * 5.2) * minf(1.0, u * 40.0)
		buf[i] = (sin(TAU * f1 * t) * 0.65 + sin(TAU * f2 * t) * 0.35) * env * amp
	return _make_wav(buf)

func _bake_pulse_bell(dur: float, f1: float, f2: float) -> AudioStreamWAV:
	var n: int = int(SAMPLE_RATE * dur)
	var buf := PackedFloat32Array()
	buf.resize(n)
	for i in range(n):
		var t: float = float(i) / float(SAMPLE_RATE)
		var u: float = float(i) / maxf(1.0, float(n))
		var trem: float = 0.8 + 0.2 * sin(TAU * 18.0 * t)
		var env: float = exp(-u * 3.8) * minf(1.0, u * 35.0)
		buf[i] = (sin(TAU * f1 * t) * 0.5 + sin(TAU * f2 * t) * 0.32 + sin(TAU * f1 * 2.5 * t) * 0.18) * trem * env * 0.46
	return _make_wav(buf)

func _bake_wind_whoosh(dur: float, f0: float, f1: float, amp: float) -> AudioStreamWAV:
	var n: int = int(SAMPLE_RATE * dur)
	var buf := PackedFloat32Array()
	buf.resize(n)
	var lp := 0.0
	var ph := 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = 99
	for i in range(n):
		var u: float = float(i) / maxf(1.0, float(n))
		var env: float = sin(u * PI) * (1.0 - 0.3 * u)
		var f: float = lerpf(f0, f1, sin(u * PI))
		ph += TAU * (f * 0.45) / float(SAMPLE_RATE)
		var a: float = clampf(TAU * f / float(SAMPLE_RATE), 0.02, 0.85)
		lp += a * (rng.randf_range(-1.0, 1.0) - lp)
		buf[i] = (lp * 0.72 + sin(ph) * 0.28) * env * amp
	return _make_wav(buf)

func _bake_heavy_boom(dur: float, f0: float, f1: float) -> AudioStreamWAV:
	var n: int = int(SAMPLE_RATE * dur)
	var buf := PackedFloat32Array()
	buf.resize(n)
	var ph := 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	for i in range(n):
		var u: float = float(i) / maxf(1.0, float(n))
		var f: float = lerpf(f0, f1, pow(u, 0.55))
		ph += TAU * f / float(SAMPLE_RATE)
		var env: float = pow(1.0 - u, 1.65)
		var hit_noise: float = rng.randf_range(-1.0, 1.0) * maxf(0.0, 1.0 - u * 5.0) * 0.4
		buf[i] = clampf((sin(ph) * 0.65 + hit_noise) * env * 0.72, -1.0, 1.0)
	return _make_wav(buf)

func play_slash(blade_id: String, heavy: bool = false, step: int = 0) -> void:
	if blade_id == "chanshiyu":
		_play_key("chanshiyu_%d" % (step % 4), 1.0, -5.0)
	elif blade_id == "shanlan":
		_play_key("slash_heavy", 0.78 if not heavy else 0.68, -4.0)
	else:
		var p: float = 1.15 if blade_id == "yoruha" else (0.85 if blade_id == "dansui" else 1.0)
		_play_key("slash_heavy" if heavy else "slash", p, -6.0)

func play_chanshiyu_echo(idx: int) -> void:
	_play_key("chanshiyu_%d" % (idx % 4), 1.1 + float(idx % 3) * 0.08, -7.0)

func play_chanshiyu_pulse() -> void:
	_play_key("chanshiyu_pulse", 1.0, -4.0)

func play_shanlan_gather(tier: int = 1) -> void:
	_play_key("shanlan_gather", 0.85 + float(tier) * 0.12, -5.0)

func play_shanlan_vortex() -> void:
	_play_key("shanlan_vortex", 1.0, -4.0)

func play_shanlan_cleave(power: float = 0.5) -> void:
	_play_key("shanlan_cleave", 1.08 - power * 0.25, -3.0)

func play_sheathe() -> void: _play_key("sheathe", 1.0, -7.0)
func play_fengyi_tick(tier: int) -> void: _play_key("fengyi", 0.9 + float(tier) * 0.14, -7.0)
func play_draw(stacks: int) -> void: _play_key("iai" if stacks >= 3 else "draw", 1.0, -3.5)
func play_hit(heavy: bool = false) -> void: _play_key("hit_heavy" if heavy else "hit_light", 1.0, -5.0)
func play_guard() -> void: _play_key("guard", 1.0, -5.0)
func play_hurt() -> void: _play_key("hurt", 1.0, -4.0)
func play_perfect_dodge() -> void: _play_key("setsuna", 1.0, -3.0)
func play_jump() -> void: _play_key("jump", 1.0, -9.0)
func play_land() -> void: _play_key("land", 1.0, -10.0)
func play_medicine() -> void: _play_key("medicine", 1.0, -5.0)
func play_boss_phase() -> void: _play_key("boss_phase", 1.0, -3.0)
func play_ui_click() -> void: _play_key("ui_click", 1.0, -8.0)
