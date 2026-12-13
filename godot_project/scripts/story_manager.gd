extends RefCounted
## 《霜见刀谭》Godot 4 完整主支线剧情与交互对话引擎
## 覆盖：序章、第一章（千代/小铃/藤九郎/阿辰/断水/夜刃/十文字三选一）、
##       第二章《风岚听蝉》（青岚师父两段拜访指引/蝉时雨/山岚/断风亭 Boss 三选一）

var main: Node2D
var active := false
var queue: Array[Dictionary] = []
var current: Dictionary = {}
var char_idx := 0.0
var typing := false

func _init(main_ref: Node2D) -> void:
	main = main_ref

func start_dialogue(lines: Array[Dictionary]) -> void:
	if lines.is_empty():
		return
	queue = lines.duplicate(true)
	active = true
	_next_line()

func _next_line() -> void:
	if queue.is_empty():
		active = false
		current = {}
		main.ui.hide_dialogue()
		return
	current = queue.pop_front()
	char_idx = 0.0
	typing = true
	main.ui.show_dialogue_line(current, "", false)

func update(delta: float) -> void:
	if not active or current.is_empty():
		return
	var full_text: String = String(current.get("text", ""))
	if typing:
		char_idx += delta * 42.0
		if int(char_idx) >= full_text.length():
			typing = false
			main.ui.show_dialogue_line(current, full_text, true)
		else:
			main.ui.show_dialogue_line(current, full_text.substr(0, int(char_idx)), false)

func advance() -> void:
	if not active or current.is_empty():
		return
	var full_text: String = String(current.get("text", ""))
	if typing:
		typing = false
		char_idx = float(full_text.length())
		main.ui.show_dialogue_line(current, full_text, true)
		return
	var choices: Array = current.get("choices", [])
	if choices.size() > 0:
		return
	var cb: Callable = current.get("on_done", Callable())
	if cb.is_valid():
		cb.call()
	_next_line()

func pick_choice(idx: int) -> void:
	if not active or typing:
		return
	var choices: Array = current.get("choices", [])
	if idx < 0 or idx >= choices.size():
		return
	var ch: Dictionary = choices[idx]
	SfxSynth.play_ui_click()
	var cb: Callable = ch.get("action", Callable())
	var follow: Array = ch.get("next", [])
	if follow.size() > 0:
		var new_q: Array[Dictionary] = []
		for item in follow:
			new_q.append(item)
		for rem in queue:
			new_q.append(rem)
		queue = new_q
	if cb.is_valid():
		cb.call()
	_next_line()

func trigger_blade_voice(event_key: String, force_blade: String = "") -> void:
	var bid: String = force_blade if not force_blade.is_empty() else main.saku.blade_id
	var b: Dictionary = BladeData.BLADES.get(bid, BladeData.BLADES["cangfeng"])
	var voices: Dictionary = b.get("voices", {})
	if not voices.has(event_key):
		return
	var val = voices[event_key]
	var text := ""
	if val is Array and val.size() > 0:
		text = String(val[randi() % val.size()])
	else:
		text = String(val)
	main.ui.show_blade_voice(bid, text)

# ================= 第一章 NPC 与场景交互 =================

func talk_chiyo() -> void:
	var f: Dictionary = main.flags
	if not f.get("metChiyo", false):
		f["metChiyo"] = true
		start_dialogue([
			{"speaker": "千代", "seal": "锻", "title": "火取刀匠", "portrait": "res://assets/portraits/chiyo.jpg",
			 "text": "朔……你还活着！昨夜奉行十文字带人烧了铁铺，夺走镇町刀铭，师父他……"},
			{"speaker": "千代", "seal": "锻", "title": "火取刀匠", "portrait": "res://assets/portraits/chiyo.jpg",
			 "text": "你腰间那柄【藏锋】不肯轻易出鞘。记住：按 U 收刀积蓄「锋意」，满三层按 J 可斩出「居合」。往东过演武场便是雨哭岭，去把失落的刀铭追回来！",
			 "choices": [
				{"label": "打开火取铁铺（购药 / 锻刀 / 情报）", "action": func(): main.open_shop()},
				{"label": "我这就往东去雨哭岭。", "action": func(): main.show_toast("目标更新：向东穿出柊町前往【雨哭岭】！", 2.8)}
			]}
		])
		return

	if f.get("gotDansui", false) and not f.get("inscriptionResolved", false):
		start_dialogue([
			{"speaker": "千代", "seal": "锻", "title": "火取刀匠", "portrait": "res://assets/portraits/chiyo.jpg",
			 "text": "你带回了雨哭岭的刀铭残片！这块铁里记着十文字与师父当年的旧誓——你打算把它交给我妥善封存，还是自己带在身上？",
			 "choices": [
				{"label": "交给千代封存（名望 +5、气上限 +10、开启北鸟居）", "action": Callable(self, "_act_give_inscription")},
				{"label": "自己留着（拔刀伤害 +10%、名望 -5、开启北鸟居）", "action": Callable(self, "_act_keep_inscription")}
			]}
		])
		return

	var extra := "名望已达 20，火取铁铺为你享九折礼遇。" if main.fame >= BladeData.FAME_DISCOUNT_THRESHOLD else "刀魄珍贵，请仔细斟酌要淬炼哪一把刀。"
	start_dialogue([
		{"speaker": "千代", "seal": "锻", "title": "火取刀匠", "portrait": "res://assets/portraits/chiyo.jpg",
		 "text": "炉火还温着。" + extra,
		 "choices": [
			{"label": "打开火取铁铺（购药 / 锻刀 / 情报）", "action": func(): main.open_shop()},
			{"label": "暂且告辞", "action": func(): pass}
		]}
	])

