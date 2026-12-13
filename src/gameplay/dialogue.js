// ============================================================================
// 《霜见刀谭》对话树、角色像素立绘映射、抉择 flags 与动态刀语系统
// ============================================================================
import { CONFIG } from '../data/config.js';

export class DialogueSystem {
  constructor(ui, audio, input) {
    this.ui = ui;
    this.audio = audio;
    this.input = input;
    this.active = false;
    this.pages = [];
    this.pageIdx = 0;
    this.charIdx = 0;
    this.charTimer = 0;
    this.CHAR_INTERVAL = 0.020;
    this.currentChoices = null;
    this.onComplete = null;
    this.bladeVoiceTimer = 0;
  }

  isActive() {
    return this.active;
  }

  start(dlgPages, choices = null, doneCb = null) {
    this.pages = dlgPages || [];
    this.pageIdx = 0;
    this.charIdx = 0;
    this.charTimer = 0;
    this.currentChoices = choices;
    this.onComplete = doneCb;
    this.active = true;
    this.input.clearAll();
    this.ui.openDialogue(this.pages[0], '', false, null);
  }

  update(dt) {
    if (this.bladeVoiceTimer > 0) {
      this.bladeVoiceTimer -= dt;
      if (this.bladeVoiceTimer <= 0) {
        this.ui.hideBladeVoice();
      }
    }
    if (!this.active || this.pages.length === 0) return;

    const cur = this.pages[this.pageIdx];
    const full = cur.text || '';
    if (this.charIdx < full.length) {
      this.charTimer += dt;
      while (this.charTimer >= this.CHAR_INTERVAL && this.charIdx < full.length) {
        this.charTimer -= this.CHAR_INTERVAL;
        this.charIdx++;
      }
      const finished = this.charIdx >= full.length;
      const showChoices = finished && this.pageIdx === this.pages.length - 1 ? this.currentChoices : null;
      this.ui.openDialogue(cur, full.slice(0, this.charIdx), finished, showChoices);
    }
  }

  advance(game) {
    if (!this.active || this.pages.length === 0) return;
    const cur = this.pages[this.pageIdx];
    const full = cur.text || '';

    if (this.charIdx < full.length) {
      this.charIdx = full.length;
      const showChoices = this.pageIdx === this.pages.length - 1 ? this.currentChoices : null;
      this.ui.openDialogue(cur, full, true, showChoices);
      this.audio.playUiClick();
      return;
    }

    if (this.pageIdx < this.pages.length - 1) {
      this.pageIdx++;
      this.charIdx = 0;
      this.charTimer = 0;
      this.audio.playUiClick();
      this.ui.openDialogue(this.pages[this.pageIdx], '', false, null);
      return;
    }

    if (!this.currentChoices || this.currentChoices.length === 0) {
      this.close();
      if (this.onComplete) {
        const cb = this.onComplete;
        this.onComplete = null;
        cb(game);
      }
    }
  }

  selectChoice(idx, game) {
    if (!this.active || !this.currentChoices || !this.currentChoices[idx]) return;
    const ch = this.currentChoices[idx];
    this.audio.playUiClick();
    this.close();
    if (ch.action) ch.action(game);
  }

  close() {
    this.active = false;
    this.pages = [];
    this.currentChoices = null;
    this.ui.closeDialogue();
    this.input.clearAll();
  }

  triggerBladeVoice(game, eventKey, customBladeId, customLine) {
    const bid = customBladeId || game.player.bladeId;
    const b = CONFIG.BLADES[bid];
    if (!b) return;
    let line = customLine;
    if (!line) {
      const pool = b.voices[eventKey];
      if (!pool) return;
      if (Array.isArray(pool)) {
        if (eventKey === 'kill' && bid === 'cangfeng' && game.telemetry.kills >= 6 && game.telemetry.sheatheCount <= 2) {
          line = '你忘了收刀。只记得杀。';
        } else if (eventKey === 'sheathe' && bid === 'yoruha' && game.telemetry.perfectDodges >= 3) {
          line = '哟，步子挺滑溜嘛。趁他们慢下来，往背上捅。';
        } else {
          line = pool[Math.floor(Math.random() * pool.length)];
        }
      } else {
        line = pool;
      }
    }
    this.bladeVoiceTimer = bid === 'dansui' ? 4.4 : 3.6;
    this.ui.showBladeVoice(bid, `【刀语 · ${b.name}】`, line);
  }

  interactNpc(id, game) {
    if (id === 'npc_chiyo') return this.talkChiyo(game);
    if (id === 'npc_xiaoling') return this.talkXiaoling(game);
    if (id === 'npc_tokuro') return this.talkTokuro(game);
    if (id === 'event_apprentice') return this.eventApprentice(game);
    if (id === 'npc_master') return this.talkMaster(game);
  }

