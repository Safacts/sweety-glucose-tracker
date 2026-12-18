$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\docker-common.ps1"
Assert-Docker
if (Get-SweetyContainer app) { throw 'Full Docker app is running; use stop-docker.ps1 instead.' }
Write-Host 'Stop native Vite/Express with Ctrl+C first. Stopping only Sweety PostgreSQL; volume retained.'
Invoke-SweetyCompose stop db
