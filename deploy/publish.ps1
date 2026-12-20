param(
    [Parameter(Mandatory = $true)]
    [string]$VpsIp,

    [string]$User = "root",

    [string]$Domain = ""
)

$ErrorActionPreference = "Stop"

$RootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$ArchivePath = Join-Path $RootDir "travelmate.tar.gz"

Write-Host "Packing TravelMate from $RootDir..." -ForegroundColor Cyan
Push-Location $RootDir
try {
    if (Test-Path $ArchivePath) {
        Remove-Item $ArchivePath -Force
    }

    tar -czf travelmate.tar.gz `
        --exclude=travelmate.tar.gz `
        --exclude=.env `
        --exclude=.vs `
        --exclude=.git `
        --exclude=frontend/.git `
        --exclude=TravelMate/.git `
        --exclude=frontend/node_modules `
        --exclude=frontend/.next `
        --exclude=TravelMate/bin `
        --exclude=TravelMate/obj `
        --exclude=TravelMate/TravelMate.BLL/bin `
        --exclude=TravelMate/TravelMate.BLL/obj `
        --exclude=TravelMate/TravelMate.DAL/bin `
        --exclude=TravelMate/TravelMate.DAL/obj `
        .

    if ($LASTEXITCODE -ne 0) {
        throw "tar failed with exit code $LASTEXITCODE"
    }

    Write-Host "Uploading travelmate.tar.gz to ${User}@${VpsIp}:/root/..." -ForegroundColor Cyan
    scp $ArchivePath "${User}@${VpsIp}:/root/travelmate.tar.gz"
    if ($LASTEXITCODE -ne 0) {
        throw "scp failed with exit code $LASTEXITCODE"
    }
}
finally {
    if (Test-Path $ArchivePath) {
        Remove-Item $ArchivePath -Force
    }
    Pop-Location
}

$SetupArg = if ([string]::IsNullOrWhiteSpace($Domain)) { "" } else { " $Domain" }

Write-Host ""
Write-Host "Upload complete! Next, connect to your VPS and run:" -ForegroundColor Green
Write-Host "  ssh ${User}@${VpsIp}" -ForegroundColor Yellow
Write-Host "  mkdir -p /opt/travelmate && tar -xzf /root/travelmate.tar.gz -C /opt/travelmate && bash /opt/travelmate/deploy/setup-vps.sh$SetupArg" -ForegroundColor Yellow