  // ================= 第二章核心 NPC：青岚师父（拜访请教 -> 指引【蝉时雨】与野太刀【山岚】） =================
  talkMaster(game) {
    const f = game.flags;
    const p = game.player;
    const ch1Echo = f.endingChoice === 'duan'
      ? '你在锈钟堂斩碎无锋雏形一事，山风早已吹到了竹岗。敢断旧执，好胆色。'
      : (f.endingChoice === 'ye'
        ? '你袖中带着无锋雏形的冷意……越是手握利刃，越该来晴竹里静一静心。'
        : '你没有在锈钟堂杀绝十文字，而是守住了刀铭最后的余温。一刀斋若有知，也会欣慰。');

    // 第 1 次拜访：授予【蝉时雨】指引
    if (!f.masterGuidedChanshiyu) {
      f.masterGuidedChanshiyu = true;
      this.start([
        {
          speaker: '青岚师父', role: '风岚竹岗隐师', seal: '师', portrait: 'saku',
          text: `朔，你总算踏进这片晴日竹海了。${ch1Echo}\n一路苦战至此，你的刀势虽利，却还缺两样东西——一曰「听拍之耳」，二曰「驭风之腕」。`
        },
        {
          speaker: '青岚师父', role: '风岚竹岗隐师', seal: '师', portrait: 'saku',
          text: '顺竹径向东跃上【听蝉风铃竹台】，第六铭【蝉时雨】便悬在风铃之下。\n晴日无雨，却有蝉声如骤雨。先去寻得【蝉时雨】听清它的拍子，再回亭畔来找为师——届时我再指引你去拔第二把重刃。'
        }
      ], [
        { label: '1. 谢师父指点，这就东去【听蝉风铃竹台】', action: (g) => g.showToast('获青岚师父指引：向东跃上听蝉风铃竹台，领悟第六铭【蝉时雨】！', 4.0) },
        { label: '2. 请师父开炉整备（购药 / 锻刀升级 / 请教心法）', action: (g) => g.ui.openShop(g) }
      ]);
      return;
    }

    // 第 2 次拜访（已得蝉时雨，尚未得山岚指引）：授予野太刀【山岚】指引 + 开放断风亭！
    if (p.ownedBlades.chanshiyu && !f.masterGuidedShanlan) {
      f.masterGuidedShanlan = true;
      f.duanfengUnlocked = true;
      this.start([
        {
          speaker: '青岚师父', role: '风岚竹岗隐师', seal: '师', portrait: 'saku',
          text: '听见你腰间【蝉时雨】的清响了——四击回气，一记【骤雨】更能震碎漫天飞矢。你悟得很快。'
        },
        {
          speaker: '青岚师父', role: '风岚竹岗隐师', seal: '师', portrait: 'saku',
          text: '既已听懂轻音，便去东侧【风岚巨石岗】拔起第九铭野太刀【山岚】吧！记牢为师的口诀：\n「山岚乃野太刀，无法入鞘。按【U】蓄风绕身，接【J】发裂风波、接【I】起龙卷聚怪、接【K】施山岚崩岳；平时【长按 K】更能耗气换取破山重斩风力！」'
        },
        {
          speaker: '青岚师父', role: '风岚竹岗隐师', seal: '师', portrait: 'saku',
          text: '拔起【山岚】后，便由竹岗最东端石阶踏上【断风亭 · 听竹台】。为师将在云台之上，以「问风试刃」考校你这两把新刀！'
        }
      ], [
        { label: '1. 谨记师父口诀，这就东去拔取【山岚】！', action: (g) => g.showToast('获师父二阶指引！向东击败护岗僧，于风岚巨石岗拔取野太刀【山岚】！', 4.4) },
        { label: '2. 先行购药 / 锻造佩刀', action: (g) => g.ui.openShop(g) }
      ]);
      return;
    }

    // 若尚未拿到蝉时雨再次拜访：提醒位置并提供补给
    if (!p.ownedBlades.chanshiyu) {
      this.start([{
        speaker: '青岚师父', role: '风岚竹岗隐师', seal: '师', portrait: 'saku',
        text: '晴竹风轻，莫要心急。向东跃上【听蝉风铃竹台】领悟【蝉时雨】后，再来亭畔见我；若缺金疮药或需淬炼佩刀，此处亦可整备。'
      }], [
        { label: '1. 打开竹岗补给与锻刀', action: (g) => g.ui.openShop(g) },
        { label: '2. 告辞，前往寻刀', action: () => {} }
      ]);
      return;
    }

    // 已得二阶指引：随时可前往断风亭或锻刀
    this.start([{
      speaker: '青岚师父', role: '风岚竹岗隐师', seal: '师', portrait: 'saku',
      text: p.ownedBlades.shanlan
        ? '【蝉时雨】与野太刀【山岚】皆已随你心意。去最东端石阶步入【断风亭 · 听竹台】吧，为师在晴空云台候你问风试刃！'
        : '向东穿过竹径、击破护岗僧后跃上【风岚巨石岗】，便可拔取野太刀【山岚】。切记长按 K 耗气蓄力与 U 蓄风接 J/I/K 三变之法。'
    }], [
      { label: '1. 打开竹岗补给与锻刀', action: (g) => g.ui.openShop(g) },
      { label: '2. 拜别师父', action: () => {} }
    ]);
  }

  talkChiyo(game) {
    const f = game.flags;
    if (f.gotInscription && !f.inscriptionResolved) {
      this.start([
        {
          speaker: '千代', role: '火取一门刀匠', seal: '锻', portrait: 'chiyo',
          text: '你真的把那枚刀铭残片带回来了……而且，你腰间那把“断水”也在微微发颤。\n雨哭岭祠里的记忆，你都听见了吧？'
        },
        {
          speaker: '千代', role: '火取一门刀匠', seal: '锻', portrait: 'chiyo',
          text: '柊一刀斋师父当年确实执行过一次刀葬。他守着柊町一生，大半是为了还那一夜的债。\n十文字就在中街北鸟居后的【锈钟堂】里。欲破雾封，须先定这枚刀铭的去处——'
        },
        {
          speaker: '藏锋（刀语）', role: '师父遗刀', seal: '藏', portrait: 'blade_cangfeng',
          text: '“别把它留在我身上。太沉了。”'
        }
      ], [
        {
          label: '1. 将刀铭交予千代封印（名望 +5，得刀铭护符：最大气 +5）',
          action: (g) => {
            g.flags.inscriptionResolved = true;
            g.flags.gaveInscriptionToChiyo = true;
            g.addFame(5);
            g.player.maxKi += 5;
            g.player.ki = g.player.maxKi;
            this.start([{
              speaker: '千代', role: '火取一门刀匠', seal: '锻', portrait: 'chiyo',
              text: '……好。火取一门会替它留着炉温，不叫幕府熔去。\n拿着这枚刀铭护符，中街北鸟居的雾封已散。往那里按 E 踏入【锈钟堂】，去见十文字吧。'
            }], null, () => {
              g.showToast('北鸟居雾封已散！前往柊町中街鸟居按 [E] 进入【锈钟堂】。', 4.0);
            });
          }
        },
        {
          label: '2. 自己留存刀铭余威（拔刀斩伤害 +10%，名望 -5）',
          action: (g) => {
            g.flags.inscriptionResolved = true;
            g.flags.keptInscription = true;
            g.addFame(-5);
            this.start([{
              speaker: '千代', role: '火取一门刀匠', seal: '锻', portrait: 'chiyo',
              text: '……你要自己背着这些死人的执念去挥刀？\n也罢。北鸟居的雾封已随刀铭共鸣裂开。别在蚀月下把自己也熔成铁。'
            }], null, () => {
              this.triggerBladeVoice(g, 'custom', g.player.ownedBlades.yoruha ? 'yoruha' : 'cangfeng',
                g.player.ownedBlades.yoruha ? '聪明。攥在自己手里的才叫刀，交给别人叫供品。' : '……你和当年的他，越来越像了。');
              g.showToast('拔刀斩伤害 +10%！前往中街北鸟居按 [E] 进入【锈钟堂】。', 4.0);
            });
          }
        }
      ]);
      return;
    }

    if (!f.metChiyo) {
      f.metChiyo = true;
      this.start([
        {
          speaker: '千代', role: '火取一门刀匠', seal: '锻', portrait: 'chiyo',
          text: '朔，你还活着……谢天谢地。昨夜灰烬奉行搜町，若不是你挡在炉门前，连我也成灰了。\n令师柊一刀斋的遗体我已替你收殓在神社樱树下。'
        },
        {
          speaker: '千代', role: '火取一门刀匠', seal: '锻', portrait: 'chiyo',
          text: '十文字夺走了镇町刀铭，退守北鸟居后的【锈钟堂】，余片被押往东面【雨哭岭】。\n先去东侧演武场熟悉“收刀积锋意”与“刹那闪避”，再进雨哭岭追回刀铭。需要伤药或锻刀，随时来找我。'
        }
      ], [
        { label: '1. 打开火取铁铺（购药 / 锻刀升级 / 卖素材 / 打听情报）', action: (g) => g.ui.openShop(g) },
        { label: '2. 告辞，先去整备', action: () => {} }
      ]);
      return;
    }

    const lines = [];
    if (f.rescuedApprentice && !f.chiyoThankedApprentice) {
      f.chiyoThankedApprentice = true;
      lines.push({
        speaker: '千代', role: '火取一门刀匠', seal: '锻', portrait: 'chiyo',
        text: '阿辰平安逃回来了，说若不是你舍下铜钱先救他，他早死在雨哭岭上了。\n这份情火取一门记着——往后锻造【断水】，工钱我都少收二十文。'
      });
    } else if (f.chasedCulprit && !f.chiyoMentionedWound) {
      f.chiyoMentionedWound = true;
      lines.push({
        speaker: '千代', role: '火取一门刀匠', seal: '锻', portrait: 'chiyo',
        text: '阿辰浑身是血爬回町里，说在雨哭岭见你追着灰烬信使去了……\n我不怪你。乱世里，人人都在算自己的账。'
      });
    }

    if (game.fame >= CONFIG.ECONOMY.FAME_DISCOUNT_THRESHOLD && !f.chiyoFameTalked) {
      f.chiyoFameTalked = true;
      lines.push({
        speaker: '千代', role: '火取一门刀匠', seal: '锻', portrait: 'chiyo',
        text: '町里的人都在念你的名。蚀月之夜，肯替活人留一线生路的武士已经不多了。\n从今日起，我这铁铺一应药石与锻费皆予你九折。愿你握稳手中刃。'
      });
    }

    if (lines.length === 0) {
      lines.push({
        speaker: '千代', role: '火取一门刀匠', seal: '锻', portrait: 'chiyo',
        text: f.inscriptionResolved
          ? '中街北鸟居的雾封已经散了，按 E 便可直入【锈钟堂】。带足伤药，看准十文字居合的前摇闪避。'
          : '东面雨哭岭雨势正紧。跳上崖壁木台说不定能找到前人藏下的刀魄；遇见铁伞僧时，记得用【K 重斩】破开铁伞。'
      });
    }

    this.start(lines, [
      { label: '1. 打开火取铁铺（购药 / 锻刀 / 卖素材 / 打听情报）', action: (g) => g.ui.openShop(g) },
      { label: '2. 暂不需要', action: () => {} }
    ]);
  }

