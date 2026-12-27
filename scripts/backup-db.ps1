# ==============================================================================
# Tathya — Automated Database Backup Script (PowerShell / Windows)
# Usage: powershell -File ./scripts/backup-db.ps1 -BackupDir "./backups/db"
# ==============================================================================

param (
    [string]$BackupDir = "./backups/db"
)

$ErrorActionPreference = "Stop"

if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
}

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$FileName = "tathya_backup_$Timestamp.sql"
$TargetFile = Join-Path $BackupDir $FileName

Write-Host "[Tathya Backup] Starting PostgreSQL database backup..." -ForegroundColor Cyan

if ($env:DATABASE_URL) {
    pg_dump $env:DATABASE_URL -f $TargetFile
} else {
    $dockerContainer = docker ps --format "{{.Names}}" | Select-String "postgres" | Select-Object -First 1
    if ($dockerContainer) {
        docker exec -t $dockerContainer.ToString().Trim() pg_dump -U tathya -d tathya > $TargetFile
    } else {
        Write-Error "[Tathya Backup Error] Neither DATABASE_URL is set nor is a PostgreSQL docker container running."
        exit 1
    }
}

$FileInfo = Get-Item $TargetFile
Write-Host "[Tathya Backup Success] Database dump saved to: $TargetFile ($($FileInfo.Length / 1KB) KB)" -ForegroundColor Green

# Retention Policy: keep backups from the last 14 days
$Cutoff = (Get-Date).AddDays(-14)
Get-ChildItem -Path $BackupDir -Filter "tathya_backup_*.sql" | Where-Object { $_.LastWriteTime -lt $Cutoff } | Remove-Item -Force
Write-Host "[Tathya Backup] Retention policy applied." -ForegroundColor Cyan
