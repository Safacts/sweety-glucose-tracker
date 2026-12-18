param([switch]$Demo)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\docker-common.ps1"
Assert-Docker
if (!(Get-SweetyContainer app)) { Assert-FreePort 3000 }
if (!(Get-SweetyContainer db)) { Assert-FreePort 5432 }
Write-Host 'Starting Sweety application and persistent PostgreSQL...'
Invoke-SweetyCompose up --build -d --wait
Ensure-SweetyTestDatabase
if ($Demo) { Invoke-SweetyCompose exec -T app npm run db:seed }
Invoke-SweetyCompose ps
Write-Host 'Sweety: http://127.0.0.1:3000'

