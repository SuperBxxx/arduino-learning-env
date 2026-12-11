/* 本地小服务：静态文件 + /api/chat 代理
 * 为什么需要它：
 *   1. 浏览器直接调云端 API 会把 key 暴露在前端，也会被 CORS 拦；
 *   2. 代理放在本机，key 只留在服务端文件里。
 *
 * 配置（任选一种）：
 *   a) 同目录建 chat.config.json：{ "base": "...", "key": "...", "model": "..." }
 *   b) 环境变量：CHAT_BASE / CHAT_KEY / CHAT_MODEL
 * 跑法：node serve.mjs   → http://127.0.0.1:8123
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8123);

function loadConfig() {
  let file = {};
  try {
    file = JSON.parse(fs.readFileSync(path.join(ROOT, 'chat.config.json'), 'utf8'));
  } catch (e) {
    /* 没有配置文件就用环境变量 */
  }
  return {
    base: file.base || process.env.CHAT_BASE || 'https://api.deepseek.com/v1',
    key: file.key || process.env.CHAT_KEY || '',
    model: file.model || process.env.CHAT_MODEL || 'deepseek-chat'
  };
}

const CFG = path.join(ROOT, 'chat.config.json');

function readCfgFile() {
  try {
    return JSON.parse(fs.readFileSync(CFG, 'utf8'));
  } catch (e) {
    return {};
  }
}

function writeCfgFile(obj) {
  fs.writeFileSync(CFG, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8'
};

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8' });
  res.end(body);
}

async function chat(messages) {
  const cfg = loadConfig();
  if (!cfg.key) throw new Error('没有配置 key：在 chat.config.json 里填 key，或设置 CHAT_KEY');

  const r = await fetch(cfg.base.replace(/\/$/, '') + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + cfg.key
    },
    body: JSON.stringify({
      model: cfg.model,
      messages,
      temperature: 0.5,
      max_tokens: 500
    }),
    signal: AbortSignal.timeout(60000)
  });

  const text = await r.text();
  if (!r.ok) {
    let msg = text.slice(0, 200);
    try {
      msg = JSON.parse(text).error?.message || msg;
    } catch (e) {}
    throw new Error(`${r.status} ${msg}`);
  }
  const j = JSON.parse(text);
  return j.choices?.[0]?.message?.content || '';
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');

  if (url.pathname === '/api/health') {
    const cfg = loadConfig();
    return send(
      res,
      200,
      JSON.stringify({
        ok: !!cfg.key,
        provider: 'remote',
        model: cfg.model,
        base: cfg.base.replace(/\/\/[^/]+/, '//' + new URL(cfg.base).host),
        reason: cfg.key ? '' : '未配置 key'
      })
    );
  }

  if (url.pathname === '/api/config') {
    const f = readCfgFile();
    if (req.method === 'GET') {
      return send(
        res,
        200,
        JSON.stringify({
          base: f.base || process.env.CHAT_BASE || 'https://api.deepseek.com/v1',
          model: f.model || process.env.CHAT_MODEL || 'deepseek-chat',
          hasKey: !!(f.key || process.env.CHAT_KEY)
        })
      );
    }
    if (req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      try {
        const inc = JSON.parse(body || '{}');
        const next = {
          base: (inc.base || f.base || 'https://api.deepseek.com/v1').trim(),
          model: (inc.model || f.model || 'deepseek-chat').trim(),
          /* 留空表示"不改"，避免每次调模型都要重打 key */
          key: (inc.key || '').trim() || f.key || ''
        };
        if (!/^https?:\/\//.test(next.base)) throw new Error('接口地址要以 http(s):// 开头');
        writeCfgFile(next);
        return send(res, 200, JSON.stringify({ ok: true, hasKey: !!next.key }));
      } catch (e) {
        return send(res, 400, JSON.stringify({ error: String(e.message || e) }));
      }
    }
  }

  if (url.pathname === '/api/chat' && req.method === 'POST') {
    let body = '';
    for await (const chunk of req) body += chunk;
    try {
      const { messages } = JSON.parse(body || '{}');
      if (!Array.isArray(messages) || !messages.length) throw new Error('messages 为空');
      const text = await chat(messages);
      return send(res, 200, JSON.stringify({ text }));
    } catch (e) {
      return send(res, 502, JSON.stringify({ error: String(e.message || e) }));
    }
  }

  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, path.normalize(p).replace(/^([/\\])+/, ''));
  if (!file.startsWith(ROOT)) return send(res, 403, 'forbidden', 'text/plain');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'not found', 'text/plain');
    send(res, 200, data, MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
  });
});

server.listen(PORT, '127.0.0.1', () => {
  const cfg = loadConfig();
  console.log(`http://127.0.0.1:${PORT}`);
  console.log(`chat: ${cfg.model} @ ${cfg.base} ${cfg.key ? '(key 已配置)' : '(缺 key)'}`);
});