func talk_xiaoling() -> void:
	var f: Dictionary = main.flags
	if f.get("xiaolingResolved", false):
		start_dialogue([
			{"speaker": "小铃", "seal": "铃", "title": "柊町少女", "portrait": "res://assets/portraits/xiaoling.jpg",
			 "text": "谢谢你，朔哥哥。蚀月之下，请一定要平安回来。" if f.get("returnedBlade", false) else "……那把胁差，你终究没有还给我吗。"}
		])
		return
	if f.get("pickedXiaolingBlade", false):
		start_dialogue([
			{"speaker": "小铃", "seal": "铃", "title": "柊町少女", "portrait": "res://assets/portraits/xiaoling.jpg",
			 "text": "啊！那是父亲留给我的无铭胁差！你在雨哭岭找到它了！",
			 "choices": [
				{"label": "物归原主（名望 +10、最大生命 +10、铜钱 +40）", "action": Callable(self, "_act_return_xiaoling")},
				{"label": "留在身边提炼刀魄（刀魄 +1、名望 -5）", "action": Callable(self, "_act_keep_xiaoling")}
			]}
		])
		return
	start_dialogue([
		{"speaker": "小铃", "seal": "铃", "title": "柊町少女", "portrait": "res://assets/portraits/xiaoling.jpg",
		 "text": "朔哥哥，昨夜逃难时我把父亲的旧胁差掉在雨哭岭西边的泥坡上了……如果你路过那里，能帮我寻回来吗？"}
	])

func talk_tokuro() -> void:
	var f: Dictionary = main.flags
	if f.get("pickedLetter", false) and not f.get("letterResolved", false):
		start_dialogue([
			{"speaker": "藤九郎", "seal": "夜", "title": "老守夜人", "portrait": "res://assets/portraits/tokuro.jpg",
			 "text": "你从雨哭岭石灯笼里带回了那封被雨水浸透的旧信？那是当年刀葬队写给柊一刀斋的密函……",
			 "choices": [
				{"label": "把信交给藤九郎（铜钱 +40、名望 +10）", "action": Callable(self, "_act_deliver_letter")},
				{"label": "当场烧毁（铜钱 +15、名望 -5）", "action": Callable(self, "_act_burn_letter")}
			]}
		])
		return
	start_dialogue([
		{"speaker": "藤九郎", "seal": "夜", "title": "老守夜人", "portrait": "res://assets/portraits/tokuro.jpg",
		 "text": "刀不是铁块，蚀月一来，它们比活人更记仇。若你在雨哭岭东段石灯笼旁见到一封油纸信，带回来给我看看吧。"}
	])

func interact_shrine() -> void:
	main.saku.hp = main.saku.max_hp
	main.saku.ki = main.saku.max_ki
	main.set_respawn(main.current_stage_id, main.saku.global_position.x)
	SfxSynth.play_medicine()
	var can_offer: bool = main.copper >= BladeData.OFFERING_PRICE
	var offer_lbl := "供奉 20 铜钱（回满血 + 刷新野外敌人 + 听一段刀铭）" if can_offer else "供奉 20 铜钱（铜钱不足）"
	start_dialogue([
		{"speaker": "古神社", "seal": "祠", "title": "休整与听铭", "portrait": "",
		 "text": "你在石祠前暂歇，气血与气力尽数回复，重整点已记于此。",
		 "choices": [
			{"label": offer_lbl, "action": Callable(self, "_act_shrine_offering")},
			{"label": "起身继续前行", "action": func(): pass}
		]}
	])

