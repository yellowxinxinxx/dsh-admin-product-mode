import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROUTE = '/dsh-admin-mode/state';
const MODES = new Set(['full', 'patch', 'visual', 'review', 'code']);
const LABELS = {
  full: '整套新建',
  patch: '局部改造',
  visual: '只看视觉',
  review: '只做评审',
  code: '导出代码'
};
const HINTS = {
  full: '按产品简报、核心状态机、信息架构、原型、QA 的顺序执行；生成调整后、最终演示和独立评审板，不生成调整前。',
  patch: '只修改现有页面的目标组件，不要重画整页；生成调整前、调整后、最终演示和独立评审板。调整前用红框标出改动，调整后用直线箭头+文本框批注，右栏用蓝底黑字有序列表写需求分析。',
  visual: '只交付页面或局部视觉稿；除非用户明确要求，不展开产品化文档和评审板。',
  review: '只做评审，不新建页面；输出问题清单和截图依据。',
  code: '先询问导出目标，再进入 codegen；不要自行假定框架。'
};

const SKILL_DIR = join(dirname(fileURLToPath(import.meta.url)), 'skills/enterprise-admin-product');
const SKILL_FILE = join(SKILL_DIR, 'SKILL.md');

function parseBundledSkill() {
  const raw = readFileSync(SKILL_FILE, 'utf8');
  const match = /^---\s*\n([\s\S]*?)\n---\s*\n?/.exec(raw);
  if (!match) throw new Error('SKILL.md 缺少 frontmatter');
  const meta = {};
  for (const line of match[1].split('\n')) {
    const pair = /^([A-Za-z][A-Za-z0-9_-]*):\s*(.*)$/.exec(line.trim());
    if (!pair) continue;
    const value = pair[2].trim().replace(/^['"]|['"]$/g, '');
    if (value) meta[pair[1]] = value;
  }
  if (!meta.name || !meta.description) throw new Error('SKILL.md 缺少 name 或 description');
  const content = raw.slice(match[0].length).trim();
  if (!content) throw new Error('SKILL.md 正文为空');
  return {
    name: meta.name,
    description: meta.description,
    ...(meta.whenToUse ? { whenToUse: meta.whenToUse } : {}),
    content
  };
}

function registerBundledSkill(ctx) {
  const skills = ctx.get('skills');
  if (!skills || typeof skills.register !== 'function') return () => {};
  try {
    const doc = parseBundledSkill();
    return skills.register({
      name: doc.name,
      description: doc.description,
      ...(doc.whenToUse ? { whenToUse: doc.whenToUse } : {}),
      content: doc.content,
      source: 'custom',
      resourceBase: { kind: 'directory', path: SKILL_DIR },
      invocation: { modelInvocable: true, userInvocable: true }
    });
  } catch (error) {
    ctx.logger.warn(`admin-product-mode: 内置 skill 注册失败：${error instanceof Error ? error.message : String(error)}`);
    return () => {};
  }
}

/** Session-scoped mode. This is process memory, not durable across a DSH restart. */
const modeBySession = new Map();

function modeContextText(mode) {
  if (!mode || !MODES.has(mode)) return '';
  return [
    `后台产品模式：${LABELS[mode]}（${mode}）。`,
    '本轮请使用 enterprise-admin-product skill，并遵守该模式。',
    HINTS[mode],
    '这是会话级指令，不是新的用户需求。'
  ].join('\n');
}

function send(res, status, contentType, body) {
  if (res.headersSent) return;
  res.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

function sendJson(res, status, value) {
  send(res, status, 'application/json; charset=utf-8', JSON.stringify(value));
}

function rejectionOf(ctx, req) {
  const connection = ctx.get('connection');
  if (connection && typeof connection.requestRejection === 'function') {
    try {
      return connection.requestRejection({ headers: req.headers });
    } catch (error) {
      ctx.logger.warn(`admin-product-mode: 路由认证检查失败：${error instanceof Error ? error.message : String(error)}`);
      return 403;
    }
  }
  const host = req.headers.host ?? '';
  if (!/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(host)) return 403;
  const origin = req.headers.origin;
  if (origin !== undefined && origin !== `http://${host}` && origin !== `https://${host}`) return 403;
  return undefined;
}

function guarded(ctx, req, res) {
  const rejection = rejectionOf(ctx, req);
  if (rejection === undefined) return true;
  send(res, rejection, 'text/plain; charset=utf-8', rejection === 401 ? 'unauthorized' : 'forbidden');
  return false;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let rejected = false;
    req.setEncoding('utf8');
    req.on('error', reject);
    req.on('data', (chunk) => {
      if (rejected) return;
      raw += chunk;
      if (raw.length > 16 * 1024) {
        rejected = true;
        reject(new Error('body too large'));
      }
    });
    req.on('end', () => {
      if (rejected) return;
      try {
        const parsed = JSON.parse(raw || '{}');
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(new Error('bad json'));
          return;
        }
        resolve(parsed);
      } catch (error) {
        reject(error);
      }
    });
  });
}

