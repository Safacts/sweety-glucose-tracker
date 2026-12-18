param([switch]$Seed)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\docker-common.ps1"
Assert-Docker
if (Get-SweetyContainer app) { throw 'Stop the full Docker app before starting hybrid mode.' }
if (!(Get-SweetyContainer db)) { Assert-FreePort 5432 }
Assert-FreePort 3000
Assert-FreePort 5173
$keys = @('DATABASE_URL','TEST_DATABASE_URL','PORT','HOST','NODE_ENV','COOKIE_SECURE','SESSION_SECRET')
$previous = @{}
foreach ($key in $keys) { $previous[$key] = [Environment]::GetEnvironmentVariable($key,'Process') }
try {
    Write-Host 'Starting shared Docker PostgreSQL (native database is untouched)...'
    Invoke-SweetyCompose up -d --wait db
    Ensure-SweetyTestDatabase
    $env:DATABASE_URL = 'postgresql://sweety:sweety_local@127.0.0.1:5432/sweety'
    $env:TEST_DATABASE_URL = 'postgresql://sweety:sweety_local@127.0.0.1:5432/sweety_test'
    $env:PORT = '3000'
    $env:HOST = '127.0.0.1'
    $env:NODE_ENV = 'development'
    $env:COOKIE_SECURE = 'false'
    if (!(Test-Path (Join-Path $Root '.env')) -and !$env:SESSION_SECRET) { $env:SESSION_SECRET = & node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))" }
    Set-Location $Root
    & npm.cmd run db:migrate
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed.' }
    if ($Seed) { & npm.cmd run db:seed; if ($LASTEXITCODE -ne 0) { throw 'Seed failed.' } }
    Write-Host 'Starting Vite and Express. Open http://localhost:5173; Ctrl+C stops development servers.'
    & npm.cmd run dev
    if ($LASTEXITCODE -ne 0) { throw 'Development server stopped with an error.' }
} finally {
    foreach ($key in $keys) { [Environment]::SetEnvironmentVariable($key,$previous[$key],'Process') }
    Write-Host 'Environment restored. Run stop-hybrid.ps1 to stop the shared database.'
}