func interact_mound(lore_idx: int) -> void:
	var txt: String = BladeData.INSCRIPTIONS[clampi(lore_idx, 0, BladeData.INSCRIPTIONS.size() - 1)]
	SfxSynth.play_sheathe()
	start_dialogue([{"speaker": "听刀残碑", "seal": "铭", "title": "刀铭碎片", "portrait": "", "text": txt}])

func interact_sign() -> void:
	start_dialogue([
		{"speaker": "演武木牌", "seal": "武", "title": "柊町道场要诀", "portrait": "",
		 "text": "【J】四段连斩（连按绝不打断挥刀；起跳/刀技/闪避可取消后摇与段间间隔）\n【W+J】上斩伪二段跳  |  【U】收刀积锋意 / 山岚聚岚蓄风\n【L】受击前刹那闪避触发子弹时间  |  【K】重斩破铁伞盾（山岚可长按耗气蓄力）"}
	])

func event_apprentice() -> void:
	var f: Dictionary = main.flags
	if f.get("apprenticeResolved", false):
		return
	start_dialogue([
		{"speaker": "学徒阿辰", "seal": "徒", "title": "火取铁铺学徒", "portrait": "",
		 "text": "朔师兄救命！奉行的探子砍伤了我的腿，刚拎着钱袋往桥东跑了！",
		 "choices": [
			{"label": "先救阿辰包扎送回柊町（断水锻造 -20 铜钱、名望 +5）", "action": Callable(self, "_act_rescue_apprentice")},
			{"label": "不顾阿辰，追击夺回钱袋（铜钱 +30、名望 -5）", "action": Callable(self, "_act_chase_bandit")}
		]}
	])

func _act_give_inscription() -> void:
	main.flags["inscriptionResolved"] = true
	main.flags["gaveInscriptionToChiyo"] = true
	main.add_fame(5)
	main.saku.max_ki += 10.0
	main.saku.ki = main.saku.max_ki
	main.show_toast("北鸟居已启封！可向北进入【锈钟堂】决战十文字！", 3.4)

func _act_keep_inscription() -> void:
	main.flags["inscriptionResolved"] = true
	main.flags["keptInscription"] = true
	main.add_fame(-5)
	main.show_toast("北鸟居已启封！你留下了刀铭，拔刀杀意更盛。", 3.4)

func _act_return_xiaoling() -> void:
	main.flags["xiaolingResolved"] = true
	main.flags["returnedBlade"] = true
	main.add_fame(10)
	main.add_copper(40)
	main.saku.max_hp += 10
	main.saku.hp = main.saku.max_hp
	main.show_toast("小铃赠你护符：最大生命 +10，名望 +10，铜钱 +40！", 3.0)

func _act_keep_xiaoling() -> void:
	main.flags["xiaolingResolved"] = true
	main.flags["keptBlade"] = true
	main.add_soul(1)
	main.add_fame(-5)
	main.show_toast("你收下胁差提炼出 1 枚刀魄（名望 -5）。", 3.0)

func _act_deliver_letter() -> void:
	main.flags["letterResolved"] = true
	main.flags["deliveredLetter"] = true
	main.add_copper(40)
	main.add_fame(10)
	main.show_toast("支线【雨中的信】完成：铜钱 +40，名望 +10！", 2.8)

func _act_burn_letter() -> void:
	main.flags["letterResolved"] = true
	main.flags["burnedLetter"] = true
	main.add_copper(15)
	main.add_fame(-5)
	main.show_toast("火光吞没了旧信。夜刃在鞘中轻笑了一声。", 2.8)
	trigger_blade_voice("kill", "yoruha")

func _act_shrine_offering() -> void:
	if main.copper >= BladeData.OFFERING_PRICE:
		main.copper -= BladeData.OFFERING_PRICE
		main.saku.hp = main.saku.max_hp
		main.respawn_current_stage_enemies()
		var idx: int = int(main.flags.get("offeringLoreIdx", 0)) % BladeData.INSCRIPTIONS.size()
		main.flags["offeringLoreIdx"] = idx + 1
		start_dialogue([{"speaker": "听刀回响", "seal": "铭", "title": "神社供奉", "portrait": "", "text": BladeData.INSCRIPTIONS[idx]}])

