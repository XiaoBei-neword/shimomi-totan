// ============================================================================
// 《霜见刀谭》本地启动器（自动开启静态服务并在浏览器中全屏体验游戏）
// ============================================================================
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg'
};

if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  console.error('[霜见刀谭] 未检测到 dist/index.html，请先执行 npm run build。');
  process.exit(1);
}

function createServer() {
  return http.createServer((req, res) => {
    const rawUrl = (req.url || '/').split('?')[0];
    let safePath = decodeURIComponent(rawUrl);
    if (safePath === '/') safePath = '/index.html';

    const filePath = path.normalize(path.join(DIST_DIR, safePath));
    if (!filePath.startsWith(DIST_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    fs.stat(filePath, (err, stats) => {
      if (err || !stats.isFile()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      fs.createReadStream(filePath).pipe(res);
    });
  });
}

function startListening(port) {
  const server = createServer();
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && port < 4200) {
      startListening(port + 1);
    } else {
      console.error('[霜见刀谭] 启动失败:', err.message);
      process.exit(1);
    }
  });
  server.listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${port}/`;
    console.log('====================================================');
    console.log('  《霜见刀谭》横版像素武士动作 RPG 已启动');
    console.log(`  访问地址: ${url}`);
    console.log('  提示: 进入游戏后可按 F11 或点击“全屏切换”满屏游玩');
    console.log('  按 Ctrl+C 可关闭本地游戏服务');
    console.log('====================================================');

    if (!process.argv.includes('--no-open')) {
      const cmd = process.platform === 'win32'
        ? `start "" "${url}"`
        : process.platform === 'darwin'
          ? `open "${url}"`
          : `xdg-open "${url}"`;
      exec(cmd);
    }
  });
}

const initialPort = Number(process.env.PORT) || 4173;
startListening(initialPort);
