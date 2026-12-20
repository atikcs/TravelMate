param(
    [string]$BaseUrl = "http://127.0.0.1:5199",
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
if (Test-Path variable:PSNativeCommandUseErrorActionPreference) {
    $PSNativeCommandUseErrorActionPreference = $false
}

$root = $PSScriptRoot
Set-Location -LiteralPath $root
$prevEnv = $env:ASPNETCORE_ENVIRONMENT
$prevUrls = $env:ASPNETCORE_URLS
$env:ASPNETCORE_ENVIRONMENT = "Development"
$base = $BaseUrl.TrimEnd("/")
$uri = [Uri]$base
$port = $uri.Port
if ($port -le 0) {
    if ($uri.Scheme -eq "https") { $port = 443 } else { $port = 80 }
}

$script:exitCode = 1
$script:apiProc = $null
$script:port = $port
$script:preExistingPids = @()
$script:tempRoot = $null
$script:apiOut = $null
$script:apiErr = $null
$script:requestsTotal = 0
$script:requestsFailed = 0
$script:assertionsTotal = 0
$script:assertionsFailed = 0
$script:durationMs = [long]0
$script:failures = @()
$script:summaryWritten = $false

function Get-PortListenerPids([int]$Port) {
    try {
        return @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess -Unique)
    } catch {
        $found = @()
        try {
            $lines = @(netstat -ano -p TCP 2>$null)
            foreach ($line in $lines) {
                if ($line -match "^\s*TCP\s+\S+:$Port\s+\S+\s+LISTENING\s+(\d+)\s*$") {
                    $found += [int]$Matches[1]
                }
            }
        } catch { }
        return @($found | Select-Object -Unique)
    }
}

function Get-LogTail([string]$Path, [int]$Lines) {
    if ($Path -and (Test-Path -LiteralPath $Path)) {
        try {
            return @(Get-Content -LiteralPath $Path -Tail $Lines -ErrorAction Stop)
        } catch {
            return @()
        }
    }
    return @()
}

function Invoke-JsonPost([string]$Uri, [hashtable]$Body) {
    $json = $Body | ConvertTo-Json -Compress
    try {
        $resp = Invoke-WebRequest -UseBasicParsing -Uri $Uri -Method Post -ContentType "application/json" -Body $json -TimeoutSec 30 -ErrorAction Stop
        return ($resp.Content | ConvertFrom-Json)
    } catch {
        $detail = $_.Exception.Message
        if ($_.ErrorDetails -and $_.ErrorDetails.Message) { $detail = $_.ErrorDetails.Message }
        throw "POST $Uri failed: $detail"
    }
}

function Stop-ApiProcess {
    if ($script:apiProc) {
        try {
            if (-not $script:apiProc.HasExited) {
                & taskkill.exe /F /T /PID $script:apiProc.Id | Out-Null
            }
        } catch { }
    }
    for ($i = 0; $i -lt 30; $i++) {
        $listenerPids = @(Get-PortListenerPids -Port $script:port)
        if ($listenerPids.Count -eq 0) { return }
        if ($i -ge 5) {
            foreach ($p in $listenerPids) {
                if (@($script:preExistingPids) -notcontains $p) {
                    try { Stop-Process -Id $p -Force -ErrorAction Stop } catch { }
                }
            }
        }
        Start-Sleep -Milliseconds 200
    }
}

function Write-Summary {
    if ($script:summaryWritten) { return }
    $script:summaryWritten = $true
    $failureItems = @()
    foreach ($f in @($script:failures)) {
        $failureItems += [ordered]@{ source = [string]$f.source; error = [string]$f.error }
    }
    $payload = [ordered]@{
        exitCode = [int]$script:exitCode
        requests = [ordered]@{ total = [int]$script:requestsTotal; failed = [int]$script:requestsFailed }
        assertions = [ordered]@{ total = [int]$script:assertionsTotal; failed = [int]$script:assertionsFailed }
        durationMs = [long]$script:durationMs
        failures = $failureItems
    }
    Write-Output ("TRAVELMATE_VERIFY_SUMMARY_JSON:" + ($payload | ConvertTo-Json -Compress -Depth 6))
}

