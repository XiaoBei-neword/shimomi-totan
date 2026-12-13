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
    if (id === 'npc_painter') return this.talkPainter(game);
    if (id === 'npc_elder') return this.talkElder(game);
    if (id === 'npc_ferryman') return this.talkFerryman(game);
  }

  // ================= 第二章 NPC：墨童 / 火取炉翁 / 渡船老翁 =================
  talkPainter(game) {
    const f = game.flags;
    if (!f.metPainter) {
      f.metPainter = true;
      this.start([
        {
          speaker: '墨童', role: '墨染旧庵守卷人', seal: '墨', portrait: 'saku',
          text: '来者可是柊町出来的末代刀守？\n昨夜锈钟响过之后，山北的墨池就开始自己翻涌。师父临终前把第十一铭【墨染】封在东边残卷石台上，说要等一个不靠蛮力砍人的武士。'
        },
        {
          speaker: '墨童', role: '墨染旧庵守卷人', seal: '墨', portrait: 'saku',
          text: '往东穿过旧庵便是【赤炭炉城】，再往东则是【白鹭渡寒湖】。百鬼刀会的炉魁【炎镜】已经劫走了火取古窑半数刀铭。\n对了——头顶竹架高台藏着一枚前人遗留的【刀魄】，用 W+J 上斩突进即可跃上去取。'
        }
      ]);
      return;
    }
    this.start([{
      speaker: '墨童', role: '墨染旧庵守卷人', seal: '墨', portrait: 'saku',
      text: game.player.ownedBlades.moran
        ? '【墨染】已经认你为主了。按 U 键研墨比寻常名刀快得多，出刀零震动，正是以静制躁的利器。继续向东前往【赤炭炉城】寻火取炉翁吧。'
        : '东侧高石台上便是第十一铭【墨染】，跃上去按 E 即可听刀取刃。'
    }]);
  }

  talkElder(game) {
    const f = game.flags;
    const ch1Echo = f.endingChoice === 'duan'
      ? '听说你在锈钟堂斩碎了无锋雏形。痛快！刀本不该沦为幕府抹杀记忆的工具。'
      : (f.endingChoice === 'ye'
        ? '你身上缠着无锋雏形的寒气……年轻人，别真把自己活成了第二个十文字。'
        : '听说你将十文字押回柊町受审，没有让血债一笔勾销。火取一门敬重肯背负记忆的刀守。');

    if (!f.elderChoiceResolved) {
      this.start([
        {
          speaker: '火取炉翁', role: '赤炭炉城祖窑长老', seal: '炉', portrait: 'chiyo',
          text: `千代的徒弟带信到了。${ch1Echo}\n可惜来迟了一步——百鬼刀会的首席炉魁【炎镜】昨夜率兵突袭外窑，抢走了半炉妖铁，还把祖刃【烛龙】困在高窑之上！`
        },
        {
          speaker: '火取炉翁', role: '赤炭炉城祖窑长老', seal: '炉', portrait: 'chiyo',
          text: '外窑现在还有一口将熄的祖火炉心，东边暗桩也堆着百鬼抢来的妖铁银袋。老朽腿脚不便，年轻人，你打算先替火取一门怎么做？'
        }
      ], [
        {
          label: '1. 【护炉火】先稳住祖窑火脉（名望 +10，烛龙锻造减 20 铜钱）',
          action: (g) => {
            g.flags.elderChoiceResolved = true;
            g.flags.protectedHearth = true;
            g.addFame(10);
            this.start([{
              speaker: '火取炉翁', role: '赤炭炉城祖窑长老', seal: '炉', portrait: 'chiyo',
              text: '好！有你守住风箱，祖火就不会绝！\n往东击溃守在炉下的【炉守重甲】，跃上高窑石台恭请祖刃【烛龙】吧——它专克铁盾与炎镜！若需补药锻刀，老朽随时为你开炉。'
            }], null, () => {
              g.showToast('护住祖窑火脉：名望 +10，烛龙锻造优惠 -20 铜钱！', 3.2);
            });
          }
        },
        {
          label: '2. 【夺妖铁】趁乱抄走百鬼运铁钱囊（铜钱 +50、刀魄 +1、名望 -10）',
          action: (g) => {
            g.flags.elderChoiceResolved = true;
            g.flags.seizedDemonIron = true;
            g.addCopper(50);
            g.addSoul(1);
            g.addFame(-10);
            this.start([{
              speaker: '火取炉翁', role: '赤炭炉城祖窑长老', seal: '炉', portrait: 'chiyo',
              text: '……你竟先去抢妖铁？外窑凉了半截，老朽也没力气拦你。\n东面暗桩锁着百鬼诅刃【饿鬼】，你这股狠劲倒是很合它胃口。炉铺仍开着，铜钱够了便来锻吧。'
            }], null, () => {
              g.showToast('强夺百鬼妖铁：铜钱 +50、刀魄 +1、名望 -10。', 3.2);
            });
          }
        }
      ]);
      return;
    }

    this.start([{
      speaker: '火取炉翁', role: '赤炭炉城祖窑长老', seal: '炉', portrait: 'chiyo',
      text: '炉魁【炎镜】正盘踞在最东方的【白鹭渡寒湖】红鸟居后。他一手赤焰、一手寒镜，极难对付——先在城中取【烛龙】或【饿鬼】，再去白鹭渡寻齐【白鹭 / 蝉时雨 / 无垢】，胜算便大得多。'
    }], [
      { label: '1. 打开火取祖炉锻铺（购药 / 锻造全部佩刀 / 卖素材 / 打听情报）', action: (g) => g.ui.openShop(g) },
      { label: '2. 告辞，继续前行', action: () => {} }
    ]);
  }

  talkFerryman(game) {
    const f = game.flags;
    if (!f.metFerryman) {
      f.metFerryman = true;
      this.start([
        {
          speaker: '渡船老翁', role: '白鹭寒湖守渡人', seal: '渡', portrait: 'tokuro',
          text: '蚀月再临，寒湖结冰，船已经六十年没开过了。\n当年柊一刀斋与十文字在这片湖心立誓之时，我就在岸边摇橹。可誓言比冰薄，一踩就裂。'
        },
        {
          speaker: '渡船老翁', role: '白鹭寒湖守渡人', seal: '渡', portrait: 'tokuro',
          text: '前面寒汀石台供着【白鹭】，东边枯禅钟楼挂着【蝉时雨】，雾镜台沉着【无垢】——三刃皆能克制湖心红鸟居后的【百鬼炉魁 · 炎镜】。\n尤其是【无垢】的刀技“明镜”，连炎镜的不可挡红刺都能原样弹碎！去吧，别让寒湖再被炉灰填满。'
        }
      ]);
      return;
    }
    this.start([{
      speaker: '渡船老翁', role: '白鹭寒湖守渡人', seal: '渡', portrait: 'tokuro',
      text: f.bossEnkyoDefeated
        ? '寒湖的风终于清静了。待到第三章樱月升起，我再替你摇最后一趟船。'
        : '湖心红鸟居前还有一座小祠可随时休整。备好【白鹭 / 蝉时雨 / 无垢】，再踏入鸟居与炎镜决战吧。'
    }]);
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

    // ================= 第二章交互点与名刀解锁 =================
    if (it.kind === 'hiddenSoulCh2') {
      if (f.gotHiddenSoulCh2) {
        this.start([{ speaker: '悬空画架', role: '墨染旧庵', seal: '魄', portrait: 'saku', text: '竹台上的残卷已空，只余松烟墨香。' }]);
        return;
      }
      f.gotHiddenSoulCh2 = true;
      game.addSoul(1);
      game.audio.playWindChime();
      this.start([{
        speaker: '听刀 · 墨池残卷', role: '拾得刀魄', seal: '魄', portrait: 'saku',
        text: '你在旧画架的砚台旁拾得一枚漆黑如玉的【刀魄 ×1】。\n墨香深处传来低语：“无声之刃，斩尽喧嚣。”'
      }], null, (g) => g.showToast('获得第二章隐匿【刀魄 ×1】！', 3.0));
      return;
    }

    if (it.kind === 'moranAltar') {
      if (game.player.ownedBlades.moran) {
        this.start([{ speaker: '残卷墨池刀台', role: '第十一铭 · 墨染', seal: '墨', portrait: 'blade_moran', text: '黑池如镜，【墨染】已随你入世。' }]);
        return;
      }
      game.player.ownedBlades.moran = true;
      game.combat.switchBlade(game, 'moran');
      game.audio.playMoranKill(3);
      this.start([
        {
          speaker: '墨染（刀语）', role: '新得名刀 · 水墨丝带（零屏震）', seal: '墨', portrait: 'blade_moran',
          text: '“研墨莫急，留白处自有锋芒。\n按 U 键蓄墨最快，出刀零震动；W+J 化作笔直墨线，拔刀十道直墨瞬息落卷。”'
        }
      ], null, (g) => {
        this.triggerBladeVoice(g, 'sheathe', 'moran');
        g.showToast('剧情解锁第十一铭【墨染】（按 9 或 Q 切换）！', 4.0);
      });
      return;
    }

    if (it.kind === 'zhulongAltar') {
      if (game.player.ownedBlades.zhulong) {
        this.start([{ speaker: '祖窑熔火台', role: '第四铭 · 烛龙', seal: '烛', portrait: 'blade_zhulong', text: '炉膛余烬犹温，【烛龙】已在你腰间低鸣。' }]);
        return;
      }
      game.player.ownedBlades.zhulong = true;
      game.combat.switchBlade(game, 'zhulong');
      game.audio.playBossPhase();
      this.start([
        {
          speaker: '烛龙（刀语）', role: '新得名刀 · 火焰 / 蓄力破甲', seal: '烛', portrait: 'blade_zhulong',
          text: '“炉炭未冷，留一口真火在鞘中。\n拔刀裂地起三柱熔岩，刀技【焚昼】化火环融盾——这便是火取一门最后的骨气！”'
        }
      ], null, (g) => {
        this.triggerBladeVoice(g, 'sheathe', 'zhulong');
        g.showToast('获得第四铭【烛龙】（按 4 或 Q 切换）：熔岩破盾 + 灼烧引爆！', 4.2);
      });
      return;
    }

    if (it.kind === 'eguiAltar') {
      if (game.player.ownedBlades.egui) {
        this.start([{ speaker: '百鬼暗桩血匣', role: '第八铭 · 饿鬼', seal: '饿', portrait: 'blade_egui', text: '铁链已断，血匣空荡荡的，只剩铁锈味。' }]);
        return;
      }
      this.start([
        {
          speaker: '饿鬼（刀语）', role: '百鬼诅刃 · 以伤换血', seal: '饿', portrait: 'blade_egui',
          text: '“嘿嘿……终于有活人摸到暗桩来了！把我从铁链里放出来吧——\n只要一点血，我替你把前面那些铁壳子连魂带铭嚼得干干净净！”'
        }
      ], [
        {
          label: '1. 滴血立契，收服【饿鬼】（解锁饿鬼，命中吸血 + 吞铭斩杀回血）',
          action: (g) => {
            g.player.ownedBlades.egui = true;
            g.flags.gotEgui = true;
            g.combat.switchBlade(g, 'egui');
            g.audio.playBossPhase();
            this.triggerBladeVoice(g, 'sheathe', 'egui');
            g.showToast('获得第八铭【饿鬼】（按 8 或 Q 切换）：命中吸血 + 血祭狂斩！', 4.2);
          }
        },
        { label: '2. 暂不触碰诅刃', action: () => {} }
      ]);
      return;
    }

    if (it.kind === 'bailuAltar') {
      if (game.player.ownedBlades.bailu) {
        this.start([{ speaker: '寒汀冰石台', role: '第五铭 · 白鹭', seal: '鹭', portrait: 'blade_bailu', text: '冰面映出半轮白月，【白鹭】已在你手。' }]);
        return;
      }
      game.player.ownedBlades.bailu = true;
      game.combat.switchBlade(game, 'bailu');
      game.audio.playWindChime();
      this.start([{
        speaker: '白鹭（刀语）', role: '新得名刀 · 寒霜 / 中距牵制', seal: '鹭', portrait: 'blade_bailu',
        text: '“孤鹭立寒汀，雪落原无声。\n拔刀化三道冰羽封敌，刀技【雪落无声】后撤凝霜镜——切莫与躁火硬拼。”'
      }], null, (g) => {
        this.triggerBladeVoice(g, 'sheathe', 'bailu');
        g.showToast('获得第五铭【白鹭】（按 5 或 Q 切换）：冰羽冻结 + 霜镜冰爆！', 4.2);
      });
      return;
    }

    if (it.kind === 'chanshiyuAltar') {
      if (game.player.ownedBlades.chanshiyu) {
        this.start([{ speaker: '枯禅风铃台', role: '第六铭 · 蝉时雨', seal: '蝉', portrait: 'blade_chanshiyu', text: '铜铃随寒风轻颤，余响不绝。' }]);
        return;
      }
      game.player.ownedBlades.chanshiyu = true;
      game.combat.switchBlade(game, 'chanshiyu');
      game.audio.playWindChime();
      this.start([{
        speaker: '蝉时雨（刀语）', role: '新得名刀 · 音律 / 高频连段', seal: '蝉', portrait: 'blade_chanshiyu',
        text: '“夏蝉嘶止时，骤雨便落在檐下。\n出刀极快，四连必生余响回气；刀技【骤雨】一响便能震碎全场箭矢与寒冰！”'
      }], null, (g) => {
        this.triggerBladeVoice(g, 'sheathe', 'chanshiyu');
        g.showToast('获得第六铭【蝉时雨】（按 6 或 Q 切换）：极速连斩 + 骤雨清弹！', 4.2);
      });
      return;
    }

    if (it.kind === 'wugouAltar') {
      if (game.player.ownedBlades.wugou) {
        this.start([{ speaker: '雾镜净石台', role: '第七铭 · 无垢', seal: '镜', portrait: 'blade_wugou', text: '古镜澄澈无尘，映出你沉静的眉眼。' }]);
        return;
      }
      game.player.ownedBlades.wugou = true;
      game.combat.switchBlade(game, 'wugou');
      game.audio.playWindChime();
      this.start([{
        speaker: '无垢（刀语）', role: '新得名刀 · 镜面 / 绝对弹反', seal: '镜', portrait: 'blade_wugou',
        text: '“镜面无尘，方能照见来锋。\n拔刀斩双倍奉还飞行弹道；刀技【明镜】连不可挡红刺亦能弹碎并令强敌失衡！”'
      }], null, (g) => {
        this.triggerBladeVoice(g, 'sheathe', 'wugou');
        g.showToast('获得第七铭【无垢】（按 7 或 Q 切换）：绝对镜反 + 弹道奉还！', 4.2);
      });
      return;
    }

    if (it.kind === 'enkyoAftermath') {
      this.startEnkyoEndingChoice(game);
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
    parts.push(`\n${habitLine}\n\n——《霜见刀谭》第一章【灰烬与雨】完。点击下方按钮可立即携全部佩刀与抉择踏入第二章《百炉百鬼》！`);

    return { title: '第一章 · 完', seal: res.seal, sub: res.sub, body: parts.join('\n'), favBladeName: favName, isChapterTwo: false };
  }

  // ================= 第二章 Boss：百鬼炉魁 · 炎镜 开场与终局抉择 =================
  startEnkyoIntro(game) {
    game.flags.enkyoIntroSeen = true;
    this.start([
      {
        speaker: '百鬼炉魁 · 炎镜', role: '百鬼刀会首席铸师', seal: '炎', portrait: 'tenmonji',
        text: '踏过赤炭炉城、还集齐了寒湖诸刃……你就是掀翻了锈钟堂的末代刀守“朔”？\n好极了！十文字那蠢货想用“无锋”捂住所有刀的嘴，真是暴殄天物。'
      },
      {
        speaker: '百鬼炉魁 · 炎镜', role: '百鬼刀会首席铸师', seal: '炎', portrait: 'tenmonji',
        text: '刀生来就是要择主、要烧灼、要映出人心最滚烫的贪念！\n左手寒镜映雪，右手祖焰焚炉——拔出你新得的名刀，让我听听它们在你手里够不够响！'
      }
    ], null, (g) => {
      g.beginEnkyoBossFight();
    });
  }

  startEnkyoEndingChoice(game) {
    const pagesArr = [
      {
        speaker: '百鬼炉魁 · 炎镜', role: '双刃碎裂，跪伏冰湖', seal: '炎', portrait: 'tenmonji',
        text: '哈……咳咳……连冰火双镜都挡不住你的居合。\n可笑啊……我窃火取祖焰铸镜，不过是想在无锋落下前，先替天下妖刀争一条活路。'
      },
      {
        speaker: '百鬼炉魁 · 炎镜', role: '双刃碎裂，跪伏冰湖', seal: '炎', portrait: 'tenmonji',
        text: '我怀里这枚【炎镜炉心】连着北方月见天守的无锋总炉。如今十道刀铭你已得其八，这团火该怎么烧，轮到你说了算——'
      }
    ];
    if (game.player.ownedBlades.zhulong) {
      pagesArr.push({
        speaker: '烛龙（刀语）', role: '火取祖刃', seal: '烛', portrait: 'blade_zhulong',
        text: '“把祖火还给火取古窑吧。炉火是用来替人记名的，不是拿来烧城的。”'
      });
    }
    if (game.player.ownedBlades.egui) {
      pagesArr.push({
        speaker: '饿鬼（刀语）', role: '百鬼诅刃', seal: '饿', portrait: 'blade_egui',
        text: '“吞下去！吞了这枚炉心，百鬼刀会八百妖刀全听你号令，连幕府天守也挡不住你！”'
      });
    }
    pagesArr.push({
      speaker: '白鹭寒湖 · 第二章终局抉择', role: '决定百炉与百鬼的归宿', seal: '决', portrait: 'saku',
      text: '冰湖上的红鸟居在蚀月下泛着微光。赤炭祖火与百鬼妖焰在你掌心交缠——'
    });

    this.start(pagesArr, [
      { label: '1. 【守炉 · 护铭】将炎镜炉心交还火取炉翁，重燃护铭祖炉', action: (g) => g.finishChapterTwo('shoulu') },
      { label: '2. 【焚誓 · 破执】以寒湖冰水彻底浇熄炉心，断绝幕府与百鬼两派之争', action: (g) => g.finishChapterTwo('fenshi') },
      { label: '3. 【吞火 · 鬼主】纳炎镜炉心入刃，执掌百鬼刀会直逼月见天守', action: (g) => g.finishChapterTwo('tunhuo') }
    ]);
  }

  buildChapterTwoEndingData(game, choice) {
    const f = game.flags;
    const t = game.telemetry;

    const mainMap = {
      shoulu: {
        seal: '炉',
        sub: '第二章收束 · 守炉路线 ·《赤炭重明》',
        lead: '你敛起刀锋，将尚存余温的炎镜炉心带回赤炭炉城交还火取炉翁。\n那一夜，熄灭半截的祖窑重新升起暖红炉烟，千代与炉翁合力替八柄苏醒的名刀擦去妖气。\n纵然北方月见天守的无锋总炉仍在运转，霜见国终究还留着一处肯为凡人铸铭的火光。'
      },
      fenshi: {
        seal: '寒',
        sub: '第二章收束 · 焚誓路线 ·《冰湖熄焰》',
        lead: '你反手将炎镜炉心沉入白鹭寒湖裂冰之下，白雾蒸腾遮蔽了整轮蚀月。\n炎镜怔怔望着归于死寂的湖面，喃喃道：“……既无无锋，亦无百鬼，你究竟要带这些刀去哪儿？”\n你没有回头。第三章樱月古丘的风已起，剩下的两柄刀，将由你亲手画上句点。'
      },
      tunhuo: {
        seal: '鬼',
        sub: '第二章收束 · 吞火路线 ·《百鬼共主》',
        lead: '炽烈炉火顺着刀柄涌入血脉，寒湖冰面霎时裂开百道赤纹。\n隐藏在暗雾中的百鬼刀会众刃齐齐出鞘低伏，奉你为新的炉魁。\n北境月见天守的钟声已隐约可闻——这一回，你将带着十刀与妖焰，亲手撕碎幕府的蚀月长夜。'
      }
    };

    const res = mainMap[choice] || mainMap.shoulu;
    const parts = [res.lead];
    const echoLines = [];
    if (f.protectedHearth) echoLines.push('• 赤炭古窑因你护住火脉而屹立不倒，火取一门的铁匠们正在为你锻打北上天守的利器。');
    else if (f.seizedDemonIron) echoLines.push('• 炉城残烟久久未散，炉翁独自守着半冷的祖窑，叹息乱世中连刀守也难辞铁血。');
    if (game.player.ownedBlades.moran) echoLines.push('• 第十一铭【墨染】静静垂于腰侧，墨童在旧庵替你绘下了白鹭湖决战的长卷。');
    if (game.player.ownedBlades.wugou) echoLines.push('• 寒湖渡船老翁目送你带走【白鹭】与【无垢】，轻轻解开了尘封六十年的缆绳。');
    if (game.player.ownedBlades.egui) echoLines.push('• 诅刃【饿鬼】舔舐着炎镜残留的余火，期待着终章月见天守的盛宴。');

    let favBlade = 'cangfeng';
    let maxDmg = -1;
    for (const bid in t.bladeDamage) {
      if (t.bladeDamage[bid] > maxDmg) { maxDmg = t.bladeDamage[bid]; favBlade = bid; }
    }
    const favName = CONFIG.BLADES[favBlade]?.name || '藏锋';
    if (echoLines.length > 0) parts.push(`\n${echoLines.join('\n')}`);
    parts.push(`\n【刀之记忆】第二章历战之中，与你共鸣最深的佩刀是【${favName}】。\n\n——《霜见刀谭》第二章【百炉百鬼】完。第三章《无锋之夜》（山岚 / 十六夜 / 樱月古丘 / 月见天守）蓄势待发！`);

    return { title: '第二章 · 完', seal: res.seal, sub: res.sub, body: parts.join('\n'), favBladeName: favName, isChapterTwo: true };
  }
}
