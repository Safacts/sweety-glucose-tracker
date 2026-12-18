$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\native-common.ps1"
Set-Location $Root
if (!(Test-Path .env) -or !(Test-Path "$Data\PG_VERSION")) { throw 'Run setup-native.ps1 first.' }
$bin = Find-Pg
Start-Pg $bin
Use-Env
Invoke-Checked npm.cmd @('start')
