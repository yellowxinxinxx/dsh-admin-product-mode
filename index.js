import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';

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

// ---- 自更新 ----
// 只用 api.github.com（不依赖 github.com，后者常被 DNS 污染），
// 拿到最新 commit 后交给 pluginManager 安装。
// 更新源配置：默认 GitHub；公司 GitLab 只需改 JSON，不改代码。
const DEFAULT_UPDATE_SOURCE = {
  provider: 'github',
  host: 'github.com',
  repo: 'yellowxinxinxx/dsh-admin-product-mode',
  branch: 'main',
  apiBase: '',
  install: '',
  token: ''
};

const UPDATE_SOURCE_LOCATIONS = [
  () => (process.env.DSH_PROFILE_DIR ? join(process.env.DSH_PROFILE_DIR, 'admin-product-mode.update.json') : null),
  () => join(homedir(), '.dsh', 'admin-product-mode.update.json'),
  () => join(dirname(fileURLToPath(import.meta.url)), 'update-source.json')
];

function readUpdateSource() {
  const source = { ...DEFAULT_UPDATE_SOURCE };
  for (const locate of UPDATE_SOURCE_LOCATIONS) {
    let file = null;
    try {
      file = locate();
    } catch {
      continue;
    }
    if (!file || !existsSync(file)) continue;
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const key of Object.keys(DEFAULT_UPDATE_SOURCE)) {
          if (typeof parsed[key] === 'string' && parsed[key]) source[key] = parsed[key];
        }
        source.file = file;
      }
    } catch {
      /* 配置坏了就用默认值，不阻塞插件 */
    }
    break;
  }
  return source;
}

function resolveUpdateSource(source) {
  const resolved = { ...source };
  if (!resolved.apiBase) {
    resolved.apiBase = resolved.provider === 'gitlab'
      ? 'https://' + resolved.host + '/api/v4'
      : 'https://api.github.com';
  }
  if (!resolved.install) {
    // 私有库只能走 git+https（codeload 的 github: 短名需要匿名访问）。
    resolved.install = 'git+https://{host}/{repo}.git#{sha}';
  }
  return resolved;
}

function buildInstallSpec(source, sha) {
  return source.install
    .replace(/\{host\}/g, source.host)
    .replace(/\{repo\}/g, source.repo)
    .replace(/\{sha\}/g, sha);
}
const UPDATE_CHECK_ROUTE = '/dsh-admin-mode/update-check';
const UPDATE_APPLY_ROUTE = '/dsh-admin-mode/update-apply';
const RESTART_ROUTE = '/dsh-admin-mode/restart';

