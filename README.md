# DSH Admin Product Mode

DeepSeek Harness 的「产品模式」插件：在输入框左侧加一个下拉，把当前会话切到 `enterprise-admin-product` 的某种工作模式（整套新建 / 局部改造 / 只看视觉 / 只做评审 / 导出代码）。

`enterprise-admin-product` skill 和 Ant Design 6 品牌包随插件一起分发，不需要另外安装。

## 包含什么

- 输入框左侧的 **产品模式** 下拉
- 会话级模式状态（按 sessionId 隔离）
- 内置 `enterprise-admin-product` skill
- `antd6` 品牌包：`skills/enterprise-admin-product/assets/antd6.json`
- 评审板 / 批注 / 归档工作流

## 依赖

- DeepSeek Harness，需 Host + Web 客户端插件支持；版本要求见 `package.json` 的 `engines.dsh`
- 画布页与评审板另需 `dsh-lan-canvas`
- 安装或升级后重启 DSH；开了 HMR 的 profile 会当场重组

## 安装

### 方式一：GitHub（推荐）

安装串 = 仓库短名 + **完整 40 位 commit**：

```text
github:yellowxinxinxx/dsh-admin-product-mode#<40位sha>
```

取 sha：

```powershell
git rev-parse v0.3.4
```

两个入口，效果一样：

```text
# Web：Plugins → 添加插件，粘贴安装串

# CLI：
dsh plugin --profile desktop add "github:yellowxinxinxx/dsh-admin-product-mode#<sha>"
```

`github:` 简写走 `codeload.github.com` 下载 tarball，不需要 SSH 公钥，也不受 `github.com` 被污染影响——国内网络下这是唯一稳定的形式。

也可以写完整 git 地址，但它要连 `github.com`，而且 DSH 在安装前会做一次 **5 秒**的可达性探测，网络不稳时会直接报 `failedAt: spec-host`：

```text
git+https://github.com/yellowxinxinxx/dsh-admin-product-mode.git#<sha>
```

> 如果 `github.com` 经常超时（DNS 被污染会解析到假 IP），在 `C:\Windows\System32\drivers\etc\hosts` 加一行 `20.205.243.166 github.com` 再 `ipconfig /flushdns`，预检就能秒过。

装完确认三件事：

1. Plugins 里出现 `dsh-admin-product-mode` 且为启用
2. **开一个新会话**，输入框左侧出现「产品模式」——旧会话不会长出 chip
3. 选一个模式发一句话，看它是否按该模式的节奏走

### 方式二：本机目录（只用于自己改代码）

```text
plugin_manager action=install_bundle target=D:\path\to\dsh-admin-product-mode
```

目录方式每次都要指同一个绝对路径，换机器就失效，**不要用于分发**。

### 方式三：tgz（离线或没有 git 时）

```powershell
pnpm pack
# → dsh-admin-product-mode-0.3.1.tgz
plugin_manager action=install_bundle target=C:\path\dsh-admin-product-mode-0.3.1.tgz
```

文件名必须带版本号：同名 tarball 重装会被判为 `already-installed`。tgz 没有一键更新，升级只能重装。

## 升级

换一个新的 sha 去装即可，**不用先卸载**：新 spec 与已保存的 spec 不同，不会被 `already-installed` 拒，HMR 会替换运行中的插件。

```text
plugin_manager action=install_bundle target="github:yellowxinxinxx/dsh-admin-product-mode#<新sha>"
```

升级后同样要**开新会话**验证：进行中的会话保留它启动时的那版插件。没有 HMR 的部署会返回 `restart-required`，重启 DSH 生效。

## 回滚

装回旧 sha，不需要改版本号：

```text
plugin_manager action=install_bundle target="github:yellowxinxinxx/dsh-admin-product-mode#<旧sha>"
```

所以 `CHANGELOG.md` 里那张「版本 ↔ tag」表就是回滚预案，旧版本号与 tag 永远不要删。

## 发版

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File .\release.ps1 -Bump patch -Message "模式状态改存 storage"
```

脚本依次做：校验（在 main、工作区干净、tag 未用过、远端可达）→ bump `package.json` → 在 `CHANGELOG.md` 插入表格行与版本小节 → commit → 打 tag → push → 打印新 sha 和现成安装串。

`-Bump` 取 `patch` / `minor` / `major`；也可以用 `-Version 0.4.0` 直接指定；`-NoPush` 只提交不推送。远端不可达时脚本会在改动任何文件之前就退出，不会留下半成品提交。

## 更新源

菜单右上角圆钮走哪个平台，由 JSON 配置决定，默认 GitHub。迁到公司 GitLab 只需改配置，不改代码。

- 配置位置、字段、迁移步骤：见 [docs/update-source.md](docs/update-source.md)
- 私有仓库时接口返回 404，圆钮显示「仓库为私有 · 需手动更新」，改用 git+https://<host>/<repo>.git#<sha> 手动安装
- 想给私有库也保留一键检查，可配只读 token（见文档）

## 用法

选中模式后正常发消息：

- **整套新建 / full** — 产品简报、状态机、多页面原型、最终演示、评审板
- **局部改造 / patch** — 只改目标组件，输出调整前 / 调整后 / 最终演示 + 评审板
- **只看视觉 / visual** — 只出页面或局部预览，不展开产品文档
- **只做评审 / review** — 只出问题清单，不新建页面
- **导出代码 / code** — 先确认导出目标，再进 codegen
- **退出产品模式 / auto** — 清空本会话的模式，回到普通对话

模式只在后续消息里注入一段系统提示上下文；不改写草稿，也不会自己发消息。

## 行为与限制

- 模式按会话隔离，存在 Host 进程内存里，**DSH 重启后重置**
- 子代理不继承主会话的模式
- 不装 `dsh-lan-canvas` 也能用 chip；只有画布页和评审板需要它
- 内置 skill 可被项目级同名 skill 覆盖（`enterprise-admin-product`）
- 不发起任何对外网络请求；唯一本地端点是 `/dsh-admin-mode/state`，带 Host 连接检查与 localhost / origin 校验

## 远端

- `origin` → `https://github.com/yellowxinxinxx/dsh-admin-product-mode.git`（开发与镜像，个人账号）
- `company` → 公司仓库（**同事的安装串只指向这里**）

`origin` 用 https 是因为这台机器靠 Windows 凭据管理器（`manager-core`）认证，`git push` / `git fetch` 都不用额外配置；安装串仍由 `release.ps1` 映射成 `git+ssh://git@github.com/...`，两条路互不影响。

公司仓库就绪后：

```powershell
git remote add company git@<公司git域名>:<组>/dsh-admin-product-mode.git
git push company main --tags
git rev-parse HEAD     # 与 origin 逐位一致即迁移成功
```

git 按内容寻址，同一批 commit 推到哪个远端 sha 都不变，所以迁移时已安装的人无需重装。但**在把安装串发给第一个同事之前**，公司仓库必须先就位，否则每个人 profile 里存的都会是个人账号的地址。

## 开发

改 `index.js`（Host）或 `client.js`（Client）后重新安装即可生效。Client 产物是裸的 `window.__ModuleLoader__` 模块，当前版本没有构建步骤。

只改 skill 文案（`skills/enterprise-admin-product/SKILL.md`）时不必发版：在项目里放同名 skill 即可覆盖，改完立刻可验。

## 许可

MIT，见 `LICENSE` 与 `NOTICE.md`。