  talkXiaoling(game) {
    const f = game.flags;
    if (f.xiaolingResolved) {
      this.start([{
        speaker: '小铃', role: '柊町少女', seal: '铃', portrait: 'xiaoling',
        text: f.returnedXiaolingBlade
          ? '谢谢你，朔哥哥。父亲的胁差我收进神龛了……只要还有人记得它，它就不会变成妖刀吧。'
          : '……没找到吗。没关系，也许早就化在雨哭岭的泥水里了。'
      }]);
      return;
    }

    if (f.pickedXiaolingBlade) {
      this.start([{
        speaker: '小铃', role: '柊町少女', seal: '铃', portrait: 'xiaoling',
        text: '啊——那柄缠着旧白布的胁差！真的是父亲留下的那一把！\n灰烬兵说无铭的刀都要熔掉，我以为再也见不到了……朔哥哥，能还给我吗？'
      }], [
        {
          label: '1. 将胁差归还小铃（名望 +10，获得护符：最大 HP +10）',
          action: (g) => {
            g.flags.xiaolingResolved = true;
            g.flags.returnedXiaolingBlade = true;
            g.addFame(10);
            g.player.maxHp += 10;
            g.player.hp = Math.min(g.player.maxHp, g.player.hp + 10);
            this.start([{
              speaker: '小铃', role: '柊町少女', seal: '铃', portrait: 'xiaoling',
              text: '谢谢你！这是母亲留下的素布护符，戴在腰间能护心脉——请一定要收下。'
            }], null, () => {
              g.showToast('归还小铃的刀：名望 +10，最大生命永久 +10！', 2.8);
            });
          }
        },
        {
          label: '2. 谎称未找到，私留胁差炼作刀魄（刀魄 +1，名望 -5）',
          action: (g) => {
            g.flags.xiaolingResolved = true;
            g.flags.keptXiaolingBlade = true;
            g.addSoul(1);
            g.addFame(-5);
            this.start([{
              speaker: '小铃', role: '柊町少女', seal: '铃', portrait: 'xiaoling',
              text: '……是吗。雨太大了，找不到也正常。打扰你了，朔哥哥。'
            }], null, () => {
              this.triggerBladeVoice(g, 'custom', g.player.ownedBlades.yoruha ? 'yoruha' : 'cangfeng',
                g.player.ownedBlades.yoruha ? '哼，小丫头拿一把破铁有什么用？炼成刀魄喂我才像话。' : '……这枚刀魄很冷。');
              g.showToast('收下胁差化作【刀魄 ×1】，名望 -5。', 2.8);
            });
          }
        }
      ]);
      return;
    }

    f.acceptedXiaolingQuest = true;
    this.start([{
      speaker: '小铃', role: '柊町少女', seal: '铃', portrait: 'xiaoling',
      text: '朔哥哥……昨夜灰烬兵抄走我家祖传的无铭胁差，丢在东面【雨哭岭山道前段的刀冢旁】了。\n它没有名号，在蚀月雨里放久了会化妖的。你路过那里时，能帮我寻回来吗？'
    }]);
  }

  talkTokuro(game) {
    const f = game.flags;
    if (f.letterResolved) {
      this.start([{
        speaker: '藤九郎', role: '老守夜人', seal: '茶', portrait: 'tokuro',
        text: f.deliveredLetter
          ? '信已经放到山道石灯笼下了？好，好……收信的旧友若还在人世，自会看见。'
          : '……那封信，你终究没送去，而是烧掉了啊。呵呵，也好。有些旧账，不翻开才活得下去。'
      }]);
      return;
    }

    if (f.hasRainLetter) {
      this.start([{
        speaker: '藤九郎', role: '老守夜人', seal: '茶', portrait: 'tokuro',
        text: '信就揣在你怀里。【雨哭岭过断桥后的石灯笼】下，原本是旧年火取一门与幕府逃兵接头的暗号。\n送到，或者烧了——你自己看罢。'
      }]);
      return;
    }

    f.hasRainLetter = true;
    this.start([
      {
        speaker: '藤九郎', role: '老守夜人', seal: '茶', portrait: 'tokuro',
        text: '小子，停一步。昨夜十文字的人走后，我在门槛下摸到一封浸了雨的密信。\n火漆上压着令师柊一刀斋早年的旧印，写明要留给【雨哭岭东段石灯笼】下的故人。'
      },
      {
        speaker: '藤九郎', role: '老守夜人', seal: '茶', portrait: 'tokuro',
        text: '老头子腿脚不行了，替我跑一趟吧。丑话说前头——信里多半记着令师当年刀葬一门刀匠的丑事。\n你是原样送去，还是就地烧成灰，全凭你自己的刀意。'
      }
    ], null, (g) => {
      g.showToast('接取支线【雨中的信】：前往雨哭岭东段石灯笼。', 2.8);
    });
  }

