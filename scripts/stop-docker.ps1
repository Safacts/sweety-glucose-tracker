$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\docker-common.ps1"
Assert-Docker
Write-Host 'Stopping Sweety containers; named volume retained.'
Invoke-SweetyCompose down
