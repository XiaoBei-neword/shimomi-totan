// ============================================================================
// 《霜见刀谭》横版全屏 PixiJS WebGL 应用主入口
// 加载本地思源宋体（Noto Serif SC）、外部高精美术与 1/60s 固定步进主循环
// ============================================================================
import '@fontsource/noto-serif-sc/400.css';
import '@fontsource/noto-serif-sc/700.css';
import '@fontsource/noto-serif-sc/900.css';
import './styles/ui.css';

import { CONFIG } from './data/config.js';
import { AudioSystem } from './core/audio.js';
import { InputManager } from './core/input.js';
import { AssetStore } from './core/assets.js';
import { SceneRenderer } from './render/sceneRenderer.js';
import { UIController } from './ui/uiController.js';
import { SideScrollGame } from './gameplay/game.js';

async function bootstrap() {
  const audio = new AudioSystem();
  const input = new InputManager(audio);
  input.init();

  const assets = new AssetStore();
  await assets.loadAll();

  const renderer = new SceneRenderer(assets);
  const mountEl = document.getElementById('pixi-mount');
  await renderer.init(mountEl);

  const ui = new UIController(assets, audio);
  const game = new SideScrollGame({ renderer, assets, input, audio, ui });
  ui.init(game);
  ui.setScreen('title');

  window.__SHIMOMI_GAME__ = game;

  let lastTime = performance.now();
  let acc = 0;
  const FIXED_DT = CONFIG.FIXED_DT;

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    acc += dt;

    while (acc >= FIXED_DT) {
      game.update(FIXED_DT);
      acc -= FIXED_DT;
    }

    game.render();
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

bootstrap().catch((err) => {
  console.error('[霜见刀谭] 启动异常:', err);
});
