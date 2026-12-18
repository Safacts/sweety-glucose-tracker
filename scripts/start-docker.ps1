param([switch]$Demo)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if (Get-NetTCPConnection -LocalPort 3000,5432 -State Listen -ErrorAction SilentlyContinue) { throw 'Ports 3000 or 5432 are in use.' }
docker compose up --build -d --wait
if ($LASTEXITCODE -ne 0) { throw 'Docker Compose failed.' }
if ($Demo) { docker compose exec -T app npm run db:seed; if ($LASTEXITCODE -ne 0) { throw 'Seed failed.' } }

