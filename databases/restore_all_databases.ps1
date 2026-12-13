<#
.SYNOPSIS
    Restores all 5 Fintal Cloud SaaS MySQL 8.0 databases in order.
.EXAMPLE
    .\restore_all_databases.ps1 -MySqlUser root -MySqlPassword root
#>
param(
    [string]$MySqlHost = "localhost",
    [int]$MySqlPort = 3306,
    [string]$MySqlUser = "root",
    [string]$MySqlPassword = "root",
    [string]$MySqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $MySqlExe)) {
    $cmd = Get-Command mysql -ErrorAction SilentlyContinue
    if ($cmd) { $MySqlExe = $cmd.Source } else { throw "mysql.exe not found. Pass -MySqlExe path." }
}

$files = @(
    "01_rakya_platform.sql",
    "02_fintal_billing.sql",
    "03_rakya_abdm.sql",
    "04_nha_abdm_proxy.sql",
    "05_patients_info_schema_and_demo.sql"
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

foreach ($f in $files) {
    $path = Join-Path $scriptDir $f
    if (-not (Test-Path $path)) { throw "Missing SQL dump: $path" }
    Write-Host "Importing $f ..." -ForegroundColor Cyan
    $sqlBytes = [System.IO.File]::ReadAllText($path, [System.Text.UTF8Encoding]::new($false))
    $sqlBytes | & $MySqlExe -h $MySqlHost -P $MySqlPort -u $MySqlUser "-p$MySqlPassword" --default-character-set=utf8mb4
    if ($LASTEXITCODE -ne 0) { throw "Failed importing $f (exit code $LASTEXITCODE)" }
}

Write-Host "`nAll 5 Fintal Cloud SaaS databases restored successfully!" -ForegroundColor Green
