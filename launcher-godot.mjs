// ============================================================================
// 《霜见刀谭》Godot 4 UTF-16 安全启动器（解决中文路径/全角冒号 --path 闪退与显卡驱动兼容问题）
// 用法：
//   node launcher-godot.mjs            -> 启动 Godot 4 可玩窗口
//   node launcher-godot.mjs --editor   -> 以编辑器模式打开 godot_project
//   node launcher-godot.mjs --self-test -> 实机启动 25 帧自动退出验真
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.join(__dirname, 'godot_project');
const args = process.argv.slice(2);
const isSelfTest = args.includes('--self-test');
const isEditor = args.includes('--editor');

function walkForGodot(dir, found = []) {
  if (!dir || !fs.existsSync(dir)) return found;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkForGodot(full, found);
    } else if (/^Godot_v4.*win64\.exe$/i.test(ent.name)) {
      found.push(full);
    }
  }
  return found;
}

function findGodotExecutable() {
  // 1. 优先环境变量 GODOT_EXE
  if (process.env.GODOT_EXE && fs.existsSync(process.env.GODOT_EXE)) {
    return process.env.GODOT_EXE;
  }

  // 2. 检索 WinGet 安装目录（优先非 console 版 GUI 稳定程序，其次 console 版）
  const wingetRoot = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages');
  const candidates = walkForGodot(wingetRoot);
  // 也检查常用目录
  for (const extra of [
    path.join(process.env.LOCALAPPDATA || '', 'Godot'),
    'C:\\Program Files\\Godot',
    'C:\\Godot'
  ]) {
    walkForGodot(extra, candidates);
  }

  const guiExe = candidates.find((p) => !/console\.exe$/i.test(p));
  if (guiExe) return guiExe;
  if (candidates.length > 0) return candidates[0];

  // 3. 回退到 PATH 中的 godot / godot4
  for (const cmd of ['godot4', 'godot']) {
    const res = spawnSync('where', [cmd], { encoding: 'utf8', windowsHide: true });
    if (res.status === 0 && res.stdout) {
      const first = res.stdout.split(/\r?\n/).map((s) => s.trim()).find(Boolean);
      if (first && fs.existsSync(first)) return first;
    }
  }
  return null;
}

function pauseBeforeExit(code = 1) {
  if (isSelfTest || !process.stdin.isTTY) {
    process.exit(code);
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question('\n按回车键关闭窗口...', () => {
    rl.close();
    process.exit(code);
  });
}

if (!fs.existsSync(path.join(projectDir, 'project.godot'))) {
  console.error('[错误] 未找到 godot_project/project.godot:', projectDir);
  pauseBeforeExit(1);
}

const godotExe = findGodotExecutable();
if (!godotExe) {
  console.error('[错误] 未检测到 Godot 4 可执行程序。');
  console.error('可执行以下命令安装 Godot 4：');
  console.error('  winget install GodotEngine.GodotEngine');
  console.error('或直接双击【启动游戏.bat】体验全功能 WebGL 版。');
  pauseBeforeExit(1);
}

// 关键修复：
// 1. 不通过 cmd.exe 的 --path 传递中文+全角冒号路径，而是由 Node UTF-16 原生 cwd 切入 godot_project！
// 2. 指定 --rendering-driver opengl3_angle（ANGLE Direct3D11 后端），彻底避免老旧核显/集显 OpenGL 驱动闪退！
const godotArgs = ['--rendering-driver', 'opengl3_angle'];
if (isEditor) godotArgs.push('--editor');
if (isSelfTest) godotArgs.push('--quit-after', '25');

console.log('====================================================');
console.log('  《霜见刀谭》Godot 4 启动器');
console.log('====================================================');
console.log('引擎路径:', godotExe);
console.log('工程目录:', projectDir);
console.log('渲染后端: opengl3_angle (Direct3D11 Compatibility)');
console.log('');

const child = spawn(godotExe, godotArgs, {
  cwd: projectDir,
  stdio: isSelfTest ? 'inherit' : ['ignore', 'pipe', 'pipe'],
  detached: false,
  windowsHide: false
});

let earlyStderr = '';
let earlyStdout = '';
if (!isSelfTest) {
  child.stdout?.on('data', (chunk) => { earlyStdout += chunk.toString(); });
  child.stderr?.on('data', (chunk) => { earlyStderr += chunk.toString(); });
}

let settled = false;

child.on('error', (err) => {
  settled = true;
  console.error('[启动失败]', err.message);
  pauseBeforeExit(1);
});

child.on('exit', (code, signal) => {
  if (settled) return;
  settled = true;
  if (isSelfTest) {
    process.exit(code ?? 0);
  }
  if (code !== 0) {
    console.error(`[异常退出] Godot 4 退出码=${code} 信号=${signal || 'none'}`);
    if (earlyStderr.trim()) console.error('\n--- stderr ---\n' + earlyStderr.trim());
    if (earlyStdout.trim()) console.error('\n--- stdout ---\n' + earlyStdout.trim());
    pauseBeforeExit(code || 1);
  } else {
    console.log('Godot 4 已正常关闭。');
    process.exit(0);
  }
});

if (!isSelfTest) {
  // 观察 2.8 秒，若窗口稳定运行则输出就绪提示并保持父进程直至窗口关闭（不误报闪退）
  setTimeout(() => {
    if (!settled) {
      console.log('Godot 4 游戏窗口已成功拉起！');
      console.log('提示：支持完整标题页、序章、第一章 & 第二章《风岚听蝉》主支线交互、锻刀铺、全境舆图 [M] 与两场三阶段 Boss 战！');
    }
  }, 2800);
}