  eventApprentice(game) {
    if (game.flags.apprenticeResolved) return;
    this.start([{
      speaker: '学徒阿辰', role: '火取铁铺学徒', seal: '辰', portrait: 'chiyo',
      text: '救命——！朔师兄！灰烬兵抢了千代师傅的铁账簿往山道那头跑了，这边还有伏兵围着我！'
    }], [
      {
        label: '1. 留下护住阿辰突围（名望 +5，此后断水升级省 20 铜钱）',
        action: (g) => {
          g.flags.apprenticeResolved = true;
          g.flags.rescuedApprentice = true;
          g.addFame(5);
          this.start([{
            speaker: '学徒阿辰', role: '火取铁铺学徒', seal: '辰', portrait: 'chiyo',
            text: '太好了！我这就趁雨雾溜回柊町报信！\n对了，前方【雨哭岭祠】石台上供着一柄蓝鞘长刀“断水”，师兄快去取！左上方悬崖石台还有一座古祠，跳上去看看吧！'
          }], null, () => {
            g.showToast('救出学徒阿辰：名望 +5，断水锻造优惠 -20 铜钱！', 3.2);
          });
        }
      },
      {
        label: '2. 转身追截逃走的灰烬信使（铜钱 +30，名望 -5）',
        action: (g) => {
          g.flags.apprenticeResolved = true;
          g.flags.chasedCulprit = true;
          g.addCopper(30);
          g.addFame(-5);
          this.start([{
            speaker: '旁白', role: '雨中山道', seal: '雨', portrait: 'saku',
            text: '你疾步截住溃逃的灰烬信使，一刀斩落他腰间沉甸甸的钱袋（得 30 铜钱）。\n回头时，阿辰已捂着肩伤跌跌撞撞逃向柊町方向。'
          }], null, () => {
            g.showToast('追截信使：铜钱 +30，名望 -5。', 2.8);
          });
        }
      }
    ]);
  }

