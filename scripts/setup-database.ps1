param(
    [switch]$Force
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $repoRoot ".env"
$sqlFile = Join-Path $repoRoot "database\setup.sql"

if (-not (Test-Path $envFile)) {
    throw ".env was not found at $envFile"
}

$envValues = @{}
Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
        $key, $value = $line -split "=", 2
        $envValues[$key.Trim()] = $value.Trim()
    }
}

$hostName = if ($envValues["DB_HOST"]) { $envValues["DB_HOST"] } else { "localhost" }
$port = if ($envValues["DB_PORT"]) { $envValues["DB_PORT"] } else { "3306" }
$userName = if ($envValues["DB_USER"]) { $envValues["DB_USER"] } else { "root" }
$password = $envValues["DB_PASSWORD"]

$mysql = Get-ChildItem "C:\Program Files\MySQL" -Filter mysql.exe -Recurse -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty FullName

if (-not $mysql) {
    throw "MySQL client was not found. Install MySQL Server or MySQL Workbench."
}

$databaseName = if ($envValues["DB_NAME"]) { $envValues["DB_NAME"] } else { "husdjursportalen_v2" }
if ($databaseName -ne "husdjursportalen_v2") {
    throw "The setup SQL currently recreates 'husdjursportalen_v2'. Set DB_NAME=husdjursportalen_v2."
}

if (-not $Force) {
    $answer = Read-Host "This will DROP and recreate '$databaseName'. Continue? (y/N)"
    if ($answer -notin @("y", "Y", "yes", "YES")) {
        Write-Host "Cancelled."
        exit 0
    }
}

if (-not $password) {
    $securePassword = Read-Host "MySQL password for '$userName'" -AsSecureString
    $passwordPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPtr)
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPtr)
}

$previousPassword = $env:MYSQL_PWD
$env:MYSQL_PWD = $password

try {
    $mysqlSqlFile = $sqlFile -replace '\\', '/'
    & $mysql --host=$hostName --port=$port --user=$userName --execute="SOURCE $mysqlSqlFile"
    if ($LASTEXITCODE -ne 0) {
        throw "MySQL setup failed with exit code $LASTEXITCODE."
    }
    Write-Host "Database '$databaseName' was recreated successfully."
}
finally {
    $env:MYSQL_PWD = $previousPassword
}
