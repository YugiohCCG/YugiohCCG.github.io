param(
    [Parameter(Mandatory)][ValidateSet('mdpro4','omega')][string]$Client,
    [Parameter(Mandatory)][string]$GameFolder,
    [switch]$Bots,
    [string]$ErrorLog
)
$ErrorActionPreference = 'Stop'
trap {
    if ($ErrorLog) { [IO.File]::WriteAllText($ErrorLog, $_.Exception.Message) }
    Write-Error -ErrorRecord $_ -ErrorAction Continue
    exit 1
}
$repo = 'YugiohCCG/YugiohCCG.github.io'
$headers = @{ 'User-Agent' = 'CCG-Windows-Updater' }
$root = (Get-Item -LiteralPath $GameFolder).FullName
$guard = if ($Client -eq 'mdpro4') { 'MDPro4_Data' } else { 'YGO Omega_Data\Files' }
if (!(Test-Path -LiteralPath (Join-Path $root $guard) -PathType Container) -or
    ($Client -eq 'mdpro4' -and !(Test-Path -LiteralPath (Join-Path $root 'MDPro4.exe') -PathType Leaf))) {
    throw 'Select the folder containing the game installation.'
}
$gameProcess = if ($Client -eq 'mdpro4') { 'MDPro4' } else { 'YGO Omega' }
if (Get-Process -Name $gameProcess -ErrorAction SilentlyContinue) {
    throw 'Close the game and run the updater again.'
}
if ($Bots -and $Client -ne 'mdpro4') { throw 'The bots are only for MDPro4.' }
$allowed = if ($Client -eq 'mdpro4') {
    '^(Expansions/(CCG_MDPro4\.cdb|strings\.conf|CCG_Banlist\.lflist\.conf|script/[\w-]+\.lua|pics/\d+\.jpg)|Picture/Art/\d+\.jpg)$'
} else {
    '^YGO Omega_Data/Files/(Databases/CCG_v1\.db|Scripts/[\w-]+\.lua|Banlists/CCG_Banlist\.lflist\.conf|(Arts|Pics)/\d+\.jpg|Holograms/\d+\.png)$'
}

# The bots have their own feed, because updaters before 1.1.0 reject a whole
# mdpro4 manifest that names any other file.
$botFiles = '^AquamarineBot/(LICENSE|READ ME\.txt|AquamarineHelper\.exe|(Start|Turn) [\w ]+\.bat|' +
    '(Master/)?(WindBot\.exe(\.config)?|Decks/[\w-]+\.ydk|Dialogs/[\w.-]+\.json|x(64|86)/sqlite3\.dll)|' +
    'Master/(LICENSE|Brain/(brain\.exe|\w+\.(pol|pol\.v|bin|bin\.names)|(paths|folders)\.txt)))$'
# The bot rewrites cards.bin from the player's own card data, and players may edit folders.txt.
$keepExisting = '^AquamarineBot/Master/Brain/(cards\.bin|folders\.txt)$'

function Get-SafePath([string]$RelativePath) {
    $path = $root
    foreach ($part in ($RelativePath -split '/')) {
        $path = Join-Path $path $part
        if (([IO.File]::Exists($path) -or [IO.Directory]::Exists($path)) -and
            ([IO.File]::GetAttributes($path) -band [IO.FileAttributes]::ReparsePoint)) {
            throw "Cannot update through a linked path: $path"
        }
    }
    return $path
}

function Get-ContentHash([string]$Path) {
    $file = [IO.File]::OpenRead($Path)
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($sha.ComputeHash($file)).Replace('-', '') }
    finally { $sha.Dispose(); $file.Dispose() }
}