// 能否由插件发起重启：只有 Electron 主进程里才有 app.relaunch。
function restartCapability() {
  try {
    if (!process.versions || !process.versions.electron) {
      return { supported: false, reason: 'not-electron' };
    }
    if (process.type !== 'browser') {
      return { supported: false, reason: 'not-main-process' };
    }
    const electron = createRequire(import.meta.url)('electron');
    if (!electron || !electron.app || typeof electron.app.relaunch !== 'function') {
      return { supported: false, reason: 'no-app-module' };
    }
    return { supported: true, reason: null };
  } catch (error) {
    return { supported: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

function scheduleRestart(ctx) {
  const capability = restartCapability();
  if (!capability.supported) return { ok: false, ...capability };
  try {
    const { app } = createRequire(import.meta.url)('electron');
    // 先把 HTTP 响应送出去，再退出进程，避免前端拿不到结果。
    setTimeout(() => {
      try {
        app.relaunch({ args: process.argv.slice(1) });
        app.exit(0);
      } catch (error) {
        ctx.logger.warn(`admin-product-mode: 重启失败：${error instanceof Error ? error.message : String(error)}`);
      }
    }, 500);
    return { ok: true, supported: true, reason: null };
  } catch (error) {
    return { ok: false, supported: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

function readOwnVersion() {
  try {
    const raw = readFileSync(new URL('./package.json', import.meta.url), 'utf8');
    const version = JSON.parse(raw).version;
    return typeof version === 'string' ? version : null;
  } catch {
    return null;
  }
}

async function fetchJson(url, timeoutMs = 8000, extraHeaders = null) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: {
        accept: 'application/json',
        'user-agent': 'dsh-admin-product-mode',
        ...(extraHeaders || {})
      },
      signal: controller.signal
    });
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    return { ok: response.ok, status: response.status, data };
  } finally {
    clearTimeout(timer);
  }
}

// 取「最新提交 + 该提交里的版本号」，GitHub 与 GitLab 两种源都走这里。
async function fetchLatest(source) {
  const auth = source.token
    ? { authorization: 'Bearer ' + source.token, 'PRIVATE-TOKEN': source.token }
    : null;

  if (source.provider === 'gitlab') {
    const project = encodeURIComponent(source.repo);
    const commits = await fetchJson(
      source.apiBase + '/projects/' + project + '/repository/commits?ref_name=' + encodeURIComponent(source.branch) + '&per_page=1',
      8000,
      auth
    );
    const first = Array.isArray(commits.data) ? commits.data[0] : null;
    if (!commits.ok || !first || !first.id) return { ok: false, status: commits.status };

    const sha = first.id;
    let latest = null;
    const file = await fetchJson(
      source.apiBase + '/projects/' + project + '/repository/files/package.json/raw?ref=' + sha,
      8000,
      auth
    );
    if (file.ok && file.data && typeof file.data === 'object' && typeof file.data.version === 'string') {
      latest = file.data.version;
    }
    return { ok: true, sha, latest };
  }

  const commit = await fetchJson(
    source.apiBase + '/repos/' + source.repo + '/commits/' + encodeURIComponent(source.branch),
    8000,
    auth
  );
  if (!commit.ok || !commit.data || !commit.data.sha) return { ok: false, status: commit.status };

  const sha = commit.data.sha;
  let latest = null;
  const file = await fetchJson(
    source.apiBase + '/repos/' + source.repo + '/contents/package.json?ref=' + sha,
    8000,
    auth
  );
  if (file.ok && file.data && file.data.content) {
    try {
      const text = Buffer.from(String(file.data.content).replace(/\s+/g, ''), 'base64').toString('utf8');
      latest = JSON.parse(text).version ?? null;
    } catch {
      latest = null;
    }
  }
  return { ok: true, sha, latest };
}

async function checkForUpdate() {
  const installed = readOwnVersion();
  const source = resolveUpdateSource(readUpdateSource());

  let info;
  try {
    info = await fetchLatest(source);
  } catch (error) {
    return {
      ok: false,
      stage: 'network',
      error: '连不上 ' + source.host + '：' + (error instanceof Error ? error.message : String(error))
    };
  }

  if (!info.ok) {
    if (info.status === 401 || info.status === 403) {
      return { ok: false, stage: 'auth', status: info.status, error: '更新源需要令牌（' + source.host + '）' };
    }
    if (info.status === 404) {
      return { ok: false, stage: 'private', status: 404, error: '仓库不可匿名访问（' + source.host + '），需手动更新' };
    }
    return { ok: false, stage: 'commit', status: info.status, error: '更新源返回 ' + info.status };
  }

  const capability = restartCapability();
  return {
    ok: true,
    installed,
    latest: info.latest,
    sha: info.sha,
    spec: buildInstallSpec(source, info.sha),
    source: source.provider,
    host: source.host,
    configFile: source.file || null,
    hasUpdate: info.latest ? info.latest !== installed : true,
    canRestart: capability.supported,
    restartReason: capability.reason
  };
}

async function applyUpdate(ctx, sha) {
  if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/i.test(sha)) {
    return { ok: false, stage: 'input', error: 'sha 不合法' };
  }
  const manager = ctx.get('pluginManager');
  if (!manager || typeof manager.installBundle !== 'function') {
    return { ok: false, stage: 'lookup', error: 'pluginManager 服务不可用' };
  }
  const spec = buildInstallSpec(resolveUpdateSource(readUpdateSource()), sha);
  try {
    const result = await manager.installBundle(spec, {});
    const capability = restartCapability();
    return {
      ok: result?.application === 'applied',
      stage: 'install',
      spec,
      application: result?.application ?? null,
      failedAt: result?.failedAt ?? null,
      detail: result?.error?.diagnostic ?? result?.error?.code ?? null,
      canRestart: capability.supported,
      restartReason: capability.reason
    };
  } catch (error) {
    return { ok: false, stage: 'call', spec, error: error instanceof Error ? error.message : String(error) };
  }
}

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

function stateHandler(ctx) {
  return (req, res) => {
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
  };
}

function updateCheckHandler(ctx) {
  return async (req, res) => {
    if (!guarded(ctx, req, res)) return;
    if (req.method !== 'GET') {
      send(res, 405, 'text/plain; charset=utf-8', 'method not allowed');
      return;
    }
    try {
      sendJson(res, 200, await checkForUpdate());
    } catch (error) {
      ctx.logger.warn(`admin-product-mode: 检查更新失败：${error instanceof Error ? error.message : String(error)}`);
      sendJson(res, 200, { ok: false, stage: 'unexpected', error: error instanceof Error ? error.message : String(error) });
    }
  };
}

function updateApplyHandler(ctx) {
  return (req, res) => {
    if (!guarded(ctx, req, res)) return;
    if (req.method !== 'POST') {
      send(res, 405, 'text/plain; charset=utf-8', 'method not allowed');
      return;
    }
    if (String(req.headers['x-dsh-admin-mode'] ?? '') !== '1') {
      sendJson(res, 403, { error: '缺少模式请求头' });
      return;
    }
    readJson(req).then(async (body) => {
      sendJson(res, 200, await applyUpdate(ctx, body?.sha));
    }).catch((error) => {
      ctx.logger.warn(`admin-product-mode: 更新请求体无效：${error instanceof Error ? error.message : String(error)}`);
      sendJson(res, 400, { ok: false, stage: 'input', error: '请求体无效' });
    });
  };
}

function restartHandler(ctx) {
  return (req, res) => {
    if (!guarded(ctx, req, res)) return;
    if (req.method !== 'POST') {
      send(res, 405, 'text/plain; charset=utf-8', 'method not allowed');
      return;
    }
    if (String(req.headers['x-dsh-admin-mode'] ?? '') !== '1') {
      sendJson(res, 403, { error: '缺少模式请求头' });
      return;
    }
    sendJson(res, 200, scheduleRestart(ctx));
  };
}

function registerRoutes(ctx) {
  const webServer = ctx.get('webServer');
  if (!webServer) {
    ctx.logger.warn('admin-product-mode: 没有 webServer 服务，模式切换与更新接口不可用');
    return () => {};
  }

  const disposers = [
    webServer.register({ kind: 'exact', path: ROUTE, handler: stateHandler(ctx) }),
    webServer.register({ kind: 'exact', path: UPDATE_CHECK_ROUTE, handler: updateCheckHandler(ctx) }),
    webServer.register({ kind: 'exact', path: UPDATE_APPLY_ROUTE, handler: updateApplyHandler(ctx) }),
    webServer.register({ kind: 'exact', path: RESTART_ROUTE, handler: restartHandler(ctx) })
  ];

  return () => {
    for (const dispose of disposers) {
      try {
        dispose();
      } catch {
        /* ignore */
      }
    }
  };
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

  ctx.effect(() => ctx.inject(['webServer'], (scope) => registerRoutes(scope)), 'admin-product-mode: http routes');

  ctx.effect(() => ctx.inject(['skills'], (scope) => registerBundledSkill(scope)), 'admin-product-mode: bundled skill');
}

export const inject = ['systemPrompt'];