function validSessionId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 200;
}

function registerRoute(ctx) {
  const webServer = ctx.get('webServer');
  if (!webServer) {
    ctx.logger.warn('admin-product-mode: 没有 webServer 服务，模式切换接口不可用');
    return () => {};
  }

  return webServer.register({
    kind: 'exact',
    path: ROUTE,
    handler: (req, res) => {
      if (!guarded(ctx, req, res)) return;

      if (req.method === 'GET') {
        const url = new URL(req.url ?? ROUTE, 'http://127.0.0.1');
        const sessionId = url.searchParams.get('sessionId') ?? '';
        if (!validSessionId(sessionId)) {
          sendJson(res, 400, { error: '缺少合法的 sessionId' });
          return;
        }
        sendJson(res, 200, { mode: modeBySession.get(sessionId) ?? null });
        return;
      }

      if (req.method !== 'POST') {
        send(res, 405, 'text/plain; charset=utf-8', 'method not allowed');
        return;
      }

      if (String(req.headers['x-dsh-admin-mode'] ?? '') !== '1') {
        sendJson(res, 403, { error: '缺少模式请求头' });
        return;
      }

      readJson(req).then((body) => {
        const sessionId = body.sessionId;
        if (!validSessionId(sessionId)) {
          sendJson(res, 400, { error: '缺少合法的 sessionId' });
          return;
        }
        const rawMode = body.mode;
        if (rawMode !== null && rawMode !== undefined && !MODES.has(rawMode)) {
          sendJson(res, 400, { error: '未知的模式' });
          return;
        }
        const mode = rawMode === null || rawMode === undefined ? null : rawMode;
        if (mode === null) modeBySession.delete(sessionId);
        else modeBySession.set(sessionId, mode);
        sendJson(res, 200, { mode });
      }).catch((error) => {
        ctx.logger.warn(`admin-product-mode: 读取模式请求失败：${error instanceof Error ? error.message : String(error)}`);
        sendJson(res, 400, { error: '请求体无效' });
      });
    }
  });
}

export function apply(ctx) {
  ctx.effect(() => ctx.systemPrompt.context({
    name: 'admin-product-mode',
    order: 500,
    required: true,
    interpolate: false,
    text: (assembly) => {
      const sessionId = assembly?.agent?.id;
      if (!sessionId) return '';
      return modeContextText(modeBySession.get(sessionId));
    }
  }), 'admin-product-mode: session prompt context');

  ctx.effect(() => ctx.inject(['webServer'], (scope) => registerRoute(scope)), 'admin-product-mode: state route');

  ctx.effect(() => ctx.inject(['skills'], (scope) => registerBundledSkill(scope)), 'admin-product-mode: bundled skill');
}

export const inject = ['systemPrompt'];
