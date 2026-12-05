<#
.SYNOPSIS
    Visual diff of one board's schematic and PCB across its git commits, using KiRi.

.DESCRIPTION
    Runs KiRi (https://github.com/leoheck/kiri) with KiCad 10 in a Podman (or Docker) container,
    then opens the diff viewer in your browser. The first run builds the image from the
    Containerfile next to this script (a few minutes, once per computer). KiRi writes its output to
    <board>\.kiri, which git and Syncthing both ignore.

    Usage, from the repo root:
        .\Hardware\tools\kiri\kiri.ps1 <board> [kiri options]

    <board> is a folder under Hardware (karthub-carrier, camera-board, dash-pod, pit-hub) or a path
    to a .kicad_pro file. Anything after it goes to kiri itself, for example:
        -t 5        only the last 5 commits
        -r          throw away the old .kiri output and start fresh
        -h          kiri's full list of options

    Options for this script:
        -Rebuild    rebuild the image (after you change the Containerfile)
        -NoBrowser  don't open the browser, just print the address
        -Repo PATH  use another clone of the repo (default: the repo this script is in)

.EXAMPLE
    .\Hardware\tools\kiri\kiri.ps1 karthub-carrier
.EXAMPLE
    .\Hardware\tools\kiri\kiri.ps1 dash-pod -t 5 -r
#>

# No param() block on purpose: kiri's own short flags (-r, -p, -n ...) would clash with
# PowerShell's parameter name matching, so the arguments are read by hand from $args.

$Image = 'localhost/kiri-kicad10:latest'
$ToolDir = $PSScriptRoot

function Write-Step([string] $Text) { Write-Host "kiri.ps1: $Text" -ForegroundColor Cyan }
function Stop-WithError([string] $Text) { Write-Host "kiri.ps1: $Text" -ForegroundColor Red; exit 1 }

# ---- Arguments -------------------------------------------------------------------------------
$Board = $null
$RepoRoot = $null
$Port = $null
$Rebuild = $false
$OpenBrowser = $true
$StartServer = $true
$WantsHelp = $false
$KiriArgs = New-Object System.Collections.Generic.List[string]

for ($i = 0; $i -lt $args.Count; $i++) {
    $a = [string] $args[$i]
    if ($a -ieq '-Rebuild') { $Rebuild = $true }
    elseif ($a -ieq '-NoBrowser') { $OpenBrowser = $false }
    elseif ($a -ieq '-Repo') { $i++; $RepoRoot = [string] $args[$i] }
    elseif ($a -ceq '-p' -or $a -ceq '--port') { $i++; $Port = [int] $args[$i] }
    elseif ($a -ceq '-l' -or $a -ceq '--no-server') { $StartServer = $false; $KiriArgs.Add($a) }
    elseif ($a -ceq '-h' -or $a -ceq '--help' -or $a -eq '-?') { $WantsHelp = $true }
    elseif (-not $Board -and $KiriArgs.Count -eq 0 -and -not $a.StartsWith('-')) { $Board = $a }
    else { $KiriArgs.Add($a) }
}

if (-not $RepoRoot) { $RepoRoot = Join-Path $ToolDir '..\..\..' }
if (-not (Test-Path -LiteralPath $RepoRoot -PathType Container)) { Stop-WithError "No folder at $RepoRoot" }
$RepoRoot = (Resolve-Path -LiteralPath $RepoRoot).Path.TrimEnd('\')
$HardwareDir = Join-Path $RepoRoot 'Hardware'

# ---- Container engine ------------------------------------------------------------------------
$Engine = $null
foreach ($candidate in 'podman', 'docker') {
    if (Get-Command $candidate -ErrorAction SilentlyContinue) { $Engine = $candidate; break }
}
if (-not $Engine) {
    Stop-WithError 'Podman is not installed. Install it with "winget install -e --id Podman.CLI", open a new terminal, then run this again.'
}

if ($Engine -eq 'podman') {
    $null = & podman version --format '{{.Server.Version}}' 2>&1
    if ($LASTEXITCODE -ne 0) {
        $machines = & podman machine list --format '{{.Name}}' 2>$null
        if (-not $machines) {
            Write-Step 'Creating the Podman machine (one time, downloads about 1 GB)...'
            & podman machine init
            if ($LASTEXITCODE -ne 0) { Stop-WithError 'podman machine init failed.' }
        }
        Write-Step 'Starting the Podman machine...'
        & podman machine start
        if ($LASTEXITCODE -ne 0) { Stop-WithError 'podman machine start failed.' }
    }
}
else {
    $null = & docker version --format '{{.Server.Version}}' 2>&1
    if ($LASTEXITCODE -ne 0) { Stop-WithError 'Docker is installed but not running. Start Docker Desktop and try again.' }
}

# ---- Image -----------------------------------------------------------------------------------
$null = & $Engine image inspect --format '{{.Id}}' $Image 2>&1
if ($Rebuild -or $LASTEXITCODE -ne 0) {
    Write-Step "Building $Image (KiCad 10 + KiRi). The first build takes a few minutes..."
    & $Engine build -t $Image -f (Join-Path $ToolDir 'Containerfile') $ToolDir
    if ($LASTEXITCODE -ne 0) { Stop-WithError 'The image build failed. See the output above.' }
}

if ($WantsHelp) {
    & $Engine run --rm $Image -h
    exit $LASTEXITCODE
}

# ---- Board -----------------------------------------------------------------------------------
function Get-Boards {
    if (-not (Test-Path -LiteralPath $HardwareDir)) { return @() }
    Get-ChildItem -LiteralPath $HardwareDir -Directory |
        Where-Object { Get-ChildItem -LiteralPath $_.FullName -Filter '*.kicad_pro' -File } |
        ForEach-Object { $_.Name }
}

if (-not $Board) {
    if ($Rebuild) { exit 0 }
    Write-Host 'Usage: .\Hardware\tools\kiri\kiri.ps1 <board> [kiri options]   (-h for kiri''s options)'
    Write-Host ''
    Write-Host 'Boards:'
    Get-Boards | ForEach-Object { Write-Host "  $_" }
    exit 1
}

$ProFile = $null
$BoardDir = $null
$underHardware = Join-Path $HardwareDir $Board
if (Test-Path -LiteralPath $underHardware -PathType Container) { $BoardDir = (Resolve-Path -LiteralPath $underHardware).Path }
elseif (Test-Path -LiteralPath $Board -PathType Container) { $BoardDir = (Resolve-Path -LiteralPath $Board).Path }
elseif ((Test-Path -LiteralPath $Board -PathType Leaf) -and $Board.EndsWith('.kicad_pro')) {
    $item = Get-Item -LiteralPath $Board
    $BoardDir = $item.DirectoryName
    $ProFile = $item.Name
}
if (-not $BoardDir) {
    Stop-WithError ("No board called '$Board'. Boards: " + ((Get-Boards) -join ', '))
}
if (-not $ProFile) {
    $pros = @(Get-ChildItem -LiteralPath $BoardDir -Filter '*.kicad_pro' -File)
    if ($pros.Count -eq 0) { Stop-WithError "No .kicad_pro file in $BoardDir" }
    $ProFile = $pros[0].Name
}

$BoardDir = $BoardDir.TrimEnd('\')
if (-not $BoardDir.StartsWith($RepoRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
    Stop-WithError "$BoardDir is not inside the repo at $RepoRoot"
}
$RelDir = $BoardDir.Substring($RepoRoot.Length).TrimStart('\') -replace '\\', '/'

# KiRi needs two versions to compare: two commits, or one commit plus uncommitted edits.
# Say so plainly instead of letting it stop with "Fewer than 2 commits found".
if (Get-Command git -ErrorAction SilentlyContinue) {
    $relForGit = if ($RelDir) { $RelDir } else { '.' }
    $commits = @(& git -C $RepoRoot log --format=%h -- $relForGit 2>$null).Count
    $edited = @(& git -C $RepoRoot status --porcelain --untracked-files=no -- $relForGit 2>$null).Count -gt 0
    $versions = $commits + [int] $edited
    if ($versions -lt 2) {
        Stop-WithError ("KiRi compares versions of a board and $RelDir has $commits commit(s)" +
            $(if ($edited) { ' plus uncommitted edits' } else { '' }) +
            '. Commit the board, change it, and run this again (or commit twice).')
    }
}

# Mount the repo under its own folder name (spaces become dashes), which KiRi shows as the title.
$MountPoint = '/work/' + ((Split-Path -Leaf $RepoRoot) -replace '[^A-Za-z0-9._-]+', '-')
$WorkDir = if ($RelDir) { "$MountPoint/$RelDir" } else { $MountPoint }

# ---- Port ------------------------------------------------------------------------------------
function Test-PortFree([int] $P) {
    try {
        $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $P)
        $listener.Start(); $listener.Stop(); return $true
    }
    catch { return $false }
}
if (-not $Port) {
    $Port = 8080
    while (-not (Test-PortFree $Port) -and $Port -lt 8180) { $Port++ }
}
$Url = "http://localhost:$Port/web/index.html"

# ---- Run -------------------------------------------------------------------------------------
# core.autocrlf=input for git in the container: a CRLF file that Git for Windows checked out still
# counts as unchanged, and KiRi gets LF files out of old commits. (With "true", git archive hands
# KiRi CRLF files and its PCB layer parser runs past the layer list into the board setup.)
$runArgs = @('run', '--rm', '--init')
if (-not [Console]::IsInputRedirected -and -not [Console]::IsOutputRedirected) { $runArgs += '-it' }
$runArgs += @(
    '-v', "${RepoRoot}:$MountPoint",
    '-w', $WorkDir,
    '-p', "127.0.0.1:${Port}:${Port}",
    '-e', "USER=$env:USERNAME",
    '-e', 'GIT_CONFIG_COUNT=1', '-e', 'GIT_CONFIG_KEY_0=core.autocrlf', '-e', 'GIT_CONFIG_VALUE_0=input',
    $Image
)
$runArgs += $KiriArgs
$runArgs += @('-S', '-i', 'localhost', '-p', "$Port", $ProFile)

Write-Step "Diffing $RelDir/$ProFile (output in $RelDir/.kiri)"
if ($StartServer) { Write-Step "The viewer will be at $Url  (Ctrl+C here stops it)" }

$browserJob = $null
if ($StartServer -and $OpenBrowser) {
    # KiRi only starts its web server once every commit is rendered, so wait for it, then open it.
    $browserJob = Start-Job -ArgumentList $Url -ScriptBlock {
        param($u)
        for ($n = 0; $n -lt 3600; $n++) {
            try {
                $r = Invoke-WebRequest -UseBasicParsing -Uri $u -TimeoutSec 2
                if ($r.StatusCode -eq 200) { Start-Process $u; return }
            }
            catch { }
            Start-Sleep -Seconds 1
        }
    }
}

try {
    & $Engine @runArgs
    $code = $LASTEXITCODE
}
finally {
    if ($browserJob) { Stop-Job $browserJob -ErrorAction SilentlyContinue; Remove-Job $browserJob -Force -ErrorAction SilentlyContinue }
}
exit $code