func _act_rescue_apprentice() -> void:
	main.flags["apprenticeResolved"] = true
	main.flags["rescuedApprentice"] = true
	main.add_fame(5)
	main.refresh_stage_npcs()
	main.show_toast("你护送阿辰脱险：断水升级费用 -20 铜钱，名望 +5！", 3.0)

func _act_chase_bandit() -> void:
	main.flags["apprenticeResolved"] = true
	main.flags["chasedBandit"] = true
	main.add_copper(30)
	main.add_fame(-5)
	main.refresh_stage_npcs()
	main.show_toast("你追斩探子夺得 30 铜钱（名望 -5）。", 3.0)

func interact_dansui_altar() -> void:
	var f: Dictionary = main.flags
	if f.get("gotDansui", false):
		main.show_toast("【断水】已在你腰间，按 2 键即可切换。", 1.8)
		return
	f["gotDansui"] = true
	main.grant_blade("dansui")
	start_dialogue([
		{"speaker": "断水（刀语）", "seal": "断", "title": "新得名刀 · 重击 / 反击", "portrait": "res://assets/portraits/blade_dansui.jpg",
		 "text": "「雨落三千，\n刀只取一滴。\n他等的人没来。所以我一直在等。」"},
		{"speaker": "听刀回响", "seal": "铭", "title": "取得刀铭残片", "portrait": "",
		 "text": "你自山祠石台请出【断水】（按 2 切换，I 键「逆浪」架式反击），并拾得雨哭岭刀铭残片。可返柊町找千代商议，或继续向东挑战铁伞僧！"}
	])

func interact_waterfall_lock() -> void:
	var f: Dictionary = main.flags
	if not f.get("gotRustKey", false):
		start_dialogue([
			{"speaker": "瀑布空刀架", "seal": "锁", "title": "锈锁紧闭", "portrait": "",
			 "text": "大瀑布水幕后隐约透出紫雾，石门铁锁早已生锈。需先击败西侧断桥的精英【铁伞僧】取得「锈钥」。"}
		])
		return
	main.load_stage("waterfall_cave", 110.0)

func interact_yoruha_altar() -> void:
	var f: Dictionary = main.flags
	if f.get("gotYoruha", false):
		main.show_toast("【夜刃】已在你腰间，按 3 键即可切换。", 1.8)
		return
	f["gotYoruha"] = true
	main.grant_blade("yoruha")
	start_dialogue([
		{"speaker": "夜刃（刀语）", "seal": "夜", "title": "新得名刀 · 速攻 / 背刺", "portrait": "res://assets/portraits/blade_yoruha.jpg",
		 "text": "「别听那两把老骨头的。杀快一点，痛就追不上你。按 3 换我上场，I 键穿身无月！」"}
	])

func interact_north_gate() -> void:
	if not main.flags.get("inscriptionResolved", false):
		start_dialogue([
			{"speaker": "北鸟居", "seal": "封", "title": "锈钟堂封印", "portrait": "",
			 "text": "朱红鸟居后钟声沉闷。先去雨哭岭取得刀铭残片并向千代复命，再踏入锈钟堂面对十文字。"}
		])
		return
	main.load_stage("rust_bell_hall", 110.0)

func start_tenmonji_intro() -> void:
	start_dialogue([
		{"speaker": "灰烬奉行 · 十文字", "seal": "奉", "title": "第一章 Boss", "portrait": "res://assets/portraits/tenmonji.jpg",
		 "text": "柊一刀斋的徒弟……你果然带着【藏锋】来了。无锋一旦铸成，霜见所有人的杀意与记忆都会清空，战乱就此终结。"},
		{"speaker": "朔", "seal": "朔", "title": "末代刀守", "portrait": "res://assets/portraits/saku.jpg",
		 "text": "清空记忆换来的太平，既不是人，也不是刀。把师父的刀铭还来！",
		 "on_done": func(): main.begin_boss_fight("boss")}
	])

func start_ch1_ending_choice() -> void:
	start_dialogue([
		{"speaker": "灰烬奉行 · 十文字", "seal": "奉", "title": "裂钟之下", "portrait": "res://assets/portraits/tenmonji.jpg",
		 "text": "……好一招居合。刀铭就在这里。决定吧，朔——这柄刀，与这座霜见国，究竟该往何处去？",
		 "choices": [
			{"label": "【藏】封刀止杀，押送十文字受审（藏锋之道）", "action": func(): main.finish_chapter_one("cang")},
			{"label": "【断】震碎刀铭，断绝万刀执念（断水之道）", "action": func(): main.finish_chapter_one("duan")},
			{"label": "【夜】夺走无锋残胚，成为新的奉行（夜刃之道）", "action": func(): main.finish_chapter_one("ye")}
		]}
	])

