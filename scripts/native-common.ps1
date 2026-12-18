$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
$Data = Join-Path $env:SystemDrive 'sweety-data'
$Runtime = Join-Path $env:SystemDrive 'sweety-runtime'
$PgPort = 55439
function Find-Pg {
    $dirs = @()
    $cmd = Get-Command pg_ctl.exe -ErrorAction SilentlyContinue
    if ($cmd) { $dirs += Split-Path $cmd.Source }
    $dirs += Get-ChildItem "$env:ProgramFiles\PostgreSQL" -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending | ForEach-Object { Join-Path $_.FullName 'bin' }
    foreach ($d in $dirs) {
        if ((Test-Path "$d\pg_ctl.exe") -and (Test-Path "$d\initdb.exe") -and (Test-Path "$d\psql.exe")) { return $d }
    }
    throw 'Install PostgreSQL 17 or add its bin directory to PATH.'
}
function Invoke-Checked([string]$exe, [string[]]$arguments) {
    & $exe @arguments
    if ($LASTEXITCODE -ne 0) { throw "Command failed: $exe ($LASTEXITCODE)" }
}
function Start-Pg($bin) {
    & "$bin\pg_ctl.exe" -D $Data status *> $null
    if ($LASTEXITCODE -eq 0) { return }
    if (Get-NetTCPConnection -LocalPort $PgPort -State Listen -ErrorAction SilentlyContinue) { throw "Port $PgPort is in use." }
    New-Item -ItemType Directory -Force $Runtime | Out-Null
    Invoke-Checked "$bin\pg_ctl.exe" @('-D',$Data,'-l',"$Runtime\postgres.log",'-o',"-h 127.0.0.1 -p $PgPort",'-w','start')
}
function Read-Env {
    $values = @{}
    Get-Content (Join-Path $Root '.env') | ForEach-Object {
        if ($_ -match '^([A-Z_]+)=(.*)$') { $values[$matches[1]] = $matches[2] }
    }
    return $values
}
function Use-Env {
    $values = Read-Env
    foreach ($key in $values.Keys) { [Environment]::SetEnvironmentVariable($key, $values[$key], 'Process') }
}
