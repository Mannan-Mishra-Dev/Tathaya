# ==============================================================================
# Tathya — Database Restore Script (PowerShell / Windows)
# Usage: powershell -File ./scripts/restore-db.ps1 -BackupFile "./backups/db/tathya_backup_XXXX.sql"
# ==============================================================================

param (
    [Parameter(Mandatory=$true)]
    [string]$BackupFile
)

$ErrorActionPreference = "Stop"

if (!(Test-Path $BackupFile)) {
    Write-Error "Backup file not found: $BackupFile"
    exit 1
}

Write-Host "=================================================================" -ForegroundColor Yellow
Write-Host "WARNING: Restoring will overwrite existing data in the target database." -ForegroundColor Yellow
Write-Host "Backup File: $BackupFile" -ForegroundColor Yellow
Write-Host "=================================================================" -ForegroundColor Yellow

$Confirm = Read-Host "Type 'RESTORE' to proceed"
if ($Confirm -ne "RESTORE") {
    Write-Host "Restoration cancelled by operator." -ForegroundColor Red
    exit 0
}

Write-Host "[Tathya Restore] Restoring database..." -ForegroundColor Cyan

if ($env:DATABASE_URL) {
    psql $env:DATABASE_URL -f $BackupFile
} else {
    $dockerContainer = docker ps --format "{{.Names}}" | Select-String "postgres" | Select-Object -First 1
    if ($dockerContainer) {
        Get-Content $BackupFile | docker exec -i $dockerContainer.ToString().Trim() psql -U tathya -d tathya
    } else {
        Write-Error "[Tathya Restore Error] Target database not reachable."
        exit 1
    }
}

Write-Host "[Tathya Restore Success] Database restored successfully." -ForegroundColor Green
