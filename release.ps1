<#
.SYNOPSIS
  发版：bump 版本 → 写 CHANGELOG → commit → tag → push → 打印 sha 与安装串。

.DESCRIPTION
  前置校验（在 main、工作区干净、tag 未用过、远端可达）全部通过后才动文件，
  任何一步失败都直接退出，不会留下半成品提交。
  兼容 Windows PowerShell 5.1 与 PowerShell 7。

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\release.ps1 -Bump patch -Message "模式状态改存 storage"

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\release.ps1 -Version 0.4.0 -NoPush
#>
[CmdletBinding()]
param(
  [ValidateSet('patch', 'minor', 'major')]
  [string]$Bump = 'patch',

  [string]$Version = '',

  [string]$Message = '',

  [string]$Remote = 'origin',

  [switch]$NoPush
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Write-Step { param([string]$Text) Write-Host "-> $Text" -ForegroundColor Cyan }
function Fail { param([string]$Text) Write-Host "x  $Text" -ForegroundColor Red; exit 1 }

# 跑 git，丢弃输出，只返回退出码
function Invoke-GitQuiet {
  param([string[]]$Command)
  & git @Command 2>$null | Out-Null
  return $LASTEXITCODE
}

# 跑 git，失败即中止
function Invoke-Git {
  param([string[]]$Command)
  & git @Command
  if ($LASTEXITCODE -ne 0) { Fail ("git {0} 失败" -f ($Command -join ' ')) }
}

# 跑 git，返回首行文本
function Get-GitLine {
  param([string[]]$Command)
  $out = @(& git @Command 2>$null)
  if ($LASTEXITCODE -ne 0) { return $null }
  if ($out.Count -eq 0) { return '' }
  return ([string]$out[0]).Trim()
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Push-Location $root
try {
  # ---------- 1. 前置校验 ----------
  if ((Invoke-GitQuiet -Command @('rev-parse', '--is-inside-work-tree')) -ne 0) {
    Fail '当前目录不是 git 仓库'
  }

  $branch = Get-GitLine -Command @('rev-parse', '--abbrev-ref', 'HEAD')
  if (-not $branch) { Fail '读不到当前分支' }
  if ($branch -ne 'main') { Fail "当前分支是 $branch，发版必须在 main 上" }

  $dirty = @(& git status --porcelain 2>$null)
  if ($dirty.Count -gt 0) {
    Fail ("工作区有未提交的改动，先提交或 stash：`n" + ($dirty -join "`n"))
  }

  $pkgPath = Join-Path $root 'package.json'
  $changeLogPath = Join-Path $root 'CHANGELOG.md'
  if (-not (Test-Path $pkgPath)) { Fail '找不到 package.json' }
  if (-not (Test-Path $changeLogPath)) { Fail '找不到 CHANGELOG.md' }

  $pkgText = [System.IO.File]::ReadAllText($pkgPath)
  $pkg = $pkgText | ConvertFrom-Json
  $current = [version]$pkg.version

  $enginesDsh = ''
  if ($pkg.PSObject.Properties.Name -contains 'engines' -and $pkg.engines) {
    $enginesDsh = [string]$pkg.engines.dsh
  }
  if (-not $enginesDsh) { Fail 'package.json 缺少 engines.dsh，先补上再发版' }

  # ---------- 2. 算新版本 ----------
  if ($Version) {
    $next = [version]$Version
    if ($next -le $current) { Fail "新版本 $next 必须大于当前 $current" }
  }
  else {
    $next = switch ($Bump) {
      'patch' { [version]::new($current.Major, $current.Minor, $current.Build + 1) }
      'minor' { [version]::new($current.Major, $current.Minor + 1, 0) }
      'major' { [version]::new($current.Major + 1, 0, 0) }
    }
  }
  $nextText = $next.ToString(3)
  $tag = "v$nextText"

  if ((Invoke-GitQuiet -Command @('rev-parse', '-q', '--verify', "refs/tags/$tag")) -eq 0) {
    Fail "tag $tag 已存在，换一个版本号"
  }

  if ($NoPush) {
    Write-Step "$current -> $nextText（tag $tag，-NoPush 不推送）"
  }
  else {
    Write-Step "$current -> $nextText（tag $tag）"
    if ((Invoke-GitQuiet -Command @('ls-remote', $Remote)) -ne 0) {
      Fail "远端 $Remote 不可达或无权限；先修好再发版（本次未改动任何文件）"
    }
  }

  # ---------- 3. 写 package.json ----------
  $replaceWith = '${1}' + $nextText + '${2}'
  $newPkgText = ([regex]'("version"\s*:\s*")[^"]+(")').Replace($pkgText, $replaceWith, 1)
  if ($newPkgText -eq $pkgText) { Fail '没能替换 package.json 里的 version 字段' }

  $check = $newPkgText | ConvertFrom-Json
  if ([string]$check.version -ne $nextText) { Fail "写入后版本号校验失败：$($check.version)" }
  [System.IO.File]::WriteAllText($pkgPath, $newPkgText, [System.Text.UTF8Encoding]::new($false))

  # ---------- 4. 写 CHANGELOG ----------
  $date = Get-Date -Format 'yyyy-MM-dd'
  if ($Message) { $summary = ($Message -replace "`r?`n", ' ').Trim() } else { $summary = '（待补充）' }

  $lines = [System.Collections.Generic.List[string]]::new()
  $lines.AddRange([string[]][System.IO.File]::ReadAllLines($changeLogPath))

  $separator = -1
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match '^\|[\s\-:|]+\|$') { $separator = $i; break }
  }
  if ($separator -lt 0) { Fail 'CHANGELOG.md 里找不到表格分隔行' }
  $row = "| $nextText | ``$tag`` | $date | ``$enginesDsh`` | $summary |"
  $lines.Insert($separator + 1, $row)

  $notesAnchor = -1
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i].Trim() -eq '<!-- RELEASE-NOTES -->') { $notesAnchor = $i; break }
  }
  if ($notesAnchor -lt 0) { Fail 'CHANGELOG.md 里找不到 <!-- RELEASE-NOTES --> 锚点' }
  $lines.InsertRange($notesAnchor + 1, [string[]]@(
      '',
      "## $nextText — $date",
      '',
      "- $summary",
      ''
    ))

  [System.IO.File]::WriteAllText($changeLogPath, (($lines -join "`n") + "`n"), [System.Text.UTF8Encoding]::new($false))

  # ---------- 5. 提交、打 tag、推送 ----------
  Invoke-Git -Command @('add', '-A')
  Invoke-Git -Command @('commit', '-m', "chore(release): v$nextText", '-m', $summary)
  Invoke-Git -Command @('tag', '-a', $tag, '-m', "v$nextText")

  if (-not $NoPush) {
    & git push $Remote main --tags
    if ($LASTEXITCODE -ne 0) {
      Write-Host "x  git push 失败；本地已生成 commit 与 $tag。" -ForegroundColor Red
      Write-Host "   修好远端后执行： git push $Remote main --tags" -ForegroundColor Yellow
      Write-Host "   （不需要重跑本脚本，版本与 CHANGELOG 已经写好）" -ForegroundColor Yellow
      exit 1
    }
  }

  # 6. 输出
  $sha = Get-GitLine -Command @('rev-parse', 'HEAD')
  $remoteUrl = Get-GitLine -Command @('remote', 'get-url', $Remote)

  # 安装串固定给 SSH 形式：DSH / pnpm 在无人值守环境下不会弹凭据框，
  # 所以即使本地 remote 是 https（由凭据管理器推送），安装串也写成 git+ssh。
  $base = $remoteUrl
  $needSshKey = $false
  # GitHub 仓库统一输出 github:owner/repo —— 走 codeload 下载 tarball，
  # 不需要 SSH 公钥，也不受 github.com 被污染影响。
  if ($remoteUrl -match 'github\.com[:/]([^/]+)/(.+?)(?:\.git)?$') {
    $base = "git+https://github.com/" + $Matches[1] + "/" + $Matches[2] + ".git"
  }
  elseif ($remoteUrl -match '^([\w.\-]+)@([^:]+):(.+)$') {
    $base = "git+ssh://" + $Matches[1] + "@" + $Matches[2] + "/" + $Matches[3]
    $needSshKey = $true
  }
  elseif ($remoteUrl -match '^(?:https?)://([^/]+)/(.+)$') {
    $base = "git+ssh://git@" + $Matches[1] + "/" + $Matches[2]
    $needSshKey = $true
  }
  elseif ($remoteUrl -match '^ssh://') {
    $base = "git+" + $remoteUrl
    $needSshKey = $true
  }

  $tags = @(& git tag --sort=-v:refname 2>$null)
  if ($tags.Count -gt 1) { $prevTag = $tags[1] } else { $prevTag = '' }

  Write-Host ''
  Write-Host "已发版 $tag" -ForegroundColor Green
  Write-Host "  commit : $sha"
  Write-Host "  安装串 : $base#$sha"
  if ($NoPush) { Write-Host '  状态   : 未推送（-NoPush）' -ForegroundColor Yellow }
  if ($needSshKey) {
    Write-Host '  提醒   : 安装串走 SSH，装机的机器要先把公钥加到远端账号' -ForegroundColor Yellow
  }
  if ($prevTag) {
    Write-Host "  回滚   : git rev-parse $prevTag 取上一个 sha，再按 README「回滚」装回"
  }
}
finally {
  Pop-Location
}