  interactObject(it, game) {
    const f = game.flags;
    if (it.kind === 'shrine') {
      game.setRespawn(game.stage.id, game.stage.shrineX, CONFIG.GROUND_Y);
      const canOffer = game.copper >= CONFIG.ECONOMY.OFFER_PRICE;
      this.start([{
        speaker: '神社石祠', role: '刀守栖所', seal: '社', portrait: 'saku',
        text: '雨声拍打注连绳，风铃在檐角轻响。\n你可于此静心休整，或供奉 20 铜钱唤醒一段尘封刀铭（同时重聚野外残敌）。'
      }], [
        {
          label: '1. 默礼休整（回复全部生命与气力，设为复活神社）',
          action: (g) => {
            g.player.hp = g.player.maxHp;
            g.player.ki = g.player.maxKi;
            g.audio.playWindChime();
            g.showToast('已于神社休整，气血与气力恢复。', 2.2);
          }
        },
        {
          label: `2. 供奉 20 铜钱（回满血 + 刷新野外敌人 + 听一段刀铭）${canOffer ? '' : '【铜钱不足】'}`,
          action: (g) => {
            if (g.copper < CONFIG.ECONOMY.OFFER_PRICE) {
              g.showToast('铜钱不足 20，无法供奉。', 1.8);
              return;
            }
            g.copper -= CONFIG.ECONOMY.OFFER_PRICE;
            g.player.hp = g.player.maxHp;
            g.player.ki = g.player.maxKi;
            g.respawnOutdoorEnemies();
            g.audio.playWindChime();
            const idx = g.loreReadCount % CONFIG.INSCRIPTIONS.length;
            g.loreReadCount++;
            this.start([{
              speaker: '听刀 · 神社刀铭', role: '供奉回响', seal: '铭', portrait: 'saku',
              text: CONFIG.INSCRIPTIONS[idx]
            }]);
          }
        },
        { label: '3. 离开', action: () => {} }
      ]);
      return;
    }

    if (it.kind === 'mound') {
      game.audio.playWindChime();
      this.start([{
        speaker: '听刀 · 古冢残刃', role: '刀铭记忆', seal: '听', portrait: 'saku',
        text: CONFIG.INSCRIPTIONS[it.loreIdx || 0]
      }]);
      return;
    }

    if (it.kind === 'sign') {
      this.start([{
        speaker: '柊町演武木牌', role: '横版刀理要诀', seal: '诀', portrait: 'saku',
        text: '【壹】A/D 疾行，W/空格 腾跃，S+空格 穿下木台。\n【贰】按 U 收刀：移速增一成，每 1.2 秒聚一层锋意，受击增伤二成半；收刀态按 J 打出拔刀斩，满三层触发居合绝杀。\n【叁】受击前一瞬按 L 闪避踏入“刹那”；遇铁伞僧按 K 重斩破防或跃至背后；按 1/2/3 切换名刀。'
      }]);
      return;
    }

    if (it.kind === 'northGate') {
      if (!f.inscriptionResolved) {
        this.start([{
          speaker: '北鸟居雾封', role: '通往锈钟堂', seal: '封', portrait: 'saku',
          text: '朱红鸟居前横着一层焦烟结界，隐约听见深处锈钟回响。\n先往右前往【雨哭岭】夺回刀铭残片，再返町找千代商议，方可破封进入【锈钟堂】。'
        }]);
      } else {
        game.audio.playBossPhase();
        game.loadStage('rust_bell_hall', 95, CONFIG.GROUND_Y);
        game.showToast('踏入【锈钟堂 · 裂钟终庭】', 2.4);
      }
      return;
    }

    if (it.kind === 'dansuiAltar') {
      if (f.gotDansui) {
        this.start([{ speaker: '雨哭岭供刀石台', role: '空台映雨', seal: '水', portrait: 'saku', text: '石台积满冷雨，倒映着头顶的暗红蚀月。断水已随你而去。' }]);
        return;
      }
      f.gotDansui = true;
      f.gotInscription = true;
      game.player.ownedBlades.dansui = true;
      game.audio.playBossPhase();
      const extra = f.rescuedApprentice ? '（想起阿辰临走前的嘱托，你拂去台面青苔，稳稳握住深蓝刀鞘。）\n' : '';
      this.start([
        {
          speaker: '雨哭岭祠 · 听刀', role: '刀铭真相', seal: '铭', portrait: 'saku',
          text: `${extra}指尖触及石台上的刀铭残片，一段六十年前的记忆骤然涌来——\n你看见年轻时的师父柊一刀斋挥刀斩碎一座锻炉。他曾是幕府的“刀葬执行者”，亲手毁掉过一门刀匠。`
        },
        {
          speaker: '雨哭岭祠 · 听刀', role: '刀铭真相', seal: '铭', portrait: 'tenmonji',
          text: '而在灰烬另一侧，身披奉行羽织的十文字声音嘶哑：\n“无锋一旦铸成，万刀失铭……可若不以无锋止战，蚀月还会再吞一次霜见。”\n原来十文字并非单纯的刽子手。'
        },
        {
          speaker: '断水（刀语）', role: '新得名刀 · 重击 / 反击', seal: '断', portrait: 'blade_dansui',
          text: '“雨落三千，\n刀只取一滴。\n他等的人没来。所以我一直在等。”'
        }
      ], null, (g) => {
        this.triggerBladeVoice(g, 'sheathe', 'dansui');
        g.showToast('获得名刀【断水】（按 2 切换）与【刀铭残片】！可继续向右挑战铁伞僧或返町见千代。', 4.2);
      });
      return;
    }

    if (it.kind === 'hiddenSoul') {
      if (f.gotHiddenShrineSoul) {
        this.start([{ speaker: '悬崖隐蔽古祠', role: '残冢寂寂', seal: '魄', portrait: 'saku', text: '古祠石龛已空，只剩雨滴敲在苔石上。' }]);
        return;
      }
      f.gotHiddenShrineSoul = true;
      game.addSoul(1);
      game.audio.playWindChime();
      this.start([{
        speaker: '隐蔽古祠 · 听刀', role: '拾得刀魄', seal: '魄', portrait: 'saku',
        text: '你在悬崖高台后的石龛里摸到一枚尚存微温的【刀魄】。\n残铁低吟：“百鬼刀会曾在最东端瀑布后藏过一把会撒谎的短刃，只待耐不住寂寞的刀守。”'
      }], null, (g) => {
        g.showToast('于悬崖古祠获得稀缺资源【刀魄 ×1】！', 3.0);
      });
      return;
    }

    if (it.kind === 'xiaolingBlade') {
      f.pickedXiaolingBlade = true;
      game.audio.playSheathe();
      this.start([{
        speaker: '泥中胁差', role: '支线物件', seal: '铃', portrait: 'xiaoling',
        text: '从乱石与积水中拾起一柄缠着旧白布的无铭胁差。刃口微崩，却被擦拭得很干净。\n可以带回柊町交给小铃——或留作己用。'
      }], null, (g) => {
        g.showToast('拾得【小铃父亲的胁差】，可返柊町交付。', 2.8);
      });
      return;
    }

    if (it.kind === 'letterLantern') {
      if (f.letterResolved) {
        this.start([{ speaker: '山道石灯笼', role: '雨夜残火', seal: '灯', portrait: 'tokuro', text: '灯芯在雨雾里明灭不定。信的归宿已定。' }]);
        return;
      }
      if (!f.hasRainLetter) {
        this.start([{
          speaker: '山道石灯笼', role: '旧年暗号', seal: '灯', portrait: 'tokuro',
          text: '石灯笼底座刻着一道不起眼的刀纹，像是接头之处。或许柊町的藤九郎知道它的来历。'
        }]);
        return;
      }
      this.start([{
        speaker: '雨中的信', role: '抉择', seal: '信', portrait: 'tokuro',
        text: '灯笼火光映出浸透雨水的信纸一角——上面赫然写着师父柊一刀斋当年处决刀匠一门的证词与谢罪书，封蜡里还夹着几枚旧铜钱。'
      }], [
        {
          label: '1. 将信如实留于石灯笼下（铜钱 +40，名望 +10）',
          action: (g) => {
            g.flags.letterResolved = true;
            g.flags.deliveredLetter = true;
            g.addCopper(40);
            g.addFame(10);
            this.start([{
              speaker: '旁白', role: '雨中的信', seal: '信', portrait: 'saku',
              text: '你将密信妥帖压在灯座避雨处，并将灯下早已备好的谢礼铜钱收起（铜钱 +40，名望 +10）。\n师父犯过的错，理应留给活人看见。'
            }], null, () => {
              this.triggerBladeVoice(g, 'custom', 'cangfeng', '他若还在，也会让你把信留下的。');
            });
          }
        },
        {
          label: '2. 借灯火当场烧毁密信（取蜡中铜钱 +15，名望 -5）',
          action: (g) => {
            g.flags.letterResolved = true;
            g.flags.burnedLetter = true;
            g.addCopper(15);
            g.addFame(-5);
            this.start([{
              speaker: '旁白', role: '雨中的信', seal: '火', portrait: 'saku',
              text: '湿纸卷曲焦黑，连同师父那段见不得光的旧罪一起化为灰烬。你收起封蜡里滚出的 15 枚铜钱。'
            }], null, () => {
              this.triggerBladeVoice(g, 'custom', g.player.ownedBlades.yoruha ? 'yoruha' : 'cangfeng',
                g.player.ownedBlades.yoruha ? '烧得好呀。死人何必留什么清名，活人拿钱拿刀才是正经。' : '火能烧掉纸。烧不掉铁里的记忆。');
            });
          }
        }
      ]);
      return;
    }

    if (it.kind === 'waterfallLock') {
      if (!f.gotRustKey) {
        this.start([{
          speaker: '瀑布空刀架与锈锁', role: '隐藏洞口', seal: '秘', portrait: 'saku',
          text: '空刀架缠着半截褪色紫布，水帘后分明藏着一处山洞，铁栅却被一把粗重旧锁锁死。\n（竹林断桥上的精英“铁伞僧”身上或许带着钥匙。）'
        }]);
        return;
      }
      game.audio.playSheathe();
      game.loadStage('waterfall_cave', 130, CONFIG.GROUND_Y);
      game.showToast('以【锈钥】开启铁锁，穿过瀑布水帘踏入隐藏洞窟！', 2.8);
      return;
    }

    if (it.kind === 'yoruhaAltar') {
      if (f.gotYoruha) {
        this.start([{ speaker: '紫布石台', role: '空台余烟', seal: '夜', portrait: 'saku', text: '石台上只余几缕散不尽的紫黑冷烟。' }]);
        return;
      }
      f.gotYoruha = true;
      game.player.ownedBlades.yoruha = true;
      game.audio.playBossPhase();
      this.start([
        {
          speaker: '夜刃（刀语）', role: '百鬼诱刃 · 速攻 / 背刺', seal: '夜', portrait: 'blade_yoruha',
          text: '“哟，终于有人拿着锈钥匙找上门了？我还以为要在水帘后面发霉到下一次蚀月呢。”'
        },
        {
          speaker: '夜刃（刀语）', role: '百鬼诱刃 · 速攻 / 背刺', seal: '夜', portrait: 'blade_yoruha',
          text: '“先说好，我是百鬼刀会扔这儿的饵，嘴里十句有九句是假话——\n不过对真正会要你命的危险，我可从不撒谎。别听那两把老骨头的，杀快一点，痛就追不上你。”'
        }
      ], null, (g) => {
        g.showToast('获得名刀【夜刃】（按 3 切换）：背刺 +50%，完美闪避标记必暴！', 4.2);
        this.triggerBladeVoice(g, 'sheathe', 'yoruha');
      });
      return;
    }

    if (it.kind === 'bossAftermath') {
      this.startBossEndingChoice(game);
      return;
    }

    // ================= 第二章《风岚听蝉》交互点：仅解锁【蝉时雨】与【山岚】 =================
    if (it.kind === 'hiddenSoulCh2') {
      if (f.gotHiddenSoulCh2) {
        this.start([{ speaker: '晴岚石阶', role: '风岚竹岗', seal: '魄', portrait: 'saku', text: '青苔石龛已空，只剩日光斑驳洒在竹叶上。' }]);
        return;
      }
      f.gotHiddenSoulCh2 = true;
      game.addSoul(1);
      game.audio.playWindChime();
      this.start([{
        speaker: '听刀 · 晴岚石阶', role: '拾得刀魄', seal: '魄', portrait: 'saku',
        text: '你在竹阶石缝中拾得一枚清润温热的【刀魄 ×1】。\n风过竹梢低语：“重刃驭岚，轻刃听蝉，两极相济方成大家。”'
      }], null, (g) => g.showToast('获得第二章隐匿【刀魄 ×1】！', 3.0));
      return;
    }

    if (it.kind === 'chanshiyuAltar') {
      if (game.player.ownedBlades.chanshiyu) {
        this.start([{ speaker: '听蝉风铃竹台', role: '第六铭 · 蝉时雨', seal: '蝉', portrait: 'blade_chanshiyu', text: '晴风穿竹，铜铃清鸣不绝。【蝉时雨】已在你腰间。' }]);
        return;
      }
      if (!f.masterGuidedChanshiyu) {
        this.start([{
          speaker: '听蝉风铃竹台', role: '需先拜访师父', seal: '蝉', portrait: 'blade_chanshiyu',
          text: '竹梢铜铃悬于晴空之下，刃身却寂然无声——似须先向西侧亭畔的【青岚师父】拜访请教听风心法，方可唤醒此刀。'
        }]);
        return;
      }
      game.player.ownedBlades.chanshiyu = true;
      game.combat.switchBlade(game, 'chanshiyu');
      game.audio.playChanshiyuPulse();
      this.start([{
        speaker: '蝉时雨（刀语）', role: '新得名刀 · 音律 / 疾雨连斩', seal: '蝉', portrait: 'blade_chanshiyu',
        text: '“晴竹风止时，夏蝉第一声便落在刃上。\n四连必生余响回气，刀技【骤雨】声波环能震碎一切飞矢与竹针！”'
      }], null, (g) => {
        this.triggerBladeVoice(g, 'sheathe', 'chanshiyu');
        g.showToast('获得第六铭【蝉时雨】（按 4 或 Q 切换）！快返西侧亭畔再访【青岚师父】，求取野太刀【山岚】指引！', 4.8);
      });
      return;
    }

    if (it.kind === 'shanlanAltar') {
      if (game.player.ownedBlades.shanlan) {
        this.start([{ speaker: '风岚巨石岗', role: '第九铭 · 山岚', seal: '岚', portrait: 'blade_shanlan', text: '巨石上的长刀裂痕犹在，野太刀【山岚】已随你迎风出山。' }]);
        return;
      }
      if (!f.masterGuidedShanlan) {
        this.start([{
          speaker: '风岚巨石岗', role: '野太刀封印未开', seal: '岚', portrait: 'blade_shanlan',
          text: '一柄极长的野太刀斜插在青苔巨石中，重如山岳纹丝不动。\n（先领悟【蝉时雨】并回亭畔拜访【青岚师父】，习得「蓄风与耗气重斩」心法后方可拔起！）'
        }]);
        return;
      }
      game.player.ownedBlades.shanlan = true;
      f.duanfengUnlocked = true;
      game.combat.switchBlade(game, 'shanlan');
      game.audio.playShanlanVortex();
      this.start([
        {
          speaker: '山岚（刀语）', role: '新得名刀 · 野太刀 / 蓄风三变', seal: '岚', portrait: 'blade_shanlan',
          text: '“野太刀不入鞘，只以肩扛山风！\n按【U】聚岚蓄风：接【J】发裂风波、接【I】起像素龙卷强力聚怪、接【K】施山岚崩岳斩；平时【长按 K】更能持续耗气换取破山重斩风力！”'
        }
      ], null, (g) => {
        this.triggerBladeVoice(g, 'sheathe', 'shanlan');
        g.showToast('拔得第九铭野太刀【山岚】（按 5 或 Q 切换）！前往最东端石阶步入【断风亭】赴师父之约！', 4.8);
      });
      return;
    }

    if (it.kind === 'duanfengGate') {
      if (!f.duanfengUnlocked && !game.player.ownedBlades.shanlan) {
        this.start([{
          speaker: '断风亭石阶', role: '通往第二章 Boss 战', seal: '亭', portrait: 'saku',
          text: '晴空云台就在竹林石阶尽头，山风凛冽。\n请先拜访亭畔的【青岚师父】，依次领悟【蝉时雨】与野太刀【山岚】后，再登亭赴「问风试刃」之约。'
        }]);
        return;
      }
      game.audio.playShanlanGather(2);
      game.loadStage('duanfeng_pavilion', 110, CONFIG.GROUND_Y);
      game.showToast('登临【断风亭 · 听竹台】——青岚师父已在云台相候！', 2.8);
      return;
    }

    if (it.kind === 'masterAftermath') {
      this.startMasterEndingChoice(game);
    }
  }