try {
    if (-not (Get-Command npx -ErrorAction SilentlyContinue)) {
        throw "npx was not found on PATH. Install Node.js (which includes npm and npx) and reopen the terminal."
    }

    $runningTravelMate = @(Get-Process -Name TravelMate -ErrorAction SilentlyContinue)
    if ($runningTravelMate.Count -gt 0) {
        $runningIds = ($runningTravelMate | ForEach-Object { $_.Id }) -join ", "
        throw "TravelMate is already running (PID $runningIds). Stop it before running verify-tours.ps1 so the build can replace the DLLs."
    }

    $tempRoot = Join-Path ([IO.Path]::GetTempPath()) ("travelmate-verify-" + [guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Path $tempRoot -Force | Out-Null
    $script:tempRoot = $tempRoot
    $script:apiOut = Join-Path $tempRoot "api.out.log"
    $script:apiErr = Join-Path $tempRoot "api.err.log"
    $envFile = Join-Path $tempRoot "environment.json"
    $reportPath = Join-Path $tempRoot "newman-report.json"

    $secretOutput = & dotnet user-secrets list --project TravelMate.csproj
    if ($LASTEXITCODE -ne 0) {
        throw "dotnet user-secrets list failed (exit code $LASTEXITCODE)."
    }
    $secrets = @{}
    foreach ($line in @($secretOutput)) {
        if ($line -is [string] -and $line -match '^\s*([^=]+?)\s*=\s*(.*)$') {
            $secrets[$Matches[1].Trim()] = $Matches[2]
        }
    }

    $jwtKey = [string]$secrets["Jwt:Key"]
    if ([string]::IsNullOrWhiteSpace($jwtKey)) {
        $keyBytes = New-Object byte[] 32
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($keyBytes) } finally { $rng.Dispose() }
        $jwtKey = [Convert]::ToBase64String($keyBytes)
        $null = & dotnet user-secrets set "Jwt:Key" $jwtKey --project TravelMate.csproj
        if ($LASTEXITCODE -ne 0) {
            throw "dotnet user-secrets set Jwt:Key failed (exit code $LASTEXITCODE)."
        }
    }

    $demoPassword = [string]$secrets["Demo:Password"]
    if ([string]::IsNullOrWhiteSpace($demoPassword)) {
        $demoPassword = [guid]::NewGuid().ToString()
        $null = & dotnet user-secrets set "Demo:Password" $demoPassword --project TravelMate.csproj
        if ($LASTEXITCODE -ne 0) {
            throw "dotnet user-secrets set Demo:Password failed (exit code $LASTEXITCODE)."
        }
    }
    if ($demoPassword.Length -lt 12) {
        throw "Demo:Password user secret must be at least 12 characters long."
    }

    Write-Host "Restoring local tools..."
    & dotnet tool restore
    if ($LASTEXITCODE -ne 0) {
        throw "dotnet tool restore failed (exit code $LASTEXITCODE)."
    }

    Write-Host "Updating database..."
    & dotnet ef database update --project TravelMate.DAL --startup-project TravelMate.csproj
    if ($LASTEXITCODE -ne 0) {
        throw "dotnet ef database update failed (exit code $LASTEXITCODE)."
    }

    if (-not $SkipBuild) {
        Write-Host "Building solution..."
        & dotnet build TravelMate.slnx --nologo -v minimal
        if ($LASTEXITCODE -ne 0) {
            throw "dotnet build failed (exit code $LASTEXITCODE)."
        }
    }

    Write-Host "Seeding demo users..."
    & dotnet run --no-build --project TravelMate.csproj -- --SeedDemo=true
    if ($LASTEXITCODE -ne 0) {
        throw "Demo seed command failed (exit code $LASTEXITCODE)."
    }

    $script:preExistingPids = @(Get-PortListenerPids -Port $port)
    if ($script:preExistingPids.Count -gt 0) {
        throw "Port $port is already in use. Stop the process listening on it or pass a different -BaseUrl."
    }

    $env:ASPNETCORE_URLS = $base
    $dotnetPath = (Get-Command dotnet).Source
    $apiArgs = @("run", "--no-build", "--no-launch-profile", "--project", "TravelMate.csproj")
    Write-Host "Starting API at $base ..."
    $script:apiProc = Start-Process -FilePath $dotnetPath -ArgumentList $apiArgs -WorkingDirectory $root -RedirectStandardOutput $script:apiOut -RedirectStandardError $script:apiErr -PassThru

    $ready = $false
    $deadline = (Get-Date).AddSeconds(60)
    while ((Get-Date) -lt $deadline) {
        if ($script:apiProc.HasExited) { break }
        try {
            $probe = Invoke-WebRequest -UseBasicParsing -Uri "$base/swagger/index.html" -Method Get -TimeoutSec 5 -ErrorAction Stop
            if ($probe.StatusCode -eq 200) {
                $ready = $true
                break
            }
        } catch { }
        Start-Sleep -Milliseconds 500
    }
    if (-not $ready) {
        if ($script:apiProc.HasExited) {
            throw "API process exited before becoming ready (exit code $($script:apiProc.ExitCode))."
        }
        throw "API did not become ready at $base/swagger/index.html within 60 seconds."
    }

    Write-Host "Registering fresh traveler..."
    $email = "verify" + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() + [guid]::NewGuid().ToString("N").Substring(0, 8) + "@example.test"
    $guestPass = "Verify!" + [guid]::NewGuid().ToString("N")
    $null = Invoke-JsonPost -Uri "$base/api/auth/register" -Body @{ fullName = "Verify Traveler"; email = $email; password = $guestPass }
    $loginResult = Invoke-JsonPost -Uri "$base/api/auth/login" -Body @{ email = $email; password = $guestPass }
    $guestToken = [string]$loginResult.accessToken
    if ([string]::IsNullOrWhiteSpace($guestToken)) {
        throw "Login response did not contain an accessToken."
    }

    $envObject = [ordered]@{
        id = [guid]::NewGuid().ToString()
        name = "TravelMate Verify"
        values = @(
            [ordered]@{ key = "baseUrl"; value = $base; type = "text"; enabled = $true }
            [ordered]@{ key = "operatorPassword"; value = $demoPassword; type = "text"; enabled = $true }
            [ordered]@{ key = "guest"; value = $guestToken; type = "text"; enabled = $true }
        )
        _postman_variable_scope = "environment"
    }
    $envJson = $envObject | ConvertTo-Json -Depth 6
    [System.IO.File]::WriteAllText($envFile, $envJson, (New-Object System.Text.UTF8Encoding($false)))

    Write-Host "Running Newman folder 'Tour Planning & Bookings'..."
    $newmanArgs = @("--yes", "newman", "run", "TravelMate.postman_collection.json", "-e", $envFile, "--folder", "Tour Planning & Bookings", "--reporters", "cli,json", "--reporter-json-export", $reportPath, "--color", "off")
    & npx @newmanArgs
    $newmanExit = $LASTEXITCODE
    if ($null -eq $newmanExit) { $newmanExit = 1 }

    if (-not (Test-Path -LiteralPath $reportPath)) {
        throw "Newman JSON report was not created (Newman exit code $newmanExit)."
    }
    $report = Get-Content -LiteralPath $reportPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $run = $report.run
    if ($null -eq $run) {
        throw "Newman JSON report is missing the run section."
    }

    if ($run.stats -and $run.stats.requests) {
        $script:requestsTotal = [int]$run.stats.requests.total
        $script:requestsFailed = [int]$run.stats.requests.failed
    }
    if ($run.stats -and $run.stats.assertions) {
        $script:assertionsTotal = [int]$run.stats.assertions.total
        $script:assertionsFailed = [int]$run.stats.assertions.failed
    }
    if ($run.timings -and $null -ne $run.timings.started -and $null -ne $run.timings.completed) {
        if ($run.timings.started -is [string]) {
            $startedAt = [DateTimeOffset]::Parse([string]$run.timings.started)
            $completedAt = [DateTimeOffset]::Parse([string]$run.timings.completed)
            $script:durationMs = [long]($completedAt - $startedAt).TotalMilliseconds
        } else {
            $script:durationMs = [long]([double]$run.timings.completed - [double]$run.timings.started)
        }
    }

    $failureList = @()
    if ($run.PSObject.Properties["failures"] -and $run.failures) {
        foreach ($f in @($run.failures)) {
            $sourceName = "unknown"
            $errorMessage = ""
            if ($f.PSObject.Properties["source"] -and $f.source -and $f.source.PSObject.Properties["name"]) {
                $sourceName = [string]$f.source.name
            }
            if ($f.PSObject.Properties["error"] -and $f.error) {
                if ($f.error.PSObject.Properties["message"] -and $f.error.message) {
                    $errorMessage = [string]$f.error.message
                } elseif ($f.error.PSObject.Properties["name"]) {
                    $errorMessage = [string]$f.error.name
                }
            }
            $failureList += [ordered]@{ source = $sourceName; error = $errorMessage }
        }
    }
    $script:failures = $failureList

    if ($newmanExit -eq 0 -and $script:requestsTotal -gt 0 -and $script:requestsFailed -eq 0 -and $script:assertionsFailed -eq 0) {
        $script:exitCode = 0
    } else {
        $script:exitCode = 1
    }

    Write-Host ""
    Write-Host "Verification summary:"
    Write-Host ("  Newman exit code: {0}" -f $newmanExit)
    Write-Host ("  Requests:         {0} total, {1} failed" -f $script:requestsTotal, $script:requestsFailed)
    Write-Host ("  Assertions:       {0} total, {1} failed" -f $script:assertionsTotal, $script:assertionsFailed)
    Write-Host ("  Duration (ms):    {0}" -f $script:durationMs)
    if (@($script:failures).Count -gt 0) {
        Write-Host "  Newman failures:"
        foreach ($f in @($script:failures)) {
            Write-Host ("    - [{0}] {1}" -f $f.source, $f.error)
        }
    }
} catch {
    Write-Host ("ERROR: " + $_.Exception.Message)
    $script:exitCode = 1
} finally {
    if ($script:exitCode -ne 0) {
        $outTail = @(Get-LogTail -Path $script:apiOut -Lines 50)
        $errTail = @(Get-LogTail -Path $script:apiErr -Lines 50)
        if ($outTail.Count -gt 0 -or $errTail.Count -gt 0) {
            Write-Host "API log tail:"
            foreach ($line in $outTail) { Write-Host ("  " + $line) }
            foreach ($line in $errTail) { Write-Host ("  " + $line) }
        }
        if (@($script:failures).Count -gt 0) {
            Write-Host "Newman failure details:"
            foreach ($f in @($script:failures)) {
                Write-Host ("  - [{0}] {1}" -f $f.source, $f.error)
            }
        }
    }
    try { Stop-ApiProcess } catch { }
    if ($script:tempRoot -and (Test-Path -LiteralPath $script:tempRoot)) {
        for ($i = 0; $i -lt 10; $i++) {
            try {
                Remove-Item -LiteralPath $script:tempRoot -Recurse -Force -ErrorAction Stop
                break
            } catch {
                Start-Sleep -Milliseconds 300
            }
        }
    }
    if ($null -eq $prevEnv) { Remove-Item Env:ASPNETCORE_ENVIRONMENT -ErrorAction SilentlyContinue } else { $env:ASPNETCORE_ENVIRONMENT = $prevEnv }
    if ($null -eq $prevUrls) { Remove-Item Env:ASPNETCORE_URLS -ErrorAction SilentlyContinue } else { $env:ASPNETCORE_URLS = $prevUrls }
    Write-Summary
}

exit $script:exitCode
