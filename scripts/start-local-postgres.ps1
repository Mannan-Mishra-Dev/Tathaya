$ErrorActionPreference = 'Stop'
$base = Join-Path $env:LOCALAPPDATA 'TathyaPostgres16'
$bin = Join-Path $base 'distribution\pgsql\bin'
$data = Join-Path $base 'data'
if (!(Test-Path -LiteralPath "$bin\postgres.exe") -or !(Test-Path -LiteralPath "$data\PG_VERSION")) {
    throw 'The user-local Tathya PostgreSQL installation is missing.'
}
if ((Get-Content -LiteralPath "$data\PG_VERSION" -Raw).Trim() -ne '16') {
    throw 'Expected a PostgreSQL 16 data directory.'
}
& "$bin\pg_ctl.exe" -D $data status *> $null
if ($LASTEXITCODE -eq 0) {
    Write-Output 'Tathya PostgreSQL is already running.'
    exit 0
}
& "$bin\pg_isready.exe" -h localhost -p 5432 *> $null
if ($LASTEXITCODE -eq 0) {
    throw 'Port 5432 is already serving another PostgreSQL instance.'
}
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$process = Start-Process -FilePath "$bin\postgres.exe" -ArgumentList @('-D', ('"' + $data + '"'), '-h', 'localhost', '-p', '5432') -WindowStyle Hidden -RedirectStandardOutput "$base\startup-$stamp.stdout.log" -RedirectStandardError "$base\startup-$stamp.stderr.log" -PassThru
for ($attempt = 0; $attempt -lt 30; $attempt++) {
    Start-Sleep -Milliseconds 500
    & "$bin\pg_isready.exe" -h localhost -p 5432 *> $null
    if ($LASTEXITCODE -eq 0) {
        Write-Output 'Tathya PostgreSQL is ready on localhost:5432.'
        exit 0
    }
    if ($process.HasExited) { throw 'PostgreSQL exited. See the startup logs in the local installation folder.' }
}
throw 'PostgreSQL did not become ready. See the local startup logs.'