  startBossIntro(game) {
    game.flags.bossIntroSeen = true;
    this.start([
      {
        speaker: '灰烬奉行 · 十文字', role: '幕府刀狩奉行', seal: '十', portrait: 'tenmonji',
        text: '……你还是来了。柊一刀斋把“藏锋”留给了你，还让你一路听见了那么多旧账。'
      },
      {
        speaker: '灰烬奉行 · 十文字', role: '幕府刀狩奉行', seal: '十', portrait: 'tenmonji',
        text: '六十年前蚀月下，我和你师父亲眼看着无铭妖刀屠尽整座城。\n只要刀还记得仇恨，人就永远不会放下刀。铸成“无锋”，抹去万刀之铭，霜见才不会再流血。'
      },
      {
        speaker: '灰烬奉行 · 十文字', role: '幕府刀狩奉行', seal: '十', portrait: 'tenmonji',
        text: '拔刀吧，末代刀守。\n让我看看，你是替死人挥刀，还是替活人挥刀！'
      }
    ], null, (g) => {
      g.beginBossFight();
    });
  }

  startBossEndingChoice(game) {
    const pagesArr = [
      {
        speaker: '灰烬奉行 · 十文字', role: '单膝跪于裂钟下', seal: '十', portrait: 'tenmonji',
        text: '咳……好一记居合。像极了当年还未封刀的一刀斋。\n无锋的雏形就在我怀里，刀铭也已在此汇集……但我必须告诉你最后一件事。'
      },
      {
        speaker: '灰烬奉行 · 十文字', role: '单膝跪于裂钟下', seal: '十', portrait: 'tenmonji',
        text: '一旦无锋彻底铸成，消失的不只是刀的记忆。霜见国所有人关于血仇、愧疚、乃至所爱之人的记忆，都会一同归零。\n战争会结束——可忘掉来路的人，还算不算人？我不敢替他们选，才逼你走到钟下。'
      },
      {
        speaker: '藏锋（刀语）', role: '师父遗刀', seal: '藏', portrait: 'blade_cangfeng',
        text: '“记住是很痛的事。可你师父宁可带着罪活到老，也没选忘掉。”'
      }
    ];

    if (game.player.ownedBlades.dansui) {
      pagesArr.push({
        speaker: '断水（刀语）', role: '山祠旧刃', seal: '断', portrait: 'blade_dansui',
        text: '“执念如水，\n筑堤终溃，\n唯有断流方得安眠。”'
      });
    }
    if (game.player.ownedBlades.yoruha) {
      pagesArr.push({
        speaker: '夜刃（刀语）', role: '百鬼诱刃', seal: '夜', portrait: 'blade_yoruha',
        text: '“装什么圣人？这世道谁手里的刃最冷，谁说了算。把无锋拿过来，今晚换你当奉行。”'
      });
    }

    pagesArr.push({
      speaker: '裂钟之下 · 第一章抉择', role: '决定刀与人的归宿', seal: '决', portrait: 'saku',
      text: '蚀月垂照锈钟堂。十文字闭上双目，将刀铭与无锋雏形推至你剑锋之前。\n一路行来的收刀、杀戮与取舍，此刻都悬在你手心——'
    });

    this.start(pagesArr, [
      { label: '1. 【藏】封存刀铭，押十文字回柊町受审（以人的重量背负记忆）', action: (g) => g.finishChapterOne('cang') },
      { label: '2. 【断】当场斩碎刀铭与无锋雏形（令刀不再成为驱使人的工具）', action: (g) => g.finishChapterOne('duan') },
      { label: '3. 【夜】夺走无锋雏形，踏入百鬼与幕府之夜（成为新的执刃者）', action: (g) => g.finishChapterOne('ye') }
    ]);
  }

