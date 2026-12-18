$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\native-common.ps1"
Set-Location $Root
$bin = Find-Pg
if (!(Get-Command node.exe -ErrorAction SilentlyContinue) -or !(Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'Install Node.js 22.12+ and npm.' }
Invoke-Checked npm.cmd @('ci')
$envFile = Join-Path $Root '.env'
if (!(Test-Path $envFile)) {
    $password = [guid]::NewGuid().ToString('N')
    $secret = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
    @(
        "DATABASE_URL=postgresql://sweety:$password@127.0.0.1:$PgPort/sweety"
        "TEST_DATABASE_URL=postgresql://sweety:$password@127.0.0.1:$PgPort/sweety_test"
        "SESSION_SECRET=$secret"
        'PORT=3000'
        'APP_TIME_ZONE=Asia/Kolkata'
        'NODE_ENV=development'
        'COOKIE_SECURE=false'
    ) | Set-Content -Encoding ascii $envFile
}
$values = Read-Env
$uri = [uri]$values.DATABASE_URL
$password = $uri.UserInfo.Split(':')[1]
if ($password -notmatch '^[a-f0-9]{32}$') { throw 'Expected a generated hexadecimal native password in .env.' }
if (!(Test-Path "$Data\PG_VERSION")) {
    if (Test-Path $Data) { throw 'Data directory exists without PG_VERSION; inspect it manually.' }
    New-Item -ItemType Directory -Force $Runtime | Out-Null
    $pwfile = Join-Path $Runtime ([guid]::NewGuid().ToString() + '.tmp')
    try {
        Set-Content -Encoding ascii $pwfile $password
        Invoke-Checked "$bin\initdb.exe" @('-D',$Data,'-U','sweety','--auth-host=scram-sha-256','--auth-local=scram-sha-256',"--pwfile=$pwfile")
    } finally { if (Test-Path $pwfile) { Remove-Item -LiteralPath $pwfile } }
}
if ((Get-Content "$Data\PG_VERSION").Trim() -ne '17') { throw 'Expected PostgreSQL 17 data directory.' }
Start-Pg $bin
$env:PGPASSWORD = $password
try {
    & "$bin\psql.exe" -h 127.0.0.1 -p $PgPort -U sweety -d postgres -Atc 'SELECT 1' *> $null
    if ($LASTEXITCODE -ne 0) { throw 'Database authentication failed; preserve .env and inspect the existing cluster.' }
    "ALTER ROLE sweety PASSWORD '$password';" | & "$bin\psql.exe" -h 127.0.0.1 -p $PgPort -U sweety -d postgres -v ON_ERROR_STOP=1 *> $null
    if ($LASTEXITCODE -ne 0) { throw 'Could not configure local role.' }
    New-Item -ItemType Directory -Force $Runtime | Out-Null
    $hba = "$Data\pg_hba.conf"
    if (!(Test-Path "$Runtime\pg_hba.original")) { Copy-Item $hba "$Runtime\pg_hba.original" }
    @('host all all 127.0.0.1/32 scram-sha-256','host all all ::1/128 scram-sha-256') | Set-Content -Encoding ascii $hba
    Invoke-Checked "$bin\pg_ctl.exe" @('-D',$Data,'reload')
    foreach ($db in @('sweety','sweety_test')) {
        $exists = & "$bin\psql.exe" -h 127.0.0.1 -p $PgPort -U sweety -d postgres -Atc "SELECT 1 FROM pg_database WHERE datname='$db'"
        if ($LASTEXITCODE -ne 0) { throw 'Database lookup failed.' }
        if ($exists -ne '1') { Invoke-Checked "$bin\createdb.exe" @('-h','127.0.0.1','-p',"$PgPort",'-U','sweety',$db) }
    }
    Use-Env
    Invoke-Checked npm.cmd @('run','db:migrate')
    Invoke-Checked npm.cmd @('run','db:seed')
    Invoke-Checked npm.cmd @('run','build')
} finally { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
Write-Host 'Native setup complete. Run .\scripts\start-native.ps1'

