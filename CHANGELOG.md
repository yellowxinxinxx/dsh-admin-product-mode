# 更新记录

按版本从新到旧。**要求 DSH** 是 `package.json` 里 `engines.dsh` 的实际值：低于该版本的 DSH 会在安装前被拒（`incompatible-version`），而不是装上之后才行为异常。

取某个版本的安装 commit：

```powershell
git rev-parse v0.3.1
```

<!-- RELEASE-TABLE -->
| 版本 | tag | 日期 | 要求 DSH | 摘要 |
|---|---|---|---|---|
| 0.3.3 | `v0.3.3` | 2026-12-11 | `>=0.2.2-rc.5` | 产品模式菜单新增「检查更新 / 自动更新」按钮，网络受限时降级为复制安装地址 |
| 0.3.2 | `v0.3.2` | 2026-12-11 | `>=0.2.2-rc.5` | 模式菜单的「不指定」改为「退出产品模式」，文案与清空会话模式的行为对齐 |
| 0.3.1 | `v0.3.1` | 2026-12-11 | `>=0.2.2-rc.5` | 首次纳入 git：补 `engines.dsh`、`.gitignore`、`release.ps1` |
<!-- /RELEASE-TABLE -->

<!-- RELEASE-NOTES -->

## 0.3.3 — 2026-12-11

- 产品模式菜单新增「检查更新 / 自动更新」按钮，网络受限时降级为复制安装地址


## 0.3.2 — 2026-12-11

- 模式菜单的「不指定」改为「退出产品模式」，文案与清空会话模式的行为对齐

## 0.3.1 — 2026-12-11

首次纳入 git 管理。功能与之前本机 `link:` 版本一致，只补了分发所需的元数据。

**新增**

- `engines.dsh: >=0.2.2-rc.5`：安装/升级前做版本校验，避免在低版本 DSH 上装完静默失效
- `release.ps1`：一条命令完成 bump → CHANGELOG → commit → tag → push → 打印安装串
- `CHANGELOG.md`：记录版本、tag、要求 DSH 版本
- `.gitignore`：排除 `node_modules/`、`*.tgz` 等

**未变**

- Host 侧 `index.js`：会话级模式状态、系统提示注入、`/dsh-admin-mode/state` 路由
- Client 侧 `client.js`：输入框左侧「产品模式」菜单
- 内置 `enterprise-admin-product` skill 与 `antd6` 品牌包

**已知限制**

- 模式存在 Host 进程内存，DSH 重启后重置
- 子代理不继承主会话的模式
- 画布页与评审板需要另装 `dsh-lan-canvas`
<!-- /RELEASE-NOTES -->