  buildEndingData(game, choice) {
    const f = game.flags;
    const t = game.telemetry;

    const mainMap = {
      cang: {
        seal: '藏',
        sub: '第一章收束 · 藏锋路线 ·《带伤的记忆》',
        lead: '你没有斩下最后一刀，而是反手将藏锋归鞘，以麻绳锁住十文字残刀，将他押回柊町受审。\n蚀月未退，仇恨与追兵仍会接踵而至；但你保住了刀铭里最后一点属于凡人的余温。\n“别让刀替你记住”——如今你终于明白，记忆只能由活人自己背着往前走。'
      },
      duan: {
        seal: '断',
        sub: '第一章收束 · 断水路线 ·《斩断旧潮》',
        lead: '你举刀劈落，锈钟嗡鸣中，汇集的刀铭与无锋雏形一并化作漫天冷雨与碎铁。\n十文字怔怔望着空手，良久低笑出声：“……连我也终于不必再当谁的刀了。”\n幕府与百鬼刀会都会把你视作叛逆，但从这一夜起，再无一柄刀能替你决定该向谁挥刃。'
      },
      ye: {
        seal: '夜',
        sub: '第一章收束 · 夜刃路线 ·《新夜奉行》',
        lead: '你踏过十文字跌落的奉行黑羽，将仍在跳动的无锋雏形收入怀中。\n裂钟顶上，无数无铭妖刀在暗红蚀月下齐齐低鸣，仿佛迎候新的主宰。\n你不再是只守一町的末代刀守——下一程北上赤炭炉城，将是属于你的刀雨之夜。'
      }
    };

    const res = mainMap[choice] || mainMap.cang;
    const parts = [res.lead];
    const echoLines = [];

    if (f.rescuedApprentice) echoLines.push('• 柊町铁铺炉火重燃：获救的学徒阿辰守在千代身旁，替你记着雨哭岭上的援手。');
    else if (f.chasedCulprit) echoLines.push('• 铁铺的炉火比从前冷了几分：阿辰肩上的旧伤提醒着众人，乱世里的刀守先看银钱。');

    if (f.returnedXiaolingBlade) echoLines.push('• 小铃将父亲的胁差供回神龛，那一夜柊町没有再多出一柄无铭妖刀。');
    else if (f.keptXiaolingBlade) echoLines.push('• 化作刀魄的无铭胁差在你刃中低哭，小铃再未踏出焦黑的屋檐。');

    if (f.deliveredLetter) echoLines.push('• 雨中山道的石灯笼下，旧友读完了师父迟来六十年的谢罪信，将一束白山茶留在了雨里。');
    else if (f.burnedLetter) echoLines.push('• 那封密信早已随火化灰，师父的旧罪被你亲手埋进雨哭岭的泥水之下。');

    if (f.gaveInscriptionToChiyo) echoLines.push('• 交予千代的刀铭残片安稳沉睡于火取旧炉，等待你在第二章寻回其余七柄名刀。');
    else if (f.keptInscription) echoLines.push('• 被你纳入己身的刀铭仍在灼烧脉搏，每一记拔刀斩都带着陌生死者的呼吸。');

    let favBlade = 'cangfeng';
    let maxDmg = -1;
    for (const bid in t.bladeDamage) {
      if (t.bladeDamage[bid] > maxDmg) { maxDmg = t.bladeDamage[bid]; favBlade = bid; }
    }
    const favName = CONFIG.BLADES[favBlade].name;
    let habitLine = '';
    if (t.iaiCount >= 3) habitLine = `【刀之记忆】你一路屡屡收刀静候、以三层居合定生死。${favName}记住了这份克制与决绝。`;
    else if (t.perfectDodges >= 4) habitLine = `【刀之记忆】你习惯在生死一线踏入“刹那”反手破局。${favName}记住了你刀锋前的冷静。`;
    else habitLine = `【刀之记忆】你以连绵锋芒劈开灰烬与雨幕。${favName}记住了你毫不退缩的步履。`;

    if (echoLines.length > 0) parts.push(`\n${echoLines.join('\n')}`);
    parts.push(`\n${habitLine}\n\n——《霜见刀谭》第一章【灰烬与雨】完。点击下方按钮可立即携全部佩刀与抉择踏入第二章《风岚听蝉》！`);

    return { title: '第一章 · 完', seal: res.seal, sub: res.sub, body: parts.join('\n'), favBladeName: favName, isChapterTwo: false };
  }