# ================= 第二章《风岚听蝉》：拜访青岚师父 + 蝉时雨 + 山岚 =================

func talk_master() -> void:
	var f: Dictionary = main.flags
	if not f.get("masterGuidedChanshiyu", false):
		f["masterGuidedChanshiyu"] = true
		start_dialogue([
			{"speaker": "青岚师父", "seal": "师", "title": "风岚隐师 · 晴竹问剑", "portrait": "",
			 "text": "……你来了，朔。晴日风岚正好，你腰间虽已佩旧刃，却还未听过「静极生响」与「无鞘蓄岚」两重剑意。"},
			{"speaker": "青岚师父", "seal": "师", "title": "风岚隐师 · 指引一【蝉时雨】", "portrait": "",
			 "text": "这一岗藏着两柄截然不同的名刀，切忌贪多嚼不烂。先往东登【听蝉风铃竹台】，听清夏蝉骤止的那一拍，把第六铭【蝉时雨】请回来给为师过目。",
			 "choices": [
				{"label": "谢师父指点，这就东去【听蝉风铃竹台】！", "action": func(): main.show_toast("已获师父第一段指引：向东登高台请出【蝉时雨】！", 3.2)},
				{"label": "先在师父竹棚整备补给 / 锻刀", "action": func(): main.open_shop()}
			]}
		])
		return

	if not main.saku.owned_blades.get("chanshiyu", false):
		start_dialogue([
			{"speaker": "青岚师父", "seal": "师", "title": "风岚隐师", "portrait": "",
			 "text": "【听蝉风铃竹台】就在东面竹径高台之上。先请出【蝉时雨】，再回我这里听下一式。",
			 "choices": [
				{"label": "竹棚补给 / 砥石锻刀", "action": func(): main.open_shop()},
				{"label": "弟子明白", "action": func(): pass}
			]}
		])
		return

	if not f.get("masterGuidedShanlan", false):
		f["masterGuidedShanlan"] = true
		f["duanfengUnlocked"] = true
		start_dialogue([
			{"speaker": "青岚师父", "seal": "师", "title": "风岚隐师 · 指引二【山岚】", "portrait": "",
			 "text": "好清脆的翠竹金响！你已得【蝉时雨】的疾雨之速。现在，该去见识截然相反的「重」与「苍岚」了。"},
			{"speaker": "青岚师父", "seal": "师", "title": "风岚隐师 · 野太刀要诀", "portrait": "",
			 "text": "东侧【风岚巨石岗】插着第九铭野太刀【山岚】——它刀身太长，根本无法入鞘！按【U】改为苍蓝「聚岚蓄风」，接【J】发裂风波、接【I】卷龙卷聚怪、接【K】劈崩岳斩；平时长按【K】更能持续耗气换取破山重斩！"},
			{"speaker": "青岚师父", "seal": "师", "title": "风岚隐师 · 断风之约", "portrait": "",
			 "text": "请出【山岚】后，顺石阶东上【断风亭 · 听竹台】。为师已在晴空云台备剑，等你来试这两把新刀！",
			 "choices": [
				{"label": "领命！前往【风岚巨石岗】请出山岚，再赴断风亭！", "action": func(): main.show_toast("已获第二段指引！【风岚巨石岗】与【断风亭】均已开放！", 3.4)},
				{"label": "先整备补给 / 砥石锻刀（享师父优惠 -15 铜钱）", "action": func(): main.open_shop()}
			]}
		])
		return

	start_dialogue([
		{"speaker": "青岚师父", "seal": "师", "title": "风岚隐师", "portrait": "",
		 "text": "晴风已起，我将在东端【断风亭】候你试刃。按 M 键亦可直接驿传前往。",
		 "choices": [
			{"label": "竹棚补给 / 砥石锻刀", "action": func(): main.open_shop()},
			{"label": "即刻前往【断风亭】", "action": func(): main.load_stage("duanfeng_pavilion", 110.0)},
			{"label": "稍候再赴约", "action": func(): pass}
		]}
	])