Write-Host 'Checking the CCG release...'
$release = Invoke-RestMethod -UseBasicParsing -Headers $headers -TimeoutSec 30 `
    -Uri "https://api.github.com/repos/$repo/releases/tags/ccg-update-feed"
$backupName = 'CCG-Backups/' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N')

function Update-Files([string]$Feed, [string]$Allowed, [string]$Label) {
    $manifestAsset = @($release.assets | Where-Object name -Match "^$Feed-v[0-9]+\.json$" |
        Sort-Object { [long]($_.name -replace '^.+-v([0-9]+)\.json$','$1') } -Descending)[0]
    if (!$manifestAsset) { throw "No update is available for $Label." }
    $packName = $manifestAsset.name -replace '\.json$', '.pack'
    $pack = @($release.assets | Where-Object name -eq $packName | Select-Object -First 1)[0]
    if (!$pack) { throw 'The update download is missing.' }
    $base = "https://github.com/$repo/releases/download/ccg-update-feed"
    $manifest = Invoke-RestMethod -UseBasicParsing -Headers $headers -TimeoutSec 30 -Uri "$base/$($manifestAsset.name)"
    if ($manifest.schema -ne 1 -or $manifest.size -ne $pack.size -or !$manifest.files.Count) {
        throw 'The update manifest is invalid.'
    }

    $seen = @{}
    $pending = New-Object 'System.Collections.Generic.List[object]'
    [long]$offset = 0
    foreach ($entry in $manifest.files) {
        if ($entry.path -cnotmatch $Allowed -or $seen.ContainsKey($entry.path) -or
            $entry.sha256 -cnotmatch '^[a-f0-9]{64}$' -or $entry.size -lt 1 -or
            $entry.size -gt 20MB -or $entry.offset -ne $offset -or
            ($offset + $entry.size) -gt $manifest.size) { throw 'The update manifest contains an invalid file.' }
        $seen[$entry.path] = $true
        $offset += $entry.size
        $destination = Get-SafePath $entry.path
        if ((Test-Path -LiteralPath $destination -PathType Leaf) -and
            ($entry.path -cmatch $keepExisting -or (Get-ContentHash $destination) -eq $entry.sha256)) { continue }
        $pending.Add($entry)
    }
    if ($offset -ne $manifest.size) { throw 'The update manifest is incomplete.' }
    if (!$pending.Count) { Write-Host "You already have the current $Label."; return }

    $temp = Join-Path ([IO.Path]::GetTempPath()) ('CCG-Update-' + [guid]::NewGuid().ToString('N'))
    [IO.Directory]::CreateDirectory($temp) | Out-Null
    $http = New-Object System.Net.Http.HttpClient
    $http.Timeout = [TimeSpan]::FromMinutes(3)
    $http.DefaultRequestHeaders.UserAgent.ParseAdd('CCG-Windows-Updater')
    $block = Join-Path $temp 'download'
    try {
        Write-Host "Downloading $($pending.Count) new or changed $Label..."
        for ($index = 0; $index -lt $pending.Count; $index = $end) {
            [long]$start = $pending[$index].offset
            [long]$stop = $start + $pending[$index].size
            $end = $index + 1
            while ($end -lt $pending.Count -and $pending[$end].offset -eq $stop -and
                   ($stop + $pending[$end].size - $start) -le 8MB) {
                $stop += $pending[$end].size
                $end++
            }
            $request = New-Object System.Net.Http.HttpRequestMessage('GET', "$base/${packName}?slice=$start-$stop")
            $request.Headers.Range = New-Object System.Net.Http.Headers.RangeHeaderValue($start, ($stop - 1))
            try {
                $response = $http.SendAsync($request, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
                try {
                    $range = $response.Content.Headers.ContentRange
                    if ([int]$response.StatusCode -ne 206 -or !$range -or $range.From -ne $start -or
                        $range.To -ne ($stop - 1) -or $range.Length -ne $manifest.size) {
                        throw 'The server returned an unexpected download range. Try again later.'
                    }
                    $source = $response.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
                    $reader = New-Object IO.BinaryReader($source)
                    try {
                        for ($position = $index; $position -lt $end; $position++) {
                            $entry = $pending[$position]
                            $bytes = $reader.ReadBytes([int]$entry.size)
                            if ($bytes.Length -ne $entry.size) { throw "Incomplete download: $($entry.path)" }
                            $staged = Join-Path $temp ([string]$position)
                            [IO.File]::WriteAllBytes($staged, $bytes)
                            if ((Get-ContentHash $staged) -ne $entry.sha256) {
                                throw "Checksum mismatch: $($entry.path)"
                            }
                        }
                    } finally { $reader.Dispose() }
                } finally { $response.Dispose() }
            } finally { $request.Dispose() }
            Write-Progress -Activity 'Downloading CCG files' -PercentComplete (100.0 * $end / $pending.Count)
        }
        Write-Progress -Activity 'Downloading CCG files' -Completed
        for ($index = 0; $index -lt $pending.Count; $index++) {
            $entry = $pending[$index]
            $destination = Get-SafePath $entry.path
            $folder = Split-Path -LiteralPath $destination
            [IO.Directory]::CreateDirectory($folder) | Out-Null
            $replacement = Join-Path $folder ([guid]::NewGuid().ToString('N') + '.ccg-temp')
            try {
                [IO.File]::Copy((Join-Path $temp ([string]$index)), $replacement, $false)
                if ([IO.File]::Exists($destination)) {
                    if ((Get-ContentHash $destination) -eq $entry.sha256) { continue }
                    $backup = Get-SafePath "$backupName/$($entry.path)"
                    [IO.Directory]::CreateDirectory((Split-Path -LiteralPath $backup)) | Out-Null
                    [IO.File]::Replace($replacement, $destination, $backup)
                } else {
                    [IO.File]::Move($replacement, $destination)
                }
            } finally { [IO.File]::Delete($replacement) }
        }
    } finally {
        $http.Dispose()
        [IO.Directory]::Delete($temp, $true)
    }
}

Add-Type -AssemblyName System.Net.Http
Update-Files $Client $allowed 'CCG files'
if ($Bots) {
    $helper = Join-Path $root 'AquamarineBot\AquamarineHelper.exe'
    # The bots' helper closes a few seconds after the game does.
    Get-Process -Name 'AquamarineHelper' -ErrorAction SilentlyContinue |
        Where-Object Path -eq $helper | Stop-Process -Force
    Update-Files 'mdpro4-bots' $botFiles 'bot files'
    Write-Host 'Adding the bots to the Solo list...'
    $setup = Start-Process -FilePath $helper -ArgumentList 'setup', 'quiet' -Wait -PassThru
    if ($setup.ExitCode -ne 0) {
        throw 'The files are up to date, but the bots could not be added to the Solo list. AquamarineBot\Logs\helper.txt has the reason.'
    }
}
Write-Host 'CCG update complete.'