  // ================= 第二章 Boss：青岚师父 · 问风试刃（断风亭云台三阶段切磋） =================
  startMasterIntro(game) {
    game.flags.masterIntroSeen = true;
    this.start([
      {
        speaker: '青岚师父', role: '断风亭 · 听竹云台', seal: '师', portrait: 'saku',
        text: '晴日穿竹，云海无澜。你带着【蝉时雨】与野太刀【山岚】走上断风亭了。'
      },
      {
        speaker: '青岚师父', role: '断风亭 · 听竹云台', seal: '师', portrait: 'saku',
        text: '前方的赤炭炉城与白鹭寒湖皆非善地。若连为师这把白刃的「晴风三式」都过不去，便绝无资格北上问鼎无锋！\n出招吧，朔——让为师亲眼看看，你究竟听懂了几分蝉雨、又扛得动几分山岚！'
      }
    ], null, (g) => {
      g.beginMasterBossFight();
    });
  }

  startMasterEndingChoice(game) {
    const pagesArr = [
      {
        speaker: '青岚师父', role: '收白刃，抱拳微笑', seal: '师', portrait: 'saku',
        text: '好！好一式晴空断风！\n这一仗，蝉时雨的疾拍你听准了，山岚野太刀的蓄风与耗气重斩你也握稳了——为师可以放心放你下山。'
      },
      {
        speaker: '青岚师父', role: '断风亭云台', seal: '师', portrait: 'saku',
        text: '北方的赤炭炉城、白鹭寒湖与月见天守正暗流汹涌。临行之前，告诉为师——经此晴竹一战，你将以何种刀心继续北行？'
      }
    ];
    if (game.player.ownedBlades.chanshiyu) {
      pagesArr.push({
        speaker: '蝉时雨（刀语）', role: '竹岗音刃', seal: '蝉', portrait: 'blade_chanshiyu',
        text: '“心若无噪，晴竹万里皆可闻蝉。莫让杀意盖过了刀音。”'
      });
    }
    if (game.player.ownedBlades.shanlan) {
      pagesArr.push({
        speaker: '山岚（刀语）', role: '野太刀', seal: '岚', portrait: 'blade_shanlan',
        text: '“何必绕路？肩扛山岚，风所至处，无论幕府还是百鬼皆一斩破之！”'
      });
    }
    pagesArr.push({
      speaker: '断风亭 · 第二章抉择', role: '立下北上刀心', seal: '决', portrait: 'saku',
      text: '晴日柔光照亮青绿竹海，山风拂动师父的绿袍与长发。你的答案将铭记于双刀之中——'
    });

    this.start(pagesArr, [
      { label: '1. 【听蝉 · 守静】以静制动，携师父所传听风心法寻齐余下名刀', action: (g) => g.finishChapterTwo('tingchan') },
      { label: '2. 【驭岚 · 破阵】肩扛山岚野太刀，正面劈开赤炭炉城与幕府封锁', action: (g) => g.finishChapterTwo('yulan') },
      { label: '3. 【孤刃 · 问天】拜别师门不借任何势力，以己身之刃直指月见天守', action: (g) => g.finishChapterTwo('guren') }
    ]);
  }

  buildChapterTwoEndingData(game, choice) {
    const t = game.telemetry;

    const mainMap = {
      tingchan: {
        seal: '蝉',
        sub: '第二章收束 · 听蝉路线 ·《晴竹闻音》',
        lead: '你向青岚师父深深一揖，将【蝉时雨】稳稳佩回腰侧。\n师父望着云海点头：“能于疾风中守住一寸清明，纵使蚀月再黑，刀也乱不了你的心。”\n晴竹叶落满石阶，你转身迈向北方山道——下一程赤炭炉城与白鹭渡，已在雾中低鸣。'
      },
      yulan: {
        seal: '岚',
        sub: '第二章收束 · 驭岚路线 ·《重刃出山》',
        lead: '你反手将野太刀【山岚】扛上肩头，一道青绿山风自断风亭滚滚荡开，吹散半空流云。\n青岚师父抚掌大笑：“好！既扛得起山岚之重，便去替火取与天下刀守劈出一条生路罢！”\n晴空万里，重刃无鞘，你的每一步都在撼动霜见北境。'
      },
      guren: {
        seal: '孤',
        sub: '第二章收束 · 孤刃路线 ·《独行云外》',
        lead: '你收刀回礼，既不承师门重托，亦不依附任何一方，只独自踏下云海石阶。\n青岚师父在亭畔静立良久，轻声叹道：“……倒真像极了当年的年轻刀守。去吧，小心月见天守的蚀月。”\n晴竹风过无痕，唯有刀锋记得你的名字。'
      }
    };

    const res = mainMap[choice] || mainMap.tingchan;
    const parts = [res.lead];
    const echoLines = [];
    if (game.player.ownedBlades.chanshiyu) echoLines.push('• 第六铭【蝉时雨】于听蝉竹台认主，竹雨蝉鸣之音随你出山。');
    if (game.player.ownedBlades.shanlan) echoLines.push('• 第九铭野太刀【山岚】离石出世，蓄风三变与耗气重斩皆已融会贯通。');
    if (game.flags.gotHiddenSoulCh2) echoLines.push('• 晴岚石阶的隐匿刀魄已被收入囊中，为后续锻刃留足余地。');

    let favBlade = 'chanshiyu';
    let maxDmg = -1;
    for (const bid in t.bladeDamage) {
      if (t.bladeDamage[bid] > maxDmg) { maxDmg = t.bladeDamage[bid]; favBlade = bid; }
    }
    const favName = CONFIG.BLADES[favBlade]?.name || '蝉时雨';
    if (echoLines.length > 0) parts.push(`\n${echoLines.join('\n')}`);
    parts.push(`\n【刀之记忆】第二章晴竹历战之中，与你共鸣最深的佩刀是【${favName}】。\n\n——《霜见刀谭》第二章【风岚听蝉】完。第三章（赤炭炉城 / 白鹭渡）与其余名刀蓄势待发！`);

    return { title: '第二章 · 完', seal: res.seal, sub: res.sub, body: parts.join('\n'), favBladeName: favName, isChapterTwo: true };
  }
}
