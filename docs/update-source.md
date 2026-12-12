# 更新源配置（GitHub / GitLab）

插件的「检查更新」走哪个平台，由**一个 JSON 文件**决定，不改代码。默认是 GitHub；迁到公司 GitLab 时只改这个文件。

## 配置文件放哪

按顺序找，**第一个存在的生效**：

| # | 路径 | 适用 |
|---|---|---|
| 1 | `<DSH_PROFILE_DIR>/admin-product-mode.update.json` | 只影响当前 profile，推荐 |
| 2 | `~/.dsh/admin-product-mode.update.json` | 影响这台机器的所有 profile |
| 3 | `<插件目录>/update-source.json` | 只影响这一份安装（重装会丢） |

三者都没有时用内置默认值（GitHub 上的 `yellowxinxinxx/dsh-admin-product-mode`）。

文件坏了不会让插件挂掉——解析失败直接退回默认值。

## 字段

| 字段 | 默认 | 说明 |
|---|---|---|
| `provider` | `github` | `github` 或 `gitlab` |
| `host` | `github.com` | 平台域名，GitLab 填内网域名 |
| `repo` | `yellowxinxinxx/dsh-admin-product-mode` | GitHub 是 `owner/repo`；GitLab 是 `组/子组/项目` |
| `branch` | `main` | 跟踪哪个分支 |
| `apiBase` | 空（自动推导） | GitHub → `https://api.github.com`；GitLab → `https://<host>/api/v4` |
| `install` | 空（自动推导） | 安装串模板，见下 |
| `token` | 空 | 私有库才需要；只读、且只放本机 |

`install` 模板支持三个占位符：`{host}`、`{repo}`、`{sha}`。

**默认模板是 `git+https://{host}/{repo}.git#{sha}`**，因为私有库只能走这条（`github:owner/repo` 短名走 codeload，需要匿名访问，私有库会 404）。

## GitHub（现在）

```json
{
  "provider": "github",
  "host": "github.com",
  "repo": "yellowxinxinxx/dsh-admin-product-mode",
  "branch": "main"
}
```

私有仓库想让「检查更新」也能用，才需要加 `token`（只读即可，细粒度 PAT 只勾 `Contents: read`）：

```json
{ "token": "github_pat_xxx" }
```

## GitLab（将来）

```json
{
  "provider": "gitlab",
  "host": "gitlab.company.com",
  "repo": "dsh/dsh-admin-product-mode",
  "branch": "main",
  "token": "<只读 access token>"
}
```

推导出来就是：

- 检查更新：`https://gitlab.company.com/api/v4/projects/dsh%2Fdsh-admin-product-mode/repository/commits?ref_name=main`
- 读版本号：`.../repository/files/package.json/raw?ref=<sha>`
- 安装串：`git+https://gitlab.company.com/dsh/dsh-admin-product-mode.git#<sha>`

## 从 GitHub 迁到 GitLab

```powershell
# 1. 公司 GitLab 建空仓库（不要勾 README）
# 2. 把现有历史原样推过去（sha 不变）
git remote add company git@gitlab.company.com:dsh/dsh-admin-product-mode.git
git push company main --tags
git rev-parse HEAD        # 与 GitHub 的 sha 逐位一致即迁移成功

# 3. 写配置文件
#    %DSH_PROFILE_DIR%\admin-product-mode.update.json
#    内容见上面的 GitLab 示例

# 4. 重启 DSH，点圆钮验证：应显示「已是最新版本 vX.Y.Z」
```

## 要注意的

- **私有源的「检查更新」需要 token**；没有 token 时接口返回 404，界面显示「仓库为私有 · 需手动更新」——这是正常提示，不是坏了。
- **token 只放本机**：写进 profile 目录的 JSON 即可，别提交到仓库、别写进 `cordis.patch.yml`。
- **安装仍然依赖 git 凭据**：私有库要 `git+https`，那台机器得登录过一次（Windows 凭据管理器）。这和 token 是两套东西——token 用来查版本，git 凭据用来下代码。
- **GitLab 不走 GitHub 的 5 秒预检**：这也是迁过去之后网络问题会明显变少的原因。
