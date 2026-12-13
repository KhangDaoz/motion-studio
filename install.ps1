# Motion Studio installer for Windows PowerShell:
#   irm https://raw.githubusercontent.com/KhangDaoz/motion-studio/main/install.ps1 | iex
#   .\install.ps1 [--link] [--project] [--update]      from a git clone
# Claude Code on Windows runs its commands in Git Bash, so Git for Windows is already there: this finds its bash.exe
# and hands over to install.sh, which does the rest (Node.js if missing, the skill, its setup).
# Messages stay ASCII: Windows PowerShell 5.1 misreads UTF-8 scripts that have no BOM.
$ErrorActionPreference = 'Stop'
$version = '1.0.0'
$repo = if ($env:MOTION_STUDIO_REPO) { $env:MOTION_STUDIO_REPO } else { 'KhangDaoz/motion-studio' }
$ref = if ($env:MOTION_STUDIO_REF) { $env:MOTION_STUDIO_REF } else { "v$version" }

$candidates = @()
if ($env:CLAUDE_CODE_GIT_BASH_PATH) { $candidates += $env:CLAUDE_CODE_GIT_BASH_PATH }
$git = Get-Command git.exe -ErrorAction SilentlyContinue
if ($git) { $candidates += (Join-Path (Split-Path (Split-Path $git.Source)) 'bin\bash.exe') }
$candidates += "$env:ProgramFiles\Git\bin\bash.exe", "$env:LOCALAPPDATA\Programs\Git\bin\bash.exe"
if (${env:ProgramFiles(x86)}) { $candidates += "${env:ProgramFiles(x86)}\Git\bin\bash.exe" }
$bash = $candidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $bash) {
  Write-Host 'ERROR  Git for Windows (Git Bash) not found. Claude Code needs it on Windows: install it from https://git-scm.com/downloads/win, then run this again.'
  exit 1
}

$script = $null
if ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot 'bin\install.mjs'))) { $script = Join-Path $PSScriptRoot 'install.sh' }
if (-not $script) {
  $script = Join-Path $env:TEMP 'motion-studio-install.sh'
  Invoke-WebRequest -UseBasicParsing "https://raw.githubusercontent.com/$repo/$ref/install.sh" -OutFile $script
}
& $bash $script @args
exit $LASTEXITCODE
