param(
  [ValidateSet('push', 'pull', 'snapshot', 'status', 'deps')]
  [string]$Action = 'status',
  [string]$Message = '',
  [switch]$InstallDeps,
  [switch]$ChinaMirror
)

$ErrorActionPreference = 'Stop'
$RepoRoot = $PSScriptRoot
$PluginsSrc = Join-Path $env:USERPROFILE '.gemini\config\plugins'
$SkillsSrc = Join-Path $env:USERPROFILE '.agents\skills'
$PluginsDst = Join-Path $RepoRoot 'plugins'
$SkillsDst = Join-Path $RepoRoot 'skills'
$DepsFile = Join-Path $RepoRoot 'deps.json'

function Sync-Folder {
  param([string]$From, [string]$To)
  if (-not (Test-Path -LiteralPath $From)) { return }
  New-Item -ItemType Directory -Force -Path $To | Out-Null
  # Robocopy exit codes 0-7 indicate success
  & robocopy $From $To /MIR /XD .git node_modules __pycache__ .cache /XF *.log *.tmp *.db *.sqlite *.sqlite3 .env .env.* .DS_Store Thumbs.db /NFL /NDL /NJH /NJS /NC /NS | Out-Null
  if ($LASTEXITCODE -gt 7) {
    throw "robocopy failed ($From -> $To) with exit code $LASTEXITCODE"
  }
}

function Install-GlobalDeps {
  if (-not (Test-Path -LiteralPath $DepsFile)) { return }
  $deps = Get-Content -LiteralPath $DepsFile -Raw -Encoding UTF8 | ConvertFrom-Json
  $pkgs = @($deps.npmGlobal)
  if ($pkgs.Count -gt 0) {
    $regArgs = if ($ChinaMirror) { @('--registry=https://registry.npmmirror.com') } else { @() }
    Write-Host "Installing global npm CLIs: $($pkgs -join ', ')"
    if ($ChinaMirror) {
      $env:npm_config_better_sqlite3_binary_host_mirror = 'https://registry.npmmirror.com/-/binary/better-sqlite3'
    }
    & npm.cmd install -g @pkgs @regArgs
    if ($LASTEXITCODE -ne 0) { throw "npm install -g failed with exit code $LASTEXITCODE" }
  }
  if ($deps.manualSteps) {
    Write-Host "`nRemaining manual checks on a new machine:"
    foreach ($step in $deps.manualSteps) {
      Write-Host "  - $step"
    }
  }
}

Set-Location -LiteralPath $RepoRoot

switch ($Action) {
  'status' {
    Write-Host "Sync Repo: $RepoRoot"
    Write-Host "Local Plugins: $PluginsSrc"
    Write-Host "Local Skills : $SkillsSrc"
    git status -sb
  }
  'deps' {
    Install-GlobalDeps
  }
  'snapshot' {
    Write-Host "Collecting plugins and skills into $RepoRoot ..."
    Sync-Folder -From $PluginsSrc -To $PluginsDst
    Sync-Folder -From $SkillsSrc -To $SkillsDst
    git add -A
    $changes = git status --porcelain
    if (-not $changes) {
      Write-Host "No changes to commit."
    } else {
      $msg = if ($Message) { $Message } else { "sync: $(Get-Date -Format 'yyyy-MM-dd HH:mm') from $env:COMPUTERNAME" }
      git commit -m $msg
    }
  }
  'push' {
    Write-Host "Collecting plugins and skills into $RepoRoot ..."
    Sync-Folder -From $PluginsSrc -To $PluginsDst
    Sync-Folder -From $SkillsSrc -To $SkillsDst
    git add -A
    $changes = git status --porcelain
    if ($changes) {
      $msg = if ($Message) { $Message } else { "sync: $(Get-Date -Format 'yyyy-MM-dd HH:mm') from $env:COMPUTERNAME" }
      git commit -m $msg
    } else {
      Write-Host "Working tree already clean."
    }
    git push -u origin main
    Write-Host "Push complete."
  }
  'pull' {
    git pull --rebase origin main
    Write-Host "Restoring plugins -> $PluginsSrc"
    Sync-Folder -From $PluginsDst -To $PluginsSrc
    Write-Host "Restoring skills  -> $SkillsSrc"
    Sync-Folder -From $SkillsDst -To $SkillsSrc
    if ($InstallDeps) {
      Install-GlobalDeps
    }
    Write-Host "Pull & restore complete. Restart Antigravity or open a new session to apply."
  }
}
