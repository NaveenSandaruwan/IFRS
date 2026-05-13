# PostgreSQL Docker Setup Script

$ErrorActionPreference = 'Stop'

$containerName = "postgres-db"
$imageName = "postgres:16"

Write-Host "Pulling PostgreSQL image..."
docker pull $imageName | Out-Null

Write-Host "Removing old container if exists..."
docker rm -f $containerName 2>$null | Out-Null

Write-Host "Starting PostgreSQL container..."

docker run -d `
  --name $containerName `
  -e POSTGRES_USER=appuser `
  -e POSTGRES_PASSWORD=apppassword `
  -e POSTGRES_DB=appdb `
  -p 5432:5432 `
  $imageName | Out-Null

Write-Host ""
Write-Host "Waiting for PostgreSQL to accept connections..."

# Wait for pg_isready inside container
$maxRetries = 30
$ready = $false
for ($i = 0; $i -lt $maxRetries; $i++) {
  try {
    $out = docker exec $containerName pg_isready -U appuser -d appdb 2>&1
    if ($out -match "accepting connections") {
      $ready = $true
      break
    }
  } catch {
    # ignore transient errors while container starts
  }
  Start-Sleep -Seconds 2
}

if (-not $ready) {
  Write-Error "Postgres did not become ready within timeout. Check container logs: docker logs $containerName"
  exit 1
}

Write-Host "PostgreSQL is running!"
Write-Host ""

# Apply schema if schema.sql exists next to this script
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$schemaPath = Join-Path $scriptDir 'schema.sql'
if (Test-Path $schemaPath) {
  $resolvedSchemaPath = (Get-Item $schemaPath).FullName
  Write-Host "Found schema at $resolvedSchemaPath - importing..."
  $schemaContent = Get-Content -Raw -Path $resolvedSchemaPath
  $rc = $schemaContent | docker exec -i $containerName psql -v ON_ERROR_STOP=1 -U appuser -d appdb 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to import schema:\n$rc"
    exit 1
  }
  Write-Host "Schema imported successfully."
} else {
  Write-Warning "No schema.sql found at $schemaPath - skipping import."
}

Write-Host "Connection Details:"
Write-Host "Host     : localhost"
Write-Host "Port     : 5432"
Write-Host "Database : appdb"
Write-Host "Username : appuser"
Write-Host "Password : apppassword"