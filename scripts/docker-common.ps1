$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
function Invoke-SweetyCompose {
    & docker compose -p sweety --project-directory $Root -f "$Root\compose.yaml" @args
    if ($LASTEXITCODE -ne 0) { throw 'Sweety Compose command failed.' }
}
function Assert-Docker {
    & docker info --format '{{.ServerVersion}}' *> $null
    if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop and wait for the Linux engine.' }
}
function Get-SweetyContainer([string]$service) {
    $id = & docker compose -p sweety --project-directory $Root -f "$Root\compose.yaml" ps -q --status running $service
    if ($LASTEXITCODE -ne 0) { throw 'Cannot inspect Sweety containers.' }
    return $id
}
function Assert-FreePort([int]$port) {
    if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
        throw "Port $port is occupied. Stop the conflicting service first; no process was killed."
    }
}
function Ensure-SweetyTestDatabase {
    $exists = & docker compose -p sweety --project-directory $Root -f "$Root\compose.yaml" exec -T db psql -U sweety -d postgres -Atc "SELECT 1 FROM pg_database WHERE datname='sweety_test'"
    if ($LASTEXITCODE -ne 0) { throw 'Cannot inspect Docker PostgreSQL.' }
    if (($exists -join '').Trim() -ne '1') { Invoke-SweetyCompose exec -T db createdb -U sweety sweety_test }
}
