// ============================================================================
// 《霜见刀谭》开篇视听 MV 导演控制器《蚀月序曲》（6 幕 · 48 秒）
// 同步驱动原创和风配乐（古筝/尺八/太鼓/梵钟）、电影运镜、字幕与三章剧情预告
// ============================================================================
import { MvScorePlayer } from '../core/mvAudio.js';

export const MV_ACTS = [
  {
    id: 'eclipse_lore',
    start: 0,
    end: 8.0,
    bgKey: 'title_eclipse',
    zoomFrom: 1.02, zoomTo: 1.13,
    panXFrom: -0.3, panXTo: 0.3,
    panYFrom: 0.1, panYTo: -0.1,
    tint: 0x10131e, tintAlpha: 0.22,
    tag: '壹 · 世界观 · 蚀月降临',
    title: '六十年一逢蚀月，万刃皆忆旧主',
    subtitle: '霜见国蚀月高悬之夜，历战名刀苏醒低语——\n凡载有记忆者得【刀铭】；无铭之铁，则化嗜血妖刀。'
  },
  {
    id: 'blade_hunt',
    start: 8.0,
    end: 16.5,
    bgKey: 'mv_blade_hunt',
    zoomFrom: 1.04, zoomTo: 1.15,
    panXFrom: 0.4, panXTo: -0.4,
    panYFrom: 0, panYTo: -0.15,
    tint: 0x180e10, tintAlpha: 0.20,
    tag: '贰 · 三方格局 · 刀狩与无锋',
    title: '灰烬奉行熔万刀，欲铸抹消记忆之“无锋”',
    subtitle: '幕府以刀狩令收缴天下名刀，妄图终结战乱；\n火取一门暗藏刀魂，百鬼刀会则静候妖刀择主的刀雨之夜。'
  },
  {
    id: 'hiiragi_night',
    start: 16.5,
    end: 24.5,
    bgKey: 'bg_town',
    zoomFrom: 1.12, zoomTo: 1.03,
    panXFrom: -0.4, panXTo: 0.4,
    panYFrom: -0.1, panYTo: 0.1,
    tint: 0x1a1012, tintAlpha: 0.26,
    tag: '叁 · 序幕血夜 · 柊町余烬',
    title: '“朔……别让刀替你记住。”',
    subtitle: '昨夜十文字踏火而来，斩杀师父柊一刀斋、夺走镇町刀铭。\n末代刀守“朔”于焦土醒来，掌中唯余一柄拒绝出鞘的【藏锋】。'
  },
  {
    id: 'journey_arc',
    start: 24.5,
    end: 33.0,
    bgKey: 'bg_ridge',
    zoomFrom: 1.03, zoomTo: 1.16,
    panXFrom: -0.5, panXTo: 0.5,
    panYFrom: 0.15, panYTo: -0.1,
    tint: 0x0f1a26, tintAlpha: 0.24,
    tag: '肆 · 剧情走向 · 十铭三章长卷',
    title: '第一章【灰烬与雨】 → 第二章【百炉百鬼】 → 第三章【无锋之夜】',
    subtitle: '自柊町启程，穿雨哭岭得断水、探隐洞遇夜刃；\n日后更将北上赤炭炉城、白鹭渡与月见天守，追索十道失落刀铭。'
  },
  {
    id: 'three_blades',
    start: 33.0,
    end: 41.5,
    bgKey: 'bg_boss',
    zoomFrom: 1.05, zoomTo: 1.18,
    panXFrom: 0, panXTo: 0,
    panYFrom: 0.2, panYTo: -0.2,
    tint: 0x1e0d12, tintAlpha: 0.25,
    tag: '伍 · 宿命抉择 · 藏 / 断 / 夜',
    title: '收刀积势 · 刹那看破 · 拔刀决死',
    subtitle: '锈钟堂裂钟之下，无锋的真相将叩问你一路的握刀方式：\n封刀守忆【藏】、斩碎执念【断】，抑或执刃入【夜】？'
  },
  {
    id: 'title_card',
    start: 41.5,
    end: 48.0,
    bgKey: 'title_eclipse',
    zoomFrom: 1.16, zoomTo: 1.06,
    panXFrom: 0, panXTo: 0,
    panYFrom: 0, panYTo: 0,
    tint: 0x0d0d12, tintAlpha: 0.42,
    tag: '霜 见 刀 谭',
    title: '第一章 · 灰烬与雨',
    subtitle: '—— 拔刀入世 ——',
    isTitleCard: true
  }
];

export class MvDirector {
  constructor(audioSystem) {
    this.score = new MvScorePlayer(audioSystem);
    this.active = false;
    this.elapsed = 0;
    this.totalDuration = MV_ACTS[MV_ACTS.length - 1].end;
    this.actIndex = 0;
    this.prevAct = null;
    this.currentAct = MV_ACTS[0];
    this.actElapsed = 0;
    this.actProgress = 0;
    this.returnToTitle = false;
  }

  start(returnToTitle = false) {
    this.active = true;
    this.returnToTitle = returnToTitle;
    this.elapsed = 0;
    this.actIndex = 0;
    this.prevAct = null;
    this.currentAct = MV_ACTS[0];
    this.actElapsed = 0;
    this.actProgress = 0;
    this.score.start();
  }

  stop() {
    this.active = false;
    this.score.stop();
  }

  // 推进一帧；播完返回 true
  update(dt) {
    if (!this.active) return false;
    this.elapsed += dt;
    this.score.update(dt, this.elapsed);

    if (this.elapsed >= this.totalDuration) {
      this.stop();
      return true;
    }

    for (let i = 0; i < MV_ACTS.length; i++) {
      const a = MV_ACTS[i];
      if (this.elapsed >= a.start && this.elapsed < a.end) {
        if (i !== this.actIndex) {
          this.prevAct = MV_ACTS[this.actIndex];
          this.actIndex = i;
        }
        this.currentAct = a;
        this.actElapsed = this.elapsed - a.start;
        this.actProgress = this.actElapsed / (a.end - a.start);
        break;
      }
    }
    return false;
  }
}
