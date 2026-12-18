$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\native-common.ps1"
$bin = Find-Pg
Invoke-Checked "$bin\pg_ctl.exe" @('-D',$Data,'-m','fast','-w','stop')