func interact_chanshiyu_altar() -> void:
	var f: Dictionary = main.flags
	if main.saku.owned_blades.get("chanshiyu", false):
		main.show_toast("【蝉时雨】已在你腰间，按 4 键即可切换。", 1.8)
		return
	if not f.get("masterGuidedChanshiyu", false):
		start_dialogue([
			{"speaker": "听蝉风铃竹台", "seal": "蝉", "title": "未闻其拍", "portrait": "",
			 "text": "翠竹风铃在晴风中轻颤，刀台上的细刃纹丝不动。先回西侧拜访【青岚师父】，求得听蝉心法指引吧。"}
		])
		return
	f["gotChanshiyu"] = true
	main.grant_blade("chanshiyu")
	start_dialogue([
		{"speaker": "蝉时雨（刀语）", "seal": "蝉", "title": "第六铭 · 翠竹金露疾斩", "portrait": "res://assets/blades/blade_chanshiyu.png",
		 "text": "「晴竹风止时，夏蝉第一声便落在刃上——极短普攻间隔，按 I 键释放翠竹金露【骤雨】震碎弹道！」"},
		{"speaker": "竹岗回响", "seal": "指", "title": "返见青岚师父", "portrait": "",
		 "text": "你已请出【蝉时雨】（按 4 切换）。现在返回西侧拜访【青岚师父】，请教第二把名刀【山岚】的下落！"}
	])

func interact_shanlan_altar() -> void:
	var f: Dictionary = main.flags
	if main.saku.owned_blades.get("shanlan", false):
		main.show_toast("野太刀【山岚】已在你肩上，按 5 键即可切换。", 1.8)
		return
	if not f.get("masterGuidedShanlan", false):
		start_dialogue([
			{"speaker": "风岚巨石岗", "seal": "岚", "title": "重刃未启", "portrait": "",
			 "text": "巨石上斜插着一柄足有七尺长的苍蓝野太刀，风势沉重难拔。需先取得【蝉时雨】并返见【青岚师父】获得「聚岚蓄风」指引！"}
		])
		return
	f["gotShanlan"] = true
	main.grant_blade("shanlan")
	start_dialogue([
		{"speaker": "山岚（刀语）", "seal": "岚", "title": "第九铭 · 野太刀苍岚蓄风", "portrait": "res://assets/blades/blade_shanlan.png",
		 "text": "「野太刀无鞘可入，只以肩扛山风！按 U 聚苍岚蓄风（接 J 裂风波 / I 龙卷聚怪 / K 山岚崩岳斩），或长按 K 耗气蓄力重斩！」"},
		{"speaker": "竹岗回响", "seal": "约", "title": "东赴断风亭", "portrait": "",
		 "text": "双刀已齐！继续向东过石阶（或按 M 舆图驿传），登【断风亭 · 听竹台】与青岚师父问风试刃！"}
	])

func interact_duanfeng_gate() -> void:
	if not main.flags.get("duanfengUnlocked", false):
		start_dialogue([
			{"speaker": "断风亭石阶", "seal": "岚", "title": "云雾未开", "portrait": "",
			 "text": "通往断风亭的石阶被晴岚山风封锁。先完成【青岚师父】的两段名刀指引后再来赴约。"}
		])
		return
	main.load_stage("duanfeng_pavilion", 110.0)

func start_master_intro() -> void:
	start_dialogue([
		{"speaker": "青岚师父", "seal": "师", "title": "第二章 Boss · 断风亭", "portrait": "",
		 "text": "晴日云海，竹风正好。朔，把你刚领悟的【蝉时雨】与【山岚】全使出来吧——莫留手！"},
		{"speaker": "朔", "seal": "朔", "title": "末代刀守", "portrait": "res://assets/portraits/saku.jpg",
		 "text": "弟子朔，请师父赐教！",
		 "on_done": func(): main.begin_boss_fight("bossMaster")}
	])

func start_ch2_ending_choice() -> void:
	start_dialogue([
		{"speaker": "青岚师父", "seal": "师", "title": "问风礼毕", "portrait": "",
		 "text": "哈哈……好一记风岚听蝉！快极如雨，重极如山，你已真正听懂了这两柄刀。告诉我，带着这份体悟，你将如何走接下来的路？",
		 "choices": [
			{"label": "【听蝉守静】以静制动，守住每一道不该被抹去的刀铭", "action": func(): main.finish_chapter_two("chanshiyu")},
			{"label": "【驭岚破阵】以山岚重刃正面劈开幕府刀狩之局", "action": func(): main.finish_chapter_two("shanlan")},
			{"label": "【孤刃问天】不拘师承，以己之道裁决无锋归宿", "action": func(): main.finish_chapter_two("lone")}
		]}
	])
